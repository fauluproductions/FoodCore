import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useFoodCore } from '../context/FoodCoreContext';
import { BLOG_POSTS, BRANCH_LOCATIONS, CAREERS, DELIVERY_ZONES, EVENTS, FAQS, IMAGES } from '../data/seed';
import { formatCurrency } from '../lib/commerce';
import { SafeImage } from '../components/SafeImage';
import { SEOHead } from '../components/SEOHead';

export function GalleryPage() {
  const { settings } = useFoodCore();
  const photos = [
    { src: IMAGES.heroGrill, caption: 'Wood-fired dining table spread' },
    { src: IMAGES.nyamaChoma, caption: 'Charred Nyama Choma beef ribs' },
    { src: IMAGES.coastalFish, caption: 'Coastal coconut red snapper & pilau' },
    { src: IMAGES.harvestSalad, caption: 'Roasted butternut & halloumi harvest bowl' },
    { src: IMAGES.artisanBakery, caption: 'Morning sourdough & cardamom buns' },
    { src: IMAGES.chefFlame, caption: 'Open-fire plating in the kitchen' },
  ];
  return (
    <>
      <SEOHead title={`Gallery | ${settings.restaurantName}`} description="Editorial food and kitchen photography from Harvest Kitchen & Grill." canonicalPath="/gallery" />
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <p className="text-xs fc-muted mb-2">Editorial Photography</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight mb-10">Kitchen &amp; Table Gallery</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {photos.map((p) => (
            <figure key={p.caption} className="fc-card overflow-hidden">
              <div className="aspect-[4/3]">
                <SafeImage src={p.src} alt={p.caption} className="w-full h-full object-cover" />
              </div>
              <figcaption className="p-4 text-sm fc-muted">{p.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}

export function EventsPage() {
  const { settings } = useFoodCore();
  return (
    <>
      <SEOHead title={`Events | ${settings.restaurantName}`} description="Upcoming demonstration tastings and community dinners." canonicalPath="/events" />
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <p className="text-xs fc-muted mb-2">Upcoming Gatherings</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight mb-10">Events &amp; Tasting Tables</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          {EVENTS.map((ev) => (
            <article key={ev.slug} className="fc-card overflow-hidden flex flex-col">
              <div className="aspect-[16/10]">
                <SafeImage src={ev.image} alt={ev.title} className="w-full h-full object-cover" />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <p className="text-xs fc-muted mb-2">{ev.date} · {ev.time} · {ev.location}</p>
                <h2 className="text-2xl font-semibold mb-2">{ev.title}</h2>
                <p className="text-sm fc-muted mb-4 flex-1">{ev.summary}</p>
                <Link to={`/events/${ev.slug}`} className="text-sm font-semibold text-[var(--fc-accent)] hover:underline">
                  View event details
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

export function EventDetailPage() {
  const { slug } = useParams();
  const { settings } = useFoodCore();
  const ev = EVENTS.find((e) => e.slug === slug);
  if (!ev) {
    return (
      <section className="max-w-3xl mx-auto px-5 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold mb-4">Event not found</h1>
        <Link to="/events" className="fc-btn-primary px-5 py-2.5 text-sm">All Events</Link>
      </section>
    );
  }
  return (
    <>
      <SEOHead title={`${ev.title} | ${settings.restaurantName}`} description={ev.summary} canonicalPath={`/events/${ev.slug}`} />
      <section className="max-w-4xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <p className="text-xs fc-muted mb-2">{ev.date} · {ev.time} · {ev.location}</p>
        <h1 className="font-display text-4xl font-semibold mb-6">{ev.title}</h1>
        <div className="aspect-[16/9] rounded-[var(--fc-radius)] overflow-hidden mb-8">
          <SafeImage src={ev.image} alt={ev.title} className="w-full h-full object-cover" />
        </div>
        <p className="text-base leading-relaxed mb-4">{ev.details}</p>
        <p className="text-sm fc-muted mb-8">{ev.priceInfo}</p>
        <Link to="/reservations" className="fc-btn-primary px-6 py-3 text-sm font-semibold">
          Request Seating
        </Link>
      </section>
    </>
  );
}

export function BlogPage() {
  const { settings } = useFoodCore();
  return (
    <>
      <SEOHead title={`Journal & Blog | ${settings.restaurantName}`} description="Kitchen notes, wood-fire techniques, and hospitality guides." canonicalPath="/blog" />
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <p className="text-xs fc-muted mb-2">Editorial Journal</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight mb-10">Stories from the Kitchen</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          {BLOG_POSTS.map((post) => (
            <article key={post.slug} className="fc-card overflow-hidden flex flex-col">
              <div className="aspect-[16/10]">
                <SafeImage src={post.image} alt={post.title} className="w-full h-full object-cover" />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <p className="text-xs fc-muted mb-2">{post.category} · {post.publishedAt} · {post.readTime}</p>
                <h2 className="text-2xl font-semibold mb-2">{post.title}</h2>
                <p className="text-sm fc-muted mb-5 flex-1">{post.excerpt}</p>
                <Link to={`/blog/${post.slug}`} className="text-sm font-semibold text-[var(--fc-accent)] hover:underline">
                  Read article
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

export function BlogDetailPage() {
  const { slug } = useParams();
  const { settings } = useFoodCore();
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) {
    return (
      <section className="max-w-3xl mx-auto px-5 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold mb-4">Article not found</h1>
        <Link to="/blog" className="fc-btn-primary px-5 py-2.5 text-sm">All Articles</Link>
      </section>
    );
  }
  return (
    <>
      <SEOHead title={`${post.title} | ${settings.restaurantName}`} description={post.excerpt} canonicalPath={`/blog/${post.slug}`} />
      <article className="max-w-3xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <p className="text-xs fc-muted mb-2">{post.category} · {post.publishedAt} · {post.author}</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight mb-6">{post.title}</h1>
        <div className="aspect-[16/9] rounded-[var(--fc-radius)] overflow-hidden mb-8">
          <SafeImage src={post.image} alt={post.title} className="w-full h-full object-cover" />
        </div>
        <div className="space-y-5 text-base leading-relaxed">
          {post.content.map((para) => (
            <p key={para}>{para}</p>
          ))}
        </div>
      </article>
    </>
  );
}

export function TestimonialsPage() {
  const { settings } = useFoodCore();
  return (
    <>
      <SEOHead title={`Guest Feedback | ${settings.restaurantName}`} description="Verified guest feedback section placeholder on FoodCore." canonicalPath="/testimonials" />
      <section className="max-w-4xl mx-auto px-5 sm:px-8 py-14">
        <p className="text-xs fc-muted mb-2">Integrity Notice</p>
        <h1 className="font-display text-4xl font-semibold mb-4">Guest Testimonials</h1>
        <div className="fc-surface border fc-border rounded-[var(--fc-radius)] p-8">
          <p className="text-base leading-relaxed mb-3">
            No fabricated customer reviews are published in this FoodCore demonstration site.
          </p>
          <p className="text-sm fc-muted leading-relaxed">
            When deployed for a live restaurant, verified guest reviews (with diner consent, visit date, and optional branch tag) appear here directly from your database or Google Business Profile integration.
          </p>
        </div>
      </section>
    </>
  );
}

export function FaqPage() {
  const { settings } = useFoodCore();
  return (
    <>
      <SEOHead title={`FAQ | ${settings.restaurantName}`} description="Frequently asked questions about ordering, allergens, payments, reservations, and catering." canonicalPath="/faq" />
      <section className="max-w-4xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <h1 className="font-display text-4xl font-semibold mb-10">Frequently Asked Questions</h1>
        <div className="divide-y fc-border border-y fc-border">
          {FAQS.map((f) => (
            <div key={f.question} className="py-6">
              <p className="text-xs fc-muted mb-1">{f.category}</p>
              <h2 className="text-lg font-semibold mb-2">{f.question}</h2>
              <p className="text-sm fc-muted leading-relaxed">{f.answer}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

export function CareersPage() {
  const { settings } = useFoodCore();
  return (
    <>
      <SEOHead title={`Careers | ${settings.restaurantName}`} description="Demonstration hospitality roles at Harvest Kitchen & Grill." canonicalPath="/careers" />
      <section className="max-w-4xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <p className="text-xs fc-muted mb-2">Demonstration Listings</p>
        <h1 className="font-display text-4xl font-semibold mb-8">Join the Team</h1>
        <div className="space-y-4">
          {CAREERS.map((job) => (
            <div key={job.id} className="fc-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs fc-muted mb-1">{job.department} · {job.location} · {job.type}</p>
                <h2 className="text-lg font-semibold mb-1">{job.title}</h2>
                <p className="text-sm fc-muted">{job.summary}</p>
              </div>
              <Link to="/contact" className="fc-btn-secondary px-4 py-2 text-sm font-medium shrink-0 whitespace-nowrap">
                Enquire
              </Link>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

export function ContactPage() {
  const { settings, showToast } = useFoodCore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;
    setSubmitted(true);
    showToast('Message recorded for demonstration review.');
  };

  return (
    <>
      <SEOHead title={`Contact | ${settings.restaurantName}`} description="Contact Harvest Kitchen & Grill for enquiries, feedback, and directions." canonicalPath="/contact" />
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div>
          <p className="text-xs fc-muted mb-2">Get in Touch</p>
          <h1 className="font-display text-4xl font-semibold mb-4">Contact Us</h1>
          <p className="fc-muted text-base mb-8">
            Reach out for reservations, private dining, catering proposals, or allergen questions.
          </p>
          <div className="space-y-4 text-sm">
            <p className="flex items-center gap-3"><Phone className="w-4 h-4 text-[var(--fc-accent)]" aria-hidden="true" /> {settings.phone}</p>
            <p className="flex items-center gap-3"><Mail className="w-4 h-4 text-[var(--fc-accent)]" aria-hidden="true" /> {settings.email}</p>
            <p className="flex items-center gap-3"><MapPin className="w-4 h-4 text-[var(--fc-accent)]" aria-hidden="true" /> {BRANCH_LOCATIONS[0].address}</p>
          </div>
          <a
            href={`https://wa.me/${settings.whatsapp.replace(/[^\d]/g, '')}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex mt-6 fc-btn-secondary px-5 py-2.5 text-sm font-medium"
          >
            Chat on WhatsApp
          </a>
        </div>

        <div className="fc-card p-6 sm:p-8">
          {submitted ? (
            <div className="py-8">
              <h2 className="text-2xl font-semibold mb-2">Thank you, {name}</h2>
              <p className="fc-muted text-sm mb-5">Your enquiry has been received in this demo storefront.</p>
              <button type="button" onClick={() => { setSubmitted(false); setName(''); setEmail(''); setMessage(''); }} className="fc-btn-secondary px-4 py-2 text-sm">
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-xl font-semibold mb-2">Send a Message</h2>
              <label className="block text-sm font-medium">
                Full Name
                <input required type="text" value={name} onChange={(e) => setName(e.target.value)} className="fc-input mt-1" />
              </label>
              <label className="block text-sm font-medium">
                Email Address
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="fc-input mt-1" />
              </label>
              <label className="block text-sm font-medium">
                Message
                <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="fc-input mt-1" />
              </label>
              <button type="submit" className="fc-btn-primary w-full py-3 text-sm font-semibold">
                Send Message
              </button>
            </form>
          )}
        </div>
      </section>
    </>
  );
}

export function LocationsPage() {
  const { settings } = useFoodCore();
  return (
    <>
      <SEOHead title={`Locations & Delivery Zones | ${settings.restaurantName}`} description="Branch hours, pickup locations, and Nairobi delivery zone rates." canonicalPath="/locations" />
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <h1 className="font-display text-4xl font-semibold mb-8">Branches &amp; Delivery Zones</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {BRANCH_LOCATIONS.map((b) => (
            <div key={b.id} className="fc-card p-6">
              <p className="text-xs fc-muted mb-1">{b.town} · Seats {b.seatingCapacity}</p>
              <h2 className="text-xl font-semibold mb-2">{b.name}</h2>
              <p className="text-sm fc-muted mb-2">{b.address}</p>
              <p className="text-sm mb-1">{b.hoursWeekday}</p>
              <p className="text-sm mb-3">{b.hoursWeekend}</p>
              <p className="text-xs fc-muted">Tel: {b.phone} · Pickup {b.pickupAvailable ? 'Available' : 'Unavailable'} · Delivery {b.deliveryAvailable ? 'Available' : 'Unavailable'}</p>
            </div>
          ))}
        </div>

        <h2 className="font-display text-2xl font-semibold mb-4">Configured Kenyan Delivery Zones</h2>
        <div className="overflow-x-auto fc-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b fc-border text-left">
                <th className="py-3 px-4 font-semibold">Zone / Neighbourhood</th>
                <th className="py-3 px-4 font-semibold">Town</th>
                <th className="py-3 px-4 font-semibold text-right">Fee</th>
                <th className="py-3 px-4 font-semibold text-right">Min Order</th>
                <th className="py-3 px-4 font-semibold text-right">Est. Time</th>
              </tr>
            </thead>
            <tbody className="divide-y fc-border">
              {DELIVERY_ZONES.map((z) => (
                <tr key={z.id}>
                  <td className="py-3 px-4 font-medium">{z.name}</td>
                  <td className="py-3 px-4 fc-muted">{z.town}</td>
                  <td className="py-3 px-4 text-right tabular-nums">{formatCurrency(z.fee, settings.currency)}</td>
                  <td className="py-3 px-4 text-right tabular-nums">{formatCurrency(z.minOrder, settings.currency)}</td>
                  <td className="py-3 px-4 text-right fc-muted">{z.etaMinutes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

const POLICY_COPY: Record<string, { title: string; body: string[] }> = {
  'delivery-policy': {
    title: 'Delivery Policy',
    body: [
      'Deliveries operate only within configured Kenyan delivery zones and require meeting each zone minimum subtotal before checkout.',
      'Estimated delivery windows are indicative and depend on kitchen load and traffic. FoodCore does not display fabricated live rider GPS locations.',
      'Cash on Delivery orders remain marked Pending Payment until verified upon handoff.',
    ],
  },
  'cancellation-policy': {
    title: 'Cancellation Policy',
    body: [
      'Customers may cancel online orders only while they remain in New or Accepted status. Once kitchen preparation begins, please contact the restaurant branch directly.',
      'Table reservations may be cancelled or rescheduled prior to seating. Cancelled seats immediately return to slot capacity.',
    ],
  },
  'refund-policy': {
    title: 'Refund Policy',
    body: [
      'Verified refunds are processed solely by authorised finance staff and recorded inside the order ledger and financial summary.',
      'Live digital refunds require configured merchant gateway integrations (M-PESA, Pesapal, Flutterwave, or card processor).',
    ],
  },
  'privacy-policy': {
    title: 'Privacy Policy',
    body: [
      'Personal information (name, email, phone number, delivery address) is isolated to the owning customer account and authorised staff via strict database access rules.',
      'FoodCore never stores card numbers, banking passwords, or M-PESA PINs.',
    ],
  },
  terms: {
    title: 'Terms of Service',
    body: [
      'This deployment showcases fictional demonstration data for Harvest Kitchen & Grill using the FoodCore platform developed by Olivier De Pro Digital Marketing Agency.',
      'Menu prices, taxes, service charges, and promo eligibility are validated server-side prior to order confirmation. Catering enquiries do not constitute binding quotes until formally approved.',
    ],
  },
};

export function PolicyPage({ policyKey }: { policyKey: keyof typeof POLICY_COPY }) {
  const { settings } = useFoodCore();
  const docInfo = POLICY_COPY[policyKey];
  return (
    <>
      <SEOHead title={`${docInfo.title} | ${settings.restaurantName}`} description={docInfo.body[0]} canonicalPath={`/${policyKey}`} />
      <section className="max-w-3xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <p className="text-xs fc-muted mb-2">Policy &amp; Legal · FoodCore Template</p>
        <h1 className="font-display text-4xl font-semibold mb-8">{docInfo.title}</h1>
        <div className="space-y-4 text-base leading-relaxed fc-muted">
          {docInfo.body.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </section>
    </>
  );
}
