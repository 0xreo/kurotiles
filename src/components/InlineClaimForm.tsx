'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { savePendingHandle } from '../lib/router';
import { normalizeHandle, validateHandle } from '../lib/validation';

interface InlineClaimFormProps {
  onClaim: (handle: string) => void | Promise<void>;
  ariaLabel?: string;
}

export function InlineClaimForm({
  onClaim,
  ariaLabel = 'Claim your Kurotiles link',
}: InlineClaimFormProps) {
  const router = useRouter();
  const [value, setValue] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [lockedSize, setLockedSize] = useState<{ width: number; height: number } | null>(
    null
  );

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const prefetchedRef = useRef(false);
  const navigatingRef = useRef(false);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  function handleInputFocus() {
    if (prefetchedRef.current) {
      return;
    }
    prefetchedRef.current = true;
    router.prefetch('/login');
    router.prefetch('/onboarding');
  }

  function resetNavigating() {
    navigatingRef.current = false;
    setIsNavigating(false);
    setLockedSize(null);
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (navigatingRef.current) {
      return;
    }

    const rawTrimmed = value.trim();
    const pending = rawTrimmed ? normalizeHandle(rawTrimmed) : '';
    if (pending) {
      const check = validateHandle(pending);
      if (!check.valid) {
        setValidationError(check.reason ?? 'Use 3-24 lowercase letters, numbers, hyphens, or underscores.');
        resetNavigating();
        return;
      }
    }

    setValidationError(null);
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setLockedSize({
        width: Math.ceil(rect.width),
        height: Math.ceil(rect.height),
      });
    }

    navigatingRef.current = true;
    setIsNavigating(true);
    window.dispatchEvent(new Event('kurotiles:nav-start'));

    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      resetNavigating();
    }, 8000);

    try {
      savePendingHandle(pending);
      await onClaim(pending);
    } catch {
      resetNavigating();
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="w-full max-w-md flex flex-col items-center">
      <div className="w-full flex items-center gap-1.5 pl-4 pr-1.5 py-1.5 sm:pl-5 sm:pr-2 sm:py-2 rounded-full bg-white dark:bg-[#131316] border border-black/10 dark:border-white/10 focus-within:border-[#6C7CFF] dark:focus-within:border-[#6366F1] transition-all shadow-[0_10px_30px_rgba(0,0,0,0.06)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.45)] focus-within:shadow-[0_12px_34px_rgba(108,124,255,0.16)] overflow-hidden">
        <div className="flex items-center flex-1 min-w-0 text-sm sm:text-base">
          <span className="font-semibold text-[#0F0F11] dark:text-zinc-300 select-none whitespace-nowrap shrink-0 text-sm sm:text-base">
            kurotiles.xyz/
          </span>
          <input
            type="text"
            value={value}
            onFocus={handleInputFocus}
            onChange={(event) => {
              setValue(event.target.value.toLowerCase());
              if (validationError) {
                setValidationError(null);
              }
            }}
            placeholder="username"
            aria-label={ariaLabel}
            autoComplete="off"
            spellCheck={false}
            className="w-full min-w-0 flex-1 py-2 bg-transparent font-semibold text-[#0F0F11] dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 placeholder:font-normal focus:outline-none text-sm sm:text-base"
          />
        </div>

        <button
          ref={buttonRef}
          type="submit"
          disabled={isNavigating}
          style={
            isNavigating && lockedSize
              ? { width: `${lockedSize.width}px`, height: `${lockedSize.height}px` }
              : undefined
          }
          className={`rounded-full bg-[#6C7CFF] hover:bg-[#5B6CF0] text-white font-semibold tracking-[-0.01em] shadow-[0_6px_18px_rgba(108,124,255,0.28)] hover:shadow-[0_8px_22px_rgba(108,124,255,0.34)] transition-all cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center justify-center disabled:opacity-90 disabled:cursor-wait ${
            isNavigating
              ? 'px-1.5 text-[11px] sm:text-[11.5px]'
              : 'px-4 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base'
          }`}
        >
          {isNavigating ? (
            <span className="inline-flex items-center justify-center gap-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              <span>Continuing...</span>
            </span>
          ) : (
            'Claim it'
          )}
        </button>
      </div>

      {validationError ? (
        <p role="alert" className="mt-2 text-[12.5px] font-medium text-rose-600 dark:text-rose-400">
          {validationError}
        </p>
      ) : null}
    </form>
  );
}
