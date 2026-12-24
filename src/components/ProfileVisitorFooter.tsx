'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Compass } from 'lucide-react';
import { authClient } from '@/lib/auth-client';

function KurotilesMiniMark() {
  return (
    <span
      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] bg-white/18"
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

export function ProfileVisitorFooter({ isDark = false }: { isDark?: boolean }) {
  const { data: session, isPending } = authClient.useSession();
  const userId = session?.user?.id ?? null;
  const [myUsername, setMyUsername] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    if (isPending || !userId) {
      setMyUsername(undefined);
      return;
    }

    const controller = new AbortController();
    setMyUsername(undefined);

    void fetch('/api/profiles/me', {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          setMyUsername(null);
          return;
        }
        const data = (await response.json()) as {
          profile?: { username?: string } | null;
        };
        setMyUsername(data.profile?.username ?? null);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setMyUsername(null);
        }
      });

    return () => controller.abort();
  }, [isPending, userId]);

  const isLoadingSignedInProfile = Boolean(userId) && myUsername === undefined;
  const isReady = !isPending && !isLoadingSignedInProfile;

  if (!isReady) {
    return (
      <div
        aria-hidden="true"
        className="min-h-[40px] opacity-0 pointer-events-none select-none"
      />
    );
  }

  return (
    <div className="min-h-[40px] opacity-100 transition-opacity duration-150">
      {userId ? (
        <div className="flex items-center gap-2.5">
          <Link
            href={myUsername ? `/${encodeURIComponent(myUsername)}` : '/onboarding'}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-[13px] font-semibold tracking-[-0.01em] transition-all duration-150 hover:-translate-y-[1px] active:translate-y-0 whitespace-nowrap ${
              isDark
                ? 'bg-white text-zinc-950 shadow-[0_4px_14px_rgba(0,0,0,0.45)] hover:bg-zinc-200'
                : 'bg-zinc-900 text-white shadow-[0_4px_14px_rgba(0,0,0,0.12)] hover:bg-zinc-800'
            }`}
          >
            <KurotilesMiniMark />
            <span>{myUsername ? 'My Kurotile' : 'Finish setup'}</span>
          </Link>

          <Link
            href="/showcase"
            aria-label="Explore Showcase"
            title="Explore Showcase"
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
              isDark
                ? 'text-zinc-400 hover:bg-white/10 hover:text-white'
                : 'text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900'
            }`}
          >
            <Compass className="h-[18px] w-[18px]" />
          </Link>
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 rounded-xl bg-[#6366F1] px-3.5 py-2 text-[13px] font-semibold tracking-[-0.01em] text-white shadow-[0_4px_14px_rgba(99,102,241,0.28)] transition-all duration-150 hover:bg-[#5558E6] hover:shadow-[0_6px_18px_rgba(99,102,241,0.34)] hover:-translate-y-[1px] active:translate-y-0 whitespace-nowrap"
          >
            <KurotilesMiniMark />
            <span>Create your Kurotile</span>
          </Link>

          <Link
            href="/login"
            className={`px-1.5 py-2 text-[13px] font-medium transition-colors whitespace-nowrap ${
              isDark ? 'text-zinc-400 hover:text-white' : 'text-zinc-500 hover:text-zinc-950'
            }`}
          >
            Log in
          </Link>

          <Link
            href="/showcase"
            aria-label="Explore Showcase"
            title="Explore Showcase"
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
              isDark
                ? 'text-zinc-400 hover:bg-white/10 hover:text-white'
                : 'text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900'
            }`}
          >
            <Compass className="h-[18px] w-[18px]" />
          </Link>
        </div>
      )}
    </div>
  );
}
