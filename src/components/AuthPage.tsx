'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Mail } from 'lucide-react';
import { AuthProvider, AuthUser } from '../types/kurotiles';
import { isValidEmail } from '../lib/validation';
import { BrandIcon } from './BrandIcon';
import { KurotilesLogo } from './KurotilesLogo';

interface AuthPageProps {
  onSignIn: (provider: AuthProvider, email?: string) => Promise<AuthUser>;
  onBackHome: () => void;
  onOpenDemo: () => void;
}

export function AuthPage({ onSignIn, onBackHome, onOpenDemo }: AuthPageProps) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<AuthProvider | null>(null);

  async function handleProviderSignIn(provider: AuthProvider) {
    setError(null);
    if (provider === 'email' && !isValidEmail(email)) {
      setError('Enter a valid email address to continue.');
      return;
    }
    setSubmitting(provider);
    try {
      await onSignIn(provider, provider === 'email' ? email : undefined);
    } finally {
      setSubmitting(null);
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
        <span>Back</span>
      </button>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[400px] rounded-[28px] bg-white border border-black/6 shadow-[0_18px_50px_rgba(0,0,0,0.06)] p-8"
      >
        <div className="flex flex-col items-center text-center">
          <KurotilesLogo size="md" />
          <h1 className="mt-5 text-[24px] font-extrabold tracking-[-0.03em] text-[#0F0F11]">
            Welcome to Kurotiles
          </h1>
          <p className="mt-1.5 text-[14px] text-zinc-500">
            Sign in to claim your link and build your grid.
          </p>
        </div>

        <div className="mt-7 space-y-2.5">
          <button
            type="button"
            disabled={submitting !== null}
            onClick={() => void handleProviderSignIn('google')}
            className="w-full py-3 px-4 rounded-[14px] bg-white border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 text-[14px] font-semibold text-zinc-900 flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.96-1.07 7.95-2.9l-3.88-3c-1.07.72-2.44 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.11A12 12 0 0 0 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.37-2.29V6.6H1.26A12 12 0 0 0 0 12c0 1.94.46 3.77 1.26 5.4l4.01-3.11Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.96 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.6l4.01 3.11C6.22 6.86 8.87 4.75 12 4.75Z"
              />
            </svg>
            <span>{submitting === 'google' ? 'Signing in...' : 'Continue with Google'}</span>
          </button>

          <button
            type="button"
            disabled={submitting !== null}
            onClick={() => void handleProviderSignIn('github')}
            className="w-full py-3 px-4 rounded-[14px] bg-zinc-900 hover:bg-zinc-800 text-white text-[14px] font-semibold flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            <BrandIcon platform="github" className="w-4 h-4" />
            <span>{submitting === 'github' ? 'Signing in...' : 'Continue with GitHub'}</span>
          </button>
        </div>

        <div className="my-6 flex items-center gap-3">
          <span className="h-px flex-1 bg-zinc-100" />
          <span className="text-[12px] text-zinc-400 font-medium">or email</span>
          <span className="h-px flex-1 bg-zinc-100" />
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleProviderSignIn('email');
          }}
          className="space-y-3"
        >
          <div>
            <label htmlFor="auth-email" className="sr-only">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError(null);
              }}
              placeholder="you@example.com"
              className="w-full px-3.5 py-3 rounded-[14px] bg-zinc-50 border border-zinc-200 text-[14px] text-zinc-900 focus:bg-white focus:border-zinc-900 focus:outline-none transition-colors"
            />
          </div>

          {error ? (
            <p role="alert" className="text-[12.5px] font-medium text-rose-600">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting !== null}
            className="w-full py-3 px-4 rounded-[14px] bg-[#6C7CFF] hover:bg-[#5B6CF0] text-white text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Mail className="w-4 h-4" />
            <span>{submitting === 'email' ? 'Signing in...' : 'Continue with Email'}</span>
          </button>
        </form>

        <p className="mt-6 text-center text-[12px] text-zinc-400">
          Just exploring?{' '}
          <button
            type="button"
            onClick={onOpenDemo}
            className="text-zinc-600 font-medium hover:text-zinc-900 underline underline-offset-2 cursor-pointer"
          >
            View the demo page
          </button>
        </p>
      </motion.div>
    </div>
  );
}
