'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Lock, Mail } from 'lucide-react';
import { DEMO_HANDLE } from '@/services/profileService';
import { PlatformId } from '../types/kurotiles';
import { PLATFORM_REGISTRY } from '../lib/platforms';
import { BrandIcon } from './BrandIcon';

type ProfessionId =
  | 'designer'
  | 'developer'
  | 'photographer'
  | 'founder'
  | 'musician'
  | 'writer';

interface ShowcaseListItem {
  title: string;
  meta: string;
  rightText: string;
}

interface ShowcaseProfile {
  id: ProfessionId;
  tabLabel: string;
  handle: string;
  name: string;
  bio: string;
  location: string;
  avatarUrl: string;
  isLiveDemo?: boolean;
  featureImage: string;
  featureCaption: string;
  featureSub?: string;
  socialPlatform: PlatformId;
  socialHandle: string;
  socialButton: string;
  socialImages: string[];
  listTitle: string;
  listCount: string;
  listItems: ShowcaseListItem[];
  ctaTitle: string;
  ctaSubtitle: string;
  ctaAction: string;
  bannerPlatform: PlatformId;
  bannerHandle: string;
  bannerButton: string;
}

const AVATAR_DESIGNER = '/assets/images/avatar_portrait_1797776559297.jpg';
const AVATAR_DEVELOPER = '/assets/images/avatar_developer_1797779847186.jpg';
const AVATAR_PHOTOGRAPHER = '/assets/images/avatar_photographer_1797779847166.jpg';
const AVATAR_FOUNDER = '/assets/images/avatar_founder_1797779847251.jpg';
const AVATAR_MUSICIAN = '/assets/images/avatar_musician_1797779847373.jpg';
const AVATAR_WRITER = '/assets/images/avatar_writer_1797779848599.jpg';

const PHOTO_DESK = '/assets/images/photo_desk_setup_1797776548291.jpg';
const PHOTO_WALK = '/assets/images/photo_city_walk_1797776548567.jpg';
const PHOTO_COFFEE = '/assets/images/photo_coffee_notes_1797776557829.jpg';
const PHOTO_HARDWARE = '/assets/images/photo_product_hardware_1797776550534.jpg';

