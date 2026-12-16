import { memo } from 'react';
import { Home, ShoppingCart } from 'lucide-react';
import { LeafEmblemIcon } from './BrewLogo';

const BottomNav = memo(function BottomNav({ activeScreen, cartCount, onNavigate }) {
  const isActive = (name) => activeScreen === name;

  return (
    <nav className="sticky bottom-0 z-40 border-t border-[#E7E2D9] bg-white/95 px-6 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-6px_22px_rgba(31,29,26,0.06)] backdrop-blur-md">
      <div className="relative grid grid-cols-3 items-center">
        {/* Left: Home */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold transition ${
            isActive('home') ? 'text-[#B85028]' : 'text-[#6C665E] hover:text-[#1F1D1A]'
          }`}
        >
          <Home className={`h-5 w-5 ${isActive('home') ? 'stroke-[2.4]' : ''}`} />
          <span>Home</span>
        </button>

        {/* Center: Raised Terracotta Emblem -> Our Menu */}
        <button
          type="button"
          onClick={() => onNavigate('menu')}
          className="flex flex-col items-center gap-0.5"
        >
          <span
            className={`-mt-7 flex h-13 w-13 items-center justify-center rounded-full border-4 border-[#F8F6F1] shadow-[0_6px_18px_rgba(184,80,40,0.32)] transition hover:scale-105 active:scale-95 ${
              isActive('menu') ? 'bg-[#9F421E]' : 'bg-[#B85028]'
            }`}
          >
            <LeafEmblemIcon className="h-6 w-6 text-white" />
          </span>
          <span
            className={`text-[11px] font-semibold ${
              isActive('menu') ? 'text-[#B85028]' : 'text-[#6C665E]'
            }`}
          >
            Menu
          </span>
        </button>

        {/* Right: Cart */}
        <button
          type="button"
          onClick={() => onNavigate('cart')}
          className={`relative flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold transition ${
            isActive('cart') ? 'text-[#B85028]' : 'text-[#6C665E] hover:text-[#1F1D1A]'
          }`}
        >
          <div className="relative">
            <ShoppingCart
              className={`h-5 w-5 ${isActive('cart') ? 'stroke-[2.4]' : ''}`}
            />
            {cartCount > 0 && (
              <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2E5A44] px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </div>
          <span>Cart</span>
        </button>
      </div>
    </nav>
  );
});

export default BottomNav;