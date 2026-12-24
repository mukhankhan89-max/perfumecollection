import React, { useState } from 'react';
import { Fragrance, DISCOVERY_TRIO_IMAGE } from '../data/fragrances';
import { isSafeImageUrl } from '../data/siteContent';

function toWebpPath(src: string): string | null {
  if (!src.startsWith('/assets/aistudio/')) return null;
  if (!/\.(png|jpe?g)$/i.test(src)) return null;
  return src.replace(/\.(png|jpe?g)$/i, '.webp');
}

export function AuraNoirEmblem({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="3"
        stroke="#efb75a"
        strokeOpacity="0.68"
        strokeWidth="1.2"
      />
      <path
        d="M20 7L29 29H25.8L23.7 23.6H16.3L14.2 29H11L20 7ZM17.4 20.8H22.6L20 13.7L17.4 20.8Z"
        fill="#efb75a"
      />
      <circle cx="20" cy="32.5" r="1.2" fill="#c89849" />
    </svg>
  );
}

export function ArchitecturalFlaconGraphic({
  fragrance,
  compact = false,
}: {
  fragrance: Fragrance;
  compact?: boolean;
}) {
  const { silhouette, elixirColor, capTone, accentColor } = fragrance.visualSpec;
  const capFill =
    capTone === 'gold' ? 'url(#goldCap)' : capTone === 'gunmetal' ? 'url(#gunmetalCap)' : '#1e1813';

  return (
    <div
      className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden select-none"
      style={{
        background: `radial-gradient(circle at 50% 38%, ${elixirColor}33 0%, #150f0c 56%, #080704 100%)`,
      }}
    >
      <div
        className="absolute inset-x-0 bottom-0 h-1/4 opacity-60"
        style={{
          background: 'linear-gradient(to top, #060504 0%, transparent 100%)',
        }}
      />
      <div className="relative z-10 flex flex-col items-center justify-center w-full h-full p-6">
        <svg
          viewBox="0 0 200 260"
          className={compact ? 'w-24 h-32' : 'w-44 h-56 drop-shadow-[0_18px_28px_rgba(0,0,0,0.85)]'}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="goldCap" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffe088" />
              <stop offset="50%" stopColor="#e5b94c" />
              <stop offset="100%" stopColor="#7a5d1c" />
            </linearGradient>
            <linearGradient id="gunmetalCap" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#7a7266" />
              <stop offset="50%" stopColor="#3c3730" />
              <stop offset="100%" stopColor="#1b1712" />
            </linearGradient>
            <linearGradient id={`elixir-${fragrance.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={elixirColor} stopOpacity="0.88" />
              <stop offset="100%" stopColor="#0b0a08" stopOpacity="0.95" />
            </linearGradient>
          </defs>

          <ellipse cx="100" cy="236" rx="54" ry="8" fill="#000000" fillOpacity="0.65" />

          {silhouette === 'arch' ? (
            <circle cx="100" cy="48" r="16" fill={capFill} stroke={accentColor} strokeOpacity="0.4" />
          ) : silhouette === 'apothecary' ? (
            <path d="M78 36H122L116 62H84L78 36Z" fill={capFill} />
          ) : (
            <rect x="76" y="34" width="48" height="32" rx="3" fill={capFill} />
          )}

          <rect x="86" y="64" width="28" height="14" fill="url(#goldCap)" />

          {silhouette === 'octagonal' ? (
            <polygon
              points="56,82 144,82 158,98 158,216 144,230 56,230 42,216 42,98"
              fill={`url(#elixir-${fragrance.id})`}
              stroke={accentColor}
              strokeOpacity="0.35"
              strokeWidth="1.5"
            />
          ) : silhouette === 'arch' ? (
            <path
              d="M46 124C46 94 68 80 100 80C132 80 154 94 154 124V226H46V124Z"
              fill={`url(#elixir-${fragrance.id})`}
              stroke={accentColor}
              strokeOpacity="0.35"
              strokeWidth="1.5"
            />
          ) : silhouette === 'apothecary' ? (
            <path
              d="M52 106C52 90 66 80 84 80H116C134 80 148 90 148 106V224C148 228 144 232 140 232H60C56 232 52 228 52 224V106Z"
              fill={`url(#elixir-${fragrance.id})`}
              stroke={accentColor}
              strokeOpacity="0.35"
              strokeWidth="1.5"
            />
          ) : (
            <rect
              x="46"
              y="80"
              width="108"
              height="150"
              rx={silhouette === 'crystal' ? '4' : '2'}
              fill={`url(#elixir-${fragrance.id})`}
              stroke={accentColor}
              strokeOpacity="0.35"
              strokeWidth="1.5"
            />
          )}

          <rect x="54" y="94" width="6" height="122" rx="3" fill="#ffffff" fillOpacity="0.12" />

          {!compact && (
            <>
              <rect
                x="62"
                y="124"
                width="76"
                height="58"
                rx="1"
                fill="#0b0a08"
                fillOpacity="0.88"
                stroke="#e5b94c"
                strokeOpacity="0.55"
                strokeWidth="0.9"
              />
              <text
                x="100"
                y="146"
                textAnchor="middle"
                fill="#e5b94c"
                fontSize="8.5"
                fontFamily="Playfair Display, Georgia, serif"
                letterSpacing="1.2"
              >
                AURA NOIR
              </text>
              <line x1="76" y1="154" x2="124" y2="154" stroke="#3b2f1d" strokeWidth="0.7" />
              <text
                x="100"
                y="167"
                textAnchor="middle"
                fill="#f3ede2"
                fontSize="6.5"
                fontFamily="Plus Jakarta Sans, sans-serif"
                letterSpacing="1"
              >
                {fragrance.batchCode}
              </text>
            </>
          )}
        </svg>
      </div>
    </div>
  );
}

