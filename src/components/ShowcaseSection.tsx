'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, ChevronRight, Lock } from 'lucide-react';
import { useTheme } from 'next-themes';
import { PlatformId } from '../types/kurotiles';
import { BrandIcon } from './BrandIcon';
import { MapTileContent } from './MapTileContent';

type ProfessionId =
  | 'designer'
  | 'developer'
  | 'photographer'
  | 'founder'
  | 'musician'
  | 'writer';

interface TilePosition {
  id: string;
  colStart: 1 | 2 | 3 | 4;
  rowStart: 1 | 2 | 3;
  colSpan: 1 | 2;
  rowSpan: 1 | 2;
}

type ShowcaseTile = TilePosition &
  (
    | {
        kind: 'photo';
        imageSrc: string;
        alt: string;
        pill?: string;
        metaRight?: string;
        darkPill?: boolean;
      }
    | {
        kind: 'social-icon';
        platform: PlatformId;
        bgStyle: string;
      }
    | {
        kind: 'social-wide';
        platform: 'github' | 'spotify';
        bgColor: string;
        title: string;
        subtitle: string;
        badge?: string;
      }
    | {
        kind: 'link';
        title: string;
        subtitle: string;
        showFigma?: boolean;
        thumbnailSrc?: string;
        thumbnailAlt?: string;
      }
    | {
        kind: 'quote';
        tone: 'white' | 'cream';
        quote: string;
        author?: string;
      }
    | {
        kind: 'note';
        tone: 'zinc' | 'cream' | 'dark';
        eyebrow?: string;
        title?: string;
        body?: string;
        statusDot?: boolean;
        metaRight?: string;
        metrics?: string[];
      }
    | {
        kind: 'map';
        label: string;
        latitude: number;
        longitude: number;
        zoom: number;
      }
  );

interface ShowcasePersona {
  id: ProfessionId;
  templateSlug: string;
  tabLabel: string;
  handle: string;
  name: string;
  bio: string;
  avatarUrl: string;
  tiles: ShowcaseTile[];
}

const AUTO_CYCLE_MS = 3400;

const COL_SPAN_CLASS: Record<1 | 2, string> = {
  1: 'col-span-1',
  2: 'col-span-2',
};

const ROW_SPAN_CLASS: Record<1 | 2, string> = {
  1: 'row-span-1',
  2: 'row-span-2',
};

const LG_COL_START_CLASS: Record<1 | 2 | 3 | 4, string> = {
  1: 'lg:col-start-1',
  2: 'lg:col-start-2',
  3: 'lg:col-start-3',
  4: 'lg:col-start-4',
};

const LG_ROW_START_CLASS: Record<1 | 2 | 3, string> = {
  1: 'lg:row-start-1',
  2: 'lg:row-start-2',
  3: 'lg:row-start-3',
};

const INSTAGRAM_GRADIENT =
  'linear-gradient(135deg, #D92E8B 0%, #F56040 52%, #C72C94 100%)';

