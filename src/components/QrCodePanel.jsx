import { useRef, useState } from 'react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, Download, ExternalLink, Printer } from 'lucide-react';
import { CupSteamIcon } from './BrewLogo';

export default function QrCodePanel({ cafeName, onBack, backLabel = 'Back' }) {
  const [menuUrl, setMenuUrl] = useState(() => window.location.origin);
  const canvasWrapRef = useRef(null);
  const svgWrapRef = useRef(null);

  const handleDownloadPng = () => {
    const canvas = canvasWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `${cafeName.toLowerCase().replace(/\s+/g, '-')}-menu-qr.png`;
    link.click();
  };

  const handleDownloadSvg = () => {
    const svg = svgWrapRef.current?.querySelector('svg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${cafeName.toLowerCase().replace(/\s+/g, '-')}-menu-qr.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Controls */}
      <div className="min-w-0 space-y-5 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs sm:p-6">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-md bg-[#FDF3EE] px-2 py-0.5 text-[11px] font-semibold text-[#B85028]">
              Permanent QR
            </span>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 hover:text-stone-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {backLabel}
              </button>
            )}
          </div>
          <h3 className="mt-2 text-lg font-bold tracking-tight text-stone-900">
            Single Café QR Code
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-stone-500">
            Print this one permanent QR code for your counter, tables, or menu standees.
            Daily price and stock updates sync live without ever reprinting.
          </p>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-stone-700">
            Menu URL Encoded in QR
          </label>
          <input
            type="url"
            value={menuUrl}
            onChange={(e) => setMenuUrl(e.target.value)}
            placeholder="https://menu.yourcafe.com"
            className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 outline-none transition focus:border-[#B85028] focus:bg-white focus:ring-2 focus:ring-[#B85028]/15"
          />
          <p className="mt-1.5 text-[11px] text-stone-500">
            Tip: After deploying to Vercel/Cloudflare, verify your live HTTPS domain
            is entered here before downloading for print.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#B85028] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#9F421E] sm:w-auto"
          >
            <Download className="h-4 w-4" />
            Download PNG (Print)
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 sm:w-auto"
          >
            <Download className="h-4 w-4" />
            Download SVG (Vector)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 sm:w-auto"
          >
            <Printer className="h-4 w-4" />
            Print Standee
          </button>
        </div>

        <div className="border-t border-stone-100 pt-3">
          <a
            href={menuUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B85028] hover:underline"
          >
            Preview Menu URL
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Printable Standee Card Preview */}
      <div className="flex min-w-0 items-center justify-center rounded-2xl border border-stone-200 bg-[#1C1917] p-4 text-center text-white shadow-xs sm:p-6">
        <div className="w-full max-w-xs rounded-3xl bg-white p-5 text-stone-900 shadow-xl sm:p-6">
          <CupSteamIcon className="mx-auto mb-2 h-11 w-11 text-[#B85028]" />
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#B85028]">
            Digital Menu
          </p>
          <h4 className="mt-1 text-xl font-extrabold tracking-tight">{cafeName}</h4>

          <div
            ref={canvasWrapRef}
            className="mx-auto my-5 inline-flex rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xs"
          >
            <QRCodeCanvas
              value={menuUrl || 'https://example.com'}
              size={180}
              level="H"
              bgColor="#FFFFFF"
              fgColor="#1C1917"
            />
          </div>

          {/* Hidden SVG used for crisp vector export */}
          <div ref={svgWrapRef} className="hidden">
            <QRCodeSVG
              value={menuUrl || 'https://example.com'}
              size={512}
              level="H"
              bgColor="#FFFFFF"
              fgColor="#1C1917"
            />
          </div>

          <p className="text-xs font-bold text-stone-900">
            Scan • Select Items • Order on WhatsApp
          </p>
          <p className="mt-1 text-[11px] text-stone-500">
            Open your phone camera to view today&apos;s fresh menu
          </p>
        </div>
      </div>
    </div>
  );
}
