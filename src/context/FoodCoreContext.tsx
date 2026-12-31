import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  logOut,
  OperationType,
  signInWithGoogle,
  testFirestoreConnection,
} from '../lib/firebase';
import { INITIAL_SETTINGS, SEED_MENU_ITEMS } from '../data/seed';
import type {
  CartItem,
  DesignStyle,
  MenuAddOn,
  MenuItem,
  SiteSettings,
} from '../types/foodcore';

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'error';
}

interface FoodCoreContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  settings: SiteSettings;
  updateSettingsLocal: (patch: Partial<SiteSettings>) => void;
  saveSettings: (patch: Partial<SiteSettings>) => Promise<void>;
  setDesignStyle: (style: DesignStyle) => void;
  menuItems: MenuItem[];
  toggleMenuItemSoldOut: (id: string) => Promise<void>;
  upsertMenuItemLocal: (item: MenuItem) => void;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (payload: {
    item: MenuItem;
    quantity?: number;
    addOns?: MenuAddOn[];
    options?: Record<string, { label: string; priceDelta: number }>;
    specialInstructions?: string;
    allergyNote?: string;
  }) => void;
  updateCartQty: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  favourites: string[];
  toggleFavourite: (slug: string) => void;
  signIn: () => Promise<User | null>;
  signOut: () => Promise<void>;
  toast: ToastState | null;
  showToast: (message: string, tone?: ToastState['tone']) => void;
  dismissToast: () => void;
}

const CART_STORAGE_KEY = 'foodcore_cart_v1';
const FAV_STORAGE_KEY = 'foodcore_favourites_v1';
const SETTINGS_LOCAL_KEY = 'foodcore_settings_v1';
const MENU_OVERRIDES_KEY = 'foodcore_menu_overrides_v1';