const SHOWCASE_PERSONAS: ShowcasePersona[] = [
  {
    id: 'designer',
    templateSlug: 'designer',
    tabLabel: 'Designer',
    handle: 'ananyasen',
    name: 'Ananya Sen',
    bio: 'Product designer & frontend engineer crafting quiet, tactile software.',
    avatarUrl: '/assets/images/avatar_portrait_1797776559297.jpg',
    tiles: [
      {
        id: 'des-photo',
        kind: 'photo',
        colStart: 1,
        rowStart: 1,
        colSpan: 2,
        rowSpan: 2,
        imageSrc: '/assets/images/photo_product_hardware_1797776550534.jpg',
        alt: 'Dial UI System tactile hardware study',
        pill: 'Dial UI System',
        metaRight: 'Case study · 2026',
      },
      {
        id: 'des-dribbble',
        kind: 'social-icon',
        colStart: 3,
        rowStart: 1,
        colSpan: 1,
        rowSpan: 1,
        platform: 'dribbble',
        bgStyle: '#EA4C89',
      },
      {
        id: 'des-x',
        kind: 'social-icon',
        colStart: 4,
        rowStart: 1,
        colSpan: 1,
        rowSpan: 1,
        platform: 'x',
        bgStyle: '#09090B',
      },
      {
        id: 'des-figma',
        kind: 'link',
        colStart: 3,
        rowStart: 2,
        colSpan: 2,
        rowSpan: 1,
        title: 'Design System Audit',
        subtitle: 'Tokens, spacing & accessibility',
        showFigma: true,
      },
      {
        id: 'des-quote',
        kind: 'quote',
        colStart: 1,
        rowStart: 3,
        colSpan: 2,
        rowSpan: 1,
        tone: 'cream',
        quote: 'Good design is as little design as possible.',
        author: 'Dieter Rams',
      },
      {
        id: 'des-map',
        kind: 'map',
        colStart: 3,
        rowStart: 3,
        colSpan: 1,
        rowSpan: 1,
        label: 'Kolkata',
        latitude: 22.5726,
        longitude: 88.3639,
        zoom: 11,
      },
      {
        id: 'des-note',
        kind: 'note',
        colStart: 4,
        rowStart: 3,
        colSpan: 1,
        rowSpan: 1,
        tone: 'dark',
        title: 'Open for Q2',
        statusDot: true,
      },
    ],
  },
  {
    id: 'developer',
    templateSlug: 'developer',
    tabLabel: 'Developer',
    handle: 'kenjisato',
    name: 'Kenji Sato',
    bio: 'Systems engineer building local-first editors, fast web tooling, and open-source libraries.',
    avatarUrl: '/assets/images/avatar_developer_1797779847186.jpg',
    tiles: [
      {
        id: 'dev-gh',
        kind: 'social-wide',
        colStart: 1,
        rowStart: 1,
        colSpan: 2,
        rowSpan: 1,
        platform: 'github',
        bgColor: '#111113',
        title: 'gridkit-react',
        subtitle: 'Zero-dependency 2D layout engine',
        badge: '4.2k ★',
      },
      {
        id: 'dev-photo',
        kind: 'photo',
        colStart: 3,
        rowStart: 1,
        colSpan: 2,
        rowSpan: 2,
        imageSrc: '/assets/images/photo_desk_setup_1797776548291.jpg',
        alt: 'Sunlit developer desk setup',
        pill: 'Desk setup 2026',
      },
      {
        id: 'dev-now',
        kind: 'note',
        colStart: 1,
        rowStart: 2,
        colSpan: 1,
        rowSpan: 2,
        tone: 'zinc',
        eyebrow: 'NOW',
        body: 'Building local-first editors, fast web tooling, and calm open-source software.',
      },
      {
        id: 'dev-x',
        kind: 'social-icon',
        colStart: 2,
        rowStart: 2,
        colSpan: 1,
        rowSpan: 1,
        platform: 'x',
        bgStyle: '#09090B',
      },
      {
        id: 'dev-map',
        kind: 'map',
        colStart: 2,
        rowStart: 3,
        colSpan: 1,
        rowSpan: 1,
        label: 'Tokyo',
        latitude: 35.6762,
        longitude: 139.6503,
        zoom: 11,
      },
      {
        id: 'dev-spotify',
        kind: 'social-wide',
        colStart: 3,
        rowStart: 3,
        colSpan: 2,
        rowSpan: 1,
        platform: 'spotify',
        bgColor: '#1DB954',
        title: 'Late Night Coding',
        subtitle: '48 tracks · Lo-fi & ambient',
      },
    ],
  },
  {
    id: 'photographer',
    templateSlug: 'visual-artist',
    tabLabel: 'Photographer',
    handle: 'milahart',
    name: 'Mila Hart',
    bio: 'Portrait and travel photographer in Lisbon. Booking editorial shoots for spring 2027.',
    avatarUrl: '/assets/images/avatar_photographer_1797779847166.jpg',
    tiles: [
      {
        id: 'pho-arch',
        kind: 'photo',
        colStart: 1,
        rowStart: 1,
        colSpan: 1,
        rowSpan: 2,
        imageSrc: '/templates/design-arch-tall.webp',
        alt: 'Architectural light study',
      },
      {
        id: 'pho-hero',
        kind: 'photo',
        colStart: 2,
        rowStart: 1,
        colSpan: 2,
        rowSpan: 2,
        imageSrc: '/assets/images/photo_city_walk_1797776548567.jpg',
        alt: 'Warm sunlit colonnade in Lisbon',
        pill: 'Lisbon Light · 35mm',
      },
      {
        id: 'pho-ig',
        kind: 'social-icon',
        colStart: 4,
        rowStart: 1,
        colSpan: 1,
        rowSpan: 1,
        platform: 'instagram',
        bgStyle: INSTAGRAM_GRADIENT,
      },
      {
        id: 'pho-map',
        kind: 'map',
        colStart: 4,
        rowStart: 2,
        colSpan: 1,
        rowSpan: 1,
        label: 'Lisbon',
        latitude: 38.7223,
        longitude: -9.1393,
        zoom: 11,
      },
      {
        id: 'pho-quote',
        kind: 'quote',
        colStart: 1,
        rowStart: 3,
        colSpan: 2,
        rowSpan: 1,
        tone: 'white',
        quote: 'The best thing about a picture is that it never changes.',
        author: 'Andy Warhol',
      },
      {
        id: 'pho-note',
        kind: 'note',
        colStart: 3,
        rowStart: 3,
        colSpan: 2,
        rowSpan: 1,
        tone: 'dark',
        title: 'Prints & Editorial',
        body: 'Worldwide shipping · Commissions open',
      },
    ],
  },
  {
    id: 'founder',
    templateSlug: 'founder',
    tabLabel: 'Founder',
    handle: 'dariuscole',
    name: 'Darius Cole',
    bio: 'Co-founder & CEO at Northline. Writing candid notes on calm B2B software and small teams.',
    avatarUrl: '/assets/images/avatar_founder_1797779847251.jpg',
    tiles: [
      {
        id: 'fnd-product',
        kind: 'link',
        colStart: 1,
        rowStart: 1,
        colSpan: 2,
        rowSpan: 1,
        title: 'Northline 2.0',
        subtitle: 'Workspace for calm B2B teams',
        thumbnailSrc: '/templates/founder-product.webp',
        thumbnailAlt: 'Northline 2.0 workspace preview',
      },
      {
        id: 'fnd-li',
        kind: 'social-icon',
        colStart: 3,
        rowStart: 1,
        colSpan: 1,
        rowSpan: 1,
        platform: 'linkedin',
        bgStyle: '#0A66C2',
      },
      {
        id: 'fnd-sub',
        kind: 'social-icon',
        colStart: 4,
        rowStart: 1,
        colSpan: 1,
        rowSpan: 1,
        platform: 'substack',
        bgStyle: '#FF6719',
      },
      {
        id: 'fnd-map',
        kind: 'map',
        colStart: 1,
        rowStart: 2,
        colSpan: 2,
        rowSpan: 1,
        label: 'San Francisco',
        latitude: 37.7749,
        longitude: -122.4194,
        zoom: 11,
      },
      {
        id: 'fnd-manifesto',
        kind: 'note',
        colStart: 3,
        rowStart: 2,
        colSpan: 2,
        rowSpan: 2,
        tone: 'dark',
        eyebrow: 'NORTHLINE',
        title: 'Building calm B2B software with a 14-person team.',
        metrics: ['420+ teams', '$3.2M Seed'],
      },
      {
        id: 'fnd-intro',
        kind: 'note',
        colStart: 1,
        rowStart: 3,
        colSpan: 2,
        rowSpan: 1,
        tone: 'cream',
        title: 'Book an intro call',
        body: 'Founders, designers & early hires welcome.',
      },
    ],
  },
  {
    id: 'musician',
    templateSlug: 'creator',
    tabLabel: 'Musician',
    handle: 'nicoalvarez',
    name: 'Nico Alvarez',
    bio: 'Indie producer and multi-instrumentalist crafting warm ambient textures and late-night beats.',
    avatarUrl: '/assets/images/avatar_musician_1797779847373.jpg',
    tiles: [
      {
        id: 'mus-spotify',
        kind: 'social-wide',
        colStart: 1,
        rowStart: 1,
        colSpan: 2,
        rowSpan: 1,
        platform: 'spotify',
        bgColor: '#1DB954',
        title: 'Nico Alvarez',
        subtitle: '82K monthly listeners',
      },
      {
        id: 'mus-yt',
        kind: 'social-icon',
        colStart: 3,
        rowStart: 1,
        colSpan: 1,
        rowSpan: 1,
        platform: 'youtube',
        bgStyle: '#FF0000',
      },
      {
        id: 'mus-ig',
        kind: 'social-icon',
        colStart: 4,
        rowStart: 1,
        colSpan: 1,
        rowSpan: 1,
        platform: 'instagram',
        bgStyle: INSTAGRAM_GRADIENT,
      },
      {
        id: 'mus-ep',
        kind: 'photo',
        colStart: 1,
        rowStart: 2,
        colSpan: 2,
        rowSpan: 2,
        imageSrc: '/templates/visual-aurora.webp',
        alt: 'Quiet Hours EP artwork',
        pill: 'Quiet Hours EP · 6 tracks',
        darkPill: true,
      },
      {
        id: 'mus-tour',
        kind: 'note',
        colStart: 3,
        rowStart: 2,
        colSpan: 2,
        rowSpan: 1,
        tone: 'dark',
        eyebrow: 'SPRING DATES',
        metaRight: 'Mar–Apr 2026',
        title: 'London · Berlin · Tokyo',
      },
      {
        id: 'mus-map',
        kind: 'map',
        colStart: 3,
        rowStart: 3,
        colSpan: 1,
        rowSpan: 1,
        label: 'Barcelona',
        latitude: 41.3874,
        longitude: 2.1686,
        zoom: 11,
      },
      {
        id: 'mus-sync',
        kind: 'note',
        colStart: 4,
        rowStart: 3,
        colSpan: 1,
        rowSpan: 1,
        tone: 'cream',
        title: 'Sync & Scoring',
        body: 'Studio open',
      },
    ],
  },
  {
    id: 'writer',
    templateSlug: 'writer',
    tabLabel: 'Writer',
    handle: 'hannahreed',
    name: 'Hannah Reed',
    bio: 'Essayist exploring slow technology, interface craft, and the future of independent publishing.',
    avatarUrl: '/assets/images/avatar_writer_1797779848599.jpg',
    tiles: [
      {
        id: 'wri-quote',
        kind: 'quote',
        colStart: 1,
        rowStart: 1,
        colSpan: 2,
        rowSpan: 1,
        tone: 'cream',
        quote: 'The architecture of white space is what lets an idea breathe.',
      },
      {
        id: 'wri-sub',
        kind: 'social-icon',
        colStart: 3,
        rowStart: 1,
        colSpan: 1,
        rowSpan: 1,
        platform: 'substack',
        bgStyle: '#FF6719',
      },
      {
        id: 'wri-photo',
        kind: 'photo',
        colStart: 4,
        rowStart: 1,
        colSpan: 1,
        rowSpan: 2,
        imageSrc: '/assets/images/photo_coffee_notes_1797776557829.jpg',
        alt: 'Open notebook and iced coffee',
        pill: 'Calm Tools',
      },
      {
        id: 'wri-essay-1',
        kind: 'link',
        colStart: 1,
        rowStart: 2,
        colSpan: 2,
        rowSpan: 1,
        title: 'Why small software lasts',
        subtitle: 'Issue #48 · 6 min read',
      },
      {
        id: 'wri-x',
        kind: 'social-icon',
        colStart: 3,
        rowStart: 2,
        colSpan: 1,
        rowSpan: 1,
        platform: 'x',
        bgStyle: '#09090B',
      },
      {
        id: 'wri-map',
        kind: 'map',
        colStart: 1,
        rowStart: 3,
        colSpan: 1,
        rowSpan: 1,
        label: 'London',
        latitude: 51.5072,
        longitude: -0.1276,
        zoom: 11,
      },
      {
        id: 'wri-essay-2',
        kind: 'link',
        colStart: 2,
        rowStart: 3,
        colSpan: 2,
        rowSpan: 1,
        title: 'Designing without noise',
        subtitle: 'Essay collection · 2026',
      },
      {
        id: 'wri-discord',
        kind: 'social-icon',
        colStart: 4,
        rowStart: 3,
        colSpan: 1,
        rowSpan: 1,
        platform: 'discord',
        bgStyle: '#5865F2',
      },
    ],
  },
];

