import { Link } from 'react-router-dom';
import { useFoodCore } from '../context/FoodCoreContext';
import { CHEFS, IMAGES, SEED_SUPPLIERS } from '../data/seed';
import { SafeImage } from '../components/SafeImage';
import { SEOHead } from '../components/SEOHead';

function AboutSubNav({ current }: { current: string }) {
  const tabs = [
    ['Overview', '/about'],
    ['Our Story', '/about/our-story'],
    ['Our Chefs', '/about/our-chefs'],
    ['Our Ingredients', '/about/our-ingredients'],
  ];
  return (
    <div className="flex flex-wrap gap-2 border-b fc-border pb-4 mb-10">
      {tabs.map(([label, to]) => (
        <Link
          key={to}
          to={to}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            current === to
              ? 'bg-[var(--fc-ink)] text-[var(--fc-bg)]'
              : 'fc-muted hover:text-[var(--fc-ink)] hover:bg-[var(--fc-surface-alt)]'
          }`}
        >
          {label}
        </Link>
      ))}
    </div>
  );
}

export function AboutOverviewPage() {
  const { settings } = useFoodCore();
  return (
    <>
      <SEOHead title={`About Us | ${settings.restaurantName}`} description="Learn about Harvest Kitchen & Grill, a fictional demonstration restaurant powered by FoodCore." canonicalPath="/about" />
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <p className="text-xs fc-muted mb-2">About Harvest Kitchen &amp; Grill (Demo)</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight mb-6">Crafted over embers, built for community</h1>
        <AboutSubNav current="/about" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-stretch">
          <div className="rounded-[var(--fc-radius)] overflow-hidden min-h-[300px]">
            <SafeImage src={IMAGES.heroGrill} alt="Harvest Kitchen table spread" className="w-full h-full object-cover" />
          </div>
          <div className="flex flex-col justify-center space-y-4">
            <p className="text-base leading-relaxed">
              Harvest Kitchen &amp; Grill is a fictional demonstration brand created by Olivier De Pro Digital Marketing Agency to showcase the FoodCore hospitality platform.
            </p>
            <p className="text-base fc-muted leading-relaxed">
              Every aspect—from visual theme presets, menu categories, allergens, and online ordering rules to kitchen displays, reservations, catering enquiries, and optional inventory—is structured to be cloned and branded for real restaurants, cafés, bakeries, and food businesses.
            </p>
            <div className="pt-4 flex flex-wrap gap-3">
              <Link to="/menu" className="fc-btn-primary px-5 py-2.5 text-sm font-medium">Explore the Menu</Link>
              <Link to="/reservations" className="fc-btn-secondary px-5 py-2.5 text-sm font-medium">Book a Table</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function OurStoryPage() {
  const { settings } = useFoodCore();
  return (
    <>
      <SEOHead title={`Our Story | ${settings.restaurantName}`} description="The culinary concept and wood-fired philosophy behind Harvest Kitchen & Grill." canonicalPath="/about/our-story" />
      <section className="max-w-5xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <p className="text-xs fc-muted mb-2">Demonstration Story</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight mb-6">Our Story</h1>
        <AboutSubNav current="/about/our-story" />
        <div className="space-y-6 text-base leading-relaxed max-w-3xl">
          <p>
            Conceived around the simplicity of acacia charcoal, coastal spice blends, and stone-deck sourdough baking, Harvest Kitchen &amp; Grill represents modern East African casual hospitality.
          </p>
          <p className="fc-muted">
            Note: Because this is a reusable FoodCore demonstration template, no fabricated awards, customer reviews, or invented founding milestones are claimed. Businesses launching on FoodCore replace this narrative with their authentic history via the administration portal.
          </p>
          <div className="aspect-[16/9] rounded-[var(--fc-radius)] overflow-hidden my-8">
            <SafeImage src={IMAGES.chefFlame} alt="Open-fire kitchen team at work" className="w-full h-full object-cover" />
          </div>
        </div>
      </section>
    </>
  );
}

export function OurChefsPage() {
  const { settings } = useFoodCore();
  return (
    <>
      <SEOHead title={`Our Chefs | ${settings.restaurantName}`} description="Meet the culinary leads behind the demonstration kitchen at Harvest Kitchen & Grill." canonicalPath="/about/our-chefs" />
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <p className="text-xs fc-muted mb-2">Fictional Culinary Team</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight mb-6">Our Chefs</h1>
        <AboutSubNav current="/about/our-chefs" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {CHEFS.map((chef) => (
            <article key={chef.name} className="fc-card overflow-hidden">
              <div className="aspect-[4/3]">
                <SafeImage src={chef.image} alt={chef.name} className="w-full h-full object-cover" />
              </div>
              <div className="p-6">
                <p className="text-xs fc-muted mb-1">{chef.role}</p>
                <h2 className="text-xl font-semibold mb-2">{chef.name}</h2>
                <p className="text-xs text-[var(--fc-accent)] font-medium mb-3">{chef.specialty}</p>
                <p className="text-sm fc-muted leading-relaxed">{chef.bio}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

export function OurIngredientsPage() {
  const { settings } = useFoodCore();
  return (
    <>
      <SEOHead title={`Our Ingredients | ${settings.restaurantName}`} description="Demonstration sourcing directory and supplier transparency at Harvest Kitchen & Grill." canonicalPath="/about/our-ingredients" />
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <p className="text-xs fc-muted mb-2">Sourcing &amp; Transparency</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight mb-6">Our Ingredients</h1>
        <AboutSubNav current="/about/our-ingredients" />
        <p className="text-base fc-muted max-w-3xl leading-relaxed mb-8">
          Sample supplier directory illustrating how FoodCore connects kitchen inventory batches directly to regional Kenyan producers. All supplier names below are fictional placeholders.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {SEED_SUPPLIERS.map((s) => (
            <div key={s.id} className="fc-card p-6">
              <p className="text-xs fc-muted mb-1">{s.category} · {s.town}</p>
              <h2 className="text-lg font-semibold mb-2">{s.name}</h2>
              <p className="text-sm fc-muted">Typical lead time: {s.leadTime}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
