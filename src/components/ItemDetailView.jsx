import { memo, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Coffee,
  Flame,
  Heart,
  Leaf,
  Minus,
  Plus,
  ShoppingCart,
  Star,
} from 'lucide-react';
import VegBadge from './VegBadge';
import MenuImage from './MenuImage';
import { formatCurrency } from '../utils/whatsapp';
import { shouldContainCategoryImage } from '../utils/imageFraming';

const DEFAULT_FOOD_PREFS = {
  placeholder: 'e.g. Extra spicy, no onion, extra cheese...',
  chips: ['Extra Spicy', 'Less Spicy', 'Extra Cheese', 'No Onion'],
};

const PREFERENCE_BY_CATEGORY = {
  'hot beverages': {
    placeholder: 'e.g. Less sugar, strong, extra hot...',
    chips: ['Less Sugar', 'Strong', 'Extra Hot', 'Less Milk'],
  },
  'coffee (hot)': {
    placeholder: 'e.g. Less sugar, strong, extra hot...',
    chips: ['Less Sugar', 'Strong', 'Extra Hot', 'Extra Shot'],
  },
  'cold coffee': {
    placeholder: 'e.g. Less sugar, less ice, no cream...',
    chips: ['Less Sugar', 'Less Ice', 'Strong', 'No Cream'],
  },
  mojitos: {
    placeholder: 'e.g. Less sugar, less ice, extra mint...',
    chips: ['Less Sugar', 'Less Ice', 'Extra Mint', 'Extra Tangy'],
  },
  'dessert shake': {
    placeholder: 'e.g. Less sugar, less ice, no cream...',
    chips: ['Less Sugar', 'Less Ice', 'No Cream', 'Extra Chocolate'],
  },
  'french fries': {
    placeholder: 'e.g. Extra crispy, extra spicy, less salt...',
    chips: ['Extra Crispy', 'Extra Spicy', 'Less Salt', 'Extra Cheese'],
  },
};

function getPreferenceConfig(categoryName, itemName) {
  if (itemName.toLowerCase().includes('michelada')) {
    return {
      placeholder: 'e.g. Less ice, extra spicy, extra tangy...',
      chips: ['Less Ice', 'Extra Spicy', 'Extra Tangy'],
    };
  }
  return PREFERENCE_BY_CATEGORY[categoryName] || DEFAULT_FOOD_PREFS;
}

