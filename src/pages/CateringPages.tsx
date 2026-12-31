import { useState } from 'react';
import { Link } from 'react-router-dom';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useFoodCore } from '../context/FoodCoreContext';
import { IMAGES } from '../data/seed';
import { generateReference } from '../lib/commerce';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { SafeImage } from '../components/SafeImage';
import { SEOHead } from '../components/SEOHead';

function CateringNav({ current }: { current: string }) {
  const links = [
    ['Overview', '/catering'],
    ['Weddings', '/catering/weddings'],
    ['Corporate', '/catering/corporate-events'],
    ['Private Events', '/catering/private-events'],
    ['Request Quote', '/catering/request-quote'],
  ];
  return (
    <div className="flex flex-wrap gap-2 border-b fc-border pb-4 mb-10">
      {links.map(([label, to]) => (
        <Link
          key={to}
          to={to}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            current === to ? 'bg-[var(--fc-ink)] text-[var(--fc-bg)]' : 'fc-muted hover:bg-[var(--fc-surface-alt)]'
          }`}
        >
          {label}
        </Link>
      ))}
    </div>
  );
}

export function CateringOverviewPage({
  variant = 'overview',
}: {
  variant?: 'overview' | 'weddings' | 'corporate' | 'private';
}) {
  const { settings } = useFoodCore();
  const content = {
    overview: {
      title: 'Catering & Event Hospitality',
      path: '/catering',
      img: IMAGES.heroGrill,
      desc: 'Live wood-fire stations, curated sharing platters, and dedicated service teams for weddings, corporate conferences, and private celebrations.',
    },
    weddings: {
      title: 'Wedding Catering',
      path: '/catering/weddings',
      img: IMAGES.heroGrill,
      desc: 'Multi-course plated dinners, coastal buffets, and artisan bakery dessert tables designed around your venue and guest dietary requirements.',
    },
    corporate: {
      title: 'Corporate Events & Luncheons',
      path: '/catering/corporate-events',
      img: IMAGES.harvestSalad,
      desc: 'Punctual breakfast pastry boards, working lunch bowls, and executive dinners with transparent manual quotation approval.',
    },
    private: {
      title: 'Private Events & Family Celebrations',
      path: '/catering/private-events',
      img: IMAGES.nyamaChoma,
      desc: 'Bring Harvest Kitchen & Grill’s ember-roasted nyama choma and kachumbari stations directly to your home or garden venue.',
    },
  }[variant];

  return (
    <>
      <SEOHead title={`${content.title} | ${settings.restaurantName}`} description={content.desc} canonicalPath={content.path} />
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <p className="text-xs fc-muted mb-2">Bespoke Proposals · No Unapproved Auto-Quotes</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight mb-6">{content.title}</h1>
        <CateringNav current={content.path} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-stretch">
          <div className="rounded-[var(--fc-radius)] overflow-hidden min-h-[280px]">
            <SafeImage src={content.img} alt={content.title} className="w-full h-full object-cover" />
          </div>
          <div className="flex flex-col justify-center space-y-4">
            <p className="text-base leading-relaxed">{content.desc}</p>
            <p className="text-sm fc-muted leading-relaxed">
              Binding pricing quotations are prepared and approved manually by restaurant management after confirming guest count, menu scope, travel distance, and equipment requirements.
            </p>
            <div className="pt-2">
              <Link to="/catering/request-quote" className="fc-btn-primary px-6 py-3 text-sm font-semibold inline-block">
                Request a Tailored Quote
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function CateringRequestQuotePage() {
  const { settings, user, signIn, showToast } = useFoodCore();
  const [eventType, setEventType] = useState('Corporate Event');
  const [eventDate, setEventDate] = useState('2027-03-15');
  const [guests, setGuests] = useState(50);
  const [location, setLocation] = useState('');
  const [budgetRange, setBudgetRange] = useState('KES 100,000 – 250,000');
  const [dietaryNotes, setDietaryNotes] = useState('');
  const [equipmentNeeds, setEquipmentNeeds] = useState('');
  const [contactName, setContactName] = useState(user?.displayName ?? '');
  const [contactEmail, setContactEmail] = useState(user?.email ?? '');
  const [contactPhone, setContactPhone] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const reference = generateReference('CAT');
      if (user && user.emailVerified) {
        try {
          await addDoc(collection(db, 'cateringEnquiries'), {
            reference,
            userId: user.uid,
            eventType,
            eventDate,
            guests: Number(guests),
            location: location.trim().slice(0, 240),
            budgetRange,
            dietaryNotes: dietaryNotes.trim().slice(0, 500),
            equipmentNeeds: equipmentNeeds.trim().slice(0, 400),
            contactName: contactName.trim().slice(0, 120),
            contactEmail: contactEmail.trim().slice(0, 200),
            contactPhone: contactPhone.trim().slice(0, 40),
            status: 'new',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'cateringEnquiries');
        }
      }
      setSubmittedRef(reference);
      showToast(`Catering enquiry ${reference} submitted for manual review.`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SEOHead title={`Request Catering Quote | ${settings.restaurantName}`} description="Submit your event requirements for a manually reviewed catering proposal." canonicalPath="/catering/request-quote" />
      <section className="max-w-4xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <p className="text-xs fc-muted mb-2">Manual Quotation Review</p>
        <h1 className="font-display text-4xl font-semibold mb-6">Request a Catering Quote</h1>
        <CateringNav current="/catering/request-quote" />

        {!user && (
          <div className="mb-6 p-4 rounded-md fc-surface border fc-border flex items-center justify-between gap-3 text-xs">
            <span>Sign in with Google to persist your catering enquiry for staff tracking.</span>
            <button type="button" onClick={signIn} className="fc-btn-secondary px-3 py-1.5 font-medium shrink-0">Sign In</button>
          </div>
        )}

        {submittedRef ? (
          <div className="fc-card p-8 space-y-3">
            <p className="text-xs text-[var(--fc-secondary)] font-semibold">Enquiry Logged · Pending Manual Quotation</p>
            <h2 className="font-display text-3xl font-semibold">{submittedRef}</h2>
            <p className="text-sm fc-muted">
              No binding price quote is issued automatically. Our catering team reviews guest count ({guests}), dietary notes, and equipment requirements before sending an authorised proposal.
            </p>
            <button type="button" onClick={() => window.print()} className="fc-btn-secondary px-4 py-2 text-sm font-medium">
              Print Enquiry Summary
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="fc-card p-6 sm:p-8 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block text-sm font-medium">
                Event Type
                <select value={eventType} onChange={(e) => setEventType(e.target.value)} className="fc-input mt-1">
                  <option>Wedding</option>
                  <option>Corporate Event</option>
                  <option>Private Celebration</option>
                  <option>Conference / Workshop</option>
                </select>
              </label>
              <label className="block text-sm font-medium">
                Event Date
                <input required type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="fc-input mt-1" />
              </label>
              <label className="block text-sm font-medium">
                Estimated Guests
                <input required type="number" min={5} max={5000} value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="fc-input mt-1" />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-sm font-medium">
                Event Venue / Location
                <input required type="text" value={location} onChange={(e) => setLocation(e.target.value)} className="fc-input mt-1" />
              </label>
              <label className="block text-sm font-medium">
                Estimated Budget Range
                <input type="text" value={budgetRange} onChange={(e) => setBudgetRange(e.target.value)} className="fc-input mt-1" />
              </label>
            </div>
            <label className="block text-sm font-medium">
              Dietary &amp; Allergy Requirements
              <textarea rows={2} value={dietaryNotes} onChange={(e) => setDietaryNotes(e.target.value)} className="fc-input mt-1" />
            </label>
            <label className="block text-sm font-medium">
              Equipment / Staffing Needs
              <textarea rows={2} value={equipmentNeeds} onChange={(e) => setEquipmentNeeds(e.target.value)} placeholder="Chafing dishes, grill setup, servers, glassware..." className="fc-input mt-1" />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block text-sm font-medium">
                Contact Name
                <input required type="text" value={contactName} onChange={(e) => setContactName(e.target.value)} className="fc-input mt-1" />
              </label>
              <label className="block text-sm font-medium">
                Phone
                <input required type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} className="fc-input mt-1" />
              </label>
              <label className="block text-sm font-medium">
                Email
                <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="fc-input mt-1" />
              </label>
            </div>
            <button type="submit" disabled={submitting} className="fc-btn-primary w-full py-3.5 text-sm font-semibold">
              {submitting ? 'Submitting Enquiry...' : 'Submit Catering Enquiry'}
            </button>
          </form>
        )}
      </section>
    </>
  );
}