function FigmaMark({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M8.5 2.5h3.5v7H8.5a3.5 3.5 0 1 1 0-7Z" fill="#F24E1E" />
      <path d="M12 2.5h3.5a3.5 3.5 0 1 1 0 7H12v-7Z" fill="#FF7262" />
      <path d="M12 9.5h3.5a3.5 3.5 0 1 1 0 7H12v-7Z" fill="#1ABCFE" />
      <path d="M8.5 9.5H12v7H8.5a3.5 3.5 0 1 1 0-7Z" fill="#A259FF" />
      <path d="M8.5 16.5H12V20a3.5 3.5 0 1 1-3.5-3.5Z" fill="#0ACF83" />
    </svg>
  );
}

function QuoteMarkSvg({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M9.983 3v7.391c0 5.704-3.731 9.57-8.983 10.609l-.995-2.151c2.432-.917 3.995-3.638 3.995-5.849h-4v-10h9.983zm14.017 0v7.391c0 5.704-3.748 9.571-9 10.609l-.996-2.151c2.433-.917 3.996-3.638 3.996-5.849h-3.983v-10h9.983z" />
    </svg>
  );
}

function renderShowcaseTile(tile: ShowcaseTile, isSiteDark: boolean) {
  const placementClass = `${COL_SPAN_CLASS[tile.colSpan]} ${ROW_SPAN_CLASS[tile.rowSpan]} ${LG_COL_START_CLASS[tile.colStart]} ${LG_ROW_START_CLASS[tile.rowStart]}`;
  const cardBase = `${placementClass} rounded-[22px] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden hover:-translate-y-0.5 transition-transform duration-200`;

  switch (tile.kind) {
    case 'photo':
      return (
        <div key={tile.id} className={`${cardBase} relative bg-zinc-100 dark:bg-[#18181D] shadow-[0_4px_14px_rgba(0,0,0,0.04)]`}>
          <img
            src={tile.imageSrc}
            alt={tile.alt}
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          {tile.pill ? (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/45 to-transparent"
              />
              <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between gap-2">
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur-md shadow-xs truncate max-w-full ${
                    tile.darkPill
                      ? 'bg-zinc-950/80 text-white border border-white/10'
                      : 'bg-white/92 dark:bg-zinc-950/80 text-zinc-900 dark:text-zinc-100 dark:border dark:border-white/10'
                  }`}
                >
                  {tile.pill}
                </span>
                {tile.metaRight ? (
                  <span className="text-[10.5px] font-medium text-white/90 whitespace-nowrap shrink-0 pb-0.5 hidden sm:inline">
                    {tile.metaRight}
                  </span>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
      );

    case 'social-icon':
      return (
        <div
          key={tile.id}
          style={{ background: tile.bgStyle }}
          className={`${cardBase} flex items-center justify-center text-white shadow-[0_4px_14px_rgba(0,0,0,0.06)] dark:border-white/[0.10]`}
        >
          <BrandIcon platform={tile.platform} className="w-7 h-7 text-white" />
        </div>
      );

    case 'social-wide':
      return (
        <div
          key={tile.id}
          style={{ backgroundColor: tile.bgColor }}
          className={`${cardBase} p-4 text-white flex flex-col justify-between shadow-[0_4px_16px_rgba(0,0,0,0.08)] dark:border-white/[0.10]`}
        >
          <div className="flex items-center justify-between gap-2">
            <BrandIcon platform={tile.platform} className="w-5 h-5 text-white shrink-0" />
            {tile.badge ? (
              <span className="px-2.5 py-0.5 rounded-full bg-white/12 text-[11px] font-semibold text-zinc-200 tabular-nums shrink-0">
                {tile.badge}
              </span>
            ) : null}
          </div>
          <div className="min-w-0">
            <p className="text-[14.5px] font-bold tracking-[-0.02em] leading-tight truncate">
              {tile.title}
            </p>
            <p
              className={`mt-0.5 text-[11.5px] truncate ${
                tile.platform === 'spotify' ? 'text-white/85' : 'text-zinc-400'
              }`}
            >
              {tile.subtitle}
            </p>
          </div>
        </div>
      );

    case 'link':
      return (
        <div
          key={tile.id}
          className={`${cardBase} bg-white dark:bg-[#18181D] p-3.5 sm:p-4 flex items-center justify-between gap-3 shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:shadow-none`}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {tile.showFigma ? (
              <span className="w-9 h-9 rounded-[11px] bg-zinc-50 dark:bg-white/[0.06] border border-black/6 dark:border-white/10 inline-flex items-center justify-center shrink-0">
                <FigmaMark className="w-5 h-5" />
              </span>
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-bold tracking-[-0.02em] text-zinc-900 dark:text-zinc-50 truncate">
                {tile.title}
              </p>
              <p className="mt-0.5 text-[12px] text-zinc-500 dark:text-zinc-400 truncate">{tile.subtitle}</p>
            </div>
          </div>

          {tile.thumbnailSrc ? (
            <img
              src={tile.thumbnailSrc}
              alt={tile.thumbnailAlt ?? tile.title}
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-[78px] h-[78px] rounded-[14px] object-cover border border-black/6 dark:border-white/10 shrink-0"
            />
          ) : (
            <ChevronRight className="w-4 h-4 text-zinc-400 dark:text-zinc-500 shrink-0" />
          )}
        </div>
      );

    case 'quote':
      return (
        <div
          key={tile.id}
          className={`${cardBase} p-4 flex flex-col justify-between shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:shadow-none ${
            tile.tone === 'cream'
              ? 'bg-[#FDF9E7] dark:bg-[#1C1811] dark:border-amber-200/15'
              : 'bg-white dark:bg-[#18181D]'
          }`}
        >
          <QuoteMarkSvg
            className={`w-4 h-4 shrink-0 ${
              tile.tone === 'cream'
                ? 'text-zinc-900/25 dark:text-amber-200/35'
                : 'text-zinc-900/25 dark:text-zinc-50/25'
            }`}
          />
          <div className="min-w-0">
            <p
              className={`text-[13px] font-medium italic leading-[1.35] tracking-[-0.015em] line-clamp-2 ${
                tile.tone === 'cream'
                  ? 'text-zinc-900 dark:text-amber-100'
                  : 'text-zinc-900 dark:text-zinc-100'
              }`}
            >
              {tile.quote}
            </p>
            {tile.author ? (
              <p
                className={`mt-0.5 text-[11px] font-medium truncate ${
                  tile.tone === 'cream'
                    ? 'text-zinc-500 dark:text-amber-200/70'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                — {tile.author}
              </p>
            ) : null}
          </div>
        </div>
      );

    case 'note': {
      const surfaceClass =
        tile.tone === 'dark'
          ? 'bg-[#09090B] dark:bg-[#1C1C22] text-white border-white/10 dark:border-white/[0.12]'
          : tile.tone === 'cream'
            ? 'bg-[#FDF9E7] dark:bg-[#1C1811] text-zinc-900 dark:text-amber-100 dark:border-amber-200/15'
            : 'bg-zinc-50 dark:bg-[#18181D] text-zinc-900 dark:text-zinc-100 border-zinc-200/80 dark:border-white/[0.08]';

      if (tile.colSpan === 2 && tile.rowSpan === 2 && tile.metrics) {
        return (
          <div
            key={tile.id}
            className={`${cardBase} ${surfaceClass} p-5 flex flex-col justify-between shadow-[0_8px_24px_rgba(0,0,0,0.12)]`}
          >
            <div>
              {tile.eyebrow ? (
                <p className="text-[10.5px] font-semibold tracking-[0.1em] uppercase text-zinc-400">
                  {tile.eyebrow}
                </p>
              ) : null}
              {tile.title ? (
                <p className="mt-2.5 text-[17px] sm:text-[18px] font-bold tracking-[-0.025em] leading-[1.28] text-white line-clamp-4">
                  {tile.title}
                </p>
              ) : null}
            </div>
            <div className="pt-3 border-t border-white/10 flex items-center gap-2.5 text-[12px] font-semibold text-zinc-300 tabular-nums">
              {tile.metrics.map((metric, idx) => (
                <span key={metric} className="inline-flex items-center gap-2.5">
                  {idx > 0 ? <span className="text-zinc-600">·</span> : null}
                  <span>{metric}</span>
                </span>
              ))}
            </div>
          </div>
        );
      }

      if (tile.colSpan === 1 && tile.rowSpan === 2) {
        return (
          <div
            key={tile.id}
            className={`${cardBase} ${surfaceClass} p-4 flex flex-col justify-between shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:shadow-none`}
          >
            {tile.eyebrow ? (
              <span className="font-mono text-[10.5px] font-semibold tracking-[0.08em] uppercase text-zinc-400">
                {tile.eyebrow}
              </span>
            ) : (
              <span />
            )}
            {tile.body ? (
              <p className="text-[13px] font-semibold leading-[1.45] tracking-[-0.015em] text-zinc-800 dark:text-zinc-200 line-clamp-6">
                {tile.body}
              </p>
            ) : null}
          </div>
        );
      }

      return (
        <div
          key={tile.id}
          className={`${cardBase} ${surfaceClass} p-4 flex flex-col justify-between shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:shadow-none`}
        >
          <div className="flex items-center justify-between gap-2">
            {tile.statusDot ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              </span>
            ) : tile.eyebrow ? (
              <span className="text-[10px] font-semibold tracking-[0.1em] uppercase text-zinc-400">
                {tile.eyebrow}
              </span>
            ) : (
              <span />
            )}
            {tile.metaRight ? (
              <span className="text-[11px] font-medium text-zinc-400 tabular-nums shrink-0">
                {tile.metaRight}
              </span>
            ) : null}
          </div>

          <div className="min-w-0">
            {tile.title ? (
              <p
                className={`font-bold tracking-[-0.02em] leading-tight truncate ${
                  tile.colSpan === 2 ? 'text-[15px]' : 'text-[13.5px]'
                }`}
              >
                {tile.title}
              </p>
            ) : null}
            {tile.body ? (
              <p
                className={`mt-0.5 text-[11.5px] truncate ${
                  tile.tone === 'dark'
                    ? 'text-zinc-400'
                    : tile.tone === 'cream'
                      ? 'text-zinc-600 dark:text-amber-200/70'
                      : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {tile.body}
              </p>
            ) : null}
          </div>
        </div>
      );
    }

    case 'map':
      return (
        <div
          key={tile.id}
          className={`${cardBase} bg-[#EDF4EA] dark:bg-[#16171B] shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:shadow-none`}
        >
          <MapTileContent
            label={tile.label}
            latitude={tile.latitude}
            longitude={tile.longitude}
            zoom={tile.zoom}
            isDark={isSiteDark}
          />
        </div>
      );
  }
}

export function ShowcaseSection() {
  const [activeId, setActiveId] = useState<ProfessionId>('designer');
  const [isCardHovered, setIsCardHovered] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { resolvedTheme } = useTheme();
  const isSiteDark = mounted && resolvedTheme === 'dark';
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activePersona =
    SHOWCASE_PERSONAS.find((item) => item.id === activeId) || SHOWCASE_PERSONAS[0];

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isInView || isCardHovered) {
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') {
        return;
      }
      setActiveId((prev) => {
        const index = SHOWCASE_PERSONAS.findIndex((item) => item.id === prev);
        const nextIndex = (index + 1) % SHOWCASE_PERSONAS.length;
        return SHOWCASE_PERSONAS[nextIndex].id;
      });
    }, AUTO_CYCLE_MS);

    return () => window.clearInterval(timer);
  }, [isInView, isCardHovered, activeId]);

  return (
    <section
      ref={sectionRef}
      id="showcase"
      aria-labelledby="showcase-heading"
      className="w-full bg-[#FAFAFB] dark:bg-[#0D0D10] border-t border-black/5 dark:border-white/[0.08] py-20 sm:py-24 px-5 sm:px-8"
    >
      <div className="max-w-[1160px] mx-auto">
        <div data-scroll-reveal className="text-center max-w-[600px] mx-auto">
          <h2
            id="showcase-heading"
            className="text-[32px] sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.1] text-[#0F0F11] dark:text-zinc-50 text-balance"
          >
            One grid, tailored to every craft.
          </h2>
          <p className="mt-3.5 text-[16px] text-[#52525B] dark:text-zinc-400 leading-[1.6]">
            Explore six demo layouts across disciplines — same calm surface, completely different rhythm.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Profession demo profiles"
          className="mt-10 flex items-center justify-start sm:justify-center flex-nowrap gap-1.5 overflow-x-auto no-scrollbar px-1 pb-1"
        >
          {SHOWCASE_PERSONAS.map((persona) => {
            const isActive = persona.id === activeId;
            return (
              <button
                key={persona.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveId(persona.id)}
                className={`px-4 py-2 rounded-full text-[13.5px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#0F0F11] text-white dark:bg-white dark:text-zinc-950 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-950 hover:bg-black/[0.04] dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-white/[0.06]'
                }`}
              >
                {persona.tabLabel}
              </button>
            );
          })}
        </div>

        <div
          data-showcase-frame
          onMouseEnter={() => setIsCardHovered(true)}
          onMouseLeave={() => setIsCardHovered(false)}
          className="mt-7 rounded-[28px] bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-white/[0.09] shadow-[0_24px_70px_-24px_rgba(0,0,0,0.12)] dark:shadow-[0_24px_70px_-24px_rgba(0,0,0,0.75)] overflow-hidden"
        >
          <div className="h-12 px-4 sm:px-5 bg-[#FAFAFB] dark:bg-[#141418] border-b border-black/6 dark:border-white/[0.08] flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
              <span className="w-3 h-3 rounded-full bg-zinc-200 dark:bg-white/15" />
              <span className="w-3 h-3 rounded-full bg-zinc-200 dark:bg-white/15" />
              <span className="w-3 h-3 rounded-full bg-zinc-200 dark:bg-white/15" />
            </div>

            <div className="px-4 py-1 rounded-full bg-white dark:bg-[#18181D] border border-black/6 dark:border-white/[0.08] text-[12px] font-medium text-zinc-500 dark:text-zinc-400 inline-flex items-center gap-1.5 truncate max-w-[260px]">
              <Lock className="w-3 h-3 text-zinc-400 dark:text-zinc-500 shrink-0" aria-hidden="true" />
              <span className="truncate">
                kurotiles.xyz/
                <span className="text-zinc-900 dark:text-zinc-100 font-semibold">{activePersona.handle}</span>
              </span>
            </div>

            <div className="w-[74px] flex justify-end shrink-0">
              <Link
                href={`/templates/${activePersona.templateSlug}`}
                className="text-[12px] font-semibold text-[#6C7CFF] hover:text-[#5B6CF0] inline-flex items-center gap-0.5 whitespace-nowrap"
              >
                <span>Open</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="p-5 sm:p-8 lg:p-10 bg-white dark:bg-[#111114] overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activePersona.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] },
                }}
                exit={{
                  opacity: 0,
                  y: 6,
                  transition: { duration: 0.16, ease: [0.4, 0, 1, 1] },
                }}
                className="flex flex-col lg:flex-row gap-6 lg:gap-10 items-start"
                data-testid={`showcase-panel-${activePersona.id}`}
              >
                <div className="w-full lg:w-[240px] lg:shrink-0 flex flex-col items-start text-left">
                  <div className="h-20 w-20 sm:h-24 sm:w-24 lg:h-28 lg:w-28 rounded-full overflow-hidden border border-black/6 dark:border-white/10 shadow-sm shrink-0">
                    <img
                      src={activePersona.avatarUrl}
                      alt={activePersona.name}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <h3 className="mt-4 text-2xl sm:text-[26px] font-bold tracking-[-0.025em] leading-[1.15] text-zinc-950 dark:text-zinc-50">
                    {activePersona.name}
                  </h3>
                  <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-zinc-500 dark:text-zinc-400 max-w-[30ch]">
                    {activePersona.bio}
                  </p>
                </div>

                <div className="w-full flex-1 min-w-0 grid grid-cols-2 lg:grid-cols-4 auto-rows-[108px] lg:auto-rows-[116px] gap-3.5 grid-flow-dense">
                  {activePersona.tiles.map((tile) => renderShowcaseTile(tile, isSiteDark))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
