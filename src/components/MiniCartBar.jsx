import { memo } from 'react';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { formatCurrency } from '../utils/whatsapp';

const MiniCartBar = memo(function MiniCartBar({
  cartCount,
  cartSubtotal,
  currency = '₹',
  onOpenCart,
}) {
  if (!cartCount || cartCount <= 0) return null;

  return (
    <div className="pointer-events-none sticky bottom-[5.5rem] z-30 px-4 pb-2">
      <button
        type="button"
        onClick={onOpenCart}
        className="pointer-events-auto flex w-full items-center justify-between rounded-2xl border border-[#C39E7B] bg-gradient-to-r from-[#DFC5AD]/95 via-[#E8D2BD]/95 to-[#D6B79B]/95 px-4 py-3 text-[#2E180C] shadow-[0_10px_28px_rgba(78,42,20,0.18)] backdrop-blur-md transition hover:border-[#B08761] active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#7A3F21] shadow-2xs ring-1 ring-[#C39E7B]/70">
            <ShoppingBag className="h-4 w-4" />
          </span>
          <div className="text-left">
            <p className="text-[11px] font-semibold text-[#5A3622]">
              {cartCount} item{cartCount > 1 ? 's' : ''} in cart
            </p>
            <p className="text-sm font-extrabold text-[#2E180C]">
              {formatCurrency(cartSubtotal, currency)}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#7A3F21] shadow-xs ring-1 ring-[#C39E7B]">
          View Cart
          <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </button>
    </div>
  );
});

export default MiniCartBar;
