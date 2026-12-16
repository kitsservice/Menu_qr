import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Clock,
  CreditCard,
  FileText,
  MapPin,
  Phone,
  ShoppingBag,
  Smartphone,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import { formatCurrency, getOrderEtaInfo } from '../utils/whatsapp';

export default function CheckoutView({
  settings,
  totals,
  initialTableNumber = '',
  onBack,
  onPlaceOrder,
}) {
  const [orderMode, setOrderMode] = useState('Dine-In');
  const [tableNumber, setTableNumber] = useState(initialTableNumber);
  const [customerLocation, setCustomerLocation] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI / Google Pay');
  const [errorMsg, setErrorMsg] = useState('');

  const currency = settings.currency_symbol || '₹';
  const etaInfo = getOrderEtaInfo(orderMode, settings);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!settings.whatsapp_number?.trim()) {
      setErrorMsg('Café WhatsApp number is not configured in Admin yet.');
      return;
    }
    if (!settings.is_open) {
      setErrorMsg('Sorry, the café is currently closed for new orders.');
      return;
    }
    setErrorMsg('');
    const trimmedTable = tableNumber.trim();
    const orderType =
      orderMode === 'Dine-In' && trimmedTable
        ? `Dine-In (Table ${trimmedTable})`
        : orderMode;
    onPlaceOrder({
      customerName,
      customerPhone,
      orderType,
      customerLocation: orderMode === 'Takeaway' ? customerLocation.trim() : '',
      notes,
      paymentMethod,
      estimatedTime: etaInfo?.summaryText || '',
      estimatedTimeLabel: etaInfo?.label || '',
    });
  };

  return (
    <div className="animate-fade-in flex flex-1 flex-col bg-[#F8F6F1] text-[#1F1D1A]">
      {/* Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#E7E2D9] bg-[#F8F6F1]/95 px-4 pb-3 pt-4 backdrop-blur-md">
        <button
          type="button"
          onClick={onBack}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#1F1D1A] ring-1 ring-[#E7E2D9] hover:bg-[#F3EFE6]"
          aria-label="Back to Cart"
        >
          <ArrowLeft className="h-4.5 w-4.5" />
        </button>

        <h1 className="text-lg font-extrabold tracking-tight text-[#1F1D1A]">
          Checkout
        </h1>

        <div className="w-9" />
      </header>

      <form
        onSubmit={handleSubmit}
        className="flex flex-1 flex-col justify-between px-4 pb-6 pt-4"
      >
        <div className="space-y-5">
          {/* Order Type & Table */}
          <div>
            <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#6C665E]">
              Order Type
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'Dine-In', icon: UtensilsCrossed },
                { id: 'Takeaway', icon: ShoppingBag },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = orderMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setOrderMode(opt.id)}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                      active
                        ? 'border-[#B85028] bg-[#B85028] text-white shadow-sm'
                        : 'border-[#E7E2D9] bg-white text-[#433E37] hover:bg-[#F3EFE6]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {opt.id}
                  </button>
                );
              })}
            </div>
            {orderMode === 'Dine-In' ? (
              <input
                type="text"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                placeholder="Table Number (e.g. 4)"
                className="mt-2.5 w-full rounded-xl border border-[#E7E2D9] bg-white px-3.5 py-2.5 text-sm text-[#1F1D1A] placeholder-[#9E978D] outline-none focus:border-[#B85028]"
              />
            ) : (
              <div className="relative mt-2.5">
                <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C665E]" />
                <input
                  type="text"
                  value={customerLocation}
                  onChange={(e) => setCustomerLocation(e.target.value)}
                  placeholder="Exact Location / Landmark"
                  className="w-full rounded-xl border border-[#E7E2D9] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1F1D1A] placeholder-[#9E978D] outline-none focus:border-[#B85028]"
                />
              </div>
            )}

            {etaInfo && (
              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#E7E2D9] bg-[#EBF3EE]/70 px-3.5 py-2.5 text-xs">
                <span className="flex items-center gap-2 font-semibold text-[#1F1D1A]">
                  <Clock className="h-4 w-4 shrink-0 text-[#2E5A44]" />
                  <span>{etaInfo.label}</span>
                </span>
                <span className="shrink-0 font-extrabold text-[#2E5A44]">
                  {etaInfo.durationText} • by ~{etaInfo.readyAt}
                </span>
              </div>
            )}
          </div>

          {/* Your Details */}
          <div>
            <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#6C665E]">
              Your Details
            </h2>
            <div className="space-y-2.5">
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C665E]" />
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Name"
                  className="w-full rounded-xl border border-[#E7E2D9] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1F1D1A] placeholder-[#9E978D] outline-none focus:border-[#B85028]"
                />
              </div>

              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C665E]" />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Phone Number"
                  className="w-full rounded-xl border border-[#E7E2D9] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1F1D1A] placeholder-[#9E978D] outline-none focus:border-[#B85028]"
                />
              </div>

              <div className="relative">
                <FileText className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#6C665E]" />
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Special Requests? (e.g. less sugar, extra hot)"
                  className="w-full rounded-xl border border-[#E7E2D9] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1F1D1A] placeholder-[#9E978D] outline-none focus:border-[#B85028]"
                />
              </div>

              {/* 1-tap quick request chips */}
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {['Less Sugar', 'Extra Hot', 'Less Ice', 'Extra Spicy'].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setNotes((prev) =>
                        prev.includes(tag)
                          ? prev
                          : prev.trim()
                            ? `${prev.trim()}, ${tag}`
                            : tag
                      )
                    }
                    className="rounded-full border border-[#E7E2D9] bg-white px-2.5 py-1 text-[10px] font-bold text-[#433E37] hover:border-[#B85028] hover:text-[#B85028]"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Payment Method Preference */}
          <div>
            <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#6C665E]">
              Payment Method
            </h2>
            <div className="space-y-2 rounded-2xl border border-[#E7E2D9] bg-white p-2">
              {[
                { id: 'UPI / Google Pay', icon: Smartphone },
                { id: 'Card Payment', icon: CreditCard },
                { id: 'Pay at Counter (Cash)', icon: Banknote },
              ].map((method) => {
                const Icon = method.icon;
                const active = paymentMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setPaymentMethod(method.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition ${
                      active
                        ? 'bg-[#EBF3EE] text-[#1F1D1A]'
                        : 'text-[#6C665E] hover:bg-[#F8F6F1]'
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                        active ? 'border-[#2E5A44]' : 'border-[#C2BBB0]'
                      }`}
                    >
                      {active && (
                        <span className="h-2 w-2 rounded-full bg-[#2E5A44]" />
                      )}
                    </span>
                    <Icon className="h-4 w-4 text-[#2E5A44]" />
                    <span>{method.id}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 px-1 text-xs leading-relaxed text-[#6C665E]">
              Your order &amp; payment choice will open in WhatsApp to send directly to
              the café.
            </p>
          </div>

          {errorMsg && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Place Order CTA */}
        <div className="mt-6 pt-2">
          <button
            type="submit"
            disabled={!settings.is_open}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#B85028] px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#9F421E] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            <span>
              Place Order via WhatsApp • {formatCurrency(totals.total, currency)}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