const FoodCoreContext = createContext<FoodCoreContextValue | null>(null);

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function FoodCoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [settings, setSettings] = useState<SiteSettings>(() => {
    const saved = loadJson<Partial<SiteSettings>>(SETTINGS_LOCAL_KEY, {});
    return {
      ...INITIAL_SETTINGS,
      ...saved,
      modules: { ...INITIAL_SETTINGS.modules, ...(saved.modules ?? {}) },
    };
  });

  const [menuOverrides, setMenuOverrides] = useState<Record<string, Partial<MenuItem>>>(() =>
    loadJson<Record<string, Partial<MenuItem>>>(MENU_OVERRIDES_KEY, {}),
  );

  const [cart, setCart] = useState<CartItem[]>(() => loadJson<CartItem[]>(CART_STORAGE_KEY, []));
  const [favourites, setFavourites] = useState<string[]>(() => loadJson<string[]>(FAV_STORAGE_KEY, []));
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3600);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  // Apply design style to root document
  useEffect(() => {
    document.documentElement.dataset.style = settings.designStyle;
  }, [settings.designStyle]);

  // Persist cart, favourites, local settings preference
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(favourites));
    } catch {
      // ignore storage quota
    }
  }, [favourites]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_LOCAL_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(MENU_OVERRIDES_KEY, JSON.stringify(menuOverrides));
    } catch {
      // ignore storage quota
    }
  }, [menuOverrides]);

  // Startup connection check & public settings fetch
  useEffect(() => {
    testFirestoreConnection();

    (async () => {
      try {
        const snap = await getDoc(doc(db, 'settings', 'site'));
        if (snap.exists()) {
          const data = snap.data() as Partial<SiteSettings>;
          setSettings((prev) => ({
            ...prev,
            restaurantName: data.restaurantName ?? prev.restaurantName,
            designStyle: (data.designStyle as DesignStyle) ?? prev.designStyle,
            currency: data.currency ?? prev.currency,
            phone: data.phone ?? prev.phone,
            whatsapp: data.whatsapp ?? prev.whatsapp,
            email: data.email ?? prev.email,
            announcementText: data.announcementText ?? prev.announcementText,
            announcementEnabled: data.announcementEnabled ?? prev.announcementEnabled,
            modules: data.modules ? { ...prev.modules, ...data.modules } : prev.modules,
          }));
        }
      } catch {
        // Public settings fallback stays on INITIAL_SETTINGS
      }

      try {
        const menuSnap = await getDocs(query(collection(db, 'menuItems'), limit(60)));
        if (!menuSnap.empty) {
          const remoteOverrides: Record<string, Partial<MenuItem>> = {};
          menuSnap.forEach((d) => {
            const val = d.data();
            remoteOverrides[d.id] = {
              soldOut: Boolean(val.soldOut),
              price: typeof val.price === 'number' ? val.price : undefined,
              allergensVerified: typeof val.allergensVerified === 'boolean' ? val.allergensVerified : undefined,
            };
          });
          setMenuOverrides((prev) => ({ ...prev, ...remoteOverrides }));
        }
      } catch {
        // Demo catalog still works if Firestore collection is empty
      }
    })();
  }, []);

  // Auth listener & admin lookup
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && nextUser.emailVerified) {
        const isBootstrapped = nextUser.email === BOOTSTRAPPED_ADMIN_EMAIL;
        if (isBootstrapped) {
          setIsAdmin(true);
        } else {
          try {
            const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
            setIsAdmin(adminDoc.exists());
          } catch {
            setIsAdmin(false);
          }
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const menuItems = useMemo<MenuItem[]>(() => {
    return SEED_MENU_ITEMS.map((item) => {
      const ov = menuOverrides[item.id];
      if (!ov) return item;
      return {
        ...item,
        ...ov,
      };
    });
  }, [menuOverrides]);

  const updateSettingsLocal = useCallback((patch: Partial<SiteSettings>) => {
    setSettings((prev) => ({
      ...prev,
      ...patch,
      modules: patch.modules ? { ...prev.modules, ...patch.modules } : prev.modules,
    }));
  }, []);

  const setDesignStyle = useCallback(
    (style: DesignStyle) => {
      updateSettingsLocal({ designStyle: style });
      showToast(`Design style switched to ${style.replace('-', ' ')}.`, 'info');
    },
    [updateSettingsLocal, showToast],
  );

  const saveSettings = useCallback(
    async (patch: Partial<SiteSettings>) => {
      const next = {
        ...settings,
        ...patch,
        modules: patch.modules ? { ...settings.modules, ...patch.modules } : settings.modules,
      };
      setSettings(next);

      if (user && isAdmin) {
        const path = 'settings/site';
        try {
          await setDoc(doc(db, 'settings', 'site'), {
            restaurantName: next.restaurantName.slice(0, 120),
            designStyle: next.designStyle,
            currency: next.currency.slice(0, 6),
            phone: next.phone.slice(0, 40),
            whatsapp: next.whatsapp.slice(0, 40),
            email: next.email.slice(0, 200),
            announcementText: next.announcementText.slice(0, 240),
            announcementEnabled: next.announcementEnabled,
            modules: next.modules,
            updatedAt: serverTimestamp(),
          });
          showToast('Settings saved to database and applied across the website.');
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      } else {
        showToast('Preview settings updated locally. Sign in as verified admin to persist globally.', 'info');
      }
    },
    [settings, user, isAdmin, showToast],
  );

  const toggleMenuItemSoldOut = useCallback(
    async (id: string) => {
      const target = menuItems.find((i) => i.id === id);
      if (!target) return;
      const nextSoldOut = !target.soldOut;
      setMenuOverrides((prev) => ({
        ...prev,
        [id]: { ...(prev[id] ?? {}), soldOut: nextSoldOut },
      }));

      if (user && isAdmin) {
        try {
          const ref = doc(db, 'menuItems', id);
          const snap = await getDoc(ref);
          if (snap.exists()) {
            await updateDoc(ref, { soldOut: nextSoldOut, updatedAt: serverTimestamp() });
          } else {
            await setDoc(ref, {
              id: target.id,
              slug: target.slug,
              name: target.name,
              category: target.category,
              price: target.price,
              costEstimate: target.costEstimate,
              soldOut: nextSoldOut,
              allergensVerified: target.allergensVerified,
              updatedAt: serverTimestamp(),
            });
          }
          showToast(`${target.name} marked as ${nextSoldOut ? 'Sold Out' : 'Available'}.`);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `menuItems/${id}`);
        }
      } else {
        showToast(`${target.name} marked as ${nextSoldOut ? 'Sold Out' : 'Available'} (local preview).`, 'info');
      }
    },
    [menuItems, user, isAdmin, showToast],
  );

  const upsertMenuItemLocal = useCallback((item: MenuItem) => {
    setMenuOverrides((prev) => ({
      ...prev,
      [item.id]: item,
    }));
  }, []);

  const addToCart = useCallback(
    ({
      item,
      quantity = 1,
      addOns = [],
      options = {},
      specialInstructions = '',
      allergyNote = '',
    }: {
      item: MenuItem;
      quantity?: number;
      addOns?: MenuAddOn[];
      options?: Record<string, { label: string; priceDelta: number }>;
      specialInstructions?: string;
      allergyNote?: string;
    }) => {
      if (item.soldOut) {
        showToast(`"${item.name}" is currently sold out.`, 'error');
        return;
      }
      const addOnKey = addOns
        .map((a) => a.id)
        .sort()
        .join(',');
      const optKey = Object.entries(options)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${k}:${v.label}`)
        .join('|');
      const key = `${item.id}__${addOnKey}__${optKey}__${specialInstructions.trim()}`;

      const addOnTotal = addOns.reduce((sum, a) => sum + a.price, 0);
      const optionTotal = Object.values(options).reduce((sum, o) => sum + o.priceDelta, 0);
      const unitPrice = item.price + addOnTotal + optionTotal;

      setCart((prev) => {
        const existing = prev.find((c) => c.key === key);
        if (existing) {
          return prev.map((c) =>
            c.key === key ? { ...c, quantity: Math.min(50, c.quantity + quantity) } : c,
          );
        }
        return [
          ...prev,
          {
            key,
            menuItemId: item.id,
            slug: item.slug,
            name: item.name,
            image: item.image,
            unitPrice,
            quantity: Math.max(1, Math.min(50, quantity)),
            selectedAddOns: addOns,
            selectedOptions: options,
            specialInstructions: specialInstructions.trim(),
            allergyNote: allergyNote.trim(),
          },
        ];
      });
      showToast(`Added ${item.name} to your cart.`);
    },
    [showToast],
  );

  const updateCartQty = useCallback((key: string, quantity: number) => {
    setCart((prev) => {
      if (quantity <= 0) return prev.filter((c) => c.key !== key);
      return prev.map((c) => (c.key === key ? { ...c, quantity: Math.min(50, quantity) } : c));
    });
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((c) => c.key !== key));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleFavourite = useCallback(
    (slug: string) => {
      setFavourites((prev) => {
        const exists = prev.includes(slug);
        const next = exists ? prev.filter((s) => s !== slug) : [...prev, slug].slice(0, 50);
        showToast(exists ? 'Removed from favourites.' : 'Saved to favourites.', 'info');
        return next;
      });
    },
    [showToast],
  );

  const signIn = useCallback(async (): Promise<User | null> => {
    try {
      const result = await signInWithGoogle();
      const signedInUser = result.user;
      if (signedInUser.emailVerified) {
        const userRef = doc(db, 'users', signedInUser.uid);
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          await setDoc(userRef, {
            uid: signedInUser.uid,
            email: signedInUser.email ?? '',
            displayName: (signedInUser.displayName || 'Guest Diner').slice(0, 120),
            role: 'customer',
            favouriteSlugs: [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
      showToast(`Welcome, ${signedInUser.displayName || signedInUser.email}.`);
      return signedInUser;
    } catch (error) {
      showToast('Sign-in was cancelled or blocked. Please try again.', 'error');
      console.error('Google Sign-In error:', error);
      return null;
    }
  }, [showToast]);

  const signOut = useCallback(async () => {
    await logOut();
    setIsAdmin(false);
    showToast('Signed out.', 'info');
  }, [showToast]);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart],
  );

  return (
    <FoodCoreContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        settings,
        updateSettingsLocal,
        saveSettings,
        setDesignStyle,
        menuItems,
        toggleMenuItemSoldOut,
        upsertMenuItemLocal,
        cart,
        cartCount,
        cartSubtotal,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        favourites,
        toggleFavourite,
        signIn,
        signOut,
        toast,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </FoodCoreContext.Provider>
  );
}

export function useFoodCore() {
  const ctx = useContext(FoodCoreContext);
  if (!ctx) throw new Error('useFoodCore must be used inside FoodCoreProvider');
  return ctx;
}