const ItemDetailView = memo(function ItemDetailView({
  item,
  categoryById,
  allItems = [],
  fallbackImage,
  fallbackPosition,
  currency,
  cafeName,
  prepTimeMins,
  cartCount = 0,
  cartSubtotal = 0,
  isFavorite,
  onToggleFavorite,
  onBack,
  onOpenCart,
  onAddToCart,
  onQuickAddPair,
}) {
  const variants = item.variants || [];
  const addons = item.addons || [];

  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [selectedAddonIdxs, setSelectedAddonIdxs] = useState(() => new Set());
  const [itemNote, setItemNote] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [addedPairs, setAddedPairs] = useState({});
  const [loadedHero, setLoadedHero] = useState(null);

  const selectedVariant = variants[selectedVariantIdx] || null;
  const selectedAddons = useMemo(
    () => addons.filter((_, idx) => selectedAddonIdxs.has(idx)),
    [addons, selectedAddonIdxs]
  );

  const variantDelta = Number(selectedVariant?.priceDelta || 0);
  const addonsTotal = selectedAddons.reduce((sum, a) => sum + Number(a.price || 0), 0);
  const unitPrice = Number(item.price || 0) + variantDelta + addonsTotal;
  const totalPrice = unitPrice * quantity;
  const soldOut = !item.is_available;

  const category = categoryById?.get(item.category_id);

  const selectedNoteChips = useMemo(
    () =>
      new Set(
        itemNote
          .split(',')
          .map((p) => p.trim())
          .filter(Boolean)
      ),
    [itemNote]
  );

  // Pick up to 3 pairing suggestions from other categories
  const pairItems = useMemo(() => {
    const others = [];
    const preferred = [];
    for (const other of allItems) {
      if (
        other.id !== item.id &&
        other.category_id !== item.category_id &&
        other.is_available
      ) {
        others.push(other);
        if (other.is_bestseller) preferred.push(other);
      }
    }
    return (preferred.length >= 3 ? preferred : others).slice(0, 3);
  }, [allItems, item.id, item.category_id]);

  const toggleAddon = (idx) => {
    setSelectedAddonIdxs((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const toggleQuickPreference = (tag) => {
    setItemNote((prev) => {
      const parts = prev
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
      if (parts.includes(tag)) {
        return parts.filter((p) => p !== tag).join(', ');
      }
      return [...parts, tag].join(', ');
    });
  };

  const handleAdd = () => {
    if (soldOut) return;
    onAddToCart({
      item,
      selectedVariant,
      selectedAddons,
      itemNote: isColdDrink ? '' : itemNote.trim(),
      quantity,
      unitPrice,
    });
  };

  const heroImage = item.image_url || fallbackImage;
  const naturalRatio =
    loadedHero && loadedHero.src === heroImage ? loadedHero.ratio : null;
  const categoryName = category?.name?.trim().toLowerCase() || '';
  const isColdDrink =
    categoryName === 'cold drink' ||
    categoryName === 'cold drinks' ||
    item.category_id === 'cat-cold-drink';
  const hasExplicitLandscape =
    item.image_aspect === '3/2' || item.image_aspect === '4/3';
  const hasExplicitPortrait =
    item.image_aspect === '2/3' || item.image_aspect === '4/5';
  const isAutoPortrait =
    Boolean(item.image_url) &&
    !item.image_aspect &&
    naturalRatio !== null &&
    naturalRatio < 0.95;
  const isPortraitHero =
    Boolean(item.image_url) &&
    (hasExplicitPortrait ||
      (!hasExplicitLandscape &&
        (isColdDrink ||
          categoryName === 'dessert shake' ||
          categoryName === 'cold coffee' ||
          isAutoPortrait)));
  const fallbackCategoryContain =
    !item.image_url &&
    Boolean(fallbackImage) &&
    shouldContainCategoryImage({ ...category, image_url: fallbackImage });
  const isContainHero =
    fallbackCategoryContain ||
    (Boolean(item.image_url) &&
      (item.image_fit === 'contain' ||
        (isColdDrink && !hasExplicitLandscape) ||
        (isAutoPortrait && naturalRatio < 0.85)));
  const prefConfig = useMemo(
    () => getPreferenceConfig(categoryName, item.name || ''),
    [categoryName, item.name]
  );

  return (
    <div className="animate-fade-in flex min-h-dvh flex-1 flex-col justify-between bg-[#F8F6F1] text-[#1F1D1A]">
      <div>
        {/* Hero Image */}
        <div
          className={`relative z-0 w-full shrink-0 overflow-hidden ${
            isPortraitHero ? 'h-72 sm:h-84' : 'h-52 sm:h-60'
          } ${
            isContainHero ? 'bg-[#E6E7E9]' : 'bg-[#1F1D1A]'
          }`}
        >
        {heroImage ? (
          <MenuImage
            src={heroImage}
            alt={item.name}
            fit={isContainHero ? 'contain' : 'cover'}
            position={
              isContainHero
                ? 'center'
                : item.image_position ||
                  (isPortraitHero ? '50% 25%' : fallbackPosition) ||
                  'center'
            }
            lazy={false}
            onImageLoad={({ naturalWidth, naturalHeight }) =>
              setLoadedHero({
                src: heroImage,
                ratio: naturalWidth / naturalHeight,
              })
            }
            className="h-full w-full"
            containPaddingClass="px-6 pt-3 pb-7"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[#E89B7B]">
            <Coffee className="h-16 w-16" />
          </div>
        )}
        {!isContainHero && (
          <div className="absolute inset-0 z-[2] bg-gradient-to-b from-black/45 via-transparent to-black/25" />
        )}

        {/* Overlay Navigation */}
        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4">
          <button
            type="button"
            onClick={onBack}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/60"
            aria-label="Go Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2">
            {cartCount > 0 && onOpenCart && (
              <button
                type="button"
                onClick={onOpenCart}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1D1A]/85 px-3 py-1.5 text-[11px] font-bold text-white ring-1 ring-white/20 backdrop-blur-sm transition hover:bg-[#1F1D1A]"
              >
                <ShoppingCart className="h-3.5 w-3.5 text-[#E89B7B]" />
                <span>
                  {cartCount} • {formatCurrency(cartSubtotal, currency)}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleFavorite(item.id)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/60"
              aria-label="Favorite item"
            >
              <Heart
                className={`h-5 w-5 ${
                  isFavorite ? 'fill-rose-500 text-rose-500' : 'text-white'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

        {/* Rounded Alabaster Cream Sheet */}
        <div className="relative z-10 -mt-5 flex flex-col rounded-t-[1.5rem] bg-[#F8F6F1] px-4 pb-4 pt-4">
          <div className="space-y-3">
            {/* Title, Category Tag, Price & Highlights */}
            <div>
              <div className="mb-1 flex flex-wrap items-center gap-1.5">
                <VegBadge isVeg={item.is_veg} />
                {category?.name && (
                  <span className="rounded-full bg-[#EFEAE1] px-2.5 py-0.5 text-[10px] font-bold text-[#433E37]">
                    {category.name}
                  </span>
                )}
                {soldOut && (
                  <span className="rounded-full bg-stone-200 px-2.5 py-0.5 text-[10px] font-bold text-stone-700">
                    Sold Out
                  </span>
                )}
              </div>

              <div className="flex items-start justify-between gap-3">
                <h1 className="text-xl font-extrabold tracking-tight text-[#1F1D1A] sm:text-2xl">
                  {item.name}
                </h1>
                {item.rating && (
                  <div className="flex shrink-0 items-center gap-1 rounded-full bg-[#EBF3EE] px-2.5 py-0.5 text-xs font-semibold text-[#2E5A44]">
                    <Star className="h-3.5 w-3.5 fill-[#2E5A44] text-[#2E5A44]" />
                    <span className="font-bold">{item.rating}</span>
                  </div>
                )}
              </div>

              <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#6C665E]">
                {item.description ||
                  `Freshly prepared to order${cafeName ? ` at ${cafeName}` : ''}.`}
              </p>

              <div className="mt-2 flex items-center justify-between">
                <span className="text-xl font-extrabold text-[#1F1D1A] sm:text-2xl">
                  {formatCurrency(unitPrice, currency)}
                </span>

                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF3EE] px-2.5 py-0.5 text-[10px] font-bold text-[#2E5A44]">
                    <Leaf className="h-3 w-3" />
                    Pure Veg
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#433E37] ring-1 ring-[#E7E2D9]">
                    <Clock className="h-3 w-3 text-[#B85028]" />
                    {Number(prepTimeMins) > 0
                      ? `~${Number(prepTimeMins)} mins prep`
                      : 'Freshly Made'}
                  </span>
                </div>
              </div>
            </div>

          {/* Size / Variant Selector */}
          {variants.length > 0 && (
            <div>
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#6C665E]">
                Size
              </h2>
              <div className="flex flex-wrap gap-2.5">
                {variants.map((variant, idx) => {
                  const active = selectedVariantIdx === idx;
                  const delta = Number(variant.priceDelta || 0);
                  return (
                    <button
                      key={variant.name}
                      type="button"
                      onClick={() => setSelectedVariantIdx(idx)}
                      className={`min-w-[84px] rounded-full px-4 py-2 text-xs font-bold transition ${
                        active
                          ? 'bg-[#B85028] text-white shadow-sm'
                          : 'border border-[#E7E2D9] bg-white text-[#433E37] hover:bg-[#F3EFE6]'
                      }`}
                    >
                      {variant.name}
                      {delta > 0 ? ` (+${formatCurrency(delta, currency)})` : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Add-ons Checkboxes */}
          {addons.length > 0 && (
            <div>
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#6C665E]">
                Add-ons
              </h2>
              <div className="space-y-2">
                {addons.map((addon, idx) => {
                  const checked = selectedAddonIdxs.has(idx);
                  return (
                    <button
                      key={addon.name}
                      type="button"
                      onClick={() => toggleAddon(idx)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                        checked
                          ? 'border-[#B85028] bg-white'
                          : 'border-[#E7E2D9] bg-white/80 hover:bg-white'
                      }`}
                    >
                      <span
                        className={`flex h-4.5 w-4.5 items-center justify-center rounded border transition ${
                          checked
                            ? 'border-[#B85028] bg-[#B85028] text-white'
                            : 'border-[#C2BBB0] bg-white'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <span className="flex-1 text-sm font-medium text-[#1F1D1A]">
                        {addon.name}{' '}
                        <span className="text-xs font-semibold text-[#B85028]">
                          (+{formatCurrency(addon.price, currency)})
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Preparation Preference / Note */}
          {!isColdDrink && (
            <div className="rounded-2xl border border-[#E7E2D9] bg-white p-3">
              <label className="mb-1.5 block text-xs font-bold text-[#1F1D1A]">
                Custom Preference
              </label>
              <input
                type="text"
                value={itemNote}
                onChange={(e) => setItemNote(e.target.value)}
                placeholder={prefConfig.placeholder}
                className="w-full rounded-xl border border-[#E7E2D9] bg-[#F8F6F1] px-3 py-1.5 text-xs text-[#1F1D1A] placeholder-[#9E978D] outline-none focus:border-[#B85028]"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {prefConfig.chips.map((chip) => {
                  const selected = selectedNoteChips.has(chip);
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => toggleQuickPreference(chip)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                        selected
                          ? 'bg-[#B85028] text-white'
                          : 'border border-[#E7E2D9] bg-[#F8F6F1] text-[#433E37] hover:border-[#B85028]'
                      }`}
                    >
                      {selected ? '✓ ' : '+ '}
                      {chip}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pairs Well With Quick-Add Strip */}
          {pairItems.length > 0 && (
            <div>
              <div className="mb-2 flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-[#B85028]" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#6C665E]">
                  Pairs Well With
                </h2>
              </div>
              <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
                {pairItems.map((pair) => {
                  const pairCat = categoryById?.get(pair.category_id);
                  const pairThumb = pair.image_url || pairCat?.image_url || '';
                  const pairPos =
                    pair.image_position || pairCat?.image_position || 'center';
                  const isAdded = Boolean(addedPairs[pair.id]);

                  return (
                    <div
                      key={pair.id}
                      className="flex shrink-0 items-center gap-2 rounded-2xl border border-[#E7E2D9] bg-white py-1.5 pl-1.5 pr-2.5 shadow-sm"
                    >
                      {pairThumb && (
                        <img
                          src={pairThumb}
                          alt={pair.name}
                          loading="lazy"
                          decoding="async"
                          style={{ objectPosition: pairPos }}
                          className="h-9 w-9 shrink-0 rounded-xl bg-[#F3EFE6] object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="max-w-[105px] truncate text-[11px] font-bold text-[#1F1D1A]">
                          {pair.name}
                        </p>
                        <p className="text-[11px] font-extrabold text-[#B85028]">
                          {formatCurrency(pair.price, currency)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onQuickAddPair?.(pair);
                          setAddedPairs((prev) => ({ ...prev, [pair.id]: true }));
                        }}
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                          isAdded
                            ? 'bg-[#2E5A44] text-white'
                            : 'bg-[#F8F6F1] text-[#B85028] ring-1 ring-[#E7E2D9] hover:bg-[#B85028] hover:text-white'
                        }`}
                        aria-label={`Add ${pair.name}`}
                      >
                        {isAdded ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Sticky Bottom Quantity + Add to Cart Bar */}
      <div className="sticky bottom-0 z-20 border-t border-[#E7E2D9] bg-[#F8F6F1]/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#E7E2D9] bg-white px-2.5 py-1.5 shadow-sm">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="flex h-7 w-7 items-center justify-center rounded-full text-[#B85028] transition hover:bg-[#F8F6F1]"
              aria-label="Decrease quantity"
            >
              <Minus className="h-3.5 w-3.5 stroke-[2.5]" />
            </button>
            <span className="min-w-4 text-center text-sm font-extrabold text-[#1F1D1A]">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="flex h-7 w-7 items-center justify-center rounded-full text-[#B85028] transition hover:bg-[#F8F6F1]"
              aria-label="Increase quantity"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            </button>
          </div>

          <button
            type="button"
            disabled={soldOut}
            onClick={handleAdd}
            className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-[#B85028] px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#9F421E] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            <ShoppingCart className="h-4 w-4 shrink-0" />
            <span className="truncate">
              {soldOut
                ? 'Currently Sold Out'
                : `Add to Cart • ${formatCurrency(totalPrice, currency)}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
});

export default ItemDetailView;