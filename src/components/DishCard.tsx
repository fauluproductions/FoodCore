import { Link } from 'react-router-dom';
import { Heart, Plus } from 'lucide-react';
import type { MenuItem } from '../types/foodcore';
import { useFoodCore } from '../context/FoodCoreContext';
import { formatCurrency } from '../lib/commerce';
import { MENU_CATEGORIES } from '../data/seed';
import { SafeImage } from './SafeImage';

interface DishCardProps {
  item: MenuItem;
}

export function DishCard({ item }: DishCardProps) {
  const { settings, addToCart, favourites, toggleFavourite } = useFoodCore();
  const isFav = favourites.includes(item.slug);
  const categoryName = MENU_CATEGORIES.find((c) => c.slug === item.category)?.name ?? item.category;

  return (
    <article className="fc-card overflow-hidden flex flex-col group transition-transform duration-200 hover:-translate-y-0.5">
      <div className="relative aspect-[4/3] overflow-hidden bg-[var(--fc-surface-alt)]">
        <Link to={`/dishes/${item.slug}`} className="block w-full h-full">
          <SafeImage
            src={item.image}
            alt={item.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>
        <button
          type="button"
          onClick={() => toggleFavourite(item.slug)}
          aria-label={isFav ? `Remove ${item.name} from favourites` : `Save ${item.name} to favourites`}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/75 transition-colors"
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-current text-[#EA580C]' : ''}`} aria-hidden="true" />
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <p className="text-xs fc-muted mb-1.5">
          {categoryName}
          <span aria-hidden="true"> · </span>
          {item.prepTimeMinutes} min
          {item.soldOut && (
            <>
              <span aria-hidden="true"> · </span>
              <span className="font-semibold text-[#B91C1C]">Sold Out</span>
            </>
          )}
        </p>

        <h3 className="text-lg font-semibold leading-snug mb-2">
          <Link to={`/dishes/${item.slug}`} className="hover:text-[var(--fc-accent)] transition-colors">
            {item.name}
          </Link>
        </h3>

        <p className="text-sm fc-muted leading-relaxed mb-4 line-clamp-2 flex-1">
          {item.shortDescription}
        </p>

        <p className="text-xs fc-muted mb-4">
          {item.allergensVerified
            ? item.allergens.length > 0
              ? `Allergens: ${item.allergens.join(', ')}`
              : 'Allergen check verified (shared kitchen)'
            : 'Allergens unverified — confirm with staff'}
        </p>

        <div className="pt-3 border-t fc-border flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="font-semibold text-base tabular-nums">
              {formatCurrency(item.price, settings.currency)}
            </span>
            {item.originalPrice && item.originalPrice > item.price && (
              <span className="text-xs fc-muted line-through tabular-nums">
                {formatCurrency(item.originalPrice, settings.currency)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={`/dishes/${item.slug}`}
              className="text-xs font-medium fc-muted hover:text-[var(--fc-ink)] px-2 py-2"
            >
              Details
            </Link>
            <button
              type="button"
              disabled={item.soldOut}
              onClick={() => addToCart({ item, quantity: 1 })}
              className="fc-btn-primary px-3.5 py-2 text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              {item.soldOut ? 'Sold Out' : 'Add'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
