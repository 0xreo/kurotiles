'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { DEMO_HANDLE } from '@/services/profileService';
import { useAppSession } from './AppSessionProvider';
import { GitHubRepoButton } from './GitHubRepoButton';
import { KurotilesLogo } from './KurotilesLogo';
import { SiteThemeToggle } from './SiteThemeToggle';

interface SiteHeaderProps {
  activeRoute?: 'templates' | 'showcase';
  hideDemo?: boolean;
  currentHandle?: string;
  showDesktopSignOut?: boolean;
  showGithub?: boolean;
  showThemeToggle?: boolean;
  isDark?: boolean;
}

export function SiteHeader({
  activeRoute,
  hideDemo = false,
  currentHandle,
  showDesktopSignOut = false,
  showGithub = true,
  showThemeToggle = true,
  isDark = false,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const { currentUser, handleSignOut } = useAppSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [menuOpen]);

  const showMyPage = Boolean(currentUser?.handle && currentHandle !== currentUser.handle);

  return (
    <div ref={headerRef} className="relative w-full">
      <header className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 pt-5 flex items-center justify-between gap-4">
        <Link
          href="/"
          aria-label="Kurotiles home"
          className={`inline-flex items-center gap-2 text-[14px] font-bold tracking-[-0.02em] hover:opacity-80 transition-opacity whitespace-nowrap shrink-0 ${
            isDark ? 'text-white' : 'text-zinc-900 dark:text-zinc-50'
          }`}
        >
          <KurotilesLogo size="sm" />
          <span>Kurotiles</span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className={`hidden md:flex items-center gap-5 text-[13px] font-medium ${
            isDark ? 'text-zinc-400' : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          <Link
            href="/templates"
            className={
              activeRoute === 'templates'
                ? isDark
                  ? 'text-white font-semibold whitespace-nowrap shrink-0'
                  : 'text-zinc-950 dark:text-zinc-50 font-semibold whitespace-nowrap shrink-0'
                : isDark
                  ? 'hover:text-white transition-colors whitespace-nowrap shrink-0'
                  : 'hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors whitespace-nowrap shrink-0'
            }
          >
            Templates
          </Link>
          <Link
            href="/showcase"
            className={
              activeRoute === 'showcase'
                ? isDark
                  ? 'text-white font-semibold whitespace-nowrap shrink-0'
                  : 'text-zinc-950 dark:text-zinc-50 font-semibold whitespace-nowrap shrink-0'
                : isDark
                  ? 'hover:text-white transition-colors whitespace-nowrap shrink-0'
                  : 'hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors whitespace-nowrap shrink-0'
            }
          >
            Showcase
          </Link>
          {!hideDemo ? (
            <Link
              href={`/${DEMO_HANDLE}`}
              className={
                isDark
                  ? 'hover:text-white transition-colors whitespace-nowrap shrink-0'
                  : 'hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors whitespace-nowrap shrink-0'
              }
            >
              Demo
            </Link>
          ) : null}

          {showMyPage && currentUser?.handle ? (
            <Link
              href={`/${encodeURIComponent(currentUser.handle)}`}
              className={
                isDark
                  ? 'hover:text-white transition-colors whitespace-nowrap shrink-0'
                  : 'hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors whitespace-nowrap shrink-0'
              }
            >
              My Page
            </Link>
          ) : null}

          {currentUser && !currentUser.handle ? (
            <Link
              href="/onboarding"
              className={
                isDark
                  ? 'hover:text-white transition-colors whitespace-nowrap shrink-0'
                  : 'hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors whitespace-nowrap shrink-0'
              }
            >
              Claim Link
            </Link>
          ) : null}

          {currentUser ? (
            showDesktopSignOut ? (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className={
                  isDark
                    ? 'hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0'
                    : 'hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors cursor-pointer whitespace-nowrap shrink-0'
                }
              >
                Log out
              </button>
            ) : null
          ) : (
            <Link
              href="/login"
              className={
                isDark
                  ? 'hover:text-white transition-colors whitespace-nowrap shrink-0'
                  : 'hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors whitespace-nowrap shrink-0'
              }
            >
              Log in
            </Link>
          )}

          {showGithub || showThemeToggle ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <span className={`h-4 w-px mr-1.5 shrink-0 ${isDark ? 'bg-white/15' : 'bg-zinc-200 dark:bg-white/10'}`} aria-hidden="true" />
              {showThemeToggle ? <SiteThemeToggle /> : null}
              {showGithub ? <GitHubRepoButton expandOnHover label="Open source" /> : null}
            </div>
          ) : null}
        </nav>

        <div className="flex items-center gap-1 md:hidden shrink-0">
          {showThemeToggle ? <SiteThemeToggle /> : null}
          {showGithub ? <GitHubRepoButton expandOnHover={false} /> : null}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            className={`inline-flex w-10 h-10 rounded-xl items-center justify-center transition-colors cursor-pointer shrink-0 ${
              isDark
                ? 'text-zinc-300 hover:bg-white/10 active:bg-white/15'
                : 'text-zinc-700 hover:bg-zinc-100 active:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-white/[0.08] dark:active:bg-white/[0.12]'
            }`}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {menuOpen ? (
        <nav
          aria-label="Mobile navigation"
          className={`md:hidden absolute left-0 right-0 top-full mt-2 mx-4 rounded-2xl backdrop-blur-md p-2 z-50 flex flex-col ${
            isDark
              ? 'bg-[#141417]/95 border border-white/12 shadow-[0_12px_32px_rgba(0,0,0,0.5)]'
              : 'bg-white/95 border border-zinc-200/80 shadow-[0_12px_32px_rgba(0,0,0,0.08)] dark:bg-[#141417]/95 dark:border-white/10 dark:shadow-[0_16px_40px_rgba(0,0,0,0.55)]'
          }`}
        >
          <Link
            href="/templates"
            onClick={() => setMenuOpen(false)}
            className={`min-h-[44px] px-3.5 rounded-xl flex items-center text-[14px] transition-colors ${
              activeRoute === 'templates'
                ? isDark
                  ? 'font-semibold text-white bg-white/10'
                  : 'font-semibold text-zinc-950 bg-zinc-100/80 dark:text-white dark:bg-white/10'
                : isDark
                  ? 'font-medium text-zinc-300 hover:bg-white/10 hover:text-white'
                  : 'font-medium text-zinc-700 hover:bg-zinc-100/70 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/[0.06] dark:hover:text-white'
            }`}
          >
            Templates
          </Link>
          <Link
            href="/showcase"
            onClick={() => setMenuOpen(false)}
            className={`min-h-[44px] px-3.5 rounded-xl flex items-center text-[14px] transition-colors ${
              activeRoute === 'showcase'
                ? isDark
                  ? 'font-semibold text-white bg-white/10'
                  : 'font-semibold text-zinc-950 bg-zinc-100/80 dark:text-white dark:bg-white/10'
                : isDark
                  ? 'font-medium text-zinc-300 hover:bg-white/10 hover:text-white'
                  : 'font-medium text-zinc-700 hover:bg-zinc-100/70 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/[0.06] dark:hover:text-white'
            }`}
          >
            Showcase
          </Link>
          {!hideDemo ? (
            <Link
              href={`/${DEMO_HANDLE}`}
              onClick={() => setMenuOpen(false)}
              className={`min-h-[44px] px-3.5 rounded-xl flex items-center text-[14px] font-medium transition-colors ${
                isDark
                  ? 'text-zinc-300 hover:bg-white/10 hover:text-white'
                  : 'text-zinc-700 hover:bg-zinc-100/70 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/[0.06] dark:hover:text-white'
              }`}
            >
              Demo
            </Link>
          ) : null}

          <div className={`border-t my-1 ${isDark ? 'border-white/10' : 'border-zinc-100 dark:border-white/[0.08]'}`} />

          {currentUser ? (
            <>
              {showMyPage && currentUser.handle ? (
                <Link
                  href={`/${encodeURIComponent(currentUser.handle)}`}
                  onClick={() => setMenuOpen(false)}
                  className={`min-h-[44px] px-3.5 rounded-xl flex items-center text-[14px] font-medium transition-colors ${
                    isDark
                      ? 'text-zinc-300 hover:bg-white/10 hover:text-white'
                      : 'text-zinc-700 hover:bg-zinc-100/70 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/[0.06] dark:hover:text-white'
                  }`}
                >
                  My Page
                </Link>
              ) : null}
              {!currentUser.handle ? (
                <Link
                  href="/onboarding"
                  onClick={() => setMenuOpen(false)}
                  className={`min-h-[44px] px-3.5 rounded-xl flex items-center text-[14px] font-medium transition-colors ${
                    isDark
                      ? 'text-zinc-300 hover:bg-white/10 hover:text-white'
                      : 'text-zinc-700 hover:bg-zinc-100/70 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/[0.06] dark:hover:text-white'
                  }`}
                >
                  Claim Link
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  void handleSignOut();
                }}
                className={`min-h-[44px] px-3.5 rounded-xl flex items-center text-left text-[14px] font-medium transition-colors cursor-pointer ${
                  isDark
                    ? 'text-rose-400 hover:bg-rose-500/15'
                    : 'text-rose-600 hover:bg-rose-50 dark:text-red-400 dark:hover:bg-red-500/10'
                }`}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className={`min-h-[44px] px-3.5 rounded-xl flex items-center text-[14px] font-medium transition-colors ${
                  isDark
                    ? 'text-zinc-300 hover:bg-white/10 hover:text-white'
                    : 'text-zinc-700 hover:bg-zinc-100/70 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/[0.06] dark:hover:text-white'
                }`}
              >
                Log in
              </Link>
              <Link
                href="/signup"
                onClick={() => setMenuOpen(false)}
                className={`min-h-[44px] px-3.5 rounded-xl flex items-center text-[14px] font-semibold text-[#6C7CFF] transition-colors ${
                  isDark ? 'hover:bg-indigo-500/15' : 'hover:bg-indigo-50/70 dark:hover:bg-indigo-500/15'
                }`}
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      ) : null}
    </div>
  );
}
