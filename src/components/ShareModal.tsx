'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  Loader2,
  Share2,
  X,
} from 'lucide-react';
import { ProfileDocument } from '@/types/kurotiles';
import { ShareCardPreview } from './ExploreShareCard';

interface ShareModalProps {
  open: boolean;
  doc: ProfileDocument;
  isDemo: boolean;
  onClose: () => void;
  onBeforeDownload?: () => Promise<void>;
}

export function ShareModal({
  open,
  doc,
  isDemo,
  onClose,
  onBeforeDownload,
}: ShareModalProps) {
  const [origin, setOrigin] = useState('https://kurotiles.app');
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [canNativeShare, setCanNativeShare] = useState(false);

  const copyTimerRef = useRef<number | null>(null);
  const downloadTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    setCanNativeShare(
      typeof navigator !== 'undefined' && typeof navigator.share === 'function'
    );
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (downloadTimerRef.current !== null) {
        window.clearTimeout(downloadTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) {
      setDownloadError(null);
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const handle = doc.profile.handle.trim().toLowerCase();
  const displayName = doc.profile.displayName || handle;
  const profileUrl = `${origin}/${handle}`;
  const displayUrl = `${origin.replace(/^https?:\/\//, '')}/${handle}`;

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(profileUrl);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = profileUrl;
      textarea.setAttribute('readonly', 'true');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
    }, 2000);
  }

  async function handleDownloadPng() {
    if (isDemo || isDownloading) {
      return;
    }
    setIsDownloading(true);
    setDownloadError(null);
    let objectUrl: string | null = null;

    try {
      await onBeforeDownload?.();
      const response = await fetch(
        `/${encodeURIComponent(handle)}/opengraph-image`,
        { cache: 'no-store' }
      );
      const contentType = response.headers.get('content-type')?.toLowerCase() ?? '';
      if (!response.ok || !contentType.includes('image/png')) {
        throw new Error('Could not generate card PNG. Please try again.');
      }

      const blob = await response.blob();
      objectUrl = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `${handle}-kurotiles.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setDownloaded(true);
      if (downloadTimerRef.current !== null) {
        window.clearTimeout(downloadTimerRef.current);
      }
      downloadTimerRef.current = window.setTimeout(() => {
        setDownloaded(false);
      }, 2200);
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Unable to download share card.'
      );
    } finally {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
      setIsDownloading(false);
    }
  }

  async function handleNativeShare() {
    if (!canNativeShare) {
      return;
    }
    try {
      await navigator.share({
        title: `${displayName} — Kurotiles`,
        url: profileUrl,
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/30 backdrop-blur-[2px]"
      />

      <div className="relative z-10 w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white border border-black/8 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-zinc-100">
          <h2
            id="share-modal-title"
            className="text-[17px] font-bold tracking-[-0.02em] text-zinc-900"
          >
            {isDemo ? 'Share demo page' : 'Share your Kurotile'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="rounded-2xl bg-[#F7F7F8] border border-zinc-200/80 p-4 sm:p-5">
            <div className="rounded-[28px] shadow-[0_12px_30px_rgba(0,0,0,0.08)]">
              <ShareCardPreview
                displayName={displayName}
                avatarUrl={doc.profile.avatarUrl}
                tiles={doc.tiles}
                interactive={false}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 p-1.5 pl-4 rounded-2xl bg-zinc-50 border border-zinc-200/90">
            <span className="text-[13px] font-medium text-zinc-700 truncate">
              {displayUrl}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                copied
                  ? 'bg-emerald-600 text-white'
                  : 'bg-zinc-900 hover:bg-zinc-800 text-white'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
          </div>

          {downloadError ? (
            <p
              role="alert"
              className="text-[12.5px] font-medium text-rose-600 bg-rose-50 px-3.5 py-2 rounded-xl border border-rose-100"
            >
              {downloadError}
            </p>
          ) : null}

          <div className="flex items-center gap-2.5">
            {isDemo ? (
              <Link
                href="/onboarding"
                onClick={onClose}
                className="flex-1 py-3 px-4 rounded-2xl bg-[#6C7CFF] hover:bg-[#5B6CF0] text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Claim handle to export PNG</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => void handleDownloadPng()}
                disabled={isDownloading}
                className="flex-1 py-3 px-4 rounded-2xl bg-zinc-900 hover:bg-zinc-800 text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                {isDownloading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Preparing PNG...</span>
                  </>
                ) : downloaded ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Downloaded</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Download Card PNG</span>
                  </>
                )}
              </button>
            )}

            {canNativeShare ? (
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                aria-label="Share link"
                title="Share"
                className="h-[44px] px-4 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <Share2 className="w-4 h-4" />
                <span>Share</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
