import { useRef, useState } from 'react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, Download, ExternalLink, Printer } from 'lucide-react';
import { CupSteamIcon } from './BrewLogo';

function drawRoundedRectPath(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fillSpacedCenteredText(ctx, text, centerX, y, spacing) {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + spacing * Math.max(0, chars.length - 1);
  let cursorX = centerX - totalWidth / 2;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, cursorX, y);
    cursorX += widths[idx] + spacing;
  });
  ctx.textAlign = prevAlign;
}

function drawCupSteamOnCanvas(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Outer Crest Ring
  ctx.beginPath();
  ctx.arc(40, 40, 36, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(184, 80, 40, 0.85)';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Inner Dashed Ring
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.arc(40, 40, 31, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(184, 80, 40, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // X-Spark Aroma Emblem
  const spark = new Path2D(
    'M40 12L42.2 17.8L48 20L42.2 22.2L40 28L37.8 22.2L32 20L37.8 17.8L40 12Z'
  );
  ctx.fillStyle = '#B85028';
  ctx.fill(spark);

  // Side Steam Curves
  ctx.strokeStyle = 'rgba(184, 80, 40, 0.8)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke(new Path2D('M28 28C26.5 24.5 29 22 27.5 18.5'));
  ctx.stroke(new Path2D('M52 28C50.5 24.5 53 22 51.5 18.5'));

  // Espresso Cup Body
  const cup = new Path2D(
    'M23 34H53V44C53 52.284 46.284 59 38 59C29.716 59 23 52.284 23 44V34Z'
  );
  ctx.fillStyle = 'rgba(184, 80, 40, 0.16)';
  ctx.fill(cup);
  ctx.strokeStyle = '#B85028';
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.stroke(cup);

  // Cup Handle & Saucer
  ctx.lineCap = 'round';
  ctx.stroke(
    new Path2D('M53 37H56.5C59.538 37 62 39.462 62 42.5C62 45.538 59.538 48 56.5 48H52.5')
  );
  ctx.lineWidth = 2.6;
  ctx.stroke(new Path2D('M20 63H56'));

  ctx.restore();
}

export default function QrCodePanel({ cafeName, onBack, backLabel = 'Back' }) {
  const [menuUrl, setMenuUrl] = useState(() => window.location.origin);
  const highResQrWrapRef = useRef(null);
  const posterSvgRef = useRef(null);

  const safeSlug = (cafeName || 'cafe').toLowerCase().replace(/\s+/g, '-');
  const displayCafeName = (cafeName || 'Your Café').trim();
  const qrValue = menuUrl || 'https://example.com';

  const handleDownloadPng = () => {
    const qrCanvas = highResQrWrapRef.current?.querySelector('canvas');
    if (!qrCanvas) return;

    const W = 1140;
    const H = 1440;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = W;
    exportCanvas.height = H;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    // Dark Espresso Backdrop
    ctx.fillStyle = '#1C1917';
    ctx.fillRect(0, 0, W, H);

    // Centered White Standee Card with soft elevation shadow
    const cardX = 120;
    const cardY = 120;
    const cardW = 900;
    const cardH = 1200;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 18;
    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 52);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();

    // Top Coffee Emblem
    drawCupSteamOnCanvas(ctx, 570 - (80 * 1.45) / 2, 186, 1.45);

    // Eyebrow: DIGITAL MENU
    ctx.fillStyle = '#B85028';
    ctx.font = '700 25px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'alphabetic';
    fillSpacedCenteredText(ctx, 'DIGITAL MENU', 570, 354, 6.5);

    // Cafe Name Heading (auto-fit if long)
    ctx.fillStyle = '#1C1917';
    ctx.textAlign = 'center';
    let titleFontSize = 54;
    ctx.font = `800 ${titleFontSize}px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif`;
    while (ctx.measureText(displayCafeName).width > 760 && titleFontSize > 30) {
      titleFontSize -= 2;
      ctx.font = `800 ${titleFontSize}px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif`;
    }
    ctx.fillText(displayCafeName, 570, 424);

    // Framed QR Code Container
    const qrBoxSize = 576;
    const qrBoxX = (W - qrBoxSize) / 2;
    const qrBoxY = 492;
    ctx.save();
    ctx.shadowColor = 'rgba(28, 25, 23, 0.06)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    drawRoundedRectPath(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 38);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();

    drawRoundedRectPath(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 38);
    ctx.strokeStyle = '#E7E5E4';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // High-resolution crisp QR Code
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qrCanvas, qrBoxX + 48, qrBoxY + 48, 480, 480);
    ctx.imageSmoothingEnabled = true;

    // Footer Instructions
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1C1917';
    ctx.font = '700 30px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    ctx.fillText('Scan • Select Items • Order on WhatsApp', 570, 1166);

    ctx.fillStyle = '#78716C';
    ctx.font = '500 25px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    ctx.fillText("Open your phone camera to view today's fresh menu", 570, 1222);

    const pngUrl = exportCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `${safeSlug}-menu-standee.png`;
    link.click();
  };

  const handleDownloadSvg = () => {
    const svg = posterSvgRef.current;
    if (!svg) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeSlug}-menu-standee.svg`;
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
            Print or download this complete branded standee card for your counter and
            tables. Daily price and stock updates sync live without ever reprinting.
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
            Download Full Card (PNG)
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 sm:w-auto"
          >
            <Download className="h-4 w-4" />
            Download Full Card (SVG)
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
      <div
        id="printable-qr-standee"
        className="flex min-w-0 items-center justify-center rounded-2xl border border-stone-200 bg-[#1C1917] p-4 text-center text-white shadow-xs sm:p-6"
      >
        <div className="w-full max-w-xs rounded-3xl bg-white p-5 text-stone-900 shadow-xl sm:p-6">
          <CupSteamIcon className="mx-auto mb-2 h-11 w-11 text-[#B85028]" />
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#B85028]">
            Digital Menu
          </p>
          <h4 className="mt-1 text-xl font-extrabold tracking-tight">
            {displayCafeName}
          </h4>

          <div className="mx-auto my-5 inline-flex rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xs">
            <QRCodeCanvas
              value={qrValue}
              size={180}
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

      {/* Hidden high-res QR canvas & full vector standee poster for crisp exports */}
      <div className="hidden" aria-hidden="true">
        <div ref={highResQrWrapRef}>
          <QRCodeCanvas
            value={qrValue}
            size={480}
            level="H"
            bgColor="#FFFFFF"
            fgColor="#1C1917"
          />
        </div>

        <svg
          ref={posterSvgRef}
          viewBox="0 0 1140 1440"
          width="1140"
          height="1440"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect width="1140" height="1440" fill="#1C1917" />
          <rect x="120" y="120" width="900" height="1200" rx="52" fill="#FFFFFF" />

          {/* Coffee Crest Icon */}
          <g transform="translate(512, 186) scale(1.45)" color="#B85028">
            <circle
              cx="40"
              cy="40"
              r="36"
              stroke="#B85028"
              strokeWidth="2.2"
              strokeOpacity="0.85"
            />
            <circle
              cx="40"
              cy="40"
              r="31"
              stroke="#B85028"
              strokeWidth="1"
              strokeDasharray="3 3"
              strokeOpacity="0.45"
            />
            <path
              d="M40 12L42.2 17.8L48 20L42.2 22.2L40 28L37.8 22.2L32 20L37.8 17.8L40 12Z"
              fill="#B85028"
            />
            <path
              d="M28 28C26.5 24.5 29 22 27.5 18.5"
              stroke="#B85028"
              strokeWidth="2"
              strokeLinecap="round"
              strokeOpacity="0.8"
            />
            <path
              d="M52 28C50.5 24.5 53 22 51.5 18.5"
              stroke="#B85028"
              strokeWidth="2"
              strokeLinecap="round"
              strokeOpacity="0.8"
            />
            <path
              d="M23 34H53V44C53 52.284 46.284 59 38 59C29.716 59 23 52.284 23 44V34Z"
              fill="#B85028"
              fillOpacity="0.16"
              stroke="#B85028"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M53 37H56.5C59.538 37 62 39.462 62 42.5C62 45.538 59.538 48 56.5 48H52.5"
              stroke="#B85028"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M20 63H56"
              stroke="#B85028"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </g>

          <text
            x="570"
            y="354"
            textAnchor="middle"
            fill="#B85028"
            fontFamily="Plus Jakarta Sans, system-ui, -apple-system, sans-serif"
            fontSize="25"
            fontWeight="700"
            letterSpacing="6.5"
          >
            DIGITAL MENU
          </text>
          <text
            x="570"
            y="424"
            textAnchor="middle"
            fill="#1C1917"
            fontFamily="Plus Jakarta Sans, system-ui, -apple-system, sans-serif"
            fontSize={displayCafeName.length > 22 ? '40' : '54'}
            fontWeight="800"
          >
            {displayCafeName}
          </text>

          <rect
            x="282"
            y="492"
            width="576"
            height="576"
            rx="38"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="2.5"
          />

          <svg x="330" y="540" width="480" height="480">
            <QRCodeSVG
              value={qrValue}
              size={480}
              level="H"
              bgColor="#FFFFFF"
              fgColor="#1C1917"
            />
          </svg>

          <text
            x="570"
            y="1166"
            textAnchor="middle"
            fill="#1C1917"
            fontFamily="Plus Jakarta Sans, system-ui, -apple-system, sans-serif"
            fontSize="30"
            fontWeight="700"
          >
            Scan • Select Items • Order on WhatsApp
          </text>
          <text
            x="570"
            y="1222"
            textAnchor="middle"
            fill="#78716C"
            fontFamily="Plus Jakarta Sans, system-ui, -apple-system, sans-serif"
            fontSize="25"
            fontWeight="500"
          >
            Open your phone camera to view today&apos;s fresh menu
          </text>
        </svg>
      </div>
    </div>
  );
}
