import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, Heart, Minus, Plus } from 'lucide-react';
import { useFoodCore } from '../context/FoodCoreContext';
import { MENU_CATEGORIES } from '../data/seed';
import { formatCurrency, getAllergenDisplayLabel } from '../lib/commerce';
import { SafeImage } from '../components/SafeImage';
import { SEOHead } from '../components/SEOHead';
import type { MenuAddOn } from '../types/foodcore';

export function DishDetailPage() {
  const { slug } = useParams();
  const { settings, menuItems, addToCart, favourites, toggleFavourite } = useFoodCore();

  const item = menuItems.find((i) => i.slug === slug);

  const [qty, setQty] = useState(1);
  const [selectedAddOnIds, setSelectedAddOnIds] = useState<string[]>([]);
  const [selectedChoices, setSelectedChoices] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    if (item) {
      for (const grp of item.customisations) {
        if (grp.choices[0]) init[grp.id] = grp.choices[0].id;
      }
    }
    return init;
  });
  const [instructions, setInstructions] = useState('');
  const [allergyNote, setAllergyNote] = useState('');

  const selectedAddOns = useMemo<MenuAddOn[]>(() => {
    if (!item) return [];
    return item.addOns.filter((a) => selectedAddOnIds.includes(a.id));
  }, [item, selectedAddOnIds]);

  const selectedOptionsMap = useMemo(() => {
    const map: Record<string, { label: string; priceDelta: number }> = {};
    if (!item) return map;
    for (const grp of item.customisations) {
      const choiceId = selectedChoices[grp.id] ?? grp.choices[0]?.id;
      const choice = grp.choices.find((c) => c.id === choiceId);
      if (choice) map[grp.id] = { label: choice.label, priceDelta: choice.priceDelta };
    }
    return map;
  }, [item, selectedChoices]);

  if (!item) {
    return (
      <section className="max-w-3xl mx-auto px-5 sm:px-8 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold mb-3">Dish not found</h1>
        <p className="fc-muted mb-6">This menu item may have been removed or renamed.</p>
        <Link to="/menu" className="fc-btn-primary px-5 py-2.5 text-sm font-medium">
          Back to Menu
        </Link>
      </section>
    );
  }

  const category = MENU_CATEGORIES.find((c) => c.slug === item.category);
  const unitPrice =
    item.price +
    selectedAddOns.reduce((s, a) => s + a.price, 0) +
    Object.values(selectedOptionsMap).reduce((s, o) => s + o.priceDelta, 0);
  const isFav = favourites.includes(item.slug);

  const toggleAddOn = (id: string) => {
    setSelectedAddOnIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <>
      <SEOHead
        title={`${item.name} | ${settings.restaurantName}`}
        description={item.shortDescription}
        canonicalPath={`/dishes/${item.slug}`}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'MenuItem',
          name: item.name,
          description: item.description,
          offers: {
            '@type': 'Offer',
            price: item.price,
            priceCurrency: settings.currency,
            availability: item.soldOut ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
          },
        }}
      />

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-10 lg:py-16">
        <Link
          to={category ? `/menu/${category.slug}` : '/menu'}
          className="inline-flex items-center gap-1.5 text-sm fc-muted hover:text-[var(--fc-ink)] mb-8"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to {category?.name ?? 'Menu'}
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Image */}
          <div className="lg:col-span-6 lg:sticky lg:top-24">
            <div className="aspect-[4/3] rounded-[var(--fc-radius)] overflow-hidden bg-[var(--fc-surface-alt)] border fc-border">
              <SafeImage src={item.image} alt={item.name} loading="eager" className="w-full h-full object-cover" />
            </div>
            <div className="mt-6 pt-5 border-t fc-border">
              <h2 className="text-sm font-semibold mb-2">Ingredients</h2>
              <p className="text-sm fc-muted leading-relaxed">{item.ingredients.join(' · ')}</p>
            </div>
          </div>

          {/* Contiguous Purchase Module */}
          <div className="lg:col-span-6 fc-card p-6 sm:p-8">
            <p className="text-xs fc-muted mb-2">
              {category?.name ?? item.category} · {item.portionSize} · Est. {item.prepTimeMinutes} min
              {item.dietaryLabels.length > 0 ? ` · ${item.dietaryLabels.join(' · ')}` : ''}
            </p>
            <div className="flex items-start justify-between gap-4 mb-3">
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">{item.name}</h1>
              <button
                type="button"
                onClick={() => toggleFavourite(item.slug)}
                aria-label={isFav ? 'Remove from favourites' : 'Save to favourites'}
                className="w-10 h-10 rounded-full border fc-border flex items-center justify-center hover:bg-[var(--fc-surface-alt)] shrink-0"
              >
                <Heart className={`w-4 h-4 ${isFav ? 'fill-current text-[var(--fc-accent)]' : ''}`} aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-baseline gap-3 mb-5">
              <span className="text-2xl font-semibold tabular-nums">
                {formatCurrency(item.price, settings.currency)}
              </span>
              {item.originalPrice && (
                <span className="fc-muted line-through text-sm tabular-nums">
                  {formatCurrency(item.originalPrice, settings.currency)}
                </span>
              )}
              {item.soldOut && <span className="text-sm font-semibold text-[#B91C1C]">Currently Sold Out</span>}
            </div>

            <p className="text-sm fc-muted leading-relaxed mb-6">{item.description}</p>

            {/* Allergen notice — honest & strict */}
            <div className="p-4 rounded-md fc-surface border fc-border mb-6 text-xs leading-relaxed">
              <div className="flex items-start gap-2.5">
                {item.allergensVerified ? (
                  <CheckCircle2 className="w-4 h-4 text-[var(--fc-secondary)] shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div>
                  <p className="font-semibold text-[var(--fc-ink)]">{getAllergenDisplayLabel(item)}</p>
                  {item.allergenNote && <p className="fc-muted mt-1">{item.allergenNote}</p>}
                </div>
              </div>
            </div>

            {/* Customisations */}
            {item.customisations.map((group) => (
              <fieldset key={group.id} className="mb-6">
                <legend className="text-sm font-semibold mb-2.5">
                  {group.name} {group.required && <span className="text-xs fc-muted font-normal">(Required)</span>}
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {group.choices.map((choice) => {
                    const active = (selectedChoices[group.id] ?? group.choices[0]?.id) === choice.id;
                    return (
                      <label
                        key={choice.id}
                        className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-md border text-sm cursor-pointer transition-colors ${
                          active
                            ? 'border-[var(--fc-accent)] bg-[var(--fc-surface)] font-medium'
                            : 'fc-border hover:bg-[var(--fc-surface-alt)]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={group.id}
                            checked={active}
                            onChange={() => setSelectedChoices((prev) => ({ ...prev, [group.id]: choice.id }))}
                          />
                          {choice.label}
                        </span>
                        {choice.priceDelta > 0 && (
                          <span className="text-xs fc-muted tabular-nums">
                            +{formatCurrency(choice.priceDelta, settings.currency)}
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}

            {/* Add-ons */}
            {item.addOns.length > 0 && (
              <fieldset className="mb-6">
                <legend className="text-sm font-semibold mb-2.5">Optional Add-ons</legend>
                <div className="space-y-2">
                  {item.addOns.map((ao) => {
                    const checked = selectedAddOnIds.includes(ao.id);
                    return (
                      <label
                        key={ao.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-md border fc-border text-sm cursor-pointer hover:bg-[var(--fc-surface-alt)]"
                      >
                        <span className="flex items-center gap-2.5">
                          <input type="checkbox" checked={checked} onChange={() => toggleAddOn(ao.id)} />
                          {ao.name}
                        </span>
                        <span className="text-xs fc-muted tabular-nums">
                          +{formatCurrency(ao.price, settings.currency)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <label className="block text-xs font-medium fc-muted">
                Preparation Instructions
                <input
                  type="text"
                  maxLength={200}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g. Sauce on the side"
                  className="fc-input mt-1"
                />
              </label>
              <label className="block text-xs font-medium fc-muted">
                Allergy Notice for Kitchen
                <input
                  type="text"
                  maxLength={200}
                  value={allergyNote}
                  onChange={(e) => setAllergyNote(e.target.value)}
                  placeholder="e.g. Severe nut allergy"
                  className="fc-input mt-1"
                />
              </label>
            </div>

            <div className="pt-5 border-t fc-border flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="inline-flex items-center border fc-border rounded-md self-start">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-11 flex items-center justify-center hover:bg-[var(--fc-surface-alt)]"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">{qty}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQty((q) => Math.min(50, q + 1))}
                  className="w-10 h-11 flex items-center justify-center hover:bg-[var(--fc-surface-alt)]"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                disabled={item.soldOut}
                onClick={() =>
                  addToCart({
                    item,
                    quantity: qty,
                    addOns: selectedAddOns,
                    options: selectedOptionsMap,
                    specialInstructions: instructions,
                    allergyNote,
                  })
                }
                className="fc-btn-primary flex-1 py-3 px-6 text-sm font-semibold disabled:opacity-45 disabled:cursor-not-allowed tabular-nums"
              >
                {item.soldOut
                  ? 'Sold Out'
                  : `Add to Cart · ${formatCurrency(unitPrice * qty, settings.currency)}`}
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
