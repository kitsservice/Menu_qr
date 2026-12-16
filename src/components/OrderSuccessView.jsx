import { useState } from 'react';
import { ArrowRight, Check, Clock, Home, MessageCircle, Star } from 'lucide-react';
import { formatCurrency } from '../utils/whatsapp';

export default function OrderSuccessView({
  order,
  settings,
  onBackHome,
}) {
  const [showReceipt, setShowReceipt] = useState(false);
  const currency = settings.currency_symbol || '₹';
  const reviewUrl = /^https?:\/\//i.test(settings.google_review_url || '')
    ? settings.google_review_url.trim()
    : '';

  return (
    <div className="animate-fade-in relative flex min-h-screen flex-col items-center justify-between overflow-hidden bg-[#1F1D1A] px-6 py-12 text-center text-[#FAF8F4]">
      {/* Warm Café Background Photo */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-35"
        style={{
          backgroundImage: `url(${settings.hero_image_url || ''})`,
        }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1F1D1A]/90 via-[#1F1D1A]/75 to-[#171513]/95" />

      <div className="relative z-10 w-full max-w-sm pt-6">
        {/* Checkmark Circle */}
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#E89B7B] bg-[#2E5A44]/85 shadow-lg">
          <Check className="h-8 w-8 stroke-[3] text-white" />
        </div>

        <h1 className="font-display mt-5 text-3xl font-bold text-white">
          Order Placed!
        </h1>
        <p className="mt-2 text-sm text-[#D4CBBF]">
          Thank you for choosing
          <br />
          <span className="font-semibold text-white">{settings.cafe_name}</span>
        </p>

        {/* Cream Summary Ticket */}
        <div className="mt-6 rounded-2xl bg-[#F8F6F1] px-5 py-4 text-[#1F1D1A] shadow-xl">
          <p className="text-base font-extrabold tracking-wide text-[#B85028]">
            Order {order.orderId}
          </p>
          <p className="mt-1 text-sm font-bold text-[#1F1D1A]">
            Total {formatCurrency(order.total, currency)}
            {order.orderType ? (
              <span className="text-xs font-medium text-[#6C665E]">
                {' '}({order.orderType})
              </span>
            ) : null}
          </p>
          {order.estimatedTime && (
            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#EBF3EE] px-3 py-1 text-[11px] font-bold text-[#2E5A44]">
              <Clock className="h-3.5 w-3.5" />
              <span>
                {order.estimatedTimeLabel || 'Est. Time'}: {order.estimatedTime}
              </span>
            </div>
          )}
        </div>

        {/* WhatsApp CTA + Toggleable Details */}
        <div className="mt-5 space-y-2.5">
          <a
            href={order.waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#2E5A44] px-5 py-3 text-xs font-bold text-white shadow-md transition hover:bg-[#244836]"
          >
            <MessageCircle className="h-4 w-4" />
            Send / Open in WhatsApp
          </a>

          <button
            type="button"
            onClick={() => setShowReceipt((v) => !v)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#E89B7B]/60 bg-[#1F1D1A]/85 px-5 py-2.5 text-xs font-bold text-[#FAF8F4] transition hover:bg-[#B85028]"
          >
            <span>{showReceipt ? 'Hide Order Details' : 'View Order Details'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          {reviewUrl && (
            <a
              href={reviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/10 px-5 py-2.5 text-xs font-bold text-[#FAF8F4] backdrop-blur-xs transition hover:bg-white/20"
            >
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              Rate Us on Google
            </a>
          )}
        </div>

        {showReceipt && (
          <pre className="mt-4 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-2xl bg-[#F8F6F1] p-3.5 text-left font-sans text-[11px] leading-relaxed text-[#1F1D1A] shadow-inner">
            {order.message}
          </pre>
        )}
      </div>

      {/* Bottom Back to Home */}
      <button
        type="button"
        onClick={onBackHome}
        className="relative z-10 mt-8 inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-xs font-bold text-[#FAF8F4] backdrop-blur-sm transition hover:bg-white/20"
      >
        <Home className="h-4 w-4" />
        Back to Home
      </button>
    </div>
  );
}
