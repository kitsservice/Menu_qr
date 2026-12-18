import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  ExternalLink,
  FileText,
  Map,
  MapPin,
  Phone,
  ShoppingBag,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import { formatCurrency, getOrderEtaInfo } from '../utils/whatsapp';
import LocationMapModal from './LocationMapModal';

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
  const [insideBillMart, setInsideBillMart] = useState(null);
  const [locationCoords, setLocationCoords] = useState(null);
  const [locationMapUrl, setLocationMapUrl] = useState('');
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [invalidFields, setInvalidFields] = useState({});

  const currency = settings.currency_symbol || '₹';
  const etaInfo = getOrderEtaInfo(orderMode, settings, {
    insideBillMart: orderMode === 'Takeaway' && insideBillMart === true,
  });

  const clearFieldError = (field) => {
    if (invalidFields[field]) {
      setInvalidFields((prev) => ({ ...prev, [field]: false }));
    }
    if (errorMsg) setErrorMsg('');
  };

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

    const trimmedTable = tableNumber.trim();
    const trimmedLocation = customerLocation.trim();
    const trimmedName = customerName.trim();
    const phoneDigits = customerPhone.replace(/\D/g, '');

    const nextInvalid = {
      tableNumber: orderMode === 'Dine-In' && !trimmedTable,
      insideBillMart: orderMode === 'Takeaway' && insideBillMart === null,
      customerLocation: orderMode === 'Takeaway' && !trimmedLocation,
      customerName: !trimmedName,
      customerPhone: phoneDigits.length < 10,
    };

    if (Object.values(nextInvalid).some(Boolean)) {
      setInvalidFields(nextInvalid);
      if (nextInvalid.tableNumber) {
        setErrorMsg('Please enter your Table Number to place a Dine-In order.');
      } else if (nextInvalid.insideBillMart) {
        setErrorMsg('Please select YES or NO for Are you inside in BillMart Premises.');
      } else if (nextInvalid.customerLocation) {
        setErrorMsg('Please enter your Exact Location / Landmark for Takeaway.');
      } else if (nextInvalid.customerName) {
        setErrorMsg('Please enter your Name to place the order.');
      } else {
        setErrorMsg('Please enter a valid 10-digit Mobile Number to place the order.');
      }
      return;
    }

    setInvalidFields({});
    setErrorMsg('');
    const orderType =
      orderMode === 'Dine-In'
        ? `Dine-In (Table ${trimmedTable})`
        : orderMode;
    onPlaceOrder({
      customerName: trimmedName,
      customerPhone: customerPhone.trim(),
      orderType,
      customerLocation: orderMode === 'Takeaway' ? trimmedLocation : '',
      locationMapUrl:
        orderMode === 'Takeaway' && insideBillMart === false ? locationMapUrl : '',
      insideBillMart: orderMode === 'Takeaway' ? insideBillMart : null,
      notes,
      paymentMethod: '',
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
        noValidate
        className="flex flex-1 flex-col justify-between px-4 pb-6 pt-4"
      >
        <div className="space-y-5">
          {/* Order Type & Table */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#6C665E]">
                Order Type
              </h2>
              <span className="text-[11px] font-semibold text-[#B85028]">
                * Required
              </span>
            </div>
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
                    onClick={() => {
                      setOrderMode(opt.id);
                      setInvalidFields((prev) => ({
                        ...prev,
                        tableNumber: false,
                        insideBillMart: false,
                        customerLocation: false,
                      }));
                      if (errorMsg) setErrorMsg('');
                    }}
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
                required
                value={tableNumber}
                onChange={(e) => {
                  setTableNumber(e.target.value);
                  clearFieldError('tableNumber');
                }}
                placeholder="Table Number *"
                className={`mt-2.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#1F1D1A] placeholder-[#9E978D] outline-none focus:border-[#B85028] ${
                  invalidFields.tableNumber
                    ? 'border-rose-400 bg-rose-50/60'
                    : 'border-[#E7E2D9] bg-white'
                }`}
              />
            ) : (
              <div className="mt-2.5 space-y-2.5">
                <div
                  className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm transition-all ${
                    invalidFields.insideBillMart
                      ? 'border-rose-400 bg-rose-50/60'
                      : insideBillMart === true
                        ? 'border-[#2E5A44] bg-[#EBF3EE] shadow-xs ring-1 ring-[#2E5A44]/20'
                        : insideBillMart === false
                          ? 'border-rose-300 bg-rose-50/50 shadow-xs ring-1 ring-rose-200/70'
                          : 'border-[#E7E2D9] bg-white'
                  }`}
                >
                  <span
                    className={`text-sm ${
                      insideBillMart === true
                        ? 'font-bold text-[#2E5A44]'
                        : insideBillMart === false
                          ? 'font-bold text-rose-700'
                          : 'font-medium text-[#1F1D1A]'
                    }`}
                  >
                    Are you inside in BillMart Premises?
                  </span>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setInsideBillMart(true);
                        clearFieldError('insideBillMart');
                      }}
                      className={`rounded-full border px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wide transition ${
                        insideBillMart === true
                          ? 'border-[#2E5A44] bg-[#2E5A44] text-white shadow-xs'
                          : insideBillMart === false
                            ? 'border-[#E7E2D9] bg-white text-[#6C665E] hover:border-[#2E5A44]/50 hover:text-[#2E5A44]'
                            : 'border-[#2E5A44]/40 bg-[#EBF3EE]/70 text-[#2E5A44] hover:bg-[#EBF3EE]'
                      }`}
                    >
                      YES
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setInsideBillMart(false);
                        clearFieldError('insideBillMart');
                      }}
                      className={`rounded-full border px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wide transition ${
                        insideBillMart === false
                          ? 'border-rose-600 bg-rose-600 text-white shadow-xs'
                          : insideBillMart === true
                            ? 'border-[#E7E2D9] bg-white text-[#6C665E] hover:border-rose-300 hover:text-rose-700'
                            : 'border-rose-300 bg-rose-50/80 text-rose-700 hover:bg-rose-100'
                      }`}
                    >
                      NO
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C665E]" />
                  <input
                    type="text"
                    required
                    value={customerLocation}
                    onChange={(e) => {
                      setCustomerLocation(e.target.value);
                      clearFieldError('customerLocation');
                    }}
                    placeholder="Exact Location / Landmark *"
                    className={`w-full rounded-xl border py-2.5 pl-10 pr-3.5 text-sm text-[#1F1D1A] placeholder-[#9E978D] outline-none focus:border-[#B85028] ${
                      invalidFields.customerLocation
                        ? 'border-rose-400 bg-rose-50/60'
                        : 'border-[#E7E2D9] bg-white'
                    }`}
                  />
                </div>

                {insideBillMart === false && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setIsMapOpen(true)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#B85028]/45 bg-[#FDF3EE] px-3.5 py-2.5 text-xs font-bold text-[#B85028] transition hover:border-[#B85028] hover:bg-[#FAE7DD]"
                    >
                      <Map className="h-4 w-4" />
                      {locationCoords
                        ? 'Change Exact Location on Map'
                        : 'Open Map & Add Exact Location'}
                    </button>

                    {locationMapUrl && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#C8DFCE] bg-[#EEF5F0] px-3 py-2 text-[11px] font-semibold text-[#2E5A44]">
                        <span className="truncate">
                          Map pin added ({locationCoords.lat.toFixed(4)},{' '}
                          {locationCoords.lng.toFixed(4)})
                        </span>
                        <div className="flex shrink-0 items-center gap-2.5">
                          <a
                            href={locationMapUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 underline"
                          >
                            View
                            <ExternalLink className="h-3 w-3" />
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setLocationCoords(null);
                              setLocationMapUrl('');
                            }}
                            className="text-stone-500 hover:text-stone-800"
                          >
                            Clear
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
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
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#6C665E]">
                Your Details
              </h2>
              <span className="text-[11px] font-semibold text-[#B85028]">
                Name &amp; Mobile Required
              </span>
            </div>
            <div className="space-y-2.5">
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C665E]" />
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    clearFieldError('customerName');
                  }}
                  placeholder="Full Name *"
                  className={`w-full rounded-xl border py-2.5 pl-10 pr-3.5 text-sm text-[#1F1D1A] placeholder-[#9E978D] outline-none focus:border-[#B85028] ${
                    invalidFields.customerName
                      ? 'border-rose-400 bg-rose-50/60'
                      : 'border-[#E7E2D9] bg-white'
                  }`}
                />
              </div>

              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C665E]" />
                <input
                  type="tel"
                  required
                  inputMode="tel"
                  value={customerPhone}
                  onChange={(e) => {
                    setCustomerPhone(e.target.value);
                    clearFieldError('customerPhone');
                  }}
                  placeholder="Mobile Number (10 digits) *"
                  className={`w-full rounded-xl border py-2.5 pl-10 pr-3.5 text-sm text-[#1F1D1A] placeholder-[#9E978D] outline-none focus:border-[#B85028] ${
                    invalidFields.customerPhone
                      ? 'border-rose-400 bg-rose-50/60'
                      : 'border-[#E7E2D9] bg-white'
                  }`}
                />
              </div>

              <div className="relative">
                <FileText className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#6C665E]" />
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Special Requests?"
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

          <p className="px-1 text-xs leading-relaxed text-[#6C665E]">
            Your order will open in WhatsApp to send directly to the café.
          </p>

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

      <LocationMapModal
        isOpen={isMapOpen}
        initialCoords={locationCoords}
        initialAddress={customerLocation}
        onClose={() => setIsMapOpen(false)}
        onConfirm={({ lat, lng, address, mapUrl }) => {
          setLocationCoords({ lat, lng });
          setLocationMapUrl(mapUrl);
          if (address) {
            setCustomerLocation(address);
            clearFieldError('customerLocation');
          }
          setIsMapOpen(false);
        }}
      />
    </div>
  );
}