const SHOWCASE_PROFILES: ShowcaseProfile[] = [
  {
    id: 'designer',
    tabLabel: 'Designer',
    handle: 'ananyasen',
    name: 'Ananya Sen',
    bio: 'Product designer & frontend engineer crafting quiet, tactile software in Kolkata.',
    location: 'Kolkata, India',
    avatarUrl: AVATAR_DESIGNER,
    isLiveDemo: true,
    featureImage: PHOTO_HARDWARE,
    featureCaption: 'Dial UI System',
    featureSub: 'Case study · 2026',
    socialPlatform: 'dribbble',
    socialHandle: '@ananyasen',
    socialButton: 'Follow 14.2K',
    socialImages: [PHOTO_HARDWARE, PHOTO_COFFEE, PHOTO_DESK, PHOTO_WALK],
    listTitle: 'Services',
    listCount: '3',
    listItems: [
      { title: 'Design sprint', meta: '1 week · Flows, prototypes & specs', rightText: '$2,400' },
      { title: 'Design system audit', meta: 'Tokens, spacing & accessibility', rightText: '$1,200' },
      { title: 'Advisory retainer', meta: 'Weekly critique & shipping support', rightText: 'from $1,800' },
    ],
    ctaTitle: 'Open for Q1 roles',
    ctaSubtitle: 'Share your brief or product timeline.',
    ctaAction: 'Send note',
    bannerPlatform: 'x',
    bannerHandle: '@ananyasen',
    bannerButton: 'Follow 18.4K',
  },
  {
    id: 'developer',
    tabLabel: 'Developer',
    handle: 'kenjisato',
    name: 'Kenji Sato',
    bio: 'Systems engineer building local-first editors, fast web tooling, and open-source libraries.',
    location: 'Tokyo, Japan',
    avatarUrl: AVATAR_DEVELOPER,
    featureImage: PHOTO_DESK,
    featureCaption: 'Desk setup 2026',
    featureSub: 'Hardware & dotfiles',
    socialPlatform: 'github',
    socialHandle: 'github.com/kenjisato',
    socialButton: 'Follow 9.6K',
    socialImages: [PHOTO_DESK, PHOTO_HARDWARE, PHOTO_COFFEE, PHOTO_WALK],
    listTitle: 'Open Source',
    listCount: '3',
    listItems: [
      { title: 'gridkit-react', meta: 'Zero-dependency bento layout engine', rightText: '4.2k stars' },
      { title: 'tiny-webp', meta: 'Client-side canvas compression', rightText: '1.8k stars' },
      { title: 'edge-kv-cli', meta: 'Inspect serverless stores locally', rightText: '940 stars' },
    ],
    ctaTitle: 'Sponsor my OSS work',
    ctaSubtitle: 'Help keep these tools free and fast.',
    ctaAction: 'Say hello',
    bannerPlatform: 'x',
    bannerHandle: '@kenjibuilds',
    bannerButton: 'Follow 12.1K',
  },
  {
    id: 'photographer',
    tabLabel: 'Photographer',
    handle: 'milahart',
    name: 'Mila Hart',
    bio: 'Portrait and travel photographer in Lisbon. Booking editorial shoots for spring 2027.',
    location: 'Lisbon, Portugal',
    avatarUrl: AVATAR_PHOTOGRAPHER,
    featureImage: PHOTO_WALK,
    featureCaption: 'Lisbon, 6 am',
    featureSub: 'Film series · 1/6',
    socialPlatform: 'instagram',
    socialHandle: '@milahart',
    socialButton: 'Follow 48.2K',
    socialImages: [PHOTO_WALK, PHOTO_DESK, PHOTO_COFFEE, PHOTO_HARDWARE],
    listTitle: 'Sessions',
    listCount: '3',
    listItems: [
      { title: 'Portrait session', meta: '1 hr · 25 edited frames in Lisbon', rightText: '€180' },
      { title: 'Brand shoot', meta: 'Half day · Team, product & studio', rightText: '€450' },
      { title: 'Editorial day', meta: 'Full day · Licensing included', rightText: 'from €1,400' },
    ],
    ctaTitle: 'Book a shoot',
    ctaSubtitle: 'Tell me the date and what you have in mind.',
    ctaAction: 'Send request',
    bannerPlatform: 'tiktok',
    bannerHandle: '@milahart',
    bannerButton: 'Follow 156K',
  },
  {
    id: 'founder',
    tabLabel: 'Founder',
    handle: 'dariuscole',
    name: 'Darius Cole',
    bio: 'Co-founder & CEO at Northline. Writing candid notes on calm B2B software and small teams.',
    location: 'San Francisco, USA',
    avatarUrl: AVATAR_FOUNDER,
    featureImage: PHOTO_DESK,
    featureCaption: 'Northline HQ',
    featureSub: 'Building with 14 people',
    socialPlatform: 'linkedin',
    socialHandle: 'in/dariuscole',
    socialButton: 'Connect 22K',
    socialImages: [PHOTO_DESK, PHOTO_COFFEE, PHOTO_HARDWARE, PHOTO_WALK],
    listTitle: 'Milestones',
    listCount: '3',
    listItems: [
      { title: 'Northline 2.0', meta: 'Workspace for distributed ops teams', rightText: 'Live' },
      { title: 'Active teams', meta: 'Growing organically every week', rightText: '420+' },
      { title: 'Seed round', meta: 'Backed by operators & angels', rightText: '$3.2M' },
    ],
    ctaTitle: 'Book an intro call',
    ctaSubtitle: 'Founders, designers, and early hires welcome.',
    ctaAction: 'Reach out',
    bannerPlatform: 'substack',
    bannerHandle: 'dariuscole.substack.com',
    bannerButton: 'Subscribe',
  },
  {
    id: 'musician',
    tabLabel: 'Musician',
    handle: 'nicoalvarez',
    name: 'Nico Alvarez',
    bio: 'Indie producer and multi-instrumentalist crafting warm ambient textures and late-night beats.',
    location: 'Barcelona, Spain',
    avatarUrl: AVATAR_MUSICIAN,
    featureImage: PHOTO_COFFEE,
    featureCaption: 'Quiet Hours EP',
    featureSub: 'Out now · 6 tracks',
    socialPlatform: 'spotify',
    socialHandle: 'Nico Alvarez',
    socialButton: 'Play 82K',
    socialImages: [PHOTO_COFFEE, PHOTO_WALK, PHOTO_HARDWARE, PHOTO_DESK],
    listTitle: 'Upcoming Dates',
    listCount: '3',
    listItems: [
      { title: 'London', meta: 'Village Underground · Support TBA', rightText: 'Mar 12' },
      { title: 'Berlin', meta: 'Silent Green · Acoustic set', rightText: 'Mar 18' },
      { title: 'Tokyo', meta: 'WWW X · Full band show', rightText: 'Apr 04' },
    ],
    ctaTitle: 'Sync & studio inquiries',
    ctaSubtitle: 'Available for film scoring and mixes.',
    ctaAction: 'Email studio',
    bannerPlatform: 'youtube',
    bannerHandle: '@nicoalvarez',
    bannerButton: 'Subscribe 41K',
  },
  {
    id: 'writer',
    tabLabel: 'Writer',
    handle: 'hannahreed',
    name: 'Hannah Reed',
    bio: 'Essayist exploring slow technology, interface craft, and the future of independent publishing.',
    location: 'London, UK',
    avatarUrl: AVATAR_WRITER,
    featureImage: PHOTO_COFFEE,
    featureCaption: 'Notes on Calm Tools',
    featureSub: 'Featured essay · 8 min read',
    socialPlatform: 'substack',
    socialHandle: 'hannahreed.substack.com',
    socialButton: 'Subscribe 31K',
    socialImages: [PHOTO_COFFEE, PHOTO_DESK, PHOTO_WALK, PHOTO_HARDWARE],
    listTitle: 'Selected Essays',
    listCount: '3',
    listItems: [
      { title: 'Why small software lasts', meta: 'Published December 2026', rightText: '6 min' },
      { title: 'The architecture of white space', meta: 'Issue #48 · Weekly letter', rightText: '5 min' },
      { title: 'Designing without noise', meta: 'Essay collection preview', rightText: '10 min' },
    ],
    ctaTitle: 'Commission an essay',
    ctaSubtitle: 'Open for talks, forewords, and editorial work.',
    ctaAction: 'Write to me',
    bannerPlatform: 'discord',
    bannerHandle: 'Reader Club',
    bannerButton: 'Join 3.4K',
  },
];

