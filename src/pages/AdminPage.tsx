import { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  AlertTriangle,
  BarChart3,
  ChefHat,
  ClipboardList,
  CreditCard,
  Layers,
  LayoutDashboard,
  Package,
  Printer,
  QrCode,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Truck,
  UtensilsCrossed,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useFoodCore } from '../context/FoodCoreContext';
import {
  BRANCH_LOCATIONS,
  DELIVERY_ZONES,
  PAYMENT_METHOD_META,
  PROMO_CODES,
  SEED_INVENTORY,
  SEED_SUPPLIERS,
} from '../data/seed';
import {
  calculateInventoryValuation,
  formatCurrency,
  generateReference,
  summarizeFinancials,
} from '../lib/commerce';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { QRCodeModal } from '../components/QRCodeModal';
import { SEOHead } from '../components/SEOHead';
import type {
  AuditLogRecord,
  CateringEnquiryRecord,
  DesignStyle,
  ExpenseRecord,
  InventoryItemRecord,
  InventoryUnit,
  OrderRecord,
  OrderStatus,
  ReservationRecord,
} from '../types/foodcore';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'kitchen'
  | 'menu'
  | 'reservations'
  | 'catering'
  | 'inventory'
  | 'delivery'
  | 'payments'
  | 'pos'
  | 'finance'
  | 'branding'
  | 'roles'
  | 'audit';

const STATUS_FLOW: OrderStatus[] = [
  'new',
  'accepted',
  'preparing',
  'ready',
  'out_for_delivery',
  'completed',
  'cancelled',
];

