'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { runCircularThemeTransition } from '@/lib/themeTransition';

interface SiteThemeToggleProps {
  className?: string;
}

export function SiteThemeToggle({ className = '' }: SiteThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex h-9 w-9 shrink-0 rounded-xl ${className}`.trim()}
      />
    );
  }

  const isDark = resolvedTheme === 'dark';

  function handleToggle(event: React.MouseEvent<HTMLButtonElement>) {
    const nextTheme = isDark ? 'light' : 'dark';
    const triggerEl = event.currentTarget;
    runCircularThemeTransition(triggerEl, () => {
      document.documentElement.classList.toggle('dark', nextTheme === 'dark');
      document.documentElement.style.colorScheme = nextTheme;
      setTheme(nextTheme);
    });
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label="Toggle site theme"
      aria-pressed={isDark}
      title="Switch theme"
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${className}`.trim()}
    >
      {isDark ? (
        <Sun className="h-[18px] w-[18px] shrink-0" />
      ) : (
        <Moon className="h-[18px] w-[18px] shrink-0" />
      )}
    </button>
  );
}
