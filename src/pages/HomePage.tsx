import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock, MapPin, ShoppingBag } from 'lucide-react';
import { useFoodCore } from '../context/FoodCoreContext';
import { BRANCH_LOCATIONS, IMAGES, MENU_CATEGORIES } from '../data/seed';
import { formatCurrency } from '../lib/commerce';
import { DishCard } from '../components/DishCard';
import { SafeImage } from '../components/SafeImage';
import { SEOHead } from '../components/SEOHead';
import type { DesignStyle } from '../types/foodcore';

const STYLE_OPTIONS: { id: DesignStyle; label: string; desc: string }[] = [
  { id: 'casual-grill', label: 'Casual Grill', desc: 'Warm editorial' },
  { id: 'fine-dining', label: 'Fine Dining', desc: 'Charcoal & gold' },
  { id: 'cafe-bakery', label: 'Café & Bakery', desc: 'Cream & olive' },
  { id: 'fast-food', label: 'Fast Delivery', desc: 'Bold & compact' },
];

export function HomePage() {
  const { settings, menuItems, setDesignStyle } = useFoodCore();
  const featured = menuItems.filter((i) => i.featured).slice(0, 6);
  const specialOffer = menuItems.find((i) => i.isSpecialOffer);
  const primaryBranch = BRANCH_LOCATIONS[0];

  return (
    <>
      <SEOHead
        title={`${settings.restaurantName} – Wood-Fired Dining & Online Ordering`}
        description={settings.seoDescription}
        canonicalPath="/"
      />

      {/* Cinematic Food Hero */}
      <section className="relative bg-[#181818] text-white overflow-hidden">
        <div className="absolute inset-0">
          <SafeImage
            src={IMAGES.heroGrill}
            alt="Harvest Kitchen & Grill wood-fired dining table"
            loading="eager"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/70 to-black/40 sm:from-black/85 sm:via-black/60 sm:to-black/30" />
        </div>

        <div className="relative max-w-7xl mx-auto px-5 sm:px-8 py-24 lg:py-32">
          <div className="max-w-2xl">
            <p className="text-xs tracking-wide text-[#D4A373] mb-4">
              Demonstration Restaurant · Powered by FoodCore
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.08] tracking-tight mb-6">
              Wood-fired flavour, crafted from local harvests
            </h1>
            <p className="text-base sm:text-lg text-[#EAE4D9] leading-relaxed mb-8 max-w-xl">
              Explore our seasonal East African grill menu, reserve a table in Nairobi, or place takeaway and delivery orders online with verified pricing.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/order-online"
                className="fc-btn-primary px-6 py-3.5 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                Order Online
              </Link>
              <Link
                to="/reservations"
                className="px-6 py-3.5 text-sm font-semibold rounded-[var(--fc-radius-sm)] border border-white/40 text-white hover:bg-white/10 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                Reserve a Table
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Practical Info Row */}
      <section className="border-b fc-border fc-surface">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
          <div className="flex items-start gap-3">
            <Clock className="w-4 h-4 mt-0.5 text-[var(--fc-accent)] shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Opening Hours</p>
              <p className="fc-muted text-xs mt-0.5">{primaryBranch.hoursWeekday}</p>
              <p className="fc-muted text-xs">{primaryBranch.hoursWeekend}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="w-4 h-4 mt-0.5 text-[var(--fc-accent)] shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Locations</p>
              <p className="fc-muted text-xs mt-0.5">Westlands &amp; Karen (Demo)</p>
              <Link to="/locations" className="text-xs underline underline-offset-2 hover:text-[var(--fc-accent)]">
                View branches
              </Link>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShoppingBag className="w-4 h-4 mt-0.5 text-[var(--fc-accent)] shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Takeaway &amp; Delivery</p>
              <p className="fc-muted text-xs mt-0.5">Configurable Nairobi delivery zones</p>
              <Link to="/delivery-policy" className="text-xs underline underline-offset-2 hover:text-[var(--fc-accent)]">
                View zones &amp; fees
              </Link>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Calendar className="w-4 h-4 mt-0.5 text-[var(--fc-accent)] shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Private Dining &amp; Catering</p>
              <p className="fc-muted text-xs mt-0.5">Weddings, corporate &amp; family events</p>
              <Link to="/catering/request-quote" className="text-xs underline underline-offset-2 hover:text-[var(--fc-accent)]">
                Request a quote
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Dishes */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs fc-muted mb-2">Featured Demonstration Menu</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
              Signatures from the ember grill
            </h2>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--fc-accent)] hover:underline whitespace-nowrap shrink-0"
          >
            Full Menu
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {featured.map((item) => (
            <DishCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      {/* Special Offer & Story Split */}
      {specialOffer && (
        <section className="border-y fc-border fc-surface">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-2 gap-10 items-stretch">
            <div className="rounded-[var(--fc-radius)] overflow-hidden bg-[#181818] min-h-[300px]">
              <SafeImage
                src={specialOffer.image}
                alt={specialOffer.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-center">
              <p className="text-xs text-[var(--fc-accent)] font-medium mb-2">
                Featured Sharing Offer · Demo Bundle
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight mb-4">
                {specialOffer.name}
              </h2>
              <p className="fc-muted text-base leading-relaxed mb-6">
                {specialOffer.description}
              </p>
              <div className="flex items-baseline gap-3 mb-8">
                <span className="font-display text-3xl font-semibold tabular-nums">
                  {formatCurrency(specialOffer.price, settings.currency)}
                </span>
                {specialOffer.originalPrice && (
                  <span className="fc-muted line-through text-base tabular-nums">
                    {formatCurrency(specialOffer.originalPrice, settings.currency)}
                  </span>
                )}
                <span className="text-xs fc-muted">· {specialOffer.portionSize}</span>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link to={`/dishes/${specialOffer.slug}`} className="fc-btn-primary px-6 py-3 text-sm font-semibold">
                  Customize &amp; Order
                </Link>
                <Link to="/menu/special-offers" className="fc-btn-secondary px-6 py-3 text-sm font-semibold">
                  View Special Offers
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Browse Menu Categories */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs fc-muted mb-2">Digital Menu Structure</p>
            <h2 className="font-display text-3xl font-semibold tracking-tight">Explore by category</h2>
          </div>
          <Link to="/menu" className="text-sm font-medium fc-muted hover:text-[var(--fc-ink)] underline underline-offset-4">
            Browse all 12 categories
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {MENU_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              to={`/menu/${cat.slug}`}
              className="group border-b fc-border pb-4 pt-2 flex items-center justify-between gap-3 hover:border-[var(--fc-accent)] transition-colors"
            >
              <div>
                <h3 className="text-base font-semibold group-hover:text-[var(--fc-accent)] transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs fc-muted mt-0.5 line-clamp-1">{cat.description}</p>
              </div>
              <ArrowRight className="w-4 h-4 fc-muted group-hover:text-[var(--fc-accent)] shrink-0" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      {/* Kitchen Story + Live Template Style Switcher */}
      <section className="border-t fc-border fc-surface-alt">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-2 gap-12 items-stretch">
          <div className="flex flex-col justify-center">
            <p className="text-xs fc-muted mb-2">Our Craft · FoodCore Reusable Platform</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight mb-4">
              Built for hospitality brands that care about every detail
            </h2>
            <p className="fc-muted text-base leading-relaxed mb-6">
              Harvest Kitchen &amp; Grill demonstrates how FoodCore adapts seamlessly across restaurants, cafés, bakeries, caterers, and delivery brands. Every order validates prices on the server, respects sold-out states, and keeps live payments off until merchant credentials are verified.
            </p>
            <div className="flex flex-wrap gap-3 mb-8">
              <Link to="/about/our-story" className="fc-btn-secondary px-5 py-2.5 text-sm font-medium">
                Read Our Story
              </Link>
              <Link to="/admin" className="text-sm font-medium underline underline-offset-4 self-center hover:text-[var(--fc-accent)] px-2">
                Open Admin Portal
              </Link>
            </div>

            {/* Interactive 4-Style Preview Switcher */}
            <div className="pt-6 border-t fc-border">
              <p className="text-xs fc-muted mb-3">Preview configurable FoodCore design styles</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {STYLE_OPTIONS.map((opt) => {
                  const active = settings.designStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDesignStyle(opt.id)}
                      className={`text-left px-3 py-2.5 rounded-md border text-xs transition-colors ${
                        active
                          ? 'border-[var(--fc-accent)] bg-[var(--fc-bg)] font-semibold'
                          : 'fc-border hover:bg-[var(--fc-bg)]'
                      }`}
                    >
                      <span className="block">{opt.label}</span>
                      <span className="block fc-muted font-normal mt-0.5">{opt.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="rounded-[var(--fc-radius)] overflow-hidden min-h-[320px]">
            <SafeImage
              src={IMAGES.chefFlame}
              alt="Chef finishing a wood-fired dish in the open kitchen"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>
    </>
  );
}
