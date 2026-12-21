'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { AuthUser } from '../types/kurotiles';
import { normalizeHandle, validateHandle } from '../lib/validation';
import { isHandleAvailable } from '../services/profileService';
import { KurotilesLogo } from './KurotilesLogo';

interface ClaimHandlePageProps {
  currentUser: AuthUser;
  prefillHandle: string;
  onClaimHandle: (handle: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onBackHome: () => void;
}

type AvailabilityStatus = 'idle' | 'checking' | 'available' | 'invalid';

export function ClaimHandlePage({
  currentUser,
  prefillHandle,
  onClaimHandle,
  onSignOut,
  onBackHome,
}: ClaimHandlePageProps) {
  const [rawInput, setRawInput] = useState(normalizeHandle(prefillHandle));
  const [status, setStatus] = useState<AvailabilityStatus>('idle');
  const [feedback, setFeedback] = useState<string>('');
  const [isClaiming, setIsClaiming] = useState(false);

  const normalized = normalizeHandle(rawInput);

  useEffect(() => {
    const next = normalizeHandle(prefillHandle);
    if (next) {
      setRawInput(next);
    }
  }, [prefillHandle]);

  useEffect(() => {
    if (!normalized) {
      setStatus('idle');
      setFeedback('');
      return;
    }

    const validation = validateHandle(normalized);
    if (!validation.valid) {
      setStatus('invalid');
      setFeedback(validation.reason || 'Invalid handle.');
      return;
    }

    let active = true;
    setStatus('checking');
    void isHandleAvailable(normalized).then((available) => {
      if (!active) {
        return;
      }
      if (available) {
        setStatus('available');
        setFeedback('Available');
      } else {
        setStatus('invalid');
        setFeedback('This handle is already taken.');
      }
    });

    return () => {
      active = false;
    };
  }, [normalized]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const validation = validateHandle(normalized);
    if (!validation.valid) {
      setStatus('invalid');
      setFeedback(validation.reason || 'Invalid handle.');
      return;
    }
    const available = await isHandleAvailable(normalized);
    if (!available) {
      setStatus('invalid');
      setFeedback('This handle is already taken.');
      return;
    }
    setIsClaiming(true);
    try {
      await onClaimHandle(normalized);
    } finally {
      setIsClaiming(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#FAFAFB] flex flex-col items-center justify-center px-5 py-10 relative">
      <button
        type="button"
        onClick={onBackHome}
        className="absolute top-6 left-6 inline-flex items-center gap-1.5 text-[13px] font-medium text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Home</span>
      </button>

      <button
        type="button"
        onClick={() => void onSignOut()}
        className="absolute top-6 right-6 text-[13px] font-medium text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
      >
        Log out
      </button>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[440px] rounded-[28px] bg-white border border-black/6 shadow-[0_18px_50px_rgba(0,0,0,0.06)] p-8"
      >
        <div className="flex flex-col items-center text-center">
          <KurotilesLogo size="md" />
          <h1 className="mt-5 text-[26px] font-extrabold tracking-[-0.03em] text-[#0F0F11] text-balance">
            First, claim your unique link
          </h1>
          <p className="mt-1.5 text-[14px] text-zinc-500">
            Signed in as {currentUser.email}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label htmlFor="claim-handle" className="sr-only">
              Claim username handle
            </label>
            <div
              className={`flex items-center rounded-[14px] border bg-zinc-50 px-3.5 py-1 transition-colors focus-within:bg-white ${
                status === 'available'
                  ? 'border-emerald-400 focus-within:border-emerald-500'
                  : status === 'invalid'
                    ? 'border-rose-300 focus-within:border-rose-500'
                    : 'border-zinc-200 focus-within:border-zinc-900'
              }`}
            >
              <span className="text-[15px] font-medium text-zinc-400 select-none shrink-0">
                kurotiles.app/
              </span>
              <input
                id="claim-handle"
                type="text"
                value={rawInput}
                onChange={(event) => setRawInput(event.target.value.toLowerCase())}
                placeholder="yourname"
                autoFocus
                autoComplete="off"
                spellCheck={false}
                className="w-full py-2.5 bg-transparent text-[15px] font-semibold text-zinc-900 placeholder:text-zinc-300 focus:outline-none"
              />
            </div>

            <div className="min-h-[22px] mt-2 flex items-center gap-1.5 text-[13px]">
              {status === 'available' ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{feedback}</span>
                </span>
              ) : null}
              {status === 'invalid' ? (
                <span role="alert" className="inline-flex items-center gap-1.5 font-medium text-rose-600">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{feedback}</span>
                </span>
              ) : null}
              {status === 'idle' ? (
                <span className="text-zinc-400">3–24 characters: a–z, 0–9, hyphens, or underscores.</span>
              ) : null}
            </div>
          </div>

          <button
            type="submit"
            disabled={status !== 'available' || isClaiming}
            className="w-full py-3.5 px-5 rounded-[14px] bg-[#6C7CFF] hover:bg-[#5B6CF0] text-white text-[15px] font-semibold shadow-[0_10px_24px_rgba(108,124,255,0.26)] transition-all disabled:opacity-45 disabled:shadow-none cursor-pointer disabled:cursor-not-allowed"
          >
            {isClaiming ? 'Creating page...' : 'Claim & Create Page'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
