'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { DEMO_HANDLE } from '@/services/profileService';
import { KurotilesLogo } from './KurotilesLogo';

interface NotFoundPageProps {
  username: string;
  onClaim: (username: string) => void;
}

export function NotFoundPage({ username, onClaim }: NotFoundPageProps) {
  return (
    <div className="min-h-screen w-full bg-white dark:bg-[#09090B] flex items-center justify-center px-6 py-16">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[420px] flex flex-col items-center text-center"
      >
        <KurotilesLogo size="md" />
        <p className="mt-6 text-[13px] font-semibold text-zinc-400 dark:text-zinc-500">
          kurotiles.app/{username}
        </p>
        <h1 className="mt-2 text-[32px] font-extrabold tracking-[-0.035em] text-[#0F0F11] dark:text-zinc-50 text-balance">
          This handle is free.
        </h1>
        <p className="mt-2.5 text-[15px] text-zinc-500 dark:text-zinc-400 leading-[1.55]">
          No Kurotiles page exists at this link yet. Claim it now and start building from scratch.
        </p>

        <button
          type="button"
          onClick={() => onClaim(username)}
          className="mt-7 px-7 py-3.5 rounded-[14px] bg-[#6C7CFF] hover:bg-[#5B6CF0] text-white text-[14px] font-semibold shadow-[0_10px_24px_rgba(108,124,255,0.28)] transition-all hover:-translate-y-0.5 cursor-pointer"
        >
          Claim this handle
        </button>

        <div className="mt-5 flex items-center gap-3 text-[13px] font-medium text-zinc-500 dark:text-zinc-400">
          <Link href="/" className="hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors">
            Back to home
          </Link>
          <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">·</span>
          <Link href={`/${DEMO_HANDLE}`} className="hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors">
            View Demo
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
