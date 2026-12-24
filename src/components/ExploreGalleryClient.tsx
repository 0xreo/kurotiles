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
import { TemplateCategory, TemplateShowcase } from '@/lib/templates';
import { ExploreShareCard } from './ExploreShareCard';
import { SiteHeader } from './SiteHeader';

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
  const [activeCategory, setActiveCategory] = useState<FilterTabId>('All');

  const filteredShowcases = useMemo(() => {
    if (activeCategory === 'All') {
      return showcases;
    }
    return showcases.filter((item) => item.category === activeCategory);
  }, [showcases, activeCategory]);

  return (
    <div className="min-h-screen w-full bg-[#FAFAFB] text-[#0F0F11] dark:bg-[#09090B] dark:text-zinc-50">
      <SiteHeader activeRoute="templates" />

      <main className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10 pt-14 sm:pt-16 pb-24">
        <div className="max-w-[680px]">
          <h1 className="text-[34px] sm:text-[46px] font-extrabold tracking-[-0.035em] leading-[1.08] text-[#0F0F11] dark:text-zinc-50 text-balance">
            Start with a curated template.
          </h1>
          <p className="mt-3.5 text-[16px] sm:text-[17px] text-[#52525B] dark:text-zinc-400 leading-[1.55]">
            Pick a starter layout tailored to your craft, inspect desktop and mobile, and launch your own page in seconds.
          </p>
          <p className="mt-2.5 text-[13.5px] font-medium text-zinc-500 dark:text-zinc-400">
            Looking for live creator pages?{' '}
            <Link
              href="/showcase"
              className="text-zinc-900 dark:text-zinc-100 underline decoration-zinc-300 dark:decoration-zinc-700 underline-offset-4 hover:decoration-zinc-900 dark:hover:decoration-zinc-200 transition-colors"
            >
              Browse the Showcase
            </Link>
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Template categories"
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
          {filteredShowcases.map((showcase) => (
            <ExploreShareCard key={showcase.slug} showcase={showcase} />
          ))}
        </div>
      </main>
    </div>
  );
}
