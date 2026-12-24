import { ArrowUpRight } from 'lucide-react';
import { KUROTILES_GITHUB_URL } from '@/lib/constants';

interface GitHubRepoButtonProps {
  expandOnHover?: boolean;
  label?: string;
  starCount?: number;
  className?: string;
}

function GitHubMarkIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-[18px] w-[18px] shrink-0"
      aria-hidden="true"
    >
      <path d="M12 1.27a11 11 0 0 0-3.48 21.44c.55.1.75-.24.75-.53v-1.85c-3.05.66-3.7-1.47-3.7-1.47-.5-1.26-1.22-1.6-1.22-1.6-1-.68.08-.67.08-.67 1.1.08 1.68 1.13 1.68 1.13.98 1.68 2.57 1.2 3.2.92.1-.71.38-1.2.7-1.48-2.44-.28-5-1.22-5-5.43 0-1.2.43-2.18 1.13-2.95-.11-.28-.49-1.4.11-2.91 0 0 .92-.3 3.02 1.13a10.5 10.5 0 0 1 5.5 0c2.1-1.43 3.02-1.13 3.02-1.13.6 1.51.22 2.63.11 2.91.7.77 1.13 1.75 1.13 2.95 0 4.22-2.57 5.14-5.02 5.42.39.34.74 1.01.74 2.04v3.02c0 .29.2.64.75.53A11 11 0 0 0 12 1.27Z" />
    </svg>
  );
}

function formatStarCount(count: number): string {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(count);
}

export function GitHubRepoButton({
  expandOnHover = true,
  label = 'Open source',
  starCount,
  className = '',
}: GitHubRepoButtonProps) {
  if (typeof starCount === 'number') {
    return (
      <a
        href={KUROTILES_GITHUB_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open source on GitHub (${formatStarCount(starCount)} stars)`}
        title="Open source on GitHub"
        className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-zinc-200/90 bg-white px-3 text-zinc-900 shadow-[0_2px_8px_rgba(0,0,0,0.06)] transition-colors hover:border-zinc-300 hover:text-zinc-950 dark:border-white/10 dark:bg-[#131316] dark:text-zinc-100 dark:hover:border-white/25 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30 ${className}`.trim()}
      >
        <GitHubMarkIcon />
        <span className="whitespace-nowrap text-[13px] font-medium tracking-[-0.01em] tabular-nums">
          {formatStarCount(starCount)}
        </span>
      </a>
    );
  }

  if (!expandOnHover) {
    return (
      <a
        href={KUROTILES_GITHUB_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open source on GitHub"
        title="Open source on GitHub"
        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${className}`.trim()}
      >
        <GitHubMarkIcon />
      </a>
    );
  }

  return (
    <a
      href={KUROTILES_GITHUB_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Open source on GitHub"
      title="Open source on GitHub"
      className={`group inline-flex h-9 shrink-0 items-center rounded-full border border-transparent px-2 text-zinc-500 transition-[background-color,border-color,color,box-shadow,padding] duration-200 ease-out hover:border-zinc-950 hover:bg-zinc-950 hover:px-3 hover:text-white hover:shadow-[0_2px_10px_rgba(0,0,0,0.14)] focus-visible:border-zinc-950 focus-visible:bg-zinc-950 focus-visible:px-3 focus-visible:text-white dark:text-zinc-400 dark:hover:border-white dark:hover:bg-white dark:hover:text-zinc-950 dark:focus-visible:border-white dark:focus-visible:bg-white dark:focus-visible:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30 motion-reduce:transition-none ${className}`.trim()}
    >
      <GitHubMarkIcon />
      <span className="grid grid-cols-[0fr] opacity-0 transition-[grid-template-columns,opacity,margin] duration-200 ease-out group-hover:ml-1.5 group-hover:grid-cols-[1fr] group-hover:opacity-100 group-focus-visible:ml-1.5 group-focus-visible:grid-cols-[1fr] group-focus-visible:opacity-100 motion-reduce:transition-none">
        <span className="min-w-0 overflow-hidden whitespace-nowrap flex items-center gap-1 text-[13px] font-medium tracking-[-0.01em]">
          <span>{label}</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-zinc-400 group-hover:text-white/80 group-focus-visible:text-white/80 dark:text-zinc-500 dark:group-hover:text-zinc-600 dark:group-focus-visible:text-zinc-600 shrink-0" />
        </span>
      </span>
    </a>
  );
}
