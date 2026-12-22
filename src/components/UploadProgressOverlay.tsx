'use client';

interface UploadProgressOverlayProps {
  progress: number;
  roundedClass?: string;
  compact?: boolean;
}

export function UploadProgressOverlay({
  progress,
  roundedClass = 'rounded-[24px]',
  compact = false,
}: UploadProgressOverlayProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const radius = compact ? 14 : 18;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Uploading ${clamped}%`}
      className={`absolute inset-0 z-20 flex flex-col items-center justify-center gap-1.5 bg-black/25 backdrop-blur-[2px] text-white ${roundedClass}`}
    >
      <div className="relative flex items-center justify-center">
        <svg
          width={compact ? 36 : 46}
          height={compact ? 36 : 46}
          viewBox={compact ? '0 0 36 36' : '0 0 46 46'}
          className="-rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={compact ? 18 : 23}
            cy={compact ? 18 : 23}
            r={radius}
            fill="none"
            stroke="rgba(255, 255, 255, 0.28)"
            strokeWidth={compact ? 2.5 : 3}
          />
          <circle
            cx={compact ? 18 : 23}
            cy={compact ? 18 : 23}
            r={radius}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={compact ? 2.5 : 3}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-150 ease-out"
          />
        </svg>
        <span className="absolute text-[10px] font-semibold tabular-nums">
          {clamped}%
        </span>
      </div>
      {!compact ? (
        <span className="px-2 py-0.5 rounded-full bg-black/35 text-[10.5px] font-medium tracking-tight">
          Uploading...
        </span>
      ) : null}
    </div>
  );
}
