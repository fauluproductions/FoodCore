import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { QrCode, Search } from 'lucide-react';
import { useFoodCore } from '../context/FoodCoreContext';
import { MENU_CATEGORIES } from '../data/seed';
import { DishCard } from '../components/DishCard';
import { QRCodeModal } from '../components/QRCodeModal';
import { SEOHead } from '../components/SEOHead';

export function MenuPage() {
  const { category } = useParams();
  const [searchParams] = useSearchParams();
  const tableNo = searchParams.get('table');
  const { settings, menuItems } = useFoodCore();
  const [queryText, setQueryText] = useState('');
  const [dietaryFilter, setDietaryFilter] = useState<'all' | 'vegetarian' | 'available' | 'verified'>('all');
  const [qrOpen, setQrOpen] = useState(false);

  const activeCategory = MENU_CATEGORIES.find((c) => c.slug === category);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (category && item.category !== category) return false;
      if (dietaryFilter === 'vegetarian' && !item.dietaryLabels.some((l) => l.toLowerCase().includes('vegetarian'))) {
        return false;
      }
      if (dietaryFilter === 'available' && item.soldOut) return false;
      if (dietaryFilter === 'verified' && !item.allergensVerified) return false;
      if (q) {
        const hay = `${item.name} ${item.description} ${item.ingredients.join(' ')}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [menuItems, category, queryText, dietaryFilter]);

  return (
    <>
      <SEOHead
        title={`${activeCategory ? activeCategory.name : 'Digital Menu'} | ${settings.restaurantName}`}
        description={
          activeCategory
            ? activeCategory.description
            : `Browse all 12 categories on the ${settings.restaurantName} digital menu with portion sizes, prep times, and verified allergen notes.`
        }
        canonicalPath={category ? `/menu/${category}` : '/menu'}
      />

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b fc-border">
          <div>
            <p className="text-xs fc-muted mb-2">
              {tableNo ? `Table ${tableNo} Digital Menu · ` : ''}Demonstration Catalog · {filtered.length} dishes
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight">
              {activeCategory ? activeCategory.name : 'Full Digital Menu'}
            </h1>
            <p className="fc-muted text-base mt-3 max-w-2xl">
              {activeCategory
                ? activeCategory.description
                : 'Every dish shows preparation time, portion size, customisations, and verified allergen status. Unverified items explicitly prompt guests to check with staff.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            className="fc-btn-secondary px-4 py-2.5 text-sm font-medium inline-flex items-center gap-2 self-start md:self-auto whitespace-nowrap shrink-0"
          >
            <QrCode className="w-4 h-4" aria-hidden="true" />
            Table QR Menu
          </button>
        </div>

        {/* Search & Filters */}
        <div className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative max-w-md w-full">
            <Search className="w-4 h-4 fc-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Search dishes or ingredients..."
              aria-label="Search menu dishes"
              className="fc-input pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg fc-surface-alt">
            {(
              [
                ['all', 'All'],
                ['available', 'In Stock'],
                ['vegetarian', 'Vegetarian'],
                ['verified', 'Verified Allergens'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setDietaryFilter(id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  dietaryFilter === id
                    ? 'bg-[var(--fc-bg)] text-[var(--fc-ink)] shadow-sm'
                    : 'fc-muted hover:text-[var(--fc-ink)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Navigation Strip */}
        <div className="flex flex-wrap items-center gap-2 pb-5 mb-8 border-b fc-border">
          <Link
            to="/menu"
            className={`px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 border transition-colors ${
              !category
                ? 'bg-[var(--fc-ink)] text-[var(--fc-bg)] border-transparent'
                : 'fc-border fc-muted hover:text-[var(--fc-ink)]'
            }`}
          >
            All Categories
          </Link>
          {MENU_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              to={`/menu/${cat.slug}`}
              className={`px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 border transition-colors ${
                category === cat.slug
                  ? 'bg-[var(--fc-ink)] text-[var(--fc-bg)] border-transparent'
                  : 'fc-border fc-muted hover:text-[var(--fc-ink)]'
              }`}
            >
              {cat.name}
            </Link>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="fc-surface rounded-[var(--fc-radius)] p-12 text-center">
            <h2 className="text-xl font-semibold mb-2">No dishes matched your filter</h2>
            <p className="fc-muted text-sm mb-6">Try clearing the search query or choosing another menu category.</p>
            <button
              type="button"
              onClick={() => {
                setQueryText('');
                setDietaryFilter('all');
              }}
              className="fc-btn-primary px-5 py-2.5 text-sm font-medium"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filtered.map((item) => (
              <DishCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      <QRCodeModal open={qrOpen} onClose={() => setQrOpen(false)} defaultTable={tableNo || 'T1'} />
    </>
  );
}
