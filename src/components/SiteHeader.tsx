'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { DEMO_HANDLE } from '@/services/profileService';
import { useAppSession } from './AppSessionProvider';
import { GitHubRepoButton } from './GitHubRepoButton';
import { KurotilesLogo } from './KurotilesLogo';

interface SiteHeaderProps {
  activeRoute?: 'templates' | 'showcase';
  hideDemo?: boolean;
  currentHandle?: string;
  showDesktopSignOut?: boolean;
  showGithub?: boolean;
}

export function SiteHeader({
  activeRoute,
  hideDemo = false,
  currentHandle,
  showDesktopSignOut = false,
  showGithub = true,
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
          className="inline-flex items-center gap-2 text-[14px] font-bold tracking-[-0.02em] text-zinc-900 hover:opacity-80 transition-opacity whitespace-nowrap shrink-0"
        >
          <KurotilesLogo size="sm" />
          <span>Kurotiles</span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-5 text-[13px] font-medium text-zinc-500"
        >
          <Link
            href="/templates"
            className={
              activeRoute === 'templates'
                ? 'text-zinc-950 font-semibold whitespace-nowrap shrink-0'
                : 'hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0'
            }
          >
            Templates
          </Link>
          <Link
            href="/showcase"
            className={
              activeRoute === 'showcase'
                ? 'text-zinc-950 font-semibold whitespace-nowrap shrink-0'
                : 'hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0'
            }
          >
            Showcase
          </Link>
          {!hideDemo ? (
            <Link
              href={`/${DEMO_HANDLE}`}
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              Demo
            </Link>
          ) : null}

          {showMyPage && currentUser?.handle ? (
            <Link
              href={`/${encodeURIComponent(currentUser.handle)}`}
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              My Page
            </Link>
          ) : null}

          {currentUser && !currentUser.handle ? (
            <Link
              href="/onboarding"
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              Claim Link
            </Link>
          ) : null}

          {currentUser ? (
            showDesktopSignOut ? (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="hover:text-zinc-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Log out
              </button>
            ) : null
          ) : (
            <Link
              href="/login"
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              Log in
            </Link>
          )}

          {showGithub ? (
            <>
              <span className="h-4 w-px bg-zinc-200 shrink-0" aria-hidden="true" />
              <GitHubRepoButton expandOnHover label="Open source" />
            </>
          ) : null}
        </nav>

        <div className="flex items-center gap-1.5 md:hidden shrink-0">
          {showGithub ? <GitHubRepoButton expandOnHover={false} /> : null}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            className="inline-flex w-10 h-10 rounded-xl items-center justify-center text-zinc-700 hover:bg-zinc-100 active:bg-zinc-200/70 transition-colors cursor-pointer shrink-0"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {menuOpen ? (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden absolute left-0 right-0 top-full mt-2 mx-4 rounded-2xl bg-white/95 backdrop-blur-md border border-zinc-200/80 shadow-[0_12px_32px_rgba(0,0,0,0.08)] p-2 z-50 flex flex-col"
        >
          <Link
            href="/templates"
            onClick={() => setMenuOpen(false)}
            className={`min-h-[44px] px-3.5 rounded-xl flex items-center text-[14px] transition-colors ${
              activeRoute === 'templates'
                ? 'font-semibold text-zinc-950 bg-zinc-100/80'
                : 'font-medium text-zinc-700 hover:bg-zinc-100/70 hover:text-zinc-950'
            }`}
          >
            Templates
          </Link>
          <Link
            href="/showcase"
            onClick={() => setMenuOpen(false)}
            className={`min-h-[44px] px-3.5 rounded-xl flex items-center text-[14px] transition-colors ${
              activeRoute === 'showcase'
                ? 'font-semibold text-zinc-950 bg-zinc-100/80'
                : 'font-medium text-zinc-700 hover:bg-zinc-100/70 hover:text-zinc-950'
            }`}
          >
            Showcase
          </Link>
          {!hideDemo ? (
            <Link
              href={`/${DEMO_HANDLE}`}
              onClick={() => setMenuOpen(false)}
              className="min-h-[44px] px-3.5 rounded-xl flex items-center text-[14px] font-medium text-zinc-700 hover:bg-zinc-100/70 hover:text-zinc-950 transition-colors"
            >
              Demo
            </Link>
          ) : null}

          <div className="border-t border-zinc-100 my-1" />

          {currentUser ? (
            <>
              {showMyPage && currentUser.handle ? (
                <Link
                  href={`/${encodeURIComponent(currentUser.handle)}`}
                  onClick={() => setMenuOpen(false)}
                  className="min-h-[44px] px-3.5 rounded-xl flex items-center text-[14px] font-medium text-zinc-700 hover:bg-zinc-100/70 hover:text-zinc-950 transition-colors"
                >
                  My Page
                </Link>
              ) : null}
              {!currentUser.handle ? (
                <Link
                  href="/onboarding"
                  onClick={() => setMenuOpen(false)}
                  className="min-h-[44px] px-3.5 rounded-xl flex items-center text-[14px] font-medium text-zinc-700 hover:bg-zinc-100/70 hover:text-zinc-950 transition-colors"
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
                className="min-h-[44px] px-3.5 rounded-xl flex items-center text-left text-[14px] font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="min-h-[44px] px-3.5 rounded-xl flex items-center text-[14px] font-medium text-zinc-700 hover:bg-zinc-100/70 hover:text-zinc-950 transition-colors"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                onClick={() => setMenuOpen(false)}
                className="min-h-[44px] px-3.5 rounded-xl flex items-center text-[14px] font-semibold text-[#6C7CFF] hover:bg-indigo-50/70 transition-colors"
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
