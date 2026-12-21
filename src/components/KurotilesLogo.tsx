interface KurotilesLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

export function KurotilesLogo({ size = 'md' }: KurotilesLogoProps) {
  const dimensions =
    size === 'sm'
      ? 'w-7 h-7 rounded-[9px]'
      : size === 'lg'
        ? 'w-14 h-14 rounded-[16px]'
        : 'w-11 h-11 rounded-[13px]';

  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-8 h-8' : 'w-6 h-6';

  return (
    <span
      className={`${dimensions} inline-flex items-center justify-center bg-[#6C7CFF] shadow-[0_8px_20px_rgba(108,124,255,0.28)] shrink-0`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" fill="none" className={iconSize}>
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
