'use client';

import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';

interface MapTileContentProps {
  label: string;
  latitude: number;
  longitude: number;
  zoom: number;
  isDark?: boolean;
}

function getCityShortName(label: string): string {
  const commaIndex = label.indexOf(',');
  return commaIndex >= 0 ? label.slice(0, commaIndex).trim() : label;
}

export function MapTileContent({
  label,
  latitude,
  longitude,
  zoom,
  isDark = false,
}: MapTileContentProps) {
  const [zoomOffset, setZoomOffset] = useState(0);
  const cityName = getCityShortName(label);
  const seed = Math.abs(Math.round((latitude * 13 + longitude * 7) * 10));
  const riverShift = (seed % 40) - 20;
  const parkShift = (seed % 30) - 15;
  const currentZoom = Math.min(14, Math.max(9, zoom + zoomOffset));
  const scale = 1 + (currentZoom - 11) * 0.14;

  const landFill = isDark ? '#16171B' : '#EDF4EA';
  const waterFill = isDark ? '#132234' : '#BEE1FA';
  const parkFill = isDark ? '#19261E' : '#D4F0C8';
  const parkAltFill = isDark ? '#1D2C23' : '#DCF2D3';
  const majorRoadStroke = isDark ? '#262830' : '#FFFFFF';
  const minorRoadStroke = isDark ? '#1E2027' : '#E2E8F0';
  const highwayAccentStroke = isDark ? '#30333D' : '#F6E5A6';
  const cityTextColor = isDark ? '#94A3B8' : '#475569';

  return (
    <div
      style={{ backgroundColor: landFill }}
      className="relative w-full h-full overflow-hidden rounded-[23px] group/map"
    >
      <div
        className="w-full h-full transition-transform duration-300 ease-out"
        style={{ transform: `scale(${scale})` }}
      >
        <svg
          viewBox="0 0 420 260"
          className="w-full h-full object-cover select-none"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <rect width="420" height="260" fill={landFill} />

          <path
            d={`M -20 ${178 + riverShift * 0.4} C 55 ${150 + riverShift * 0.3}, 115 ${112 - riverShift * 0.2}, 178 ${138 + riverShift * 0.25} C 232 ${162 + riverShift * 0.15}, 295 ${198 - riverShift * 0.3}, 355 ${170 + riverShift * 0.2} C 388 ${155 - riverShift * 0.2}, 415 ${150 + riverShift * 0.2}, 445 142 L 445 ${174 + riverShift * 0.2} C 405 ${184 + riverShift * 0.15}, 372 ${198 + riverShift * 0.2}, 340 ${212 - riverShift * 0.2} C 282 ${234 - riverShift * 0.25}, 220 ${192 + riverShift * 0.1}, 168 ${168 + riverShift * 0.2} C 110 ${142 - riverShift * 0.2}, 52 ${184 + riverShift * 0.3}, -20 214 Z`}
            fill={waterFill}
          />
          <path
            d={`M ${245 + parkShift * 0.3} -10 C ${228 + parkShift * 0.2} 42, ${210 - parkShift * 0.3} 78, 198 148`}
            stroke={waterFill}
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
          />

          <rect x={28 + parkShift * 0.4} y="24" width="76" height="48" rx="18" fill={parkFill} />
          <rect x={312 - parkShift * 0.3} y="32" width="84" height="62" rx="22" fill={parkFill} />
          <rect x="242" y="198" width="96" height="46" rx="16" fill={parkFill} />
          <circle cx="144" cy="54" r="24" fill={parkAltFill} />

          <g stroke={majorRoadStroke} strokeLinecap="round" fill="none" opacity="0.96">
            <path d="M -10 86 L 430 62" strokeWidth="7" />
            <path d="M 48 -10 L 118 270" strokeWidth="6" />
            <path d="M 272 -10 L 236 270" strokeWidth="6" />
            <path d="M -10 128 C 120 112, 260 118, 430 96" strokeWidth="5" />
            <path d="M 152 -10 L 184 270" strokeWidth="4" />
            <path d="M 358 -10 L 326 270" strokeWidth="4" />
            <path d="M 88 22 L 382 148" strokeWidth="3.5" />
            <path d="M -10 212 L 430 226" strokeWidth="3.5" />
          </g>

          <g stroke={minorRoadStroke} strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.75">
            <path d="M 0 42 L 260 28" />
            <path d="M 12 162 L 210 128" />
            <path d="M 222 146 L 420 132" />
            <path d="M 96 74 L 106 180" />
            <path d="M 304 94 L 318 192" />
          </g>

          <path
            d="M -10 86 L 430 62"
            stroke={highwayAccentStroke}
            strokeWidth="3"
            fill="none"
            opacity="0.75"
          />

          <text
            x="148"
            y="112"
            textAnchor="middle"
            fill={cityTextColor}
            fontSize="12"
            fontWeight="600"
            letterSpacing="0.01em"
            opacity="0.82"
          >
            {cityName}
          </text>
        </svg>
      </div>

      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="relative flex items-center justify-center translate-x-10 -translate-y-1">
          <span
            className={`kuro-map-pulse absolute w-9 h-9 rounded-full ${
              isDark ? 'bg-[#6366F1]/45' : 'bg-blue-500/40'
            }`}
          />
          <span
            className={`relative w-4 h-4 rounded-full border-[3px] shadow-md ${
              isDark
                ? 'bg-[#6366F1] border-[#09090B] shadow-[0_0_12px_rgba(99,102,241,0.7)]'
                : 'bg-blue-500 border-white'
            }`}
          />
        </div>
      </div>

      <div className="absolute bottom-3 left-3 pointer-events-none">
        <span
          className={`inline-flex items-center px-3 py-1.5 rounded-full backdrop-blur-md text-[12px] font-semibold shadow-sm border ${
            isDark
              ? 'bg-[#09090B]/80 text-[#FAFAFA] border-white/10'
              : 'bg-white/95 text-zinc-900 border-black/5'
          }`}
        >
          {label}
        </span>
      </div>

      <div
        className="absolute top-3 right-3 flex items-center gap-1 opacity-0 group-hover/map:opacity-100 focus-within:opacity-100 transition-opacity duration-150"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setZoomOffset((prev) => Math.max(-2, prev - 1))}
          aria-label="Zoom out map"
          className={`w-7 h-7 rounded-full border shadow-sm flex items-center justify-center cursor-pointer ${
            isDark
              ? 'bg-[#141417]/95 text-zinc-200 border-white/10 hover:bg-[#1C1C21]'
              : 'bg-white/95 text-zinc-700 border-black/6 hover:bg-white'
          }`}
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoomOffset((prev) => Math.min(3, prev + 1))}
          aria-label="Zoom in map"
          className={`w-7 h-7 rounded-full border shadow-sm flex items-center justify-center cursor-pointer ${
            isDark
              ? 'bg-[#141417]/95 text-zinc-200 border-white/10 hover:bg-[#1C1C21]'
              : 'bg-white/95 text-zinc-700 border-black/6 hover:bg-white'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
