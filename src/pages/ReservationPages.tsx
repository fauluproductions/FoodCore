import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { addDoc, collection, doc, getDocs, limit, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { useFoodCore } from '../context/FoodCoreContext';
import { BRANCH_LOCATIONS, IMAGES } from '../data/seed';
import { generateReference } from '../lib/commerce';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { SafeImage } from '../components/SafeImage';
import { SEOHead } from '../components/SEOHead';
import type { ReservationRecord } from '../types/foodcore';

export function ReservationsPage() {
  const { settings, user, signIn, showToast } = useFoodCore();
  const [guestName, setGuestName] = useState(user?.displayName ?? '');
  const [guestEmail, setGuestEmail] = useState(user?.email ?? '');
  const [guestPhone, setGuestPhone] = useState('');
  const [branchId, setBranchId] = useState(BRANCH_LOCATIONS[0].id);
  const [date, setDate] = useState('2027-01-15');
  const [time, setTime] = useState('19:00');
  const [guests, setGuests] = useState(4);
  const [tablePreference, setTablePreference] = useState('Main Dining');
  const [specialRequests, setSpecialRequests] = useState('');

  const [checking, setChecking] = useState(false);
  const [confirmation, setConfirmation] = useState<{ reference: string; remainingSeats: number; branchName: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setConfirmation(null);
    if (!guestName.trim() || guestPhone.trim().length < 5) {
      setErrorMsg('Please enter your name and phone number.');
      return;
    }

    setChecking(true);
    try {
      const checkRes = await fetch('/api/reservations/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, time, guests: Number(guests), branchId }),
      });
      const checkData = await checkRes.json();
      if (!checkRes.ok || !checkData.available) {
        setErrorMsg(checkData.reason || 'Selected time slot does not have enough capacity.');
        return;
      }

      const reference = generateReference('RES');
      if (user && user.emailVerified) {
        try {
          await addDoc(collection(db, 'reservations'), {
            reference,
            userId: user.uid,
            guestName: guestName.trim().slice(0, 120),
            guestEmail: guestEmail.trim().slice(0, 200),
            guestPhone: guestPhone.trim().slice(0, 40),
            date,
            time,
            guests: Number(guests),
            tablePreference,
            specialRequests: specialRequests.trim().slice(0, 400),
            status: 'confirmed',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'reservations');
        }
      }

      setConfirmation({ reference, remainingSeats: checkData.remainingSeats, branchName: checkData.branchName });
      showToast(`Reservation ${reference} confirmed.`);
    } catch {
      setErrorMsg('Unable to check table availability. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <>
      <SEOHead title={`Table Reservations | ${settings.restaurantName}`} description="Book a table with capacity-checked availability at Harvest Kitchen & Grill." canonicalPath="/reservations" />
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5">
          <p className="text-xs fc-muted mb-2">Table Capacity Verified</p>
          <h1 className="font-display text-4xl font-semibold tracking-tight mb-4">Reserve a Table</h1>
          <p className="fc-muted text-base leading-relaxed mb-6">
            Bookings are confirmed only after checking remaining seat capacity for your chosen branch, date, and seating time.
          </p>
          <div className="aspect-[4/3] rounded-[var(--fc-radius)] overflow-hidden mb-6">
            <SafeImage src={IMAGES.heroGrill} alt="Warm dining room atmosphere" className="w-full h-full object-cover" />
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <Link to="/reservations/manage" className="underline underline-offset-4 hover:text-[var(--fc-accent)]">
              Manage existing booking
            </Link>
            <Link to="/private-dining" className="underline underline-offset-4 hover:text-[var(--fc-accent)]">
              Private dining rooms
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7 fc-card p-6 sm:p-8">
          {!user && (
            <div className="mb-5 p-3.5 rounded-md fc-surface border fc-border flex items-center justify-between gap-3 text-xs">
              <span>Sign in with Google to save and reschedule your booking online.</span>
              <button type="button" onClick={signIn} className="fc-btn-secondary px-3 py-1.5 font-medium shrink-0">Sign In</button>
            </div>
          )}

          {confirmation ? (
            <div className="py-6 space-y-3">
              <p className="text-xs text-[var(--fc-secondary)] font-semibold">Availability Verified · Confirmed</p>
              <h2 className="font-display text-3xl font-semibold">{confirmation.reference}</h2>
              <p className="text-sm fc-muted">
                {guests} guest{guests === 1 ? '' : 's'} at {confirmation.branchName} on {date} at {time} ({tablePreference}).
              </p>
              <p className="text-xs fc-muted">Remaining slot capacity after this reservation: {confirmation.remainingSeats} seats.</p>
              <div className="pt-4 flex gap-3">
                <Link to="/reservations/manage" className="fc-btn-primary px-5 py-2.5 text-sm font-medium">Manage Bookings</Link>
                <button type="button" onClick={() => setConfirmation(null)} className="fc-btn-secondary px-5 py-2.5 text-sm font-medium">Book Another Table</button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-sm font-medium">
                  Branch Location
                  <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="fc-input mt-1">
                    {BRANCH_LOCATIONS.map((b) => (
                      <option key={b.id} value={b.id}>{b.name} (cap. {b.seatingCapacity})</option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm font-medium">
                  Guests
                  <input required type="number" min={1} max={60} value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="fc-input mt-1" />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-sm font-medium">
                  Date
                  <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} className="fc-input mt-1" />
                </label>
                <label className="block text-sm font-medium">
                  Time
                  <select value={time} onChange={(e) => setTime(e.target.value)} className="fc-input mt-1">
                    {['12:00', '13:00', '14:00', '17:30', '18:30', '19:00', '19:30', '20:00', '20:30'].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-sm font-medium">
                  Full Name
                  <input required type="text" value={guestName} onChange={(e) => setGuestName(e.target.value)} className="fc-input mt-1" />
                </label>
                <label className="block text-sm font-medium">
                  Phone Number
                  <input required type="tel" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} className="fc-input mt-1" />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-sm font-medium">
                  Email (Optional)
                  <input type="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} className="fc-input mt-1" />
                </label>
                <label className="block text-sm font-medium">
                  Table Preference
                  <select value={tablePreference} onChange={(e) => setTablePreference(e.target.value)} className="fc-input mt-1">
                    <option>Main Dining</option>
                    <option>Garden Terrace</option>
                    <option>Near Open Fire Grill</option>
                    <option>Quiet Corner Booth</option>
                  </select>
                </label>
              </div>

              <label className="block text-sm font-medium">
                Special Requests / Dietary Notes
                <textarea rows={2} value={specialRequests} onChange={(e) => setSpecialRequests(e.target.value)} className="fc-input mt-1" />
              </label>

              {errorMsg && <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 p-3 rounded-md">{errorMsg}</p>}

              <button type="submit" disabled={checking} className="fc-btn-primary w-full py-3.5 text-sm font-semibold disabled:opacity-50">
                {checking ? 'Checking Availability...' : 'Verify Availability & Reserve'}
              </button>
            </form>
          )}
        </div>
      </section>
    </>
  );
}

export function ManageReservationsPage() {
  const { settings, user, signIn, showToast } = useFoodCore();
  const [rows, setRows] = useState<ReservationRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const loadBookings = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const q = query(collection(db, 'reservations'), where('userId', '==', user.uid), limit(50));
      const snap = await getDocs(q);
      setRows(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReservationRecord, 'id'>) })));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'reservations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  const cancelBooking = async (res: ReservationRecord) => {
    try {
      await updateDoc(doc(db, 'reservations', res.id), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      showToast(`Reservation ${res.reference} cancelled.`);
      loadBookings();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reservations/${res.id}`);
    }
  };

  return (
    <>
      <SEOHead title={`Manage Reservations | ${settings.restaurantName}`} description="View, reschedule, or cancel your saved table reservations." canonicalPath="/reservations/manage" />
      <section className="max-w-4xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <h1 className="font-display text-4xl font-semibold mb-8">Manage Reservations</h1>
        {!user ? (
          <div className="fc-card p-8 text-center">
            <p className="text-sm fc-muted mb-5">Sign in with Google to access your reservations.</p>
            <button type="button" onClick={signIn} className="fc-btn-primary px-6 py-3 text-sm font-semibold">Sign In with Google</button>
          </div>
        ) : loading ? (
          <p className="fc-muted text-sm">Loading bookings...</p>
        ) : rows.length === 0 ? (
          <div className="fc-card p-10 text-center">
            <p className="fc-muted text-sm mb-5">You have no saved reservations yet.</p>
            <Link to="/reservations" className="fc-btn-primary px-5 py-2.5 text-sm font-medium">Book a Table</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {rows.map((r) => (
              <div key={r.id} className="fc-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs fc-muted">{r.reference} · <span className="capitalize font-medium text-[var(--fc-ink)]">{r.status}</span></p>
                  <h2 className="text-lg font-semibold mt-0.5">{r.date} at {r.time} · {r.guests} guests</h2>
                  <p className="text-xs fc-muted mt-1">{r.tablePreference || 'Main Dining'}</p>
                </div>
                {(r.status === 'pending' || r.status === 'confirmed') && (
                  <button type="button" onClick={() => cancelBooking(r)} className="fc-btn-secondary px-4 py-2 text-xs font-medium text-[#B91C1C]">
                    Cancel Booking
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

export function PrivateDiningPage() {
  const { settings } = useFoodCore();
  return (
    <>
      <SEOHead title={`Private Dining | ${settings.restaurantName}`} description="Host intimate celebrations and executive dinners in our private dining spaces." canonicalPath="/private-dining" />
      <section className="max-w-5xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <p className="text-xs fc-muted mb-2">Celebrations &amp; Boardroom Dinners</p>
        <h1 className="font-display text-4xl font-semibold mb-6">Private Dining</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch mb-10">
          <div className="rounded-[var(--fc-radius)] overflow-hidden min-h-[260px]">
            <SafeImage src={IMAGES.heroGrill} alt="Private dining wood-fired feast" className="w-full h-full object-cover" />
          </div>
          <div className="flex flex-col justify-center space-y-4">
            <h2 className="text-2xl font-semibold">The Acacia Room (Demo · Up to 24 Guests)</h2>
            <p className="text-sm fc-muted leading-relaxed">
              Ideal for family milestones, executive lunches, and curated tasting dinners featuring custom menus and dedicated hospitality staff.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/catering/request-quote" className="fc-btn-primary px-5 py-2.5 text-sm font-semibold">Request Custom Proposal</Link>
              <Link to="/reservations" className="fc-btn-secondary px-5 py-2.5 text-sm font-medium">Standard Booking</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
