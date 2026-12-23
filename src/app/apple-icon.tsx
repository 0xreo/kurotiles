import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '180px',
          height: '180px',
          borderRadius: '40px',
          background: 'linear-gradient(135deg, #7685FF 0%, #6366F1 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg viewBox="0 0 32 32" width="116" height="116" fill="none">
          <g transform="rotate(-14 16 16)">
            <rect x="6" y="7" width="9" height="8" rx="2.2" fill="#FFFFFF" />
            <rect x="17" y="7" width="9" height="11" rx="2.2" fill="#E0E7FF" />
            <rect x="6" y="17" width="9" height="8" rx="2.2" fill="#F9A8D4" />
            <rect x="17" y="20" width="9" height="5" rx="2" fill="#86EFAC" />
          </g>
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
