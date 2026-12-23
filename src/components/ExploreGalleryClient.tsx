'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  Clapperboard,
  Code2,
  LayoutGrid,
  Palette,
  PenLine,
} from 'lucide-react';
import { DEMO_HANDLE } from '@/services/profileService';
import { TemplateCategory, TemplateShowcase } from '@/lib/templates';
import { useAppSession } from './AppSessionProvider';
import { ExploreShareCard } from './ExploreShareCard';
import { KurotilesLogo } from './KurotilesLogo';

type FilterTabId = 'All' | Exclude<TemplateCategory, 'Featured'>;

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

interface ExploreGalleryClientProps {
  showcases: TemplateShowcase[];
}

export function ExploreGalleryClient({ showcases }: ExploreGalleryClientProps) {
  const { currentUser } = useAppSession();
  const [activeCategory, setActiveCategory] = useState<FilterTabId>('All');

  const filteredShowcases = useMemo(() => {
    if (activeCategory === 'All') {
      return showcases;
    }
    return showcases.filter((item) => item.category === activeCategory);
  }, [showcases, activeCategory]);

  return (
    <div className="min-h-screen w-full bg-[#FAFAFB] text-[#0F0F11]">
      <header className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 pt-5 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[14px] font-bold tracking-[-0.02em] text-zinc-900 hover:opacity-80 transition-opacity whitespace-nowrap shrink-0"
        >
          <KurotilesLogo size="sm" />
          <span>Kurotiles</span>
        </Link>

        <nav className="flex items-center gap-4 sm:gap-5 text-[13px] font-medium text-zinc-500">
          <Link
            href="/templates"
            className="text-zinc-950 font-semibold whitespace-nowrap shrink-0"
          >
            Templates
          </Link>
          <Link
            href="/showcase"
            className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
          >
            Showcase
          </Link>
          <Link
            href={`/${DEMO_HANDLE}`}
            className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
          >
            Demo
          </Link>
          {currentUser?.handle ? (
            <Link
              href={`/${currentUser.handle}`}
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              My Page
            </Link>
          ) : currentUser ? (
            <Link
              href="/onboarding"
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              Claim Link
            </Link>
          ) : (
            <Link
              href="/login"
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              Log in
            </Link>
          )}
        </nav>
      </header>

      <main className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10 pt-14 sm:pt-16 pb-24">
        <div className="max-w-[680px]">
          <h1 className="text-[34px] sm:text-[46px] font-extrabold tracking-[-0.035em] leading-[1.08] text-[#0F0F11] text-balance">
            Start with a curated template.
          </h1>
          <p className="mt-3.5 text-[16px] sm:text-[17px] text-[#52525B] leading-[1.55]">
            Pick a starter layout tailored to your craft, inspect desktop and mobile, and launch your own page in seconds.
          </p>
          <p className="mt-2.5 text-[13.5px] font-medium text-zinc-500">
            Looking for live creator pages?{' '}
            <Link
              href="/showcase"
              className="text-zinc-900 underline decoration-zinc-300 underline-offset-4 hover:decoration-zinc-900 transition-colors"
            >
              Browse the Showcase
            </Link>
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Template categories"
          className="mt-10 flex items-center gap-6 border-b border-zinc-200/80 overflow-x-auto no-scrollbar"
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
                    ? 'font-semibold text-[#0F0F11]'
                    : 'font-medium text-zinc-500 hover:text-zinc-900'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {isActive ? (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#0F0F11]" />
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
          {filteredShowcases.map((showcase) => (
            <ExploreShareCard key={showcase.slug} showcase={showcase} />
          ))}
        </div>
      </main>
    </div>
  );
}
