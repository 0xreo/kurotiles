'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Briefcase,
  Clapperboard,
  Code2,
  LayoutDashboard,
  LayoutGrid,
  Palette,
  PenLine,
} from 'lucide-react';
import { ProfileTheme, ShowcaseCategory, Tile } from '@/types/kurotiles';
import { useAppSession } from './AppSessionProvider';
import { ShareCardPreview } from './ExploreShareCard';
import { SiteHeader } from './SiteHeader';

export interface ShowcaseProfileItem {
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  tiles: Tile[];
  theme: ProfileTheme;
  showcaseCategory: ShowcaseCategory | null;
  showcaseTagline: string | null;
}

type FilterTabId = 'All' | ShowcaseCategory;

const FILTER_TABS: Array<{
  id: FilterTabId;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'All', label: 'All', icon: <LayoutGrid className="w-4 h-4" /> },
  { id: 'Tech & Dev', label: 'Tech & Dev', icon: <Code2 className="w-4 h-4" /> },
  { id: 'Art & Design', label: 'Art & Design', icon: <Palette className="w-4 h-4" /> },
  { id: 'Founders', label: 'Founders', icon: <Briefcase className="w-4 h-4" /> },
  { id: 'Creators', label: 'Creators', icon: <Clapperboard className="w-4 h-4" /> },
  { id: 'Writing', label: 'Writing', icon: <PenLine className="w-4 h-4" /> },
];

interface ShowcaseClientProps {
  profiles: ShowcaseProfileItem[];
}

export function ShowcaseClient({ profiles }: ShowcaseClientProps) {
  const { currentUser } = useAppSession();
  const [activeCategory, setActiveCategory] = useState<FilterTabId>('All');
  const [inviteHref, setInviteHref] = useState<string>(
    `/login?next=${encodeURIComponent('/showcase')}`
  );
  const [inviteCta, setInviteCta] = useState<string>('Submit your page');

  useEffect(() => {
    const controller = new AbortController();

    void fetch('/api/profiles/me', {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (response) => {
        if (response.status === 401) {
          setInviteHref(`/login?next=${encodeURIComponent('/showcase')}`);
          setInviteCta('Sign in to submit');
          return;
        }
        if (!response.ok) {
          return;
        }
        const data = (await response.json()) as {
          profile?: { username: string } | null;
        };
        if (data.profile?.username) {
          setInviteHref(
            `/${encodeURIComponent(data.profile.username)}?share=showcase`
          );
          setInviteCta('Submit your page');
        } else {
          setInviteHref('/onboarding');
          setInviteCta('Claim your handle');
        }
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, [currentUser?.id]);

  const filteredProfiles = useMemo(() => {
    if (activeCategory === 'All') {
      return profiles;
    }
    return profiles.filter((item) => item.showcaseCategory === activeCategory);
  }, [profiles, activeCategory]);

  return (
    <div className="min-h-screen w-full bg-[#FAFAFB] text-[#0F0F11] dark:bg-[#09090B] dark:text-zinc-50">
      <SiteHeader activeRoute="showcase" />

      <main className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10 pt-14 sm:pt-16 pb-24">
        <div className="max-w-[680px]">
          <h1 className="text-[34px] sm:text-[46px] font-extrabold tracking-[-0.035em] leading-[1.08] text-[#0F0F11] dark:text-zinc-50 text-balance">
            Get inspired by the Best.
          </h1>
          <p className="mt-3.5 text-[16px] sm:text-[17px] text-[#52525B] dark:text-zinc-400 leading-[1.55]">
            Live pages crafted by engineers, designers, founders, creators, and writers across the web.
          </p>
          <p className="mt-2.5 text-[13.5px] font-medium text-zinc-500 dark:text-zinc-400">
            Want a ready-made starting point?{' '}
            <Link
              href="/templates"
              className="text-zinc-900 dark:text-zinc-100 underline decoration-zinc-300 dark:decoration-zinc-700 underline-offset-4 hover:decoration-zinc-900 dark:hover:decoration-zinc-200 transition-colors"
            >
              Browse Templates
            </Link>
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Showcase categories"
          className="mt-10 flex items-center gap-6 border-b border-zinc-200/80 dark:border-white/[0.08] overflow-x-auto no-scrollbar"
        >
          {FILTER_TABS.map((tab) => {
            const isActive = tab.id === activeCategory;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(tab.id)}
                className={`relative pb-3.5 inline-flex items-center gap-2 text-[14px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'font-semibold text-[#0F0F11] dark:text-zinc-50'
                    : 'font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {isActive ? (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#0F0F11] dark:bg-zinc-50" />
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
          {filteredProfiles.map((item) => {
            const caption = item.showcaseTagline || item.bio;
            return (
              <Link
                key={item.username}
                href={`/${encodeURIComponent(item.username)}`}
                className="group block focus:outline-none"
              >
                <ShareCardPreview
                  displayName={item.displayName || item.username}
                  avatarUrl={item.avatarUrl}
                  tiles={item.tiles}
                  theme={item.theme}
                  interactive
                  className="dark:ring-1 dark:ring-white/[0.08]"
                />

                <div className="mt-3.5 px-1">
                  {caption ? (
                    <p className="text-[13.5px] leading-[1.5] text-zinc-600 dark:text-zinc-400 line-clamp-2">
                      {caption}
                    </p>
                  ) : null}
                  <p className="mt-1 text-[12px] font-medium text-zinc-400 dark:text-zinc-500">
                    @{item.username}
                    {item.showcaseCategory ? ` · ${item.showcaseCategory}` : ''}
                  </p>
                </div>
              </Link>
            );
          })}

          <Link
            href={inviteHref}
            className="group block focus:outline-none"
          >
            <div className="w-full aspect-[1200/630] rounded-[28px] border-2 border-dashed border-zinc-200 group-hover:border-zinc-400 bg-white/70 group-hover:bg-white dark:border-white/15 dark:bg-[#111114]/60 dark:hover:border-white/25 dark:hover:bg-[#16161B] transition-all duration-200 p-6 flex flex-col items-center justify-center text-center">
              <span className="w-10 h-10 rounded-2xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 inline-flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                <LayoutDashboard className="w-4 h-4" />
              </span>
              <h2 className="mt-3.5 text-[16px] font-bold tracking-[-0.02em] text-zinc-900 dark:text-zinc-50">
                Get your Kurotile featured
              </h2>
              <p className="mt-1.5 text-[12.5px] leading-[1.45] text-zinc-500 dark:text-zinc-400 max-w-[240px]">
                Built a page you&apos;re proud of? Submit it to be featured here.
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-zinc-900 group-hover:bg-[#6C7CFF] text-white dark:bg-white dark:text-zinc-950 dark:group-hover:bg-[#6366F1] dark:group-hover:text-white text-[12px] font-semibold transition-colors">
                <span>{inviteCta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>
        </div>
      </main>
    </div>
  );
}