export function AdminPage() {
  const {
    settings,
    saveSettings,
    menuItems,
    toggleMenuItemSoldOut,
    user,
    authReady,
    isAdmin,
    signIn,
    showToast,
  } = useFoodCore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [qrOpen, setQrOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [catering, setCatering] = useState<CateringEnquiryRecord[]>([]);
  const [inventory, setInventory] = useState<InventoryItemRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [paymentConfig, setPaymentConfig] = useState<Record<string, { enabled: boolean; mode: string }>>({});

  // Branding draft
  const [draftName, setDraftName] = useState(settings.restaurantName);
  const [draftCurrency, setDraftCurrency] = useState(settings.currency);
  const [draftPhone, setDraftPhone] = useState(settings.phone);
  const [draftWhatsapp, setDraftWhatsapp] = useState(settings.whatsapp);
  const [draftAnnouncement, setDraftAnnouncement] = useState(settings.announcementText);
  const [draftStyle, setDraftStyle] = useState<DesignStyle>(settings.designStyle);
  const [draftModules, setDraftModules] = useState(settings.modules);

  // Inventory form
  const [invName, setInvName] = useState('');
  const [invUnit, setInvUnit] = useState<InventoryUnit>('kg');
  const [invQty, setInvQty] = useState(10);
  const [invReorder, setInvReorder] = useState(5);
  const [invCost, setInvCost] = useState(500);
  const [invExpiry, setInvExpiry] = useState('');

  // Expense form
  const [expCategory, setExpCategory] = useState<ExpenseRecord['category']>('ingredients');
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState(0);

  // POS draft
  const [posItems, setPosItems] = useState<Record<string, number>>({});
  const [posType, setPosType] = useState<'pos_walkin' | 'dine_in' | 'takeaway'>('pos_walkin');
  const [posTable, setPosTable] = useState('T1');
  const [posFloat, setPosFloat] = useState(5000);
  const [posLastReceipt, setPosLastReceipt] = useState<{ orderNumber: string; total: number; tax: number; serviceCharge: number } | null>(null);

  useEffect(() => {
    fetch('/api/payments/config')
      .then((r) => r.json())
      .then((d) => {
        if (d.providers) setPaymentConfig(d.providers);
      })
      .catch(() => {});
  }, []);

  const logAudit = async (action: string, target: string) => {
    if (!user || !isAdmin) return;
    try {
      await addDoc(collection(db, 'auditLogs'), {
        actorUid: user.uid,
        actorEmail: user.email ?? '',
        action: action.slice(0, 120),
        target: target.slice(0, 160),
        createdAt: serverTimestamp(),
      });
    } catch {
      // non-blocking
    }
  };

  const loadAll = async () => {
    if (!user || !isAdmin) return;
    setLoading(true);
    try {
      const [ordS, resS, catS, invS, expS, audS] = await Promise.all([
        getDocs(query(collection(db, 'orders'), limit(100))),
        getDocs(query(collection(db, 'reservations'), limit(100))),
        getDocs(query(collection(db, 'cateringEnquiries'), limit(100))),
        getDocs(query(collection(db, 'inventoryItems'), limit(100))),
        getDocs(query(collection(db, 'expenses'), limit(100))),
        getDocs(query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(50))),
      ]);
      setOrders(ordS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) })));
      setReservations(resS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReservationRecord, 'id'>) })));
      setCatering(catS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CateringEnquiryRecord, 'id'>) })));
      setInventory(invS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InventoryItemRecord, 'id'>) })));
      setExpenses(expS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExpenseRecord, 'id'>) })));
      setAuditLogs(audS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogRecord, 'id'>) })));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin-portal');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady && user && isAdmin) {
      loadAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid, isAdmin]);

  const catalogCostMap = useMemo(
    () => new Map(menuItems.map((i) => [i.id, i.costEstimate ?? 0])),
    [menuItems],
  );

  const financials = useMemo(
    () => summarizeFinancials({ orders, expenses, catalogCostMap }),
    [orders, expenses, catalogCostMap],
  );

  const invValuation = useMemo(() => calculateInventoryValuation(inventory), [inventory]);

  const chartData = [
    { name: 'Gross Revenue', amount: financials.grossRevenue },
    { name: 'Net Sales (ex-VAT)', amount: financials.netSalesExTax },
    { name: 'Gross Profit Est.', amount: financials.grossProfitEstimate },
    { name: 'Op. Expenses', amount: financials.operatingExpenses },
    { name: 'Net Income Est.', amount: financials.netIncomeEstimate },
  ];

  const advanceOrderStatus = async (order: OrderRecord, status: OrderStatus) => {
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      await logAudit(`order_status:${status}`, order.orderNumber);
      showToast(`Order ${order.orderNumber} updated to ${status.replace(/_/g, ' ')}.`);
      loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  const markPaymentVerified = async (order: OrderRecord) => {
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        paymentStatus: 'verified_paid',
        updatedAt: serverTimestamp(),
      });
      await logAudit('payment_verified', order.orderNumber);
      showToast(`Payment verified for ${order.orderNumber}.`);
      loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  const updateReservationStatus = async (r: ReservationRecord, status: ReservationRecord['status']) => {
    try {
      await updateDoc(doc(db, 'reservations', r.id), { status, updatedAt: serverTimestamp() });
      await logAudit(`reservation:${status}`, r.reference);
      showToast(`Reservation ${r.reference} marked ${status}.`);
      loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reservations/${r.id}`);
    }
  };

  const updateCateringQuote = async (c: CateringEnquiryRecord, status: CateringEnquiryRecord['status'], quoteAmount?: number) => {
    try {
      await updateDoc(doc(db, 'cateringEnquiries', c.id), {
        status,
        ...(typeof quoteAmount === 'number' && quoteAmount >= 0 ? { quoteAmount } : {}),
        updatedAt: serverTimestamp(),
      });
      await logAudit(`catering:${status}`, c.reference);
      showToast(`Catering enquiry ${c.reference} updated.`);
      loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `cateringEnquiries/${c.id}`);
    }
  };

  const seedDemoInventory = async () => {
    try {
      for (const item of SEED_INVENTORY) {
        await setDoc(doc(db, 'inventoryItems', item.id), {
          name: item.name,
          sku: item.sku ?? '',
          unit: item.unit,
          quantityOnHand: item.quantityOnHand,
          reorderLevel: item.reorderLevel,
          unitCost: item.unitCost,
          supplierName: item.supplierName ?? '',
          batchNumber: item.batchNumber ?? '',
          expiryDate: item.expiryDate ?? '',
          updatedAt: serverTimestamp(),
        });
      }
      await logAudit('seed_demo_inventory', `${SEED_INVENTORY.length} items`);
      showToast('Demonstration inventory loaded.');
      loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'inventoryItems');
    }
  };

  const addInventoryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invName.trim()) return;
    try {
      await addDoc(collection(db, 'inventoryItems'), {
        name: invName.trim().slice(0, 120),
        unit: invUnit,
        quantityOnHand: Math.max(0, Number(invQty)),
        reorderLevel: Math.max(0, Number(invReorder)),
        unitCost: Math.max(0, Number(invCost)),
        expiryDate: invExpiry,
        updatedAt: serverTimestamp(),
      });
      await logAudit('add_inventory_item', invName.trim());
      setInvName('');
      setInvExpiry('');
      showToast('Inventory item added.');
      loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'inventoryItems');
    }
  };

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !expDesc.trim() || expAmount <= 0) return;
    try {
      await addDoc(collection(db, 'expenses'), {
        category: expCategory,
        description: expDesc.trim().slice(0, 240),
        amount: Number(expAmount),
        date: new Date().toISOString().slice(0, 10),
        createdBy: user.uid,
        createdAt: serverTimestamp(),
      });
      await logAudit('add_expense', `${expCategory}: ${expAmount}`);
      setExpDesc('');
      setExpAmount(0);
      showToast('Expense recorded.');
      loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'expenses');
    }
  };

  const submitPosOrder = async () => {
    const lines = Object.entries(posItems)
      .filter(([, q]) => q > 0)
      .map(([menuItemId, quantity]) => ({ menuItemId, quantity }));
    if (lines.length === 0 || !user) return;
    try {
      const calcRes = await fetch('/api/orders/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderType: posType, lines }),
      });
      const calc = await calcRes.json();
      if (!calcRes.ok || !calc.valid) {
        showToast(calc.errors?.[0] || 'Unable to calculate POS order.', 'error');
        return;
      }
      const orderNumber = generateReference('POS');
      await addDoc(collection(db, 'orders'), {
        orderNumber,
        userId: user.uid,
        customerName: posType === 'dine_in' ? `Table ${posTable}` : 'Walk-in Guest',
        customerPhone: settings.phone.slice(0, 40),
        orderType: posType,
        status: 'new',
        paymentMethod: 'pay_at_restaurant',
        paymentStatus: 'pending_payment',
        tableNumber: posType === 'dine_in' ? posTable : '',
        subtotal: calc.subtotal,
        discount: calc.discount,
        tax: calc.tax,
        serviceCharge: calc.serviceCharge,
        deliveryFee: 0,
        total: calc.total,
        items: calc.items.map((i: { menuItemId: string; name: string; quantity: number; unitPrice: number; addOns: string[]; options: string[] }) => ({
          menuItemId: i.menuItemId,
          name: i.name,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          addOns: i.addOns,
          options: i.options,
        })),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAudit('pos_order_created', orderNumber);
      setPosLastReceipt({ orderNumber, total: calc.total, tax: calc.tax, serviceCharge: calc.serviceCharge });
      setPosItems({});
      showToast(`POS order ${orderNumber} sent to kitchen.`);
      loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'orders');
    }
  };

  if (!authReady) {
    return <div className="max-w-4xl mx-auto px-5 py-20 text-center fc-muted text-sm">Checking access...</div>;
  }

  if (!user) {
    return (
      <>
        <SEOHead title={`Staff Portal | ${settings.restaurantName}`} description="Restricted FoodCore restaurant administration portal." canonicalPath="/admin" />
        <section className="max-w-md mx-auto px-5 py-20 text-center">
          <div className="fc-card p-8">
            <ShieldCheck className="w-8 h-8 mx-auto mb-3 text-[var(--fc-accent)]" aria-hidden="true" />
            <h1 className="font-display text-3xl font-semibold mb-2">Administration Portal</h1>
            <p className="text-sm fc-muted mb-6">
              Sign in with an authorised staff Google account to manage orders, kitchen tickets, inventory, finances, and FoodCore branding.
            </p>
            <button type="button" onClick={signIn} className="fc-btn-primary w-full py-3 text-sm font-semibold">
              Sign In with Google
            </button>
          </div>
        </section>
      </>
    );
  }

  if (!isAdmin) {
    return (
      <section className="max-w-lg mx-auto px-5 py-20 text-center">
        <div className="fc-card p-8">
          <h1 className="font-display text-2xl font-semibold mb-3">Access Restricted</h1>
          <p className="text-sm fc-muted mb-4">
            Signed in as <strong>{user.email}</strong>. This portal is limited to verified restaurant owners and staff assigned in the database.
          </p>
          <p className="text-xs fc-muted">
            To grant a staff member access, add their Firebase Auth UID under the <code>admins</code> collection in Firestore.
          </p>
        </div>
      </section>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: 'Online Orders', icon: ShoppingBag },
    ...(settings.modules.kitchen ? [{ id: 'kitchen' as AdminTab, label: 'Kitchen Display', icon: ChefHat }] : []),
    { id: 'menu', label: 'Menu & QR', icon: UtensilsCrossed },
    ...(settings.modules.reservations ? [{ id: 'reservations' as AdminTab, label: 'Reservations', icon: ClipboardList }] : []),
    ...(settings.modules.catering ? [{ id: 'catering' as AdminTab, label: 'Catering', icon: Layers }] : []),
    ...(settings.modules.inventory ? [{ id: 'inventory' as AdminTab, label: 'Inventory', icon: Package }] : []),
    ...(settings.modules.delivery ? [{ id: 'delivery' as AdminTab, label: 'Delivery Zones', icon: Truck }] : []),
    { id: 'payments', label: 'Payments', icon: CreditCard },
    ...(settings.modules.pos ? [{ id: 'pos' as AdminTab, label: 'Point of Sale', icon: Receipt }] : []),
    { id: 'finance', label: 'Financials', icon: BarChart3 },
    { id: 'branding', label: 'Branding & SEO', icon: Settings },
    { id: 'roles', label: 'Staff & Branches', icon: ShieldCheck },
    { id: 'audit', label: 'Audit Logs', icon: ClipboardList },
  ];

  return (
    <>
      <SEOHead title={`Admin Portal | ${settings.restaurantName}`} description="FoodCore operations dashboard." canonicalPath="/admin" />
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <aside className="no-print lg:w-60 shrink-0">
          <p className="text-xs fc-muted px-3 mb-2">FoodCore Management</p>
          <nav aria-label="Admin sections" className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium text-left whitespace-nowrap shrink-0 transition-colors ${
                  tab === id
                    ? 'bg-[var(--fc-ink)] text-[var(--fc-bg)]'
                    : 'fc-muted hover:text-[var(--fc-ink)] hover:bg-[var(--fc-surface-alt)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                {label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Viewport */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b fc-border mb-6">
            <div>
              <p className="text-xs fc-muted">{settings.restaurantName} · Real Recorded Data Only</p>
              <h1 className="font-display text-3xl font-semibold capitalize">{navItems.find((n) => n.id === tab)?.label}</h1>
            </div>
            <div className="no-print flex items-center gap-2">
              <button type="button" onClick={() => setQrOpen(true)} className="fc-btn-secondary px-3 py-2 text-xs font-medium inline-flex items-center gap-1.5">
                <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                Table QR
              </button>
              <button type="button" onClick={loadAll} disabled={loading} className="fc-btn-secondary px-3 py-2 text-xs font-medium">
                {loading ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
          </div>

          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="fc-card p-5">
                  <p className="text-xs fc-muted">Recorded Orders</p>
                  <p className="text-2xl font-semibold tabular-nums mt-1">{financials.orderCount}</p>
                </div>
                <div className="fc-card p-5">
                  <p className="text-xs fc-muted">Gross Revenue</p>
                  <p className="text-2xl font-semibold tabular-nums mt-1">{formatCurrency(financials.grossRevenue, settings.currency)}</p>
                </div>
                <div className="fc-card p-5">
                  <p className="text-xs fc-muted">Net Income Estimate</p>
                  <p className="text-2xl font-semibold tabular-nums mt-1">{formatCurrency(financials.netIncomeEstimate, settings.currency)}</p>
                </div>
                <div className="fc-card p-5">
                  <p className="text-xs fc-muted">Low-Stock Ingredients</p>
                  <p className="text-2xl font-semibold tabular-nums mt-1">{invValuation.lowStockCount}</p>
                </div>
              </div>

              <div className="fc-card p-6">
                <h2 className="text-lg font-semibold mb-1">Revenue vs Profit Estimate (Recorded Transactions)</h2>
                <p className="text-xs fc-muted mb-5">Displays genuine Firestore orders and logged expenses. Zero fabricated sales figures.</p>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7E1D6" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(val) => formatCurrency(Number(val ?? 0), settings.currency)} />
                      <Bar dataKey="amount" fill="#EA580C" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="fc-card overflow-x-auto">
              {orders.length === 0 ? (
                <p className="p-8 text-sm fc-muted">No recorded orders yet. Orders placed via Checkout or POS appear here.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b fc-border text-left">
                      <th className="p-3 font-semibold">Order</th>
                      <th className="p-3 font-semibold">Customer / Type</th>
                      <th className="p-3 font-semibold text-right">Total</th>
                      <th className="p-3 font-semibold">Payment</th>
                      <th className="p-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y fc-border">
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td className="p-3 font-mono-tabular text-xs font-medium">{o.orderNumber}</td>
                        <td className="p-3">
                          <span className="font-medium block">{o.customerName}</span>
                          <span className="text-xs fc-muted capitalize">{o.orderType.replace(/_/g, ' ')}</span>
                        </td>
                        <td className="p-3 text-right tabular-nums font-medium">{formatCurrency(o.total, settings.currency)}</td>
                        <td className="p-3">
                          <span className="text-xs capitalize block">{o.paymentStatus.replace(/_/g, ' ')}</span>
                          {o.paymentStatus !== 'verified_paid' && o.status !== 'cancelled' && (
                            <button type="button" onClick={() => markPaymentVerified(o)} className="text-xs text-[var(--fc-accent)] underline mt-0.5">
                              Verify Paid
                            </button>
                          )}
                        </td>
                        <td className="p-3">
                          <select
                            aria-label={`Order status for ${o.orderNumber}`}
                            value={o.status}
                            onChange={(e) => advanceOrderStatus(o, e.target.value as OrderStatus)}
                            className="fc-input text-xs py-1.5"
                          >
                            {STATUS_FLOW.map((st) => (
                              <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {tab === 'kitchen' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs fc-muted">
                <span>Orders never auto-complete without verified kitchen action.</span>
                <button type="button" onClick={() => window.print()} className="no-print fc-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5">
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  Print Kitchen Board
                </button>
              </div>
              {orders.filter((o) => o.status !== 'completed' && o.status !== 'cancelled').length === 0 ? (
                <div className="fc-card p-8 text-sm fc-muted">No active kitchen tickets right now.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {orders
                    .filter((o) => o.status !== 'completed' && o.status !== 'cancelled')
                    .map((o) => (
                      <div key={o.id} className="fc-card p-4 space-y-3">
                        <div className="flex items-center justify-between border-b fc-border pb-2">
                          <span className="font-mono-tabular text-sm font-semibold">{o.orderNumber}</span>
                          <span className="text-xs uppercase font-medium">{o.status.replace(/_/g, ' ')}</span>
                        </div>
                        <ul className="space-y-1 text-sm">
                          {o.items.map((line, i) => (
                            <li key={`${line.menuItemId}-${i}`}>
                              <strong>{line.quantity}x</strong> {line.name}
                              {line.options.length > 0 && <span className="block text-xs fc-muted">{line.options.join(' · ')}</span>}
                              {line.instructions && <span className="block text-xs fc-muted">Note: {line.instructions}</span>}
                            </li>
                          ))}
                        </ul>
                        {o.allergyNote && (
                          <div className="p-2.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>Allergy: {o.allergyNote}</span>
                          </div>
                        )}
                        <select
                          aria-label={`Advance kitchen ticket ${o.orderNumber}`}
                          value={o.status}
                          onChange={(e) => advanceOrderStatus(o, e.target.value as OrderStatus)}
                          className="fc-input text-xs py-1.5"
                        >
                          {STATUS_FLOW.map((st) => (
                            <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {tab === 'menu' && (
            <div className="fc-card overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b fc-border text-left">
                    <th className="p-3 font-semibold">Dish</th>
                    <th className="p-3 font-semibold">Category</th>
                    <th className="p-3 font-semibold text-right">Price</th>
                    <th className="p-3 font-semibold">Allergens</th>
                    <th className="p-3 font-semibold text-right">Availability</th>
                  </tr>
                </thead>
                <tbody className="divide-y fc-border">
                  {menuItems.map((item) => (
                    <tr key={item.id}>
                      <td className="p-3 font-medium">{item.name}</td>
                      <td className="p-3 fc-muted capitalize">{item.category.replace(/-/g, ' ')}</td>
                      <td className="p-3 text-right tabular-nums">{formatCurrency(item.price, settings.currency)}</td>
                      <td className="p-3 text-xs">{item.allergensVerified ? 'Verified' : 'Unverified'}</td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => toggleMenuItemSoldOut(item.id)}
                          className={`px-3 py-1 text-xs font-medium rounded-md border ${
                            item.soldOut
                              ? 'border-red-300 bg-red-50 text-red-800'
                              : 'fc-border hover:bg-[var(--fc-surface-alt)]'
                          }`}
                        >
                          {item.soldOut ? 'Sold Out (Restore)' : 'Available (Mark Sold Out)'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'reservations' && (
            <div className="fc-card overflow-x-auto">
              {reservations.length === 0 ? (
                <p className="p-8 text-sm fc-muted">No table reservations recorded yet.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b fc-border text-left">
                      <th className="p-3 font-semibold">Reference</th>
                      <th className="p-3 font-semibold">Guest</th>
                      <th className="p-3 font-semibold">Date / Time</th>
                      <th className="p-3 font-semibold text-right">Guests</th>
                      <th className="p-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y fc-border">
                    {reservations.map((r) => (
                      <tr key={r.id}>
                        <td className="p-3 font-mono-tabular text-xs">{r.reference}</td>
                        <td className="p-3">{r.guestName}<span className="block text-xs fc-muted">{r.guestPhone}</span></td>
                        <td className="p-3">{r.date} · {r.time}</td>
                        <td className="p-3 text-right tabular-nums">{r.guests}</td>
                        <td className="p-3">
                          <select
                            aria-label={`Reservation status ${r.reference}`}
                            value={r.status}
                            onChange={(e) => updateReservationStatus(r, e.target.value as ReservationRecord['status'])}
                            className="fc-input text-xs py-1.5"
                          >
                            {['pending', 'confirmed', 'seated', 'completed', 'cancelled'].map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {tab === 'catering' && (
            <div className="space-y-4">
              {catering.length === 0 ? (
                <div className="fc-card p-8 text-sm fc-muted">No catering enquiries submitted yet. Quotes require manual staff approval.</div>
              ) : (
                catering.map((c) => (
                  <div key={c.id} className="fc-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm">
                    <div>
                      <p className="font-mono-tabular text-xs fc-muted">{c.reference} · {c.status}</p>
                      <h2 className="font-semibold text-base">{c.eventType} — {c.guests} guests ({c.eventDate})</h2>
                      <p className="text-xs fc-muted">{c.contactName} · {c.contactPhone} · {c.location}</p>
                      {c.dietaryNotes && <p className="text-xs mt-1">Dietary: {c.dietaryNotes}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateCateringQuote(c, 'reviewing')}
                        className="fc-btn-secondary px-3 py-1.5 text-xs"
                      >
                        Mark Reviewing
                      </button>
                      <button
                        type="button"
                        onClick={() => updateCateringQuote(c, 'quoted', c.quoteAmount ?? 0)}
                        className="fc-btn-primary px-3 py-1.5 text-xs"
                      >
                        Approve Quote Status
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'inventory' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="fc-card p-4">
                  <p className="text-xs fc-muted">Inventory Valuation</p>
                  <p className="text-2xl font-semibold tabular-nums">{formatCurrency(invValuation.totalValue, settings.currency)}</p>
                </div>
                <div className="fc-card p-4">
                  <p className="text-xs fc-muted">Low-Stock Alerts</p>
                  <p className="text-2xl font-semibold tabular-nums">{invValuation.lowStockCount}</p>
                </div>
                <div className="fc-card p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs fc-muted">Suppliers</p>
                    <p className="text-2xl font-semibold tabular-nums">{SEED_SUPPLIERS.length}</p>
                  </div>
                  {inventory.length === 0 && (
                    <button type="button" onClick={seedDemoInventory} className="fc-btn-secondary px-3 py-1.5 text-xs">
                      Load Demo Stock
                    </button>
                  )}
                </div>
              </div>

              <form onSubmit={addInventoryItem} className="fc-card p-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
                <label className="text-xs font-medium lg:col-span-2">
                  Ingredient Name
                  <input required type="text" value={invName} onChange={(e) => setInvName(e.target.value)} className="fc-input mt-1 text-sm" />
                </label>
                <label className="text-xs font-medium">
                  Unit
                  <select value={invUnit} onChange={(e) => setInvUnit(e.target.value as InventoryUnit)} className="fc-input mt-1 text-sm">
                    {['kg', 'g', 'L', 'ml', 'pcs', 'bunches'].map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </label>
                <label className="text-xs font-medium">
                  Qty On Hand
                  <input type="number" min={0} step="0.1" value={invQty} onChange={(e) => setInvQty(Number(e.target.value))} className="fc-input mt-1 text-sm" />
                </label>
                <label className="text-xs font-medium">
                  Unit Cost
                  <input type="number" min={0} value={invCost} onChange={(e) => setInvCost(Number(e.target.value))} className="fc-input mt-1 text-sm" />
                </label>
                <button type="submit" className="fc-btn-primary py-2.5 text-xs font-semibold">Add Item</button>
              </form>

              <div className="fc-card overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b fc-border text-left">
                      <th className="p-3 font-semibold">Ingredient</th>
                      <th className="p-3 font-semibold text-right">On Hand</th>
                      <th className="p-3 font-semibold text-right">Reorder At</th>
                      <th className="p-3 font-semibold text-right">Unit Cost</th>
                      <th className="p-3 font-semibold">Expiry / Batch</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y fc-border">
                    {inventory.map((item) => (
                      <tr key={item.id}>
                        <td className="p-3 font-medium">
                          {item.name}
                          {item.quantityOnHand <= item.reorderLevel && (
                            <span className="ml-2 text-xs text-red-700 font-semibold">Low stock</span>
                          )}
                        </td>
                        <td className="p-3 text-right tabular-nums">{item.quantityOnHand} {item.unit}</td>
                        <td className="p-3 text-right tabular-nums fc-muted">{item.reorderLevel} {item.unit}</td>
                        <td className="p-3 text-right tabular-nums">{formatCurrency(item.unitCost, settings.currency)}</td>
                        <td className="p-3 text-xs fc-muted">{item.expiryDate || '—'} {item.batchNumber ? `· ${item.batchNumber}` : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'delivery' && (
            <div className="space-y-4">
              <p className="text-sm fc-muted">Configured Kenyan delivery zones, minimums, and ETAs. Live rider GPS coordinates are never simulated.</p>
              <div className="fc-card overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b fc-border text-left">
                      <th className="p-3 font-semibold">Zone</th>
                      <th className="p-3 font-semibold">Town</th>
                      <th className="p-3 font-semibold text-right">Fee</th>
                      <th className="p-3 font-semibold text-right">Min Order</th>
                      <th className="p-3 font-semibold text-right">ETA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y fc-border">
                    {DELIVERY_ZONES.map((z) => (
                      <tr key={z.id}>
                        <td className="p-3 font-medium">{z.name}</td>
                        <td className="p-3 fc-muted">{z.town}</td>
                        <td className="p-3 text-right tabular-nums">{formatCurrency(z.fee, settings.currency)}</td>
                        <td className="p-3 text-right tabular-nums">{formatCurrency(z.minOrder, settings.currency)}</td>
                        <td className="p-3 text-right fc-muted">{z.etaMinutes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="fc-card p-5">
                <h2 className="font-semibold mb-2">Active Promo Codes</h2>
                <div className="space-y-2 text-sm">
                  {PROMO_CODES.map((p) => (
                    <p key={p.code} className="fc-muted">
                      <strong className="text-[var(--fc-ink)] font-mono-tabular">{p.code}</strong> — {p.description}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'payments' && (
            <div className="fc-card overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b fc-border text-left">
                    <th className="p-3 font-semibold">Payment Method</th>
                    <th className="p-3 font-semibold">Status</th>
                    <th className="p-3 font-semibold">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y fc-border">
                  {Object.entries(PAYMENT_METHOD_META).map(([key, meta]) => {
                    const st = paymentConfig[key];
                    const enabled = Boolean(st?.enabled);
                    return (
                      <tr key={key}>
                        <td className="p-3 font-medium">{meta.label}</td>
                        <td className="p-3 text-xs font-semibold">{enabled ? 'Enabled' : 'Disabled — Setup Required'}</td>
                        <td className="p-3 text-xs fc-muted">{meta.description}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'pos' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {menuItems.filter((i) => !i.soldOut).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPosItems((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }))}
                    className="fc-card p-4 text-left hover:border-[var(--fc-accent)] transition-colors"
                  >
                    <p className="font-semibold text-sm">{item.name}</p>
                    <p className="text-xs fc-muted tabular-nums mt-1">{formatCurrency(item.price, settings.currency)}</p>
                  </button>
                ))}
              </div>
              <div className="lg:col-span-5 fc-card p-5 space-y-4">
                <h2 className="font-semibold text-lg">POS Ticket &amp; Shift Reconciliation</h2>
                <div className="grid grid-cols-2 gap-2">
                  <select value={posType} onChange={(e) => setPosType(e.target.value as 'pos_walkin' | 'dine_in' | 'takeaway')} className="fc-input text-xs">
                    <option value="pos_walkin">Walk-in</option>
                    <option value="dine_in">Table Order</option>
                    <option value="takeaway">Takeaway</option>
                  </select>
                  {posType === 'dine_in' && (
                    <input type="text" value={posTable} onChange={(e) => setPosTable(e.target.value)} placeholder="Table" className="fc-input text-xs" />
                  )}
                </div>
                <div className="divide-y fc-border text-sm min-h-[80px]">
                  {Object.entries(posItems).filter(([, q]) => q > 0).length === 0 ? (
                    <p className="fc-muted text-xs py-4">Select dishes to add to this ticket.</p>
                  ) : (
                    Object.entries(posItems).filter(([, q]) => q > 0).map(([id, qty]) => {
                      const item = menuItems.find((i) => i.id === id);
                      if (!item) return null;
                      return (
                        <div key={id} className="py-2 flex justify-between items-center">
                          <span>{qty}x {item.name}</span>
                          <button type="button" onClick={() => setPosItems((p) => ({ ...p, [id]: 0 }))} className="text-xs text-[#B91C1C]">Remove</button>
                        </div>
                      );
                    })
                  )}
                </div>
                <button type="button" onClick={submitPosOrder} className="fc-btn-primary w-full py-2.5 text-sm font-semibold">
                  Send Order (Server Calculated)
                </button>
                {posLastReceipt && (
                  <div className="p-3 rounded-md fc-surface border fc-border text-xs space-y-1">
                    <p className="font-semibold">Recorded Ticket: {posLastReceipt.orderNumber}</p>
                    <p>Total: {formatCurrency(posLastReceipt.total, settings.currency)} (VAT {formatCurrency(posLastReceipt.tax, settings.currency)})</p>
                    <p className="fc-muted">Internal summary only — not a fiscal tax invoice until certified hardware/provider integration is connected.</p>
                  </div>
                )}
                <div className="pt-4 border-t fc-border">
                  <label className="text-xs fc-muted block">
                    Opening Shift Cash Float ({settings.currency})
                    <input type="number" min={0} value={posFloat} onChange={(e) => setPosFloat(Number(e.target.value))} className="fc-input mt-1 text-sm tabular-nums" />
                  </label>
                </div>
              </div>
            </div>
          )}

          {tab === 'finance' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                <div className="fc-card p-4"><p className="text-xs fc-muted">Gross Revenue</p><p className="text-xl font-semibold tabular-nums">{formatCurrency(financials.grossRevenue, settings.currency)}</p></div>
                <div className="fc-card p-4"><p className="text-xs fc-muted">Ingredient Cost Est.</p><p className="text-xl font-semibold tabular-nums">{formatCurrency(financials.estimatedIngredientCost, settings.currency)}</p></div>
                <div className="fc-card p-4"><p className="text-xs fc-muted">Gross Profit Est.</p><p className="text-xl font-semibold tabular-nums">{formatCurrency(financials.grossProfitEstimate, settings.currency)}</p></div>
                <div className="fc-card p-4"><p className="text-xs fc-muted">Net Income Est.</p><p className="text-xl font-semibold tabular-nums">{formatCurrency(financials.netIncomeEstimate, settings.currency)}</p></div>
              </div>
              <p className="text-xs fc-muted">
                Revenue is clearly separated from estimated profit (net sales excluding VAT minus cost of goods, wastage, and operating expenses). Refunds recorded: {formatCurrency(financials.refundsTotal, settings.currency)}.
              </p>
              <form onSubmit={addExpense} className="fc-card p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <label className="text-xs font-medium">
                  Category
                  <select value={expCategory} onChange={(e) => setExpCategory(e.target.value as ExpenseRecord['category'])} className="fc-input mt-1 text-sm">
                    {['ingredients', 'wastage', 'payroll', 'rent', 'utilities', 'marketing', 'equipment', 'other'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-medium sm:col-span-2">
                  Description
                  <input required type="text" value={expDesc} onChange={(e) => setExpDesc(e.target.value)} className="fc-input mt-1 text-sm" />
                </label>
                <label className="text-xs font-medium">
                  Amount ({settings.currency})
                  <input required type="number" min={1} value={expAmount} onChange={(e) => setExpAmount(Number(e.target.value))} className="fc-input mt-1 text-sm tabular-nums" />
                </label>
                <button type="submit" className="fc-btn-primary py-2.5 text-xs font-semibold sm:col-span-4 lg:col-span-1">Log Expense</button>
              </form>
            </div>
          )}

          {tab === 'branding' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await saveSettings({
                  restaurantName: draftName,
                  currency: draftCurrency,
                  phone: draftPhone,
                  whatsapp: draftWhatsapp,
                  announcementText: draftAnnouncement,
                  designStyle: draftStyle,
                  modules: draftModules,
                });
              }}
              className="fc-card p-6 space-y-5 max-w-3xl"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="text-sm font-medium">
                  Restaurant Name
                  <input type="text" value={draftName} onChange={(e) => setDraftName(e.target.value)} className="fc-input mt-1" />
                </label>
                <label className="text-sm font-medium">
                  Design Style
                  <select value={draftStyle} onChange={(e) => setDraftStyle(e.target.value as DesignStyle)} className="fc-input mt-1">
                    <option value="casual-grill">Casual Restaurant &amp; Grill</option>
                    <option value="fine-dining">Fine Dining</option>
                    <option value="cafe-bakery">Café &amp; Bakery</option>
                    <option value="fast-food">Fast Food &amp; Delivery</option>
                  </select>
                </label>
                <label className="text-sm font-medium">
                  Currency Code
                  <input type="text" value={draftCurrency} maxLength={6} onChange={(e) => setDraftCurrency(e.target.value.toUpperCase())} className="fc-input mt-1" />
                </label>
                <label className="text-sm font-medium">
                  WhatsApp Number
                  <input type="text" value={draftWhatsapp} onChange={(e) => setDraftWhatsapp(e.target.value)} className="fc-input mt-1" />
                </label>
              </div>
              <label className="text-sm font-medium block">
                Announcement Banner
                <input type="text" value={draftAnnouncement} onChange={(e) => setDraftAnnouncement(e.target.value)} className="fc-input mt-1" />
              </label>

              <fieldset>
                <legend className="text-sm font-semibold mb-2">Optional Modules</legend>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-sm">
                  {Object.entries(draftModules).map(([key, enabled]) => (
                    <label key={key} className="flex items-center gap-2 p-2.5 rounded border fc-border capitalize cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={(e) => setDraftModules((prev) => ({ ...prev, [key]: e.target.checked }))}
                      />
                      {key}
                    </label>
                  ))}
                </div>
              </fieldset>

              <button type="submit" className="fc-btn-primary px-6 py-3 text-sm font-semibold">
                Save &amp; Apply Globally
              </button>
            </form>
          )}

          {tab === 'roles' && (
            <div className="space-y-6">
              <div className="fc-card p-6">
                <h2 className="font-semibold mb-3">Supported FoodCore Roles</h2>
                <p className="text-sm fc-muted leading-relaxed">
                  Owner · Branch Manager · Cashier · Kitchen Staff · Inventory Officer · Delivery Coordinator · Finance Officer · Content Editor · Customer. Role authorization is enforced server-side in Firestore Security Rules.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {BRANCH_LOCATIONS.map((b) => (
                  <div key={b.id} className="fc-card p-5 text-sm">
                    <h3 className="font-semibold">{b.name}</h3>
                    <p className="fc-muted mt-1">{b.address}</p>
                    <p className="text-xs fc-muted mt-2">Capacity: {b.seatingCapacity} seats</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'audit' && (
            <div className="fc-card overflow-x-auto">
              {auditLogs.length === 0 ? (
                <p className="p-8 text-sm fc-muted">No immutable audit log entries yet.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b fc-border text-left">
                      <th className="p-3 font-semibold">Actor</th>
                      <th className="p-3 font-semibold">Action</th>
                      <th className="p-3 font-semibold">Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y fc-border">
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="p-3 text-xs">{log.actorEmail || log.actorUid}</td>
                        <td className="p-3 font-mono-tabular text-xs">{log.action}</td>
                        <td className="p-3 text-xs fc-muted">{log.target}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>

      <QRCodeModal open={qrOpen} onClose={() => setQrOpen(false)} />
    </>
  );
}
