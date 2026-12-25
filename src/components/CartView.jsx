import { memo, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Coffee,
  Gift,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import MenuImage from './MenuImage';
import { formatCurrency } from '../utils/whatsapp';
import { shouldContainCategoryImage } from '../utils/imageFraming';

const CartView = memo(function CartView({
  cart,
  categoryById,
  settings,
  appliedPromo,
  onApplyPromo,
  onBack,
  onExploreMenu,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onProceedCheckout,
}) {
  const [promoOpen, setPromoOpen] = useState(false);
  const [promoInput, setPromoInput] = useState(appliedPromo || '');
  const [promoMsg, setPromoMsg] = useState('');

  const currency = settings.currency_symbol || '₹';
  const promoEnabled = settings.promo_enabled !== false;
  const expectedCode = promoEnabled
    ? (settings.promo_code || '').trim().toUpperCase()
    : '';
  const discountPercent = promoEnabled
    ? Number(settings.promo_discount_percent || 0)
    : 0;
  const minOrder = promoEnabled ? Number(settings.promo_min_order ?? 249) : 0;
  const gstPercent = Number(settings.gst_percent ?? 0);

  const subtotal = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.unitPrice * entry.quantity, 0),
    [cart]
  );

  const isPromoEligible = minOrder <= 0 || subtotal > minOrder;
  const isCodeMatched =
    Boolean(appliedPromo) &&
    Boolean(expectedCode) &&
    appliedPromo.toUpperCase() === expectedCode;
  const isPromoActive = isCodeMatched && isPromoEligible;
  const amountNeeded =
    minOrder > 0 && subtotal <= minOrder
      ? Math.max(1, Math.floor(minOrder) + 1 - subtotal)
      : 0;

  const { gstAmount, discountAmount, total } = useMemo(() => {
    const gst = Math.round((subtotal * gstPercent) / 100);
    const discount = isPromoActive ? Math.round((subtotal * discountPercent) / 100) : 0;
    return {
      gstAmount: gst,
      discountAmount: discount,
      total: Math.max(0, subtotal + gst - discount),
    };
  }, [subtotal, gstPercent, isPromoActive, discountPercent]);

  const handlePromoSubmit = (e) => {
    e.preventDefault();
    const cleaned = promoInput.trim().toUpperCase();
    if (!cleaned) {
      onApplyPromo('');
      setPromoMsg('');
      return;
    }
    if (expectedCode && cleaned === expectedCode) {
      if (!isPromoEligible) {
        onApplyPromo('');
        setPromoMsg(
          `Orders above ${formatCurrency(minOrder, currency)} required for ${cleaned} (${discountPercent}% off). Add ${formatCurrency(amountNeeded, currency)} more!`
        );
        return;
      }
      onApplyPromo(cleaned);
      setPromoMsg(`Applied ${cleaned} (${discountPercent}% off)!`);
    } else {
      setPromoMsg(
        expectedCode
          ? minOrder > 0
            ? `Invalid code. Use ${expectedCode} on orders above ${formatCurrency(minOrder, currency)} for ${discountPercent}% off.`
            : `Invalid code. Try ${expectedCode} for ${discountPercent}% off!`
          : 'No promo codes active today.'
      );
    }
  };

  return (
    <div className="animate-fade-in flex flex-1 flex-col bg-[#F8F6F1] text-[#1F1D1A]">
      {/* Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#E7E2D9] bg-[#F8F6F1]/95 px-4 pb-3 pt-4 backdrop-blur-md">
        <button
          type="button"
          onClick={onBack}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#1F1D1A] ring-1 ring-[#E7E2D9] hover:bg-[#F3EFE6]"
          aria-label="Back"
        >
          <ArrowLeft className="h-4.5 w-4.5" />
        </button>

        <h1 className="text-lg font-extrabold tracking-tight text-[#1F1D1A]">
          Your Cart
        </h1>

        {cart.length > 0 ? (
          <button
            type="button"
            onClick={onClearCart}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#6C665E] ring-1 ring-[#E7E2D9] hover:text-rose-700"
            aria-label="Clear Cart"
            title="Clear Cart"
          >
            <Trash2 className="h-4.5 w-4.5" />
          </button>
        ) : (
          <div className="w-9" />
        )}
      </header>

      {cart.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#EBF3EE] text-[#2E5A44]">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold tracking-tight text-[#1F1D1A]">
            Your Cart is Empty
          </h2>
          <p className="mt-2 max-w-[260px] text-balance text-[13px] leading-relaxed text-[#6C665E]">
            Add your favourite coffee, snacks, or shakes from our menu to order via
            WhatsApp.
          </p>
          <button
            type="button"
            onClick={onExploreMenu}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#B85028] px-6 py-3 text-xs font-bold text-white shadow-sm hover:bg-[#9F421E]"
          >
            Explore Menu
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between px-4 pb-6 pt-4">
          {/* Items List */}
          <div className="space-y-3">
            {cart.map((entry) => {
              const cat = categoryById?.get(entry.item.category_id);
              const thumbUrl = entry.item.image_url || cat?.image_url || '';
              const thumbPos =
                entry.item.image_position || cat?.image_position || 'center';
              const catFallbackFit = shouldContainCategoryImage(cat) ? 'contain' : 'cover';
              const thumbFit = entry.item.image_url ? entry.item.image_fit : catFallbackFit;

              return (
                <div
                  key={entry.cartKey}
                  className="flex items-start gap-3 rounded-2xl border border-[#E7E2D9] bg-white p-3 shadow-sm"
                >
                  {thumbUrl ? (
                    <MenuImage
                      src={thumbUrl}
                      alt={entry.item.name}
                      fit={thumbFit}
                      position={thumbPos}
                      className={`h-18 w-18 shrink-0 rounded-xl ${
                        thumbFit === 'contain' ? 'border border-[#E7E2D9]' : ''
                      }`}
                    />
                  ) : (
                    <div className="flex h-18 w-18 shrink-0 items-center justify-center rounded-xl bg-[#F3EFE6] text-[#8C847A]">
                      <Coffee className="h-6 w-6" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate text-sm font-bold tracking-tight text-[#1F1D1A]">
                        {entry.item.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(entry.cartKey)}
                        className="text-[#8C847A] hover:text-rose-700"
                        aria-label="Remove item"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {(entry.selectedVariant ||
                      entry.selectedAddons?.length > 0 ||
                      entry.itemNote) && (
                      <p className="mt-0.5 text-[11px] text-[#6C665E]">
                        {[
                          entry.selectedVariant?.name
                            ? `(${entry.selectedVariant.name})`
                            : null,
                          ...(entry.selectedAddons || []).map((a) => `+ ${a.name}`),
                          entry.itemNote ? `Note: ${entry.itemNote}` : null,
                        ]
                          .filter(Boolean)
                          .join(' • ')}
                      </p>
                    )}

                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-sm font-extrabold text-[#1F1D1A]">
                        {formatCurrency(entry.unitPrice * entry.quantity, currency)}
                      </span>

                      <div className="inline-flex items-center gap-2 rounded-full border border-[#E7E2D9] bg-[#F8F6F1] px-2.5 py-1">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(entry.cartKey, entry.quantity - 1)}
                          className="text-[#B85028]"
                          aria-label="Decrease"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-4 text-center text-xs font-bold text-[#1F1D1A]">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(entry.cartKey, entry.quantity + 1)}
                          className="text-[#B85028]"
                          aria-label="Increase"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Totals & Actions */}
          <div className="mt-6 space-y-4">
            <div className="space-y-2 border-t border-[#E7E2D9] pt-3.5 text-sm">
              <div className="flex items-center justify-between text-[#6C665E]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#1F1D1A]">
                  {formatCurrency(subtotal, currency)}
                </span>
              </div>

              {gstPercent > 0 && (
                <div className="flex items-center justify-between text-[#6C665E]">
                  <span>GST ({gstPercent}%)</span>
                  <span className="font-semibold text-[#1F1D1A]">
                    {formatCurrency(gstAmount, currency)}
                  </span>
                </div>
              )}

              {discountAmount > 0 && (
                <div className="flex items-center justify-between text-[#2E5A44]">
                  <span>Promo ({appliedPromo})</span>
                  <span className="font-semibold">
                    -{formatCurrency(discountAmount, currency)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-[#E7E2D9] pt-2.5 text-base font-extrabold text-[#1F1D1A]">
                <span>Total</span>
                <span>{formatCurrency(total, currency)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onProceedCheckout({
                  subtotal,
                  gstAmount,
                  discountAmount,
                  total,
                })
              }
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#B85028] px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#9F421E] active:scale-[0.99]"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            {/* Promo Code Pill (only shown when enabled by Admin and order exceeds minimum) */}
            {promoEnabled && expectedCode && discountPercent > 0 && isPromoEligible && (
              <div>
                <button
                  type="button"
                  onClick={() => setPromoOpen((v) => !v)}
                  className="flex w-full items-center justify-between gap-2 rounded-2xl border border-[#E7E2D9] bg-white px-4 py-3 text-xs font-bold text-[#1F1D1A] transition hover:bg-[#F3EFE6]/60"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Gift className="h-4 w-4 shrink-0 text-[#2E5A44]" />
                    <span className="truncate">
                      {isPromoActive
                        ? `Promo Applied: ${appliedPromo} (${discountPercent}% off)`
                        : minOrder > 0
                          ? `Apply Promo Code (Above ${formatCurrency(minOrder, currency)} • ${discountPercent}% off)`
                          : `Apply Promo Code (${discountPercent}% off)`}
                    </span>
                  </span>
                  <ChevronRight
                    className={`h-4 w-4 shrink-0 text-[#6C665E] transition ${
                      promoOpen ? 'rotate-90' : ''
                    }`}
                  />
                </button>

                {promoOpen && (
                  <form onSubmit={handlePromoSubmit} className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder={`Enter code (${expectedCode})`}
                      className="min-w-0 flex-1 rounded-xl border border-[#DFD8CE] bg-white px-3 py-2 text-xs uppercase outline-none focus:border-[#B85028]"
                    />
                    <button
                      type="submit"
                      className="shrink-0 rounded-xl bg-[#2E5A44] px-4 py-2 text-xs font-bold text-white"
                    >
                      Apply
                    </button>
                  </form>
                )}

                {isCodeMatched && !isPromoEligible ? (
                  <p className="mt-1.5 px-1 text-[11px] font-semibold text-rose-700">
                    Promo {expectedCode} requires an order above{' '}
                    {formatCurrency(minOrder, currency)}. Add{' '}
                    {formatCurrency(amountNeeded, currency)} more to unlock{' '}
                    {discountPercent}% off.
                  </p>
                ) : promoMsg ? (
                  <p
                    className={`mt-1.5 px-1 text-[11px] font-semibold ${
                      isPromoActive ? 'text-[#2E5A44]' : 'text-rose-700'
                    }`}
                  >
                    {promoMsg}
                  </p>
                ) : null}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

export default CartView;