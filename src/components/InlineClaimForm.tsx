'use client';

import { useState } from 'react';
import { savePendingHandle } from '../lib/router';

interface InlineClaimFormProps {
  onClaim: (handle: string) => void;
  ariaLabel?: string;
}

export function InlineClaimForm({ onClaim, ariaLabel = 'Claim your Kurotiles link' }: InlineClaimFormProps) {
  const [value, setValue] = useState('');

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const pending = value.trim().toLowerCase().replace(/^@+/, '');
    savePendingHandle(pending);
    onClaim(pending);
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-[440px] flex flex-col items-center">
      <div className="w-full flex items-center gap-1.5 pl-4 sm:pl-5 pr-1.5 py-1.5 rounded-full bg-white border border-black/10 focus-within:border-[#6C7CFF] transition-all shadow-[0_10px_30px_rgba(0,0,0,0.06)] focus-within:shadow-[0_12px_34px_rgba(108,124,255,0.16)]">
        <div className="flex items-center flex-1 min-w-0 text-[15px] sm:text-[16px]">
          <span className="font-semibold text-[#0F0F11] select-none whitespace-nowrap shrink-0">
            kurotiles.app/
          </span>
          <input
            type="text"
            value={value}
            onChange={(event) => setValue(event.target.value.toLowerCase())}
            placeholder="username"
            aria-label={ariaLabel}
            autoComplete="off"
            spellCheck={false}
            className="w-full min-w-[70px] py-2 bg-transparent font-semibold text-[#0F0F11] placeholder:text-zinc-400 placeholder:font-normal focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="px-5 sm:px-6 py-2.5 sm:py-3 rounded-full bg-[#6C7CFF] hover:bg-[#5B6CF0] text-white text-[14px] font-semibold tracking-[-0.01em] shadow-[0_6px_18px_rgba(108,124,255,0.28)] hover:shadow-[0_8px_22px_rgba(108,124,255,0.34)] transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          Claim it
        </button>
      </div>
    </form>
  );
}
