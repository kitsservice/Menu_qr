import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Coffee,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import VegBadge from './VegBadge';
import MenuImage from './MenuImage';
import { formatCurrency } from '../utils/whatsapp';

const ASPECT_CLASS_BY_RATIO = {
  '2/3': 'aspect-[2/3]',
  '4/5': 'aspect-[4/5]',
  '3/2': 'aspect-[3/2]',
  '4/3': 'aspect-[4/3]',
};

const CATEGORY_DEFAULT_ASPECT = {
  'dessert shake': '2/3',
  'cold coffee': '4/5',
};

const MenuView = memo(function MenuView({
  settings,
  categories,
  items,
  cart,
  favorites = [],
  cartCount,
  cartSubtotal,
  selectedCategoryId,
  onSelectCategory,
  onBack,
  onOpenItem,
  onQuickAdd,
  onDecrementSimple,
  onOpenCart,
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [vegOnly, setVegOnly] = useState(false);
  const [bestsellersOnly, setBestsellersOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const pillRefs = useRef({});

  useEffect(() => {
    const el = pillRefs.current[selectedCategoryId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedCategoryId]);

  const currency = settings.currency_symbol || '₹';

  const activeCategories = useMemo(
    () => categories.filter((c) => c.is_active !== false),
    [categories]
  );

  const activeCategoryIds = useMemo(
    () => new Set(activeCategories.map((c) => c.id)),
    [activeCategories]
  );

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);
  const hasActiveFilters = vegOnly || bestsellersOnly || favoritesOnly;

  const sections = useMemo(() => {
    const q = search.trim().toLowerCase();
    const grouped = new Map();

    for (const item of items) {
      if (!activeCategoryIds.has(item.category_id)) continue;
      if (selectedCategoryId !== 'all' && item.category_id !== selectedCategoryId) {
        continue;
      }
      if (vegOnly && !item.is_veg) continue;
      if (bestsellersOnly && !item.is_bestseller && !item.is_special) continue;
      if (favoritesOnly && !favoriteSet.has(item.id)) continue;
      if (q) {
        const matchName = item.name.toLowerCase().includes(q);
        const matchDesc = (item.description || '').toLowerCase().includes(q);
        if (!matchName && !matchDesc) continue;
      }

      let list = grouped.get(item.category_id);
      if (!list) {
        list = [];
        grouped.set(item.category_id, list);
      }
      list.push(item);
    }

    const catsToShow =
      selectedCategoryId === 'all'
        ? activeCategories
        : activeCategories.filter((c) => c.id === selectedCategoryId);

    const result = [];
    for (const cat of catsToShow) {
      const catItems = grouped.get(cat.id);
      if (catItems && catItems.length > 0) {
        result.push({ category: cat, items: catItems });
      }
    }
    return result;
  }, [
    items,
    activeCategories,
    activeCategoryIds,
    selectedCategoryId,
    vegOnly,
    bestsellersOnly,
    favoritesOnly,
    favoriteSet,
    search,
  ]);

  const cartQtyByItemId = useMemo(() => {
    const map = new Map();
    for (const entry of cart) {
      map.set(entry.item.id, (map.get(entry.item.id) || 0) + entry.quantity);
    }
    return map;
  }, [cart]);

  return (
    <div className="animate-fade-in flex flex-1 flex-col bg-[#F8F6F1] text-[#1F1D1A]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[#E7E2D9] bg-[#F8F6F1]/95 px-4 pb-3 pt-4 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#1F1D1A] ring-1 ring-[#E7E2D9] hover:bg-[#F3EFE6]"
            aria-label="Back to Home"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </button>

          <div className="text-center">
            <h1 className="text-lg font-extrabold tracking-tight text-[#1F1D1A]">
              Our Menu
            </h1>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#B85028]">
              {settings.cafe_name}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#1F1D1A] ring-1 ring-[#E7E2D9] hover:bg-[#F3EFE6]"
            aria-label="Toggle Search"
          >
            {searchOpen ? <X className="h-4.5 w-4.5" /> : <Search className="h-4.5 w-4.5" />}
          </button>
        </div>

        {/* Expandable Search Input */}
        {searchOpen && (
          <div className="mt-2.5">
            <input
              type="text"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search coffee, pizza, burger, maggi..."
              className="w-full rounded-xl border border-[#DFD8CE] bg-white px-3.5 py-2 text-sm text-[#1F1D1A] outline-none focus:border-[#B85028]"
            />
          </div>
        )}

        {/* Horizontal Category Pills + Filter Icon */}
        <div className="mt-3 flex items-center gap-2">
          <div className="no-scrollbar flex flex-1 items-center gap-2 overflow-x-auto">
            <button
              ref={(el) => {
                pillRefs.current.all = el;
              }}
              type="button"
              onClick={() => onSelectCategory('all')}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                selectedCategoryId === 'all'
                  ? 'bg-[#B85028] text-white shadow-sm'
                  : 'border border-[#E7E2D9] bg-white text-[#433E37] hover:bg-[#F3EFE6]'
              }`}
            >
              All
            </button>

            {activeCategories.map((cat) => {
              const active = selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  ref={(el) => {
                    pillRefs.current[cat.id] = el;
                  }}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-[#B85028] text-white shadow-sm'
                      : 'border border-[#E7E2D9] bg-white text-[#433E37] hover:bg-[#F3EFE6]'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setFilterOpen((v) => !v)}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition ${
              hasActiveFilters
                ? 'border-[#2E5A44] bg-[#2E5A44] text-white'
                : 'border-[#E7E2D9] bg-white text-[#433E37]'
            }`}
            aria-label="Filter Options"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Filter Chips */}
        {filterOpen && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {[
              {
                label: 'Veg Only',
                active: vegOnly,
                onClick: () => setVegOnly((v) => !v),
                activeClass: 'bg-[#2E5A44] text-white',
              },
              {
                label: 'Bestsellers & Specials',
                active: bestsellersOnly,
                onClick: () => setBestsellersOnly((v) => !v),
                activeClass: 'bg-[#B85028] text-white',
              },
              {
                label: `Favorites${favorites.length ? ` (${favorites.length})` : ''}`,
                active: favoritesOnly,
                onClick: () => setFavoritesOnly((v) => !v),
                activeClass: 'bg-[#B85028] text-white',
              },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={chip.onClick}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  chip.active
                    ? chip.activeClass
                    : 'border border-[#E7E2D9] bg-white text-[#433E37] hover:bg-[#F3EFE6]'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Grouped Menu List */}
      <div className="flex-1 space-y-6 px-4 py-4">
        {settings.is_open === false && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-900">
            <Clock className="h-4 w-4 shrink-0 text-rose-600" />
            <p className="font-semibold">
              Ordering is currently paused. You can still browse the menu.
            </p>
          </div>
        )}
        {sections.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DFD8CE] bg-white px-6 py-12 text-center">
            <Coffee className="mx-auto h-9 w-9 text-[#B85028]" />
            <p className="mt-2.5 text-base font-bold tracking-tight text-[#1F1D1A]">
              {items.length === 0
                ? 'No menu items added yet'
                : 'No items match your filter'}
            </p>
            <p className="mt-1 text-xs text-[#6C665E]">
              {items.length === 0
                ? 'Items added by the café admin will appear here.'
                : 'Try clearing your search or selecting All categories.'}
            </p>
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setVegOnly(false);
                  setBestsellersOnly(false);
                  setFavoritesOnly(false);
                  onSelectCategory('all');
                }}
                className="mt-3 rounded-full bg-[#B85028] px-4 py-1.5 text-xs font-bold text-white"
              >
                Show All Items
              </button>
            )}
          </div>
        ) : (
          sections.map(({ category, items: sectionItems }) => (
            <section key={category.id} className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#E7E2D9] pb-1.5">
                <h2 className="text-base font-extrabold tracking-tight text-[#1F1D1A]">
                  {category.name}
                </h2>
                <span className="text-[11px] font-semibold text-[#6C665E]">
                  {sectionItems.length} item{sectionItems.length > 1 ? 's' : ''}
                </span>
              </div>

              <div className="space-y-3">
                {sectionItems.map((item) => {
                  const soldOut = !item.is_available;
                  const hasOptions =
                    (item.variants?.length || 0) > 0 || (item.addons?.length || 0) > 0;
                  const qtyInCart = cartQtyByItemId.get(item.id) || 0;
                  const hasImage = Boolean(item.image_url?.trim());
                  const imageAspect =
                    item.image_aspect ||
                    CATEGORY_DEFAULT_ASPECT[category.name.trim().toLowerCase()] ||
                    '';
                  const aspectClass = ASPECT_CLASS_BY_RATIO[imageAspect] || 'h-24';

                  const actionControl = soldOut ? (
                    <span className="inline-block rounded-full border border-stone-300 bg-stone-100 px-3 py-1 text-[10px] font-bold text-stone-600 shadow-sm">
                      Sold Out
                    </span>
                  ) : qtyInCart > 0 && !hasOptions ? (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-2.5 rounded-full bg-[#B85028] px-3 py-1.5 text-white shadow-md ring-2 ring-white"
                    >
                      <button
                        type="button"
                        onClick={() => onDecrementSimple(item)}
                        aria-label="Decrease"
                      >
                        <Minus className="h-3 w-3 stroke-[2.5]" />
                      </button>
                      <span className="min-w-3 text-center text-xs font-extrabold">
                        {qtyInCart}
                      </span>
                      <button
                        type="button"
                        onClick={() => onQuickAdd(item)}
                        aria-label="Increase"
                      >
                        <Plus className="h-3 w-3 stroke-[2.5]" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (hasOptions) {
                          onOpenItem(item);
                        } else {
                          onQuickAdd(item);
                        }
                      }}
                      aria-label={`Add ${item.name}`}
                      className="inline-flex items-center gap-1 rounded-full bg-white px-4 py-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#B85028] shadow-sm ring-1 ring-[#E7E2D9] transition hover:bg-[#B85028] hover:text-white active:scale-95"
                    >
                      <Plus className="h-3 w-3 stroke-[2.5]" />
                      {qtyInCart > 0 ? `Add (${qtyInCart})` : 'Add'}
                    </button>
                  );

                  return (
                    <div
                      key={item.id}
                      onClick={() => onOpenItem(item)}
                      className={`group flex cursor-pointer justify-between gap-3.5 rounded-[20px] border border-[#E7E2D9] bg-white px-3.5 py-3 shadow-[0_4px_16px_rgba(31,29,26,0.04)] transition hover:border-[#D3CBBF] hover:shadow-[0_8px_22px_rgba(31,29,26,0.07)] ${
                        hasImage ? 'items-stretch pb-4' : 'items-center'
                      } ${soldOut ? 'opacity-60 grayscale-[40%]' : ''}`}
                    >
                      {/* Left: Editorial Text Details */}
                      <div className="flex min-w-0 flex-1 flex-col justify-center">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <VegBadge isVeg={item.is_veg} />
                          {item.is_bestseller && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FDF1EB] px-2 py-0.5 text-[10px] font-bold text-[#B85028]">
                              <Star className="h-2.5 w-2.5 fill-[#B85028] text-[#B85028]" />
                              Bestseller
                            </span>
                          )}
                          {item.is_special && (
                            <span className="rounded-full bg-[#F2EDE0] px-2 py-0.5 text-[10px] font-bold text-[#7A5B1C]">
                              Special
                            </span>
                          )}
                          {item.rating && !item.is_bestseller && !item.is_special && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#EBF3EE] px-2 py-0.5 text-[10px] font-bold text-[#2E5A44]">
                              <Star className="h-2.5 w-2.5 fill-[#2E5A44] text-[#2E5A44]" />
                              {item.rating}
                            </span>
                          )}
                        </div>

                        <h3 className="mt-1 text-[15px] font-bold leading-snug tracking-tight text-[#1F1D1A]">
                          {item.name}
                        </h3>

                        <div className="mt-0.5 flex items-center gap-2">
                          <span className="text-sm font-extrabold text-[#1F1D1A]">
                            {formatCurrency(item.price, currency)}
                          </span>
                          {hasOptions && !soldOut && (
                            <span className="rounded-full bg-[#F5F2EC] px-2 py-0.5 text-[10px] font-semibold text-[#6C665E]">
                              Customizable
                            </span>
                          )}
                        </div>

                        {item.description && (
                          <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-[#6C665E]">
                            {item.description}
                          </p>
                        )}
                      </div>

                      {/* Right: Framed Photo (if present) OR Compact ADD Pill */}
                      {hasImage ? (
                        <div className="relative flex w-26 shrink-0 flex-col items-center justify-center">
                          <MenuImage
                            src={item.image_url}
                            alt={item.name}
                            fit={item.image_fit}
                            position={item.image_position}
                            className={`w-26 rounded-2xl ring-1 ring-[#E7E2D9] ${
                              imageAspect
                                ? aspectClass
                                : item.image_fit === 'contain'
                                  ? 'h-28 pb-3'
                                  : aspectClass
                            }`}
                            imgClassName="transition duration-300 group-hover:scale-105"
                          />
                          <div className="-mt-3.5 z-10">{actionControl}</div>
                        </div>
                      ) : (
                        <div className="shrink-0">{actionControl}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>

      {/* Floating Mini Cart Strip */}
      {cartCount > 0 && (
        <div className="sticky bottom-16 z-30 px-4 pb-2">
          <button
            type="button"
            onClick={onOpenCart}
            className="flex w-full items-center justify-between rounded-2xl bg-[#1F1D1A] px-4 py-3 text-[#FAF8F4] shadow-xl ring-1 ring-white/10 transition hover:bg-[#2C2925] active:scale-[0.99]"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2E5A44] text-white">
                <ShoppingBag className="h-4 w-4" />
              </span>
              <div className="text-left">
                <p className="text-[11px] font-medium text-[#D4CBBF]">
                  {cartCount} item{cartCount > 1 ? 's' : ''} in cart
                </p>
                <p className="text-sm font-extrabold text-white">
                  {formatCurrency(cartSubtotal, currency)}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#B85028] px-3.5 py-1.5 text-xs font-extrabold text-white">
              View Cart
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>
        </div>
      )}
    </div>
  );
});

export default MenuView;