export function FragranceVisual({
  fragrance,
  className = '',
  compact = false,
  priority = false,
}: {
  fragrance: Fragrance;
  className?: string;
  compact?: boolean;
  priority?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const hasGenuinePhoto = isSafeImageUrl(fragrance.image) && !imgFailed;

  if (hasGenuinePhoto && fragrance.image) {
    const webpSrc = toWebpPath(fragrance.image);
    return (
      <picture className="block w-full h-full">
        {webpSrc && <source type="image/webp" srcSet={webpSrc} />}
        <img
          src={fragrance.image}
          alt={`${fragrance.name} — ${fragrance.concentration} flacon`}
          width={800}
          height={620}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'low'}
          onError={() => setImgFailed(true)}
          className={`w-full h-full object-cover object-center ${className}`}
        />
      </picture>
    );
  }

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center p-6 text-center select-none relative overflow-hidden ${className}`}
      style={{
        background:
          'radial-gradient(circle at 50% 40%, #1c1510 0%, #100d09 60%, #060504 100%)',
      }}
    >
      <div className="absolute inset-0 border border-[#2d251b]/60 m-3 rounded pointer-events-none" />
      <div className="relative z-10 space-y-3 flex flex-col items-center">
        <AuraNoirEmblem className={compact ? 'w-6 h-6 text-[#efb75a] opacity-85' : 'w-10 h-10 text-[#efb75a] opacity-85'} />
        <div className="space-y-1">
          <p className="text-[9px] uppercase tracking-[0.28em] text-[#efb75a] font-medium">
            {fragrance.family}
          </p>
          <h3 className={`font-display text-[#f5efe6] tracking-wide ${compact ? 'text-xs' : 'text-lg'}`}>
            {fragrance.name}
          </h3>
          <p className="text-[10px] text-[#9f9282] uppercase tracking-wider">
            {fragrance.concentration}
          </p>
        </div>
      </div>
    </div>
  );
}

export function DiscoveryTrioVisual({ priority = false }: { priority?: boolean }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      <img
        src={DISCOVERY_TRIO_IMAGE}
        alt="The Bespoke Discovery Trio presentation coffret with three 5ml glass perfume vaporisateurs"
        width={800}
        height={600}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'low'}
        onError={() => setImgFailed(true)}
        className="w-full h-full object-cover"
      />
    );
  }

  return (
    <div
      className="w-full h-full flex items-center justify-center p-8"
      style={{
        background: 'radial-gradient(circle at 50% 45%, #2d251b 0%, #150f0c 55%, #070403 100%)',
      }}
    >
      <svg viewBox="0 0 320 180" className="w-full max-w-xs h-auto" fill="none" aria-hidden="true">
        <rect x="20" y="24" width="280" height="132" rx="4" fill="#080704" stroke="#efb75a" strokeOpacity="0.45" />
        <rect x="32" y="34" width="256" height="112" rx="2" fill="#150f0c" stroke="#2d251b" />
        {[85, 160, 235].map((cx, idx) => (
          <g key={cx}>
            <rect x={cx - 10} y="48" width="20" height="16" rx="2" fill="#efb75a" />
            <rect x={cx - 14} y="64" width="28" height="68" rx="3" fill="#1e1813" stroke="#9f9282" strokeOpacity="0.4" />
            <rect x={cx - 11} y="74" width="22" height="54" rx="2" fill={idx === 0 ? '#8c5a2b' : idx === 1 ? '#c89849' : '#7c2d23'} fillOpacity="0.7" />
          </g>
        ))}
      </svg>
    </div>
  );
}
