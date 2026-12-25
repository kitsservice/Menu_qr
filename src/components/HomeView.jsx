import { memo, useMemo, useState } from 'react';
import { ArrowRight, Clock, RotateCcw, ShoppingCart, X } from 'lucide-react';
import MiniCartBar from './MiniCartBar';
import { formatCurrency } from '../utils/whatsapp';
import { shouldContainCategoryImage } from '../utils/imageFraming';

const HomeView = memo(function HomeView({
  settings,
  categories,
  items,
  cartCount,
  cartSubtotal = 0,
  recentOrders = [],
  error,
  onExploreMenu,
  onSelectCategory,
  onOpenCart,
  onReorder,
  onDismissRecentOrder,
}) {
  const [logoFailed, setLogoFailed] = useState(false);
  const [imageRatios, setImageRatios] = useState({});

  const handleCategoryImageLoad = (catId, e) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (!naturalWidth || !naturalHeight) return;
    const ratio = naturalWidth / naturalHeight;
    setImageRatios((prev) => (prev[catId] === ratio ? prev : { ...prev, [catId]: ratio }));
  };

  const activeCategories = useMemo(
    () => categories.filter((c) => c.is_active !== false),
    [categories]
  );

  const itemCountByCategory = useMemo(() => {
    const counts = new Map();
    for (const item of items) {
      counts.set(item.category_id, (counts.get(item.category_id) || 0) + 1);
    }
    return counts;
  }, [items]);

  return (
    <div className="animate-fade-in flex flex-1 flex-col bg-[#F8F6F1] text-[#1F1D1A]">
      {/* Charcoal Hero Section with Terracotta Accent */}
      <div className="relative overflow-hidden rounded-b-[2.25rem] bg-[#1F1D1A] text-[#FAF8F4] shadow-[0_14px_32px_rgba(31,29,26,0.18)]">
        {/* Background coffee image */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-50"
          style={{
            backgroundImage: `url(${settings.hero_image_url || ''})`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#141210]/92 via-[#181614]/72 to-[#12100E]/95" />

        {/* Top Bar */}
        <div className="relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pt-4">
          <span
            className={`inline-flex justify-self-start items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold backdrop-blur-md ${
              settings.is_open
                ? 'bg-[#2E5A44]/85 text-[#EBF3EE] ring-1 ring-white/20'
                : 'bg-rose-900/80 text-rose-100 ring-1 ring-white/20'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                settings.is_open ? 'bg-emerald-300 animate-pulse' : 'bg-rose-300'
              }`}
            />
            {settings.is_open ? 'Open Now' : 'Closed'}
          </span>

          <span className="justify-self-center whitespace-nowrap rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[9px] font-bold uppercase tracking-[0.22em] text-[#EAE4DB] backdrop-blur-md">
            {settings.sub_brand || 'CAFÉ & MORE'}
          </span>

          <button
            type="button"
            onClick={onOpenCart}
            className="relative flex h-9 w-9 justify-self-end items-center justify-center rounded-full bg-white/15 text-[#FAF8F4] ring-1 ring-white/20 backdrop-blur-md transition hover:bg-white/25"
            aria-label="Open Cart"
          >
            <ShoppingCart className="h-4.5 w-4.5" />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B85028] px-1 text-[9px] font-bold text-white ring-2 ring-[#1F1D1A]">
                {cartCount}
              </span>
            )}
          </button>
        </div>

        {/* Center Hero Copy */}
        <div className="relative z-10 flex flex-col items-center px-5 pb-7 pt-4 text-center">
          <span className="font-display text-xs italic tracking-wider text-[#E89B7B]">
            Welcome to
          </span>

          <div className="relative mt-1.5 flex w-full max-w-[270px] items-center justify-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 inset-y-2 rounded-full bg-[#E51919]/15 blur-2xl"
            />
            {!logoFailed ? (
              <img
                src="/images/rcx-logo.png"
                alt={settings.cafe_name || 'RC X Factor'}
                onError={() => setLogoFailed(true)}
                className="relative z-10 h-auto w-full object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.85)]"
              />
            ) : (
              <h1 className="font-display relative z-10 text-[34px] font-bold italic leading-tight tracking-tight text-white drop-shadow-sm">
                {settings.cafe_name}
              </h1>
            )}
          </div>

          <div className="my-3 flex items-center gap-2">
            <span className="h-px w-8 bg-[#E89B7B]/60" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#EAE4DB]">
              {settings.hero_subtitle || 'Sip • Savor • Smile'}
            </p>
            <span className="h-px w-8 bg-[#E89B7B]/60" />
          </div>

          <button
            type="button"
            onClick={onExploreMenu}
            className="mt-1 inline-flex items-center gap-2 rounded-full bg-[#B85028] px-6 py-2.5 text-xs font-bold tracking-wide text-white shadow-[0_6px_20px_rgba(184,80,40,0.4)] transition hover:bg-[#9F421E] active:scale-95"
          >
            Explore Full Menu
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Closed Storefront Banner */}
      {settings.is_open === false && (
        <div className="mx-4 mt-4 flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900">
          <Clock className="h-4 w-4 shrink-0 text-rose-600" />
          <p className="font-semibold">
            We&apos;re currently closed for new orders. Feel free to browse our menu!
          </p>
        </div>
      )}

      {/* Recent Order 1-Tap Reorder */}
      {recentOrders.length > 0 && onReorder && (
        <div className="mx-4 mt-4 rounded-2xl border border-[#E7E2D9] bg-white p-3.5 shadow-xs">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#2E5A44]">
                Order Again • {recentOrders[0].orderId}
              </p>
              <p className="mt-0.5 truncate text-xs font-bold text-[#1F1D1A]">
                {(recentOrders[0].items || [])
                  .map((i) => `${i.quantity}× ${i.name}`)
                  .join(', ')}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-[#6C665E]">
                {formatCurrency(recentOrders[0].total, settings.currency_symbol || '₹')}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => onReorder(recentOrders[0])}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#2E5A44] px-3.5 py-2 text-[11px] font-bold text-white shadow-xs transition hover:bg-[#234735]"
              >
                <RotateCcw className="h-3 w-3" />
                Reorder
              </button>
              {onDismissRecentOrder && (
                <button
                  type="button"
                  onClick={() => onDismissRecentOrder(recentOrders[0])}
                  aria-label="Remove recent order"
                  title="Remove"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E7E2D9] bg-[#F8F6F1] text-[#6C665E] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Error Strip */}
      {error && (
        <div className="mx-4 mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900">
          <p className="font-bold">{error}</p>
          {String(error).toLowerCase().includes('permission') && (
            <p className="mt-1 text-rose-800">
              Publish <code>firebase/firestore.rules</code> in Firebase Console →
              Firestore → Rules.
            </p>
          )}
        </div>
      )}

      {/* Our Categories 2-Column Photo Grid */}
      <section className="flex-1 px-4 pb-6 pt-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#B85028]">
              Explore Menu
            </p>
            <h2 className="mt-0.5 text-xl font-extrabold tracking-tight text-[#1F1D1A]">
              Our Categories
            </h2>
          </div>
          <span className="rounded-full bg-[#EBF3EE] px-2.5 py-1 text-[10px] font-bold text-[#2E5A44]">
            {activeCategories.length} Categories
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3.5">
          {activeCategories.map((cat) => {
            const count = itemCountByCategory.get(cat.id) || 0;
            const useContain = shouldContainCategoryImage(cat, imageRatios[cat.id]);

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`group relative h-40 overflow-hidden rounded-[22px] border border-white text-left shadow-[0_8px_20px_rgba(31,29,26,0.08)] ring-1 ring-[#E7E2D9] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_26px_rgba(31,29,26,0.14)] active:scale-[0.98] ${
                  useContain ? 'bg-[#141210]' : 'bg-white'
                }`}
              >
                {cat.image_url ? (
                  useContain ? (
                    <>
                      <img
                        src={cat.image_url}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover blur-2xl"
                      />
                      <div
                        className={`absolute inset-x-2 top-2 z-[1] flex items-center justify-center overflow-hidden ${
                          count > 0 ? 'bottom-15' : 'bottom-12'
                        }`}
                      >
                        <img
                          src={cat.image_url}
                          alt={cat.name}
                          loading="lazy"
                          decoding="async"
                          onLoad={(e) => handleCategoryImageLoad(cat.id, e)}
                          className="max-h-full max-w-full object-contain transition duration-500 group-hover:scale-105"
                        />
                      </div>
                    </>
                  ) : (
                    <img
                      src={cat.image_url}
                      alt={cat.name}
                      loading="lazy"
                      decoding="async"
                      onLoad={(e) => handleCategoryImageLoad(cat.id, e)}
                      style={{ objectPosition: cat.image_position || 'center' }}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-108"
                    />
                  )
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-[#3A352F] to-[#1F1D1A]" />
                )}

                <div
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1F1D1A]/85 via-transparent to-transparent ${
                    useContain ? 'z-[1]' : ''
                  }`}
                />

                {/* Clean Frosted Charcoal Pill Bar */}
                <div className="absolute inset-x-2 bottom-2 z-[2] flex items-center justify-between gap-1.5 rounded-2xl border border-white/20 bg-[#1F1D1A]/75 px-2.5 py-2 text-white backdrop-blur-md">
                  <div className="min-w-0">
                    <span className="block truncate text-[13px] font-bold leading-tight tracking-normal">
                      {cat.name}
                    </span>
                    {count > 0 && (
                      <span className="mt-0.5 block text-[10px] font-medium text-[#E5DFD6]">
                        {count} item{count > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20 text-white transition group-hover:bg-[#B85028]">
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Floating Mini Cart Strip */}
      <MiniCartBar
        cartCount={cartCount}
        cartSubtotal={cartSubtotal}
        currency={settings.currency_symbol || '₹'}
        onOpenCart={onOpenCart}
      />
    </div>
  );
});

export default HomeView;