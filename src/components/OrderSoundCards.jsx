const SOUND_CARDS = [
  {
    label: 'In Café / Dine-In',
    soundName: 'Counter Service Bell',
    detail: 'Plays for Dine-In tables and inside-premises Takeaway orders',
    cardClass: 'border-[#C8DFCE] bg-[#EEF5F0]/55',
    titleClass: 'text-[#2E5A44]',
  },
  {
    label: 'Outside Café / Takeaway',
    soundName: 'Doorbell Ding-Dong',
    detail: 'Plays for Takeaway orders placed from outside the café',
    cardClass: 'border-amber-200 bg-amber-50/65',
    titleClass: 'text-amber-900',
  },
];

/**
 * Displays the two configured order alert sound cards (In-Café vs. Outside-Café).
 */
export default function OrderSoundCards({ showDetails = false, className = '' }) {
  return (
    <div className={`grid gap-2.5 sm:grid-cols-2 ${className}`}>
      {SOUND_CARDS.map((cfg) => (
        <div
          key={cfg.label}
          className={`rounded-xl border px-3 py-2.5 ${cfg.cardClass}`}
        >
          <p className={`text-[11px] font-bold ${cfg.titleClass}`}>{cfg.label}</p>
          <p className="truncate text-xs font-semibold text-stone-800">
            {cfg.soundName}
          </p>
          {showDetails && (
            <p className="mt-0.5 text-[11px] text-stone-500">{cfg.detail}</p>
          )}
        </div>
      ))}
    </div>
  );
}
