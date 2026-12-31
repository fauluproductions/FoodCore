import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { useFoodCore } from '../context/FoodCoreContext';
import { formatCurrency } from '../lib/commerce';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { DishCard } from '../components/DishCard';
import { SEOHead } from '../components/SEOHead';
import type { OrderRecord, ReservationRecord } from '../types/foodcore';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { settings, user, signIn } = useFoodCore();
  const navigate = useNavigate();

  const handleGoogle = async () => {
    const signed = await signIn();
    if (signed) navigate('/account');
  };

  return (
    <>
      <SEOHead title={`${mode === 'login' ? 'Sign In' : 'Create Account'} | ${settings.restaurantName}`} description="Secure Google account sign-in for FoodCore customers and staff." canonicalPath={mode === 'login' ? '/login' : '/register'} />
      <section className="max-w-md mx-auto px-5 py-16 lg:py-24">
        <div className="fc-card p-8 text-center">
          <p className="text-xs fc-muted mb-2">Customer &amp; Staff Access</p>
          <h1 className="font-display text-3xl font-semibold mb-3">
            {mode === 'login' ? 'Sign in to your account' : 'Create your account'}
          </h1>
          <p className="text-sm fc-muted leading-relaxed mb-6">
            Access order history, manage reservations, save favourite dishes, and check catering enquiry status securely.
          </p>

          {user ? (
            <div className="space-y-4">
              <p className="text-sm">Signed in as <strong>{user.email}</strong></p>
              <Link to="/account" className="fc-btn-primary block w-full py-3 text-sm font-semibold">Go to My Account</Link>
            </div>
          ) : (
            <button type="button" onClick={handleGoogle} className="fc-btn-primary w-full py-3.5 text-sm font-semibold">
              Continue with Google
            </button>
          )}

          <p className="text-xs fc-muted mt-6 leading-relaxed">
            Google Sign-In is configured for this project. Additional providers (such as Email/Password) can be enabled in the Firebase Console when deploying for production.
          </p>
        </div>
      </section>
    </>
  );
}

export function AccountPage({ section = 'overview' }: { section?: 'overview' | 'orders' | 'reservations' | 'favourites' }) {
  const { settings, user, isAdmin, signIn, signOut, menuItems, favourites } = useFoodCore();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);

  useEffect(() => {
    if (!user || !user.emailVerified) return;
    if (section === 'overview' || section === 'orders') {
      getDocs(query(collection(db, 'orders'), where('userId', '==', user.uid), limit(30)))
        .then((s) => setOrders(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }))))
        .catch((err) => handleFirestoreError(err, OperationType.LIST, 'orders'));
    }
    if (section === 'overview' || section === 'reservations') {
      getDocs(query(collection(db, 'reservations'), where('userId', '==', user.uid), limit(30)))
        .then((s) => setReservations(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReservationRecord, 'id'>) }))))
        .catch((err) => handleFirestoreError(err, OperationType.LIST, 'reservations'));
    }
  }, [user, section]);

  const favItems = menuItems.filter((i) => favourites.includes(i.slug));

  if (!user) {
    return (
      <section className="max-w-md mx-auto px-5 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold mb-3">My Account</h1>
        <p className="text-sm fc-muted mb-6">Sign in with Google to view your private orders, reservations, and saved dishes.</p>
        <button type="button" onClick={signIn} className="fc-btn-primary px-6 py-3 text-sm font-semibold">Sign In with Google</button>
      </section>
    );
  }

  return (
    <>
      <SEOHead title={`My Account | ${settings.restaurantName}`} description="Customer account dashboard." canonicalPath="/account" />
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b fc-border mb-8">
          <div>
            <p className="text-xs fc-muted mb-1">{user.email} · {isAdmin ? 'Admin Access' : 'Customer'}</p>
            <h1 className="font-display text-4xl font-semibold">{user.displayName || 'My Account'}</h1>
          </div>
          <div className="flex items-center gap-3">
            {isAdmin && <Link to="/admin" className="fc-btn-primary px-4 py-2 text-sm font-medium">Admin Portal</Link>}
            <button type="button" onClick={signOut} className="fc-btn-secondary px-4 py-2 text-sm font-medium">Sign Out</button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          {[
            ['Overview', '/account', 'overview'],
            ['Orders', '/account/orders', 'orders'],
            ['Reservations', '/account/reservations', 'reservations'],
            ['Favourites', '/account/favourites', 'favourites'],
          ].map(([label, to, key]) => (
            <Link
              key={to}
              to={to}
              className={`px-4 py-2 text-sm font-medium rounded-md ${
                section === key ? 'bg-[var(--fc-ink)] text-[var(--fc-bg)]' : 'fc-muted hover:bg-[var(--fc-surface-alt)]'
              }`}
            >
              {label}
            </Link>
          ))}
        </div>

        {(section === 'overview' || section === 'orders') && (
          <div className="mb-10">
            <h2 className="text-xl font-semibold mb-4">Orders ({orders.length})</h2>
            {orders.length === 0 ? (
              <p className="text-sm fc-muted">No recorded orders yet. <Link to="/order-online" className="underline">Browse the menu</Link>.</p>
            ) : (
              <div className="space-y-3">
                {orders.map((o) => (
                  <div key={o.id} className="fc-card p-4 flex flex-wrap items-center justify-between gap-4 text-sm">
                    <div>
                      <p className="font-semibold">{o.orderNumber}</p>
                      <p className="text-xs fc-muted capitalize">{o.orderType.replace(/_/g, ' ')} · {o.status.replace(/_/g, ' ')} · {o.paymentStatus.replace(/_/g, ' ')}</p>
                    </div>
                    <span className="font-semibold tabular-nums">{formatCurrency(o.total, settings.currency)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {(section === 'overview' || section === 'reservations') && (
          <div className="mb-10">
            <h2 className="text-xl font-semibold mb-4">Reservations ({reservations.length})</h2>
            {reservations.length === 0 ? (
              <p className="text-sm fc-muted">No reservations yet. <Link to="/reservations" className="underline">Book a table</Link>.</p>
            ) : (
              <div className="space-y-3">
                {reservations.map((r) => (
                  <div key={r.id} className="fc-card p-4 flex flex-wrap items-center justify-between gap-4 text-sm">
                    <div>
                      <p className="font-semibold">{r.reference}</p>
                      <p className="text-xs fc-muted">{r.date} at {r.time} · {r.guests} guests</p>
                    </div>
                    <span className="text-xs font-medium capitalize">{r.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {(section === 'overview' || section === 'favourites') && (
          <div>
            <h2 className="text-xl font-semibold mb-4">Saved Favourites ({favItems.length})</h2>
            {favItems.length === 0 ? (
              <p className="text-sm fc-muted">Tap the heart on any dish to save it here.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {favItems.map((i) => <DishCard key={i.id} item={i} />)}
              </div>
            )}
          </div>
        )}
      </section>
    </>
  );
}
