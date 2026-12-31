import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Minus, Plus, Printer, Trash2 } from 'lucide-react';
import { addDoc, collection, getDocs, limit, query, serverTimestamp, where } from 'firebase/firestore';
import { useFoodCore } from '../context/FoodCoreContext';
import { DELIVERY_ZONES, PAYMENT_METHOD_META } from '../data/seed';
import { formatCurrency, generateReference, type OrderCalculationResult } from '../lib/commerce';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { DishCard } from '../components/DishCard';
import { SafeImage } from '../components/SafeImage';
import { SEOHead } from '../components/SEOHead';
import type { OrderRecord, OrderType, PaymentMethod } from '../types/foodcore';

export function OrderOnlinePage() {
  const { settings, menuItems, cartCount, cartSubtotal } = useFoodCore();
  const [filterCat, setFilterCat] = useState<'all' | 'grilled-meals' | 'main-courses' | 'vegetarian-meals' | 'family-meals' | 'fast-food'>('all');

  const items = menuItems.filter((i) => (filterCat === 'all' ? true : i.category === filterCat));

  return (
    <>
      <SEOHead title={`Order Online | ${settings.restaurantName}`} description="Place dine-in, takeaway, scheduled, or delivery orders online with server-verified pricing." canonicalPath="/order-online" />
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b fc-border mb-8">
          <div>
            <p className="text-xs fc-muted mb-2">Dine-In · Takeaway · Nairobi Delivery · Scheduled</p>
            <h1 className="font-display text-4xl font-semibold tracking-tight">Order Online</h1>
            <p className="fc-muted text-sm mt-2">
              Prices, taxes, delivery minimums, and promo codes are validated on the server before payment.
            </p>
          </div>
          <Link to="/cart" className="fc-btn-primary px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 tabular-nums">
            View Cart ({cartCount}) · {formatCurrency(cartSubtotal, settings.currency)}
          </Link>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          {(
            [
              ['all', 'All Dishes'],
              ['grilled-meals', 'Grilled'],
              ['main-courses', 'Mains'],
              ['vegetarian-meals', 'Vegetarian'],
              ['fast-food', 'Fast Food'],
              ['family-meals', 'Family Platters'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilterCat(id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md border transition-colors ${
                filterCat === id
                  ? 'bg-[var(--fc-ink)] text-[var(--fc-bg)] border-transparent'
                  : 'fc-border fc-muted hover:text-[var(--fc-ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {items.map((item) => (
            <DishCard key={item.id} item={item} />
          ))}
        </div>
      </section>
    </>
  );
}

export function CartPage() {
  const { settings, cart, cartSubtotal, updateCartQty, removeFromCart, clearCart } = useFoodCore();
  return (
    <>
      <SEOHead title={`Your Cart | ${settings.restaurantName}`} description="Review dishes, customisations, add-ons, and quantities before checkout." canonicalPath="/cart" />
      <section className="max-w-5xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <div className="flex items-end justify-between gap-4 mb-8">
          <h1 className="font-display text-4xl font-semibold">Shopping Cart</h1>
          {cart.length > 0 && (
            <button type="button" onClick={clearCart} className="text-xs fc-muted hover:text-[#B91C1C] underline">
              Clear cart
            </button>
          )}
        </div>

        {cart.length === 0 ? (
          <div className="fc-card p-12 text-center">
            <h2 className="text-xl font-semibold mb-2">Your cart is empty</h2>
            <p className="fc-muted text-sm mb-6">Add dishes from the digital menu to begin your order.</p>
            <Link to="/order-online" className="fc-btn-primary px-6 py-3 text-sm font-semibold">
              Browse Menu
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 fc-card divide-y fc-border">
              {cart.map((line) => (
                <div key={line.key} className="p-5 flex gap-4">
                  <div className="w-20 h-20 rounded-md overflow-hidden shrink-0 bg-[var(--fc-surface-alt)]">
                    <SafeImage src={line.image} alt={line.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <Link to={`/dishes/${line.slug}`} className="font-semibold hover:text-[var(--fc-accent)] truncate">
                        {line.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(line.key)}
                        aria-label={`Remove ${line.name}`}
                        className="fc-muted hover:text-[#B91C1C] p-1"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                    {Object.values(line.selectedOptions).length > 0 && (
                      <p className="text-xs fc-muted mt-0.5">
                        {Object.values(line.selectedOptions).map((o) => o.label).join(' · ')}
                      </p>
                    )}
                    {line.selectedAddOns.length > 0 && (
                      <p className="text-xs fc-muted mt-0.5">
                        Add-ons: {line.selectedAddOns.map((a) => a.name).join(', ')}
                      </p>
                    )}
                    {line.allergyNote && (
                      <p className="text-xs text-[#B45309] mt-1 font-medium">Allergy note: {line.allergyNote}</p>
                    )}
                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border fc-border rounded-md">
                        <button
                          type="button"
                          aria-label={`Decrease quantity for ${line.name}`}
                          onClick={() => updateCartQty(line.key, line.quantity - 1)}
                          className="w-8 h-8 flex items-center justify-center hover:bg-[var(--fc-surface-alt)]"
                        >
                          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold tabular-nums">{line.quantity}</span>
                        <button
                          type="button"
                          aria-label={`Increase quantity for ${line.name}`}
                          onClick={() => updateCartQty(line.key, line.quantity + 1)}
                          className="w-8 h-8 flex items-center justify-center hover:bg-[var(--fc-surface-alt)]"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <span className="font-semibold text-sm tabular-nums">
                        {formatCurrency(line.unitPrice * line.quantity, settings.currency)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-4 fc-card p-6">
              <h2 className="text-lg font-semibold mb-4">Order Summary</h2>
              <div className="flex justify-between text-sm mb-2">
                <span className="fc-muted">Estimated Subtotal</span>
                <span className="font-semibold tabular-nums">{formatCurrency(cartSubtotal, settings.currency)}</span>
              </div>
              <p className="text-xs fc-muted leading-relaxed mb-6">
                Taxes, dine-in service charge, delivery fees, and promo codes are calculated and verified on the server during checkout.
              </p>
              <Link to="/checkout" className="fc-btn-primary block w-full text-center py-3 text-sm font-semibold">
                Proceed to Checkout
              </Link>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

export function CheckoutPage() {
  const { settings, cart, menuItems, user, signIn, clearCart, showToast } = useFoodCore();
  const navigate = useNavigate();

  const [orderType, setOrderType] = useState<OrderType>('delivery');
  const [deliveryZoneId, setDeliveryZoneId] = useState(DELIVERY_ZONES[0].id);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [tableNumber, setTableNumber] = useState('');
  const [scheduledFor, setScheduledFor] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [customerName, setCustomerName] = useState(user?.displayName ?? '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState(user?.email ?? '');
  const [notes, setNotes] = useState('');
  const [allergyNote, setAllergyNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash_on_delivery');

  const [calcResult, setCalcResult] = useState<OrderCalculationResult | null>(null);
  const [calcLoading, setCalcLoading] = useState(false);
  const [providers, setProviders] = useState<Record<string, { enabled: boolean }>>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (user) {
      if (!customerName && user.displayName) setCustomerName(user.displayName);
      if (!customerEmail && user.email) setCustomerEmail(user.email);
    }
  }, [user, customerName, customerEmail]);

  useEffect(() => {
    fetch('/api/payments/config')
      .then((r) => r.json())
      .then((d) => {
        if (d.providers) setProviders(d.providers);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (cart.length === 0) {
      setCalcResult(null);
      return;
    }
    const timer = window.setTimeout(async () => {
      setCalcLoading(true);
      try {
        const soldOutIds = menuItems.filter((i) => i.soldOut).map((i) => i.id);
        const res = await fetch('/api/orders/calculate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderType,
            deliveryZoneId: orderType === 'delivery' ? deliveryZoneId : null,
            promoCode,
            soldOutIds,
            lines: cart.map((c) => ({
              menuItemId: c.menuItemId,
              quantity: c.quantity,
              addOnIds: c.selectedAddOns.map((a) => a.id),
              optionChoiceIds: Object.fromEntries(
                Object.entries(c.selectedOptions).map(([k, v]) => [k, v.label]),
              ),
            })),
          }),
        });
        const data = (await res.json()) as OrderCalculationResult;
        setCalcResult(data);
      } catch {
        setCalcResult(null);
      } finally {
        setCalcLoading(false);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [cart, menuItems, orderType, deliveryZoneId, promoCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (cart.length === 0) {
      setErrorMsg('Your cart is empty.');
      return;
    }
    if (!calcResult?.valid) {
      setErrorMsg(calcResult?.errors?.[0] || 'Please fix order validation errors before continuing.');
      return;
    }
    if (orderType === 'delivery' && !deliveryAddress.trim()) {
      setErrorMsg('Please enter your delivery address and landmark.');
      return;
    }
    if (orderType === 'dine_in' && !tableNumber.trim()) {
      setErrorMsg('Please enter your table number.');
      return;
    }
    if (!customerName.trim() || customerPhone.trim().length < 5) {
      setErrorMsg('Please enter your full name and valid phone number.');
      return;
    }

    const provider = providers[paymentMethod];
    if (PAYMENT_METHOD_META[paymentMethod]?.liveRequiresConfig && !provider?.enabled) {
      setErrorMsg('That payment gateway is disabled until merchant credentials are configured. Choose Cash on Delivery or Pay at Restaurant.');
      return;
    }

    setSubmitting(true);
    try {
      const orderNumber = generateReference('HK');
      const initRes = await fetch('/api/payments/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber, paymentMethod, amount: calcResult.total }),
      });
      const initData = await initRes.json();
      if (!initRes.ok) {
        setErrorMsg(initData.error || 'Payment initiation rejected.');
        setSubmitting(false);
        return;
      }

      const selectedZone = DELIVERY_ZONES.find((z) => z.id === deliveryZoneId);
      const orderPayload = {
        orderNumber,
        userId: user?.uid ?? 'guest',
        customerName: customerName.trim().slice(0, 120),
        customerEmail: customerEmail.trim().slice(0, 200),
        customerPhone: customerPhone.trim().slice(0, 40),
        orderType,
        status: 'new' as const,
        paymentMethod,
        paymentStatus: 'pending_payment' as const,
        deliveryZone: orderType === 'delivery' ? selectedZone?.name ?? '' : '',
        deliveryAddress: orderType === 'delivery' ? deliveryAddress.trim().slice(0, 300) : '',
        tableNumber: orderType === 'dine_in' ? tableNumber.trim().slice(0, 30) : '',
        promoCode: calcResult.appliedPromoCode ?? '',
        subtotal: calcResult.subtotal,
        discount: calcResult.discount,
        tax: calcResult.tax,
        serviceCharge: calcResult.serviceCharge,
        deliveryFee: calcResult.deliveryFee,
        total: calcResult.total,
        items: cart.map((c) => ({
          menuItemId: c.menuItemId,
          name: c.name,
          quantity: c.quantity,
          unitPrice: c.unitPrice,
          addOns: c.selectedAddOns.map((a) => a.name),
          options: Object.values(c.selectedOptions).map((o) => o.label),
          instructions: c.specialInstructions,
        })),
        notes: [scheduledFor ? `Scheduled: ${scheduledFor}` : '', notes.trim()].filter(Boolean).join(' · ').slice(0, 500),
        allergyNote: [allergyNote.trim(), ...cart.map((c) => c.allergyNote).filter(Boolean)].join(' · ').slice(0, 300),
      };

      if (user && user.emailVerified) {
        try {
          await addDoc(collection(db, 'orders'), {
            ...orderPayload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'orders');
        }
      }

      clearCart();
      showToast(`Order ${orderNumber} placed (Pending Payment).`);
      navigate('/order-confirmation', {
        state: { order: { ...orderPayload, savedToAccount: Boolean(user && user.emailVerified), message: initData.message } },
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <section className="max-w-3xl mx-auto px-5 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold mb-3">Your cart is empty</h1>
        <p className="fc-muted mb-6">Add dishes before proceeding to checkout.</p>
        <Link to="/order-online" className="fc-btn-primary px-6 py-3 text-sm font-semibold">Order Online</Link>
      </section>
    );
  }

  return (
    <>
      <SEOHead title={`Checkout | ${settings.restaurantName}`} description="Complete your FoodCore online order with server-verified pricing." canonicalPath="/checkout" />
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-12">
        <h1 className="font-display text-4xl font-semibold mb-8">Checkout</h1>

        {!user && (
          <div className="mb-6 p-4 rounded-md fc-surface border fc-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
            <span>Sign in with Google to persist your order to your account and track status updates.</span>
            <button type="button" onClick={signIn} className="fc-btn-secondary px-4 py-2 text-xs font-semibold shrink-0">
              Sign In with Google
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="fc-card p-6">
              <h2 className="text-lg font-semibold mb-4">1. Order Type</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5">
                {(
                  [
                    ['delivery', 'Delivery'],
                    ['takeaway', 'Takeaway'],
                    ['dine_in', 'Dine-In'],
                    ['scheduled', 'Scheduled'],
                  ] as const
                ).map(([type, label]) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setOrderType(type)}
                    className={`py-2.5 px-3 text-xs font-semibold rounded-md border transition-colors ${
                      orderType === type
                        ? 'border-[var(--fc-accent)] bg-[var(--fc-surface)]'
                        : 'fc-border fc-muted hover:text-[var(--fc-ink)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {orderType === 'delivery' && (
                <div className="space-y-4">
                  <label className="block text-sm font-medium">
                    Delivery Zone
                    <select
                      value={deliveryZoneId}
                      onChange={(e) => setDeliveryZoneId(e.target.value)}
                      className="fc-input mt-1"
                    >
                      {DELIVERY_ZONES.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.name} — {formatCurrency(z.fee, settings.currency)} (min {formatCurrency(z.minOrder, settings.currency)}, {z.etaMinutes})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-medium">
                    Delivery Address &amp; Landmark
                    <input
                      required
                      type="text"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Apartment/building, street, gate instructions"
                      className="fc-input mt-1"
                    />
                  </label>
                </div>
              )}

              {orderType === 'dine_in' && (
                <label className="block text-sm font-medium">
                  Table Number
                  <input
                    required
                    type="text"
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    placeholder="e.g. T4"
                    className="fc-input mt-1"
                  />
                </label>
              )}

              {orderType === 'scheduled' && (
                <label className="block text-sm font-medium">
                  Preferred Pickup Date &amp; Time
                  <input
                    required
                    type="datetime-local"
                    value={scheduledFor}
                    onChange={(e) => setScheduledFor(e.target.value)}
                    className="fc-input mt-1"
                  />
                </label>
              )}
            </div>

            <div className="fc-card p-6 space-y-4">
              <h2 className="text-lg font-semibold">2. Customer Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-sm font-medium">
                  Full Name
                  <input required type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="fc-input mt-1" />
                </label>
                <label className="block text-sm font-medium">
                  Phone Number (Kenya / Intl)
                  <input required type="tel" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="+254 7..." className="fc-input mt-1" />
                </label>
              </div>
              <label className="block text-sm font-medium">
                Email Address
                <input type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} className="fc-input mt-1" />
              </label>
              <label className="block text-sm font-medium">
                Kitchen / Delivery Instructions
                <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="fc-input mt-1" />
              </label>
              <label className="block text-sm font-medium">
                Allergy Notice
                <input type="text" value={allergyNote} onChange={(e) => setAllergyNote(e.target.value)} placeholder="State any allergies clearly for kitchen review" className="fc-input mt-1" />
              </label>
            </div>

            <div className="fc-card p-6">
              <h2 className="text-lg font-semibold mb-2">3. Payment Method</h2>
              <p className="text-xs fc-muted mb-4">
                Live digital gateways remain disabled until verified merchant credentials are configured. FoodCore never stores card numbers or M-PESA PINs.
              </p>
              <div className="space-y-2.5">
                {(['cash_on_delivery', 'pay_at_restaurant', 'mpesa_stk', 'mpesa_till', 'pesapal', 'flutterwave', 'card'] as PaymentMethod[]).map((method) => {
                  const meta = PAYMENT_METHOD_META[method];
                  const isDisabled = meta.liveRequiresConfig && !providers[method]?.enabled;
                  return (
                    <label
                      key={method}
                      className={`flex items-start gap-3 p-3.5 rounded-md border text-sm ${
                        isDisabled
                          ? 'fc-border opacity-60 cursor-not-allowed'
                          : paymentMethod === method
                            ? 'border-[var(--fc-accent)] bg-[var(--fc-surface)] cursor-pointer'
                            : 'fc-border cursor-pointer hover:bg-[var(--fc-surface-alt)]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        disabled={isDisabled}
                        checked={paymentMethod === method}
                        onChange={() => setPaymentMethod(method)}
                        className="mt-1"
                      />
                      <div>
                        <p className="font-semibold">{meta.label} {isDisabled && <span className="text-xs font-normal fc-muted">(Disabled — setup required)</span>}</p>
                        <p className="text-xs fc-muted mt-0.5">{meta.description}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Server-Verified Total Summary */}
          <div className="lg:col-span-5 fc-card p-6 lg:sticky lg:top-24">
            <h2 className="text-lg font-semibold mb-4">Server-Verified Summary</h2>
            <div className="flex gap-2 mb-5">
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="Promo code (e.g. HARVEST10)"
                aria-label="Promo code"
                className="fc-input text-sm"
              />
            </div>

            {calcLoading ? (
              <p className="text-sm fc-muted py-4">Validating prices on server...</p>
            ) : calcResult ? (
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="fc-muted">Subtotal</span>
                  <span className="tabular-nums">{formatCurrency(calcResult.subtotal, settings.currency)}</span>
                </div>
                {calcResult.discount > 0 && (
                  <div className="flex justify-between text-[var(--fc-secondary)]">
                    <span>Discount ({calcResult.appliedPromoCode})</span>
                    <span className="tabular-nums">-{formatCurrency(calcResult.discount, settings.currency)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="fc-muted">VAT ({Math.round(settings.taxRate * 100)}%)</span>
                  <span className="tabular-nums">{formatCurrency(calcResult.tax, settings.currency)}</span>
                </div>
                {calcResult.serviceCharge > 0 && (
                  <div className="flex justify-between">
                    <span className="fc-muted">Service Charge ({Math.round(settings.serviceChargeRate * 100)}%)</span>
                    <span className="tabular-nums">{formatCurrency(calcResult.serviceCharge, settings.currency)}</span>
                  </div>
                )}
                {calcResult.deliveryFee > 0 && (
                  <div className="flex justify-between">
                    <span className="fc-muted">Delivery Fee</span>
                    <span className="tabular-nums">{formatCurrency(calcResult.deliveryFee, settings.currency)}</span>
                  </div>
                )}
                <div className="pt-3 mt-2 border-t fc-border flex justify-between items-baseline text-base font-semibold">
                  <span>Total Due</span>
                  <span className="tabular-nums">{formatCurrency(calcResult.total, settings.currency)}</span>
                </div>

                {!calcResult.valid && (
                  <div className="mt-4 p-3 rounded-md bg-red-50 border border-red-200 text-red-800 text-xs space-y-1">
                    {calcResult.errors.map((err) => (
                      <p key={err} className="flex items-start gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        {err}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            {errorMsg && (
              <p role="alert" className="mt-4 p-3 rounded-md bg-red-50 border border-red-200 text-red-800 text-xs">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || calcLoading || !calcResult?.valid}
              className="fc-btn-primary w-full mt-6 py-3.5 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Submitting Order...' : 'Confirm Order (Pending Payment)'}
            </button>
          </div>
        </form>
      </section>
    </>
  );
}

export function OrderConfirmationPage() {
  const { settings } = useFoodCore();
  const location = useLocation();
  const state = location.state as { order?: Partial<OrderRecord> & { savedToAccount?: boolean; message?: string } } | null;
  const order = state?.order;

  if (!order) {
    return (
      <section className="max-w-3xl mx-auto px-5 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold mb-3">Order Confirmation</h1>
        <p className="fc-muted mb-6">No recent order found in this session. You can track saved orders below.</p>
        <Link to="/track-order" className="fc-btn-primary px-6 py-3 text-sm font-semibold">Track an Order</Link>
      </section>
    );
  }

  return (
    <>
      <SEOHead title={`Order ${order.orderNumber} Confirmed | ${settings.restaurantName}`} description="Order confirmation receipt summary." canonicalPath="/order-confirmation" />
      <section className="max-w-2xl mx-auto px-5 sm:px-8 py-14">
        <div className="fc-card p-8">
          <div className="flex items-start gap-3 mb-6">
            <CheckCircle2 className="w-7 h-7 text-[var(--fc-secondary)] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xs fc-muted">Order Received · Payment Status: Pending Payment</p>
              <h1 className="font-display text-3xl font-semibold">Order {order.orderNumber}</h1>
            </div>
          </div>

          <p className="text-sm fc-muted mb-6">{order.message}</p>

          <div className="border-y fc-border py-4 space-y-2 text-sm mb-6">
            {order.items?.map((item, idx) => (
              <div key={`${item.menuItemId}-${idx}`} className="flex justify-between gap-4">
                <span>{item.quantity}x {item.name}</span>
                <span className="tabular-nums">{formatCurrency(item.unitPrice * item.quantity, settings.currency)}</span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 text-sm mb-8">
            <div className="flex justify-between"><span className="fc-muted">Subtotal</span><span className="tabular-nums">{formatCurrency(order.subtotal ?? 0, settings.currency)}</span></div>
            {(order.discount ?? 0) > 0 && <div className="flex justify-between"><span className="fc-muted">Discount</span><span className="tabular-nums">-{formatCurrency(order.discount ?? 0, settings.currency)}</span></div>}
            <div className="flex justify-between"><span className="fc-muted">VAT</span><span className="tabular-nums">{formatCurrency(order.tax ?? 0, settings.currency)}</span></div>
            {(order.deliveryFee ?? 0) > 0 && <div className="flex justify-between"><span className="fc-muted">Delivery Fee</span><span className="tabular-nums">{formatCurrency(order.deliveryFee ?? 0, settings.currency)}</span></div>}
            <div className="flex justify-between font-semibold text-base pt-2 border-t fc-border"><span>Total</span><span className="tabular-nums">{formatCurrency(order.total ?? 0, settings.currency)}</span></div>
          </div>

          <div className="no-print flex flex-wrap gap-3">
            <button type="button" onClick={() => window.print()} className="fc-btn-secondary px-4 py-2.5 text-sm font-medium inline-flex items-center gap-2">
              <Printer className="w-4 h-4" aria-hidden="true" />
              Print Receipt Summary
            </button>
            <Link to="/track-order" className="fc-btn-primary px-5 py-2.5 text-sm font-medium">
              Track Order
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

export function TrackOrderPage() {
  const { settings, user, signIn } = useFoodCore();
  const [reference, setReference] = useState('');
  const [found, setFound] = useState<OrderRecord | null>(null);
  const [searched, setSearched] = useState(false);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !reference.trim()) return;
    setSearched(true);
    try {
      const q = query(
        collection(db, 'orders'),
        where('userId', '==', user.uid),
        where('orderNumber', '==', reference.trim().toUpperCase()),
        limit(1),
      );
      const snap = await getDocs(q);
      if (snap.empty) {
        setFound(null);
      } else {
        const d = snap.docs[0];
        setFound({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'orders');
    }
  };

  return (
    <>
      <SEOHead title={`Track Order | ${settings.restaurantName}`} description="Check verified kitchen and delivery status updates for your order." canonicalPath="/track-order" />
      <section className="max-w-3xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <h1 className="font-display text-4xl font-semibold mb-3">Track Your Order</h1>
        <p className="fc-muted text-sm mb-8">
          Order statuses update only after verified kitchen or delivery staff action. Live rider GPS coordinates are not shown unless a real tracking integration is configured.
        </p>

        {!user ? (
          <div className="fc-card p-8 text-center">
            <p className="text-sm fc-muted mb-5">Sign in with Google to view your private order records securely.</p>
            <button type="button" onClick={signIn} className="fc-btn-primary px-6 py-3 text-sm font-semibold">Sign In with Google</button>
          </div>
        ) : (
          <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3 mb-8">
            <input
              type="text"
              required
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Enter order number (e.g. HK-261231-XXXXXX)"
              aria-label="Order reference number"
              className="fc-input flex-1"
            />
            <button type="submit" className="fc-btn-primary px-6 py-2.5 text-sm font-semibold shrink-0">
              Check Status
            </button>
          </form>
        )}

        {searched && !found && (
          <div className="fc-surface border fc-border rounded-md p-6 text-sm fc-muted">
            No matching order was found under your signed-in account.
          </div>
        )}

        {found && (
          <div className="fc-card p-6 space-y-3">
            <p className="text-xs fc-muted">Order Reference · Status</p>
            <h2 className="text-2xl font-semibold">{found.orderNumber}</h2>
            <p className="text-sm">
              Current Stage: <strong className="capitalize">{found.status.replace(/_/g, ' ')}</strong>
              {' · '}Payment: <strong className="capitalize">{found.paymentStatus.replace(/_/g, ' ')}</strong>
            </p>
            <p className="text-sm fc-muted">Total: {formatCurrency(found.total, settings.currency)}</p>
          </div>
        )}
      </section>
    </>
  );
}
