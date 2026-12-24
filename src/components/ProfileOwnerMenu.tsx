'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronUp,
  Compass,
  Home,
  LayoutGrid,
  LogOut,
} from 'lucide-react';
import { authClient } from '@/lib/auth-client';

function KurotilesMiniMark() {
  return (
    <span
      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] bg-[#6C7CFF]"
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" fill="none" className="h-3.5 w-3.5">
        <g transform="rotate(-14 16 16)">
          <rect x="6" y="7" width="9" height="8" rx="2.2" fill="#FFFFFF" />
          <rect x="17" y="7" width="9" height="11" rx="2.2" fill="#E0E7FF" />
          <rect x="6" y="17" width="9" height="8" rx="2.2" fill="#F9A8D4" />
          <rect x="17" y="20" width="9" height="5" rx="2" fill="#86EFAC" />
        </g>
      </svg>
    </span>
  );
}

export function ProfileOwnerMenu() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [open]);

  async function handleSignOut() {
    if (isLoggingOut) {
      return;
    }
    setIsLoggingOut(true);
    window.dispatchEvent(new Event('kurotiles:nav-start'));
    try {
      await authClient.signOut();
      setOpen(false);
      router.push('/');
      router.refresh();
    } catch {
      setIsLoggingOut(false);
    }
  }

  return (
    <div ref={containerRef} className="relative inline-flex shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Navigation menu"
        aria-haspopup="menu"
        aria-expanded={open}
        title="Navigation menu"
        className={`inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium transition-colors cursor-pointer shrink-0 ${
          open
            ? 'bg-zinc-100 text-zinc-950'
            : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
        }`}
      >
        <KurotilesMiniMark />
        <ChevronUp
          className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Account navigation"
          className="absolute bottom-full left-0 mb-3 w-48 rounded-2xl border border-zinc-200/80 bg-white/95 p-1.5 backdrop-blur-md shadow-[0_12px_32px_rgba(0,0,0,0.12)] z-50"
        >
          <Link
            href="/"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="min-h-[38px] px-2.5 rounded-xl flex items-center gap-2.5 text-[13px] font-medium text-zinc-700 hover:bg-zinc-100/80 hover:text-zinc-950 transition-colors"
          >
            <Home className="h-4 w-4 text-zinc-400 shrink-0" />
            <span>Home</span>
          </Link>

          <Link
            href="/templates"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="min-h-[38px] px-2.5 rounded-xl flex items-center gap-2.5 text-[13px] font-medium text-zinc-700 hover:bg-zinc-100/80 hover:text-zinc-950 transition-colors"
          >
            <LayoutGrid className="h-4 w-4 text-zinc-400 shrink-0" />
            <span>Templates</span>
          </Link>

          <Link
            href="/showcase"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="min-h-[38px] px-2.5 rounded-xl flex items-center gap-2.5 text-[13px] font-medium text-zinc-700 hover:bg-zinc-100/80 hover:text-zinc-950 transition-colors"
          >
            <Compass className="h-4 w-4 text-zinc-400 shrink-0" />
            <span>Showcase</span>
          </Link>

          <div className="my-1 border-t border-zinc-100" role="separator" />

          <button
            type="button"
            role="menuitem"
            disabled={isLoggingOut}
            onClick={() => void handleSignOut()}
            className="w-full min-h-[38px] px-2.5 rounded-xl flex items-center gap-2.5 text-[13px] font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>{isLoggingOut ? 'Logging out...' : 'Log out'}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
