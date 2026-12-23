'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

function NavigationProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey = searchParams.toString();

  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);
  const [progress, setProgress] = useState(0);

  const activeRef = useRef(false);
  const visibleRef = useRef(false);
  const initialMountRef = useRef(true);
  const delayTimerRef = useRef<number | null>(null);
  const trickleTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (delayTimerRef.current !== null) {
      window.clearTimeout(delayTimerRef.current);
      delayTimerRef.current = null;
    }
    if (trickleTimerRef.current !== null) {
      window.clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  }, []);

  const finishProgress = useCallback(() => {
    clearTimers();
    if (!activeRef.current) {
      return;
    }
    activeRef.current = false;

    if (!visibleRef.current) {
      setVisible(false);
      setFading(false);
      setProgress(0);
      return;
    }

    setProgress(100);
    setFading(true);
    fadeTimerRef.current = window.setTimeout(() => {
      fadeTimerRef.current = null;
      visibleRef.current = false;
      setVisible(false);
      setFading(false);
      setProgress(0);
    }, 200);
  }, [clearTimers]);

  const startProgress = useCallback(() => {
    clearTimers();
    activeRef.current = true;
    visibleRef.current = false;
    setFading(false);

    delayTimerRef.current = window.setTimeout(() => {
      delayTimerRef.current = null;
      if (!activeRef.current) {
        return;
      }
      visibleRef.current = true;
      setVisible(true);
      setProgress(22);

      trickleTimerRef.current = window.setInterval(() => {
        setProgress((prev) => {
          if (prev >= 85) {
            return 85;
          }
          const step = Math.max(1.5, (85 - prev) * 0.22);
          return Math.min(85, prev + step);
        });
      }, 180);
    }, 120);

    safetyTimerRef.current = window.setTimeout(() => {
      safetyTimerRef.current = null;
      finishProgress();
    }, 8000);
  }, [clearTimers, finishProgress]);

  useEffect(() => {
    if (initialMountRef.current) {
      initialMountRef.current = false;
      return;
    }
    finishProgress();
  }, [pathname, searchKey, finishProgress]);

  useEffect(() => {
    const handleDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as Element | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) {
        return;
      }

      if (anchor.hasAttribute('download')) {
        return;
      }

      const targetAttr = anchor.getAttribute('target');
      if (targetAttr && targetAttr !== '_self') {
        return;
      }

      const rawHref = anchor.getAttribute('href') ?? '';
      if (!rawHref || rawHref.startsWith('#')) {
        return;
      }

      try {
        const nextUrl = new URL(anchor.href, window.location.href);
        if (nextUrl.origin !== window.location.origin) {
          return;
        }
        if (nextUrl.protocol !== 'http:' && nextUrl.protocol !== 'https:') {
          return;
        }
        if (
          nextUrl.pathname === window.location.pathname &&
          nextUrl.search === window.location.search
        ) {
          return;
        }
        startProgress();
      } catch {
        return;
      }
    };

    const handleCustomNavStart = () => {
      startProgress();
    };

    document.addEventListener('click', handleDocumentClick, true);
    window.addEventListener('kurotiles:nav-start', handleCustomNavStart);

    return () => {
      document.removeEventListener('click', handleDocumentClick, true);
      window.removeEventListener('kurotiles:nav-start', handleCustomNavStart);
      clearTimers();
    };
  }, [startProgress, clearTimers]);

  if (!visible) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className={`fixed top-0 left-0 right-0 z-[100] h-[2px] pointer-events-none transition-opacity duration-200 ${
        fading ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div
        style={{ width: `${progress}%` }}
        className="h-full bg-[#6366F1] shadow-[0_0_8px_rgba(99,102,241,0.55)] transition-[width] duration-150 ease-out"
      />
    </div>
  );
}

export function NavigationProgress() {
  return (
    <Suspense fallback={null}>
      <NavigationProgressInner />
    </Suspense>
  );
}
