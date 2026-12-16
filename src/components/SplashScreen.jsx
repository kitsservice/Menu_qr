import { memo, useState } from 'react';

const SplashScreen = memo(function SplashScreen({ settings }) {
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-between overflow-hidden bg-[#121110] px-6 py-12 text-center text-[#FAF8F4]">
      {/* Subtle Café Hero Texture + Carbon Vignette */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-20"
        style={{
          backgroundImage: `url(${settings.hero_image_url || ''})`,
        }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#121110]/95 via-[#171513]/85 to-[#0B0A09]/98" />

      {/* Top Spacer */}
      <div className="relative z-10 flex items-center gap-2 pt-2">
        <span className="h-1.5 w-1.5 rounded-full bg-[#E51919]" />
        <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#D4CBBF]/80">
          Digital Menu
        </span>
        <span className="h-1.5 w-1.5 rounded-full bg-[#E51919]" />
      </div>

      {/* Center Hero Logo & Café Sub-brand */}
      <div className="relative z-10 flex w-full max-w-[360px] flex-col items-center">
        {/* Subtle Crimson Ambient Glow Behind Logo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-40 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E51919]/18 blur-3xl"
        />

        {!logoFailed ? (
          <img
            src="/images/rcx-logo.png"
            alt={settings.cafe_name || 'RC X Factor'}
            onError={() => setLogoFailed(true)}
            className="animate-fade-in relative z-10 h-auto w-full max-w-[340px] object-contain drop-shadow-[0_14px_28px_rgba(0,0,0,0.85)]"
          />
        ) : (
          <h1 className="font-display relative z-10 text-4xl font-bold italic tracking-wide text-[#FAF8F4]">
            {settings.cafe_name || 'RC X Factor'}
          </h1>
        )}

        {/* Café Sub-brand Divider */}
        <div className="relative z-10 mt-6 flex w-full max-w-[260px] items-center gap-3">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#E51919]/75" />
          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.26em] text-[#FAF8F4] backdrop-blur-xs">
            {settings.sub_brand || 'CAFÉ & MORE'}
          </span>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#E51919]/75" />
        </div>

        <p className="relative z-10 mt-3 text-xs font-medium tracking-wider text-[#D4CBBF]">
          {settings.tagline || 'Good Food • Good Mood'}
        </p>
      </div>

      {/* Bottom Loader */}
      <div className="relative z-10 flex flex-col items-center gap-3 pb-2">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/15 border-t-[#E51919]" />
        <p className="text-[11px] font-medium tracking-wider text-[#D4CBBF]/90">
          Loading your menu...
        </p>
      </div>
    </div>
  );
});

export default SplashScreen;