const AUTO_CYCLE_MS = 2800;

export function ShowcaseSection() {
  const [activeId, setActiveId] = useState<ProfessionId>('photographer');
  const [isCardHovered, setIsCardHovered] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);

  const activeProfile = SHOWCASE_PROFILES.find((item) => item.id === activeId) || SHOWCASE_PROFILES[0];
  const socialMeta = PLATFORM_REGISTRY[activeProfile.socialPlatform];
  const bannerMeta = PLATFORM_REGISTRY[activeProfile.bannerPlatform];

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
        const index = SHOWCASE_PROFILES.findIndex((item) => item.id === prev);
        const nextIndex = (index + 1) % SHOWCASE_PROFILES.length;
        return SHOWCASE_PROFILES[nextIndex].id;
      });
    }, AUTO_CYCLE_MS);

    return () => window.clearInterval(timer);
  }, [isInView, isCardHovered, activeId]);

  return (
    <section
      ref={sectionRef}
      id="showcase"
      aria-labelledby="showcase-heading"
      className="w-full bg-[#FAFAFB] border-t border-black/5 py-20 sm:py-24 px-5 sm:px-8"
    >
      <div className="max-w-[1160px] mx-auto">
        <div data-scroll-reveal className="text-center max-w-[600px] mx-auto">
          <h2
            id="showcase-heading"
            className="text-[32px] sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.1] text-[#0F0F11] text-balance"
          >
            One grid, tailored to every craft.
          </h2>
          <p className="mt-3.5 text-[16px] text-[#52525B] leading-[1.6]">
            Explore six demo layouts across disciplines — same calm surface, completely different rhythm.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Profession demo profiles"
          className="mt-10 flex items-center justify-center flex-wrap gap-1.5"
        >
          {SHOWCASE_PROFILES.map((profile) => {
            const isActive = profile.id === activeId;
            return (
              <button
                key={profile.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveId(profile.id)}
                className={`px-4 py-2 rounded-full text-[13.5px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#0F0F11] text-white shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-950 hover:bg-black/[0.04]'
                }`}
              >
                {profile.tabLabel}
              </button>
            );
          })}
        </div>

        <div
          data-showcase-frame
          onMouseEnter={() => setIsCardHovered(true)}
          onMouseLeave={() => setIsCardHovered(false)}
          className="mt-8 rounded-[28px] bg-white border border-black/8 shadow-[0_24px_70px_rgba(0,0,0,0.07)] overflow-hidden"
        >
          <div className="h-12 px-4 sm:px-5 bg-[#FAFAFB] border-b border-black/6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
              <span className="w-3 h-3 rounded-full bg-zinc-200" />
              <span className="w-3 h-3 rounded-full bg-zinc-200" />
              <span className="w-3 h-3 rounded-full bg-zinc-200" />
            </div>

            <div className="px-4 py-1 rounded-full bg-white border border-black/6 text-[12px] font-medium text-zinc-500 inline-flex items-center gap-1.5 truncate max-w-[260px]">
              <Lock className="w-3 h-3 text-zinc-400 shrink-0" aria-hidden="true" />
              <span className="truncate">
                kurotiles.app/<span className="text-zinc-900 font-semibold">{activeProfile.handle}</span>
              </span>
            </div>

            <div className="w-[74px] flex justify-end shrink-0">
              {activeProfile.isLiveDemo ? (
                <Link
                  href={`/${DEMO_HANDLE}`}
                  className="text-[12px] font-semibold text-[#6C7CFF] hover:text-[#5B6CF0] inline-flex items-center gap-0.5 whitespace-nowrap"
                >
                  <span>Open</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              ) : null}
            </div>
          </div>

          <div className="p-6 sm:p-10 lg:p-12 bg-white min-h-[500px] overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeProfile.id}
                initial={{ opacity: 0, y: -12, scale: 0.992 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: { duration: 0.34, ease: [0.16, 1, 0.3, 1] },
                }}
                exit={{
                  opacity: 0,
                  y: 18,
                  scale: 0.992,
                  transition: { duration: 0.24, ease: [0.4, 0, 1, 1] },
                }}
                className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start"
                data-testid={`showcase-panel-${activeProfile.id}`}
              >
                <div className="w-full lg:w-[250px] lg:shrink-0 flex flex-row lg:flex-col items-center lg:items-start gap-5 lg:gap-0">
                  <img
                    src={activeProfile.avatarUrl}
                    alt={activeProfile.name}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 sm:w-28 sm:h-28 lg:w-[132px] lg:h-[132px] rounded-full object-cover border border-black/6 shadow-sm shrink-0"
                  />
                  <div className="lg:mt-6 min-w-0">
                    <h3 className="text-[24px] sm:text-[30px] font-extrabold tracking-[-0.03em] leading-[1.1] text-[#0F0F11]">
                      {activeProfile.name}
                    </h3>
                    <p className="mt-2.5 text-[14.5px] leading-[1.55] text-[#52525B]">
                      {activeProfile.bio}
                    </p>
                    <p className="mt-3 text-[12.5px] font-medium text-zinc-400">
                      {activeProfile.location}
                    </p>
                  </div>
                </div>

                <div className="w-full flex-1 min-w-0 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-4">
                    <div className="relative h-[280px] sm:h-[360px] rounded-[24px] overflow-hidden border border-black/6 bg-zinc-100 shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
                      <img
                        src={activeProfile.featureImage}
                        alt={activeProfile.featureCaption}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/55 to-transparent pointer-events-none" />
                      <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-end justify-between gap-2">
                        <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-white/92 backdrop-blur-md text-[12px] font-semibold text-zinc-900 shadow-xs">
                          {activeProfile.featureCaption}
                        </span>
                        {activeProfile.featureSub ? (
                          <span className="text-[11.5px] font-medium text-white/90">
                            {activeProfile.featureSub}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="rounded-[24px] bg-white border border-black/6 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-4 sm:p-5 flex items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="w-10 h-10 rounded-[12px] bg-[#EEF2FF] text-[#6C7CFF] inline-flex items-center justify-center shrink-0">
                          <Mail className="w-4.5 h-4.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[14px] font-bold tracking-[-0.015em] text-[#0F0F11]">
                            {activeProfile.ctaTitle}
                          </p>
                          <p className="text-[12px] leading-[1.4] text-[#52525B] mt-0.5">
                            {activeProfile.ctaSubtitle}
                          </p>
                        </div>
                      </div>
                      <span className="px-3.5 py-2 rounded-full bg-[#6C7CFF] text-white text-[12px] font-semibold whitespace-nowrap shrink-0">
                        {activeProfile.ctaAction}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-4">
                    <div
                      style={{ backgroundColor: socialMeta.defaultTint }}
                      className="rounded-[24px] border border-black/6 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-4 sm:p-5 flex items-center justify-between gap-4"
                    >
                      <div className="flex flex-col items-start min-w-0">
                        <span
                          style={{ backgroundColor: socialMeta.iconBg, color: socialMeta.iconColor }}
                          className="w-9 h-9 rounded-[11px] inline-flex items-center justify-center shadow-xs"
                        >
                          <BrandIcon platform={activeProfile.socialPlatform} className="w-4.5 h-4.5" />
                        </span>
                        <p className="mt-3 text-[14px] font-bold text-[#0F0F11] truncate max-w-full">
                          {activeProfile.socialHandle}
                        </p>
                        <p className="text-[11.5px] text-zinc-500">{socialMeta.hostLabel}</p>
                        <span
                          style={{ backgroundColor: socialMeta.buttonBg, color: socialMeta.buttonText }}
                          className="mt-3 inline-flex items-center px-3 py-1 rounded-full text-[11.5px] font-semibold whitespace-nowrap"
                        >
                          {activeProfile.socialButton}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 w-[108px] shrink-0">
                        {activeProfile.socialImages.map((src, index) => (
                          <img
                            key={`${activeProfile.id}-mosaic-${index}`}
                            src={src}
                            alt={`${activeProfile.name} gallery ${index + 1}`}
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full aspect-square rounded-[10px] object-cover border border-black/5 bg-white"
                          />
                        ))}
                      </div>
                    </div>

                    <div className="rounded-[24px] bg-white border border-black/6 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-5 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-bold text-[#0F0F11]">
                          {activeProfile.listTitle}
                        </span>
                        <span className="text-[12px] font-medium text-zinc-400 tabular-nums">
                          {activeProfile.listCount}
                        </span>
                      </div>

                      <div className="mt-3.5 divide-y divide-zinc-100">
                        {activeProfile.listItems.map((item) => (
                          <div key={item.title} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-[13.5px] font-semibold text-[#0F0F11] truncate">
                                {item.title}
                              </p>
                              <p className="text-[12px] text-[#71717A] truncate mt-0.5">
                                {item.meta}
                              </p>
                            </div>
                            <span className="text-[12.5px] font-semibold text-[#6C7CFF] tabular-nums whitespace-nowrap shrink-0 pt-0.5">
                              {item.rightText}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-[22px] bg-[#111113] border border-white/10 shadow-[0_8px_24px_rgba(0,0,0,0.12)] px-4 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          style={{ backgroundColor: bannerMeta.iconBg, color: bannerMeta.iconColor }}
                          className="w-8 h-8 rounded-[10px] inline-flex items-center justify-center border border-white/15 shrink-0"
                        >
                          <BrandIcon platform={activeProfile.bannerPlatform} className="w-4 h-4" />
                        </span>
                        <span className="text-[13.5px] font-semibold text-white truncate">
                          {activeProfile.bannerHandle}
                        </span>
                      </div>
                      <span className="px-3.5 py-1.5 rounded-full bg-white text-[#111113] text-[12px] font-semibold whitespace-nowrap shrink-0">
                        {activeProfile.bannerButton}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
