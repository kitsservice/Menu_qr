import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMenuData } from '../hooks/useMenuData';
import SplashScreen from '../components/SplashScreen';
import HomeView from '../components/HomeView';
import MenuView from '../components/MenuView';
import ItemDetailView from '../components/ItemDetailView';
import CartView from '../components/CartView';
import CheckoutView from '../components/CheckoutView';
import OrderSuccessView from '../components/OrderSuccessView';
import BottomNav from '../components/BottomNav';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  generateOrderId,
} from '../utils/whatsapp';
import { saveOrderRecord } from '../services/menuService';

const CART_STORAGE_KEY = 'brew_house_cart_v1';
const FAVORITES_STORAGE_KEY = 'brew_house_favorites_v1';
const RECENT_ORDERS_STORAGE_KEY = 'brew_house_recent_orders_v1';

function buildCartKey(itemId, selectedVariant, selectedAddons, itemNote = '') {
  const variantKey = selectedVariant?.name || 'none';
  const addonsKey = (selectedAddons || [])
    .map((a) => a.name)
    .sort()
    .join(',');
  const noteKey = itemNote.trim().toLowerCase();
  return `${itemId}::${variantKey}::${addonsKey}::${noteKey}`;
}

function readJsonStorage(storage, key, fallback) {
  try {
    const saved = storage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

export default function CustomerMenu() {
  const { settings, categories, items, loading, error } = useMenuData();

  const [splashDone, setSplashDone] = useState(false);
  const [screen, setScreen] = useState('home'); // home | menu | detail | cart | checkout | success
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [activeItem, setActiveItem] = useState(null);
  const [appliedPromo, setAppliedPromo] = useState('');
  const [checkoutTotals, setCheckoutTotals] = useState({
    subtotal: 0,
    gstAmount: 0,
    discountAmount: 0,
    total: 0,
  });
  const [placedOrder, setPlacedOrder] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef(null);
  const [initialTableNumber] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (params.get('table') || params.get('t') || '').trim();
    } catch {
      return '';
    }
  });

  const [cart, setCart] = useState(() =>
    readJsonStorage(sessionStorage, CART_STORAGE_KEY, [])
  );
  const [favorites, setFavorites] = useState(() =>
    readJsonStorage(localStorage, FAVORITES_STORAGE_KEY, [])
  );
  const [recentOrders, setRecentOrders] = useState(() =>
    readJsonStorage(localStorage, RECENT_ORDERS_STORAGE_KEY, [])
  );

  useEffect(() => {
    const timer = setTimeout(() => setSplashDone(true), 850);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => () => clearTimeout(toastTimerRef.current), []);

  useEffect(() => {
    if (settings.cafe_name) {
      document.title = `${settings.cafe_name} — Digital Menu`;
    }
  }, [settings.cafe_name]);

  useEffect(() => {
    try {
      sessionStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // ignore storage quota errors
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(
        RECENT_ORDERS_STORAGE_KEY,
        JSON.stringify(recentOrders)
      );
    } catch {
      // ignore storage quota errors
    }
  }, [recentOrders]);

  const showToast = useCallback((msg) => {
    clearTimeout(toastTimerRef.current);
    setToastMsg(msg);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2000);
  }, []);

  const categoryById = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const { cartCount, cartSubtotal } = useMemo(() => {
    let count = 0;
    let subtotal = 0;
    for (const entry of cart) {
      count += entry.quantity;
      subtotal += entry.unitPrice * entry.quantity;
    }
    return { cartCount: count, cartSubtotal: subtotal };
  }, [cart]);

  const handleAddConfigured = useCallback(
    ({ item, selectedVariant, selectedAddons, itemNote = '', quantity, unitPrice }) => {
      const cartKey = buildCartKey(item.id, selectedVariant, selectedAddons, itemNote);
      const trimmedNote = itemNote.trim();

      setCart((prev) => {
        const existingIdx = prev.findIndex((c) => c.cartKey === cartKey);
        if (existingIdx >= 0) {
          return prev.map((c, idx) =>
            idx === existingIdx ? { ...c, quantity: c.quantity + quantity } : c
          );
        }
        return [
          ...prev,
          {
            cartKey,
            item,
            selectedVariant,
            selectedAddons,
            itemNote: trimmedNote,
            quantity,
            unitPrice,
          },
        ];
      });

      showToast(`Added ${item.name} to cart`);
      setScreen('menu');
    },
    [showToast]
  );

  const handleQuickAdd = useCallback(
    (item) => {
      const cartKey = buildCartKey(item.id, null, [], '');
      setCart((prev) => {
        const existingIdx = prev.findIndex((c) => c.cartKey === cartKey);
        if (existingIdx >= 0) {
          return prev.map((c, idx) =>
            idx === existingIdx ? { ...c, quantity: c.quantity + 1 } : c
          );
        }
        return [
          ...prev,
          {
            cartKey,
            item,
            selectedVariant: null,
            selectedAddons: [],
            itemNote: '',
            quantity: 1,
            unitPrice: Number(item.price || 0),
          },
        ];
      });
      showToast(`Added ${item.name} to cart`);
    },
    [showToast]
  );

  const handleDecrementSimple = useCallback((item) => {
    const cartKey = buildCartKey(item.id, null, [], '');
    setCart((prev) =>
      prev
        .map((c) => (c.cartKey === cartKey ? { ...c, quantity: c.quantity - 1 } : c))
        .filter((c) => c.quantity > 0)
    );
  }, []);

  const handleUpdateQty = useCallback((cartKey, nextQty) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((c) => c.cartKey !== cartKey));
      return;
    }
    setCart((prev) =>
      prev.map((c) => (c.cartKey === cartKey ? { ...c, quantity: nextQty } : c))
    );
  }, []);

  const handleRemoveItem = useCallback((cartKey) => {
    setCart((prev) => prev.filter((c) => c.cartKey !== cartKey));
  }, []);

  const handleClearCart = useCallback(() => setCart([]), []);

  const handleToggleFavorite = useCallback((itemId) => {
    setFavorites((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  }, []);

  const handlePlaceOrder = useCallback(
    ({
      customerName,
      customerPhone,
      orderType,
      customerLocation,
      locationMapUrl,
      insideBillMart,
      notes,
      paymentMethod,
      estimatedTime,
      estimatedTimeLabel,
    }) => {
      const orderId = generateOrderId(settings.order_id_prefix);
      const message = buildWhatsAppOrderMessage({
        orderId,
        cafeName: settings.cafe_name,
        currency: settings.currency_symbol || '₹',
        customerName,
        customerPhone,
        orderType,
        customerLocation,
        locationMapUrl,
        insideBillMart,
        paymentMethod,
        estimatedTime,
        notes,
        cartItems: cart,
        subtotal: checkoutTotals.subtotal,
        gstAmount: checkoutTotals.gstAmount,
        discountAmount: checkoutTotals.discountAmount,
        total: checkoutTotals.total,
      });

      const createdAt = new Date().toISOString();
      const orderItemsSummary = cart.map((entry) => {
        const parts = [];
        if (entry.selectedVariant?.name) parts.push(entry.selectedVariant.name);
        if (entry.selectedAddons?.length) {
          parts.push(entry.selectedAddons.map((a) => `+${a.name}`).join(', '));
        }
        if (entry.itemNote) parts.push(entry.itemNote);
        return {
          itemId: entry.item.id,
          name: entry.item.name,
          quantity: entry.quantity,
          unitPrice: entry.unitPrice,
          lineTotal: entry.unitPrice * entry.quantity,
          details: parts.join(', '),
          selectedVariant: entry.selectedVariant || null,
          selectedAddons: entry.selectedAddons || [],
          itemNote: entry.itemNote || '',
        };
      });

      // Persist order record asynchronously so WhatsApp checkout is never blocked
      saveOrderRecord({
        orderId,
        customerName,
        customerPhone,
        orderType,
        customerLocation,
        locationMapUrl,
        insideBillMart,
        paymentMethod,
        estimatedTime,
        notes,
        items: orderItemsSummary,
        subtotal: checkoutTotals.subtotal,
        gstAmount: checkoutTotals.gstAmount,
        discountAmount: checkoutTotals.discountAmount,
        total: checkoutTotals.total,
        createdAt,
      }).catch(() => {});

      setRecentOrders((prev) =>
        [
          {
            orderId,
            createdAt,
            total: checkoutTotals.total,
            items: orderItemsSummary,
          },
          ...prev,
        ].slice(0, 3)
      );

      const waUrl = buildWhatsAppUrl(settings.whatsapp_number, message);
      setPlacedOrder({
        orderId,
        total: checkoutTotals.total,
        orderType,
        estimatedTime,
        estimatedTimeLabel,
        message,
        waUrl,
        createdAt,
      });
      setCart([]);
      setAppliedPromo('');
      setScreen('success');
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    },
    [
      settings.cafe_name,
      settings.currency_symbol,
      settings.whatsapp_number,
      settings.order_id_prefix,
      cart,
      checkoutTotals,
    ]
  );

  const handleReorder = useCallback(
    (recentOrder) => {
      const itemMap = new Map(items.map((it) => [it.id, it]));
      const restored = [];
      let skipped = 0;

      for (const savedEntry of recentOrder.items || []) {
        const liveItem = itemMap.get(savedEntry.itemId);
        if (!liveItem || liveItem.is_available === false) {
          skipped += 1;
          continue;
        }
        const selectedVariant = savedEntry.selectedVariant || null;
        const selectedAddons = Array.isArray(savedEntry.selectedAddons)
          ? savedEntry.selectedAddons
          : [];
        const itemNote = savedEntry.itemNote || '';
        const unitPrice =
          Number(liveItem.price || 0) +
          Number(selectedVariant?.priceDelta || 0) +
          selectedAddons.reduce((sum, a) => sum + Number(a.price || 0), 0);
        restored.push({
          cartKey: buildCartKey(
            liveItem.id,
            selectedVariant,
            selectedAddons,
            itemNote
          ),
          item: liveItem,
          selectedVariant,
          selectedAddons,
          itemNote,
          unitPrice,
          quantity: Math.max(1, Number(savedEntry.quantity || 1)),
        });
      }

      if (restored.length === 0) {
        showToast('Those items are currently unavailable.');
        return;
      }

      setCart(restored);
      setScreen('cart');
      showToast(
        skipped > 0
          ? `Added ${restored.length} available item(s) to cart.`
          : `Loaded ${recentOrder.orderId} into your cart.`
      );
    },
    [items, showToast]
  );

  const handleDismissRecentOrder = useCallback((recentOrder) => {
    setRecentOrders((prev) =>
      prev.filter(
        (entry) =>
          !(
            entry.orderId === recentOrder.orderId &&
            entry.createdAt === recentOrder.createdAt
          )
      )
    );
  }, []);

  const handleExploreMenu = useCallback(() => {
    setSelectedCategoryId('all');
    setScreen('menu');
  }, []);

  const handleSelectCategory = useCallback((catId) => {
    setSelectedCategoryId(catId);
    setScreen('menu');
  }, []);

  const handleOpenCart = useCallback(() => setScreen('cart'), []);
  const handleGoHome = useCallback(() => setScreen('home'), []);
  const handleGoMenu = useCallback(() => setScreen('menu'), []);

  const handleOpenItem = useCallback((item) => {
    setActiveItem(item);
    setScreen('detail');
  }, []);

  const handleProceedCheckout = useCallback((totals) => {
    setCheckoutTotals(totals);
    setScreen('checkout');
  }, []);

  const handleBottomNavigate = useCallback((target) => {
    if (target === 'menu') setSelectedCategoryId((prev) => prev || 'all');
    setScreen(target);
  }, []);

  const handleBackHomeFromSuccess = useCallback(() => {
    setPlacedOrder(null);
    setScreen('home');
  }, []);

  const activeCategory = activeItem ? categoryById.get(activeItem.category_id) : null;

  return (
    <div className="min-h-dvh w-full overflow-x-clip bg-[#F8F6F1] sm:bg-[#EDE9E0]">
      <div className="relative mx-auto flex min-h-dvh w-full max-w-full flex-col bg-[#F8F6F1] sm:max-w-md sm:shadow-2xl sm:ring-1 sm:ring-[#E7E2D9]">
        {(loading || !splashDone) ? (
          <SplashScreen settings={settings} />
        ) : screen === 'success' && placedOrder ? (
          <OrderSuccessView
            order={placedOrder}
            settings={settings}
            onBackHome={handleBackHomeFromSuccess}
          />
        ) : (
          <>
            {screen === 'home' && (
              <HomeView
                settings={settings}
                categories={categories}
                items={items}
                cartCount={cartCount}
                cartSubtotal={cartSubtotal}
                recentOrders={recentOrders}
                error={error}
                onExploreMenu={handleExploreMenu}
                onSelectCategory={handleSelectCategory}
                onOpenCart={handleOpenCart}
                onReorder={handleReorder}
                onDismissRecentOrder={handleDismissRecentOrder}
              />
            )}

            {screen === 'menu' && (
              <MenuView
                settings={settings}
                categories={categories}
                items={items}
                cart={cart}
                favorites={favorites}
                cartCount={cartCount}
                cartSubtotal={cartSubtotal}
                selectedCategoryId={selectedCategoryId}
                onSelectCategory={setSelectedCategoryId}
                onBack={handleGoHome}
                onOpenItem={handleOpenItem}
                onQuickAdd={handleQuickAdd}
                onDecrementSimple={handleDecrementSimple}
                onOpenCart={handleOpenCart}
              />
            )}

            {screen === 'detail' && activeItem && (
              <ItemDetailView
                item={activeItem}
                categoryById={categoryById}
                allItems={items}
                fallbackImage={activeCategory?.image_url || ''}
                fallbackPosition={activeCategory?.image_position || 'center'}
                currency={settings.currency_symbol || '₹'}
                cafeName={settings.cafe_name}
                prepTimeMins={settings.prep_time_mins}
                cartCount={cartCount}
                cartSubtotal={cartSubtotal}
                isFavorite={favorites.includes(activeItem.id)}
                onToggleFavorite={handleToggleFavorite}
                onBack={handleGoMenu}
                onOpenCart={handleOpenCart}
                onAddToCart={handleAddConfigured}
                onQuickAddPair={handleQuickAdd}
              />
            )}

            {screen === 'cart' && (
              <CartView
                cart={cart}
                categoryById={categoryById}
                settings={settings}
                appliedPromo={appliedPromo}
                onApplyPromo={setAppliedPromo}
                onBack={handleGoMenu}
                onExploreMenu={handleGoMenu}
                onUpdateQty={handleUpdateQty}
                onRemoveItem={handleRemoveItem}
                onClearCart={handleClearCart}
                onProceedCheckout={handleProceedCheckout}
              />
            )}

            {screen === 'checkout' && (
              <CheckoutView
                settings={settings}
                totals={checkoutTotals}
                initialTableNumber={initialTableNumber}
                onBack={handleOpenCart}
                onPlaceOrder={handlePlaceOrder}
              />
            )}

            {toastMsg && (
              <div className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#1F1D1A] px-4 py-2 text-xs font-bold text-[#FAF8F4] shadow-lg">
                {toastMsg}
              </div>
            )}

            {(screen === 'home' || screen === 'menu' || screen === 'cart') && (
              <BottomNav
                activeScreen={screen}
                cartCount={cartCount}
                onNavigate={handleBottomNavigate}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}