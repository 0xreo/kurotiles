'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Download,
  LayoutDashboard,
  Loader2,
  Share2,
  X,
} from 'lucide-react';
import { SHOWCASE_CATEGORIES } from '@/lib/schemas';
import { submitShowcase, withdrawShowcase } from '@/services/profileService';
import { ProfileDocument, ShowcaseCategory, ShowcaseStatus } from '@/types/kurotiles';
import { ShareCardPreview } from './ExploreShareCard';

export type ShareModalTab = 'share' | 'showcase';

interface ShowcaseUpdatePatch {
  showcaseStatus: ShowcaseStatus;
  showcaseCategory: ShowcaseCategory | null;
  showcaseTagline: string | null;
}

interface ShareModalProps {
  open: boolean;
  doc: ProfileDocument;
  isDemo: boolean;
  isDark?: boolean;
  initialTab?: ShareModalTab;
  onClose: () => void;
  onBeforeDownload?: () => Promise<void>;
  onShowcaseChange?: (patch: ShowcaseUpdatePatch, message: string) => void;
}

function getStatusPill(
  status: ShowcaseStatus,
  isDark = false
): {
  label: string;
  classes: string;
} {
  switch (status) {
    case 'pending':
      return {
        label: 'Under review',
        classes: isDark
          ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
          : 'bg-amber-50 text-amber-800 border-amber-200/80',
      };
    case 'approved':
      return {
        label: 'Featured on Showcase',
        classes: isDark
          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
          : 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
      };
    case 'rejected':
      return {
        label: 'Not selected yet',
        classes: isDark
          ? 'bg-white/[0.08] text-zinc-300 border-white/15'
          : 'bg-zinc-100 text-zinc-700 border-zinc-200',
      };
    default:
      return {
        label: 'Not submitted',
        classes: isDark
          ? 'bg-white/[0.06] text-zinc-400 border-white/12'
          : 'bg-zinc-100 text-zinc-600 border-zinc-200/80',
      };
  }
}

export function ShareModal({
  open,
  doc,
  isDemo,
  isDark = false,
  initialTab = 'share',
  onClose,
  onBeforeDownload,
  onShowcaseChange,
}: ShareModalProps) {
  const [origin, setOrigin] = useState('https://kurotiles.xyz');
  const [activeTab, setActiveTab] = useState<ShareModalTab>(initialTab);
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [canNativeShare, setCanNativeShare] = useState(false);

  const [category, setCategory] = useState<ShowcaseCategory>(
    doc.profile.showcaseCategory ?? 'Tech & Dev'
  );
  const [tagline, setTagline] = useState<string>(doc.profile.showcaseTagline ?? '');
  const [isSubmittingShowcase, setIsSubmittingShowcase] = useState(false);
  const [isWithdrawingShowcase, setIsWithdrawingShowcase] = useState(false);
  const [showcaseError, setShowcaseError] = useState<string | null>(null);

  const copyTimerRef = useRef<number | null>(null);
  const downloadTimerRef = useRef<number | null>(null);
  const shareTabId = useId();
  const showcaseTabId = useId();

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
    if (open) {
      setActiveTab(isDemo ? 'share' : initialTab);
      setShowcaseError(null);
      setDownloadError(null);
    }
  }, [open, initialTab, isDemo]);

  useEffect(() => {
    if (doc.profile.showcaseCategory) {
      setCategory(doc.profile.showcaseCategory);
    }
    setTagline(doc.profile.showcaseTagline ?? '');
  }, [
    doc.profile.handle,
    doc.profile.showcaseCategory,
    doc.profile.showcaseTagline,
    doc.profile.showcaseStatus,
  ]);

  useEffect(() => {
    if (!open) {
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

  const showcaseStatus: ShowcaseStatus = doc.profile.showcaseStatus ?? 'none';
  const statusPill = getStatusPill(showcaseStatus, isDark);
  const nonSectionCount = doc.tiles.filter((tile) => tile.type !== 'section').length;
  const hasDisplayName = doc.profile.displayName.trim().length > 0;
  const meetsRequirements = hasDisplayName && nonSectionCount >= 3;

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

  async function handleShowcaseSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isDemo || !meetsRequirements || isSubmittingShowcase || isWithdrawingShowcase) {
      return;
    }
    setIsSubmittingShowcase(true);
    setShowcaseError(null);
    try {
      await onBeforeDownload?.();
      const result = await submitShowcase(handle, {
        category,
        tagline: tagline.trim() || undefined,
      });
      const message =
        result.showcaseStatus === 'approved'
          ? 'Showcase details updated'
          : showcaseStatus === 'pending'
            ? 'Submission updated'
            : 'Submitted to Showcase';
      onShowcaseChange?.(result, message);
    } catch (err) {
      setShowcaseError(
        err instanceof Error ? err.message : 'Unable to submit to Showcase.'
      );
    } finally {
      setIsSubmittingShowcase(false);
    }
  }

  async function handleWithdrawShowcase() {
    if (isDemo || isWithdrawingShowcase || isSubmittingShowcase) {
      return;
    }
    setIsWithdrawingShowcase(true);
    setShowcaseError(null);
    try {
      const result = await withdrawShowcase(handle);
      const message =
        showcaseStatus === 'approved'
          ? 'Removed from Showcase'
          : 'Submission withdrawn';
      onShowcaseChange?.(result, message);
    } catch (err) {
      setShowcaseError(
        err instanceof Error ? err.message : 'Unable to update Showcase status.'
      );
    } finally {
      setIsWithdrawingShowcase(false);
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
        className={`absolute inset-0 backdrop-blur-[2px] ${isDark ? 'bg-black/65' : 'bg-black/30'}`}
      />

      <div
        className={`relative z-10 w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl shadow-2xl ${
          isDark
            ? 'bg-[#141417] border border-white/[0.10] text-zinc-100'
            : 'bg-white border border-black/8'
        }`}
      >
        <div className={`px-6 pt-5 pb-4 border-b ${isDark ? 'border-white/[0.08]' : 'border-zinc-100'}`}>
          <div className="flex items-center justify-between gap-3">
            <h2
              id="share-modal-title"
              className={`text-[17px] font-bold tracking-[-0.02em] ${isDark ? 'text-white' : 'text-zinc-900'}`}
            >
              {isDemo ? 'Share demo page' : 'Share & Showcase'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close share modal"
              className={`w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                isDark
                  ? 'text-zinc-400 hover:bg-white/10 hover:text-white'
                  : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!isDemo ? (
            <div
              role="tablist"
              aria-label="Share options"
              className={`mt-3.5 inline-flex p-1 rounded-xl border ${
                isDark ? 'bg-white/[0.06] border-white/[0.08]' : 'bg-zinc-100/90 border-black/5'
              }`}
            >
              <button
                id={shareTabId}
                type="button"
                role="tab"
                aria-selected={activeTab === 'share'}
                onClick={() => setActiveTab('share')}
                className={`px-3.5 py-1.5 rounded-[9px] text-[12.5px] font-semibold transition-all cursor-pointer ${
                  activeTab === 'share'
                    ? isDark
                      ? 'bg-[#222228] text-white shadow-xs'
                      : 'bg-white text-zinc-900 shadow-xs'
                    : isDark
                      ? 'text-zinc-400 hover:text-white'
                      : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                Share Card
              </button>
              <button
                id={showcaseTabId}
                type="button"
                role="tab"
                aria-selected={activeTab === 'showcase'}
                onClick={() => setActiveTab('showcase')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[9px] text-[12.5px] font-semibold transition-all cursor-pointer ${
                  activeTab === 'showcase'
                    ? isDark
                      ? 'bg-[#222228] text-white shadow-xs'
                      : 'bg-white text-zinc-900 shadow-xs'
                    : isDark
                      ? 'text-zinc-400 hover:text-white'
                      : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Showcase</span>
              </button>
            </div>
          ) : null}
        </div>

        <div
          role="tabpanel"
          aria-labelledby={shareTabId}
          hidden={!isDemo && activeTab !== 'share'}
          className="p-5 sm:p-6 space-y-4"
        >
          <div
            className={`rounded-2xl border p-4 sm:p-5 ${
              isDark ? 'bg-[#09090B] border-white/[0.08]' : 'bg-[#F7F7F8] border-zinc-200/80'
            }`}
          >
            <div className="rounded-[28px] shadow-[0_12px_30px_rgba(0,0,0,0.08)]">
              <ShareCardPreview
                displayName={displayName}
                avatarUrl={doc.profile.avatarUrl}
                tiles={doc.tiles}
                theme={doc.theme ?? 'light'}
                interactive={false}
              />
            </div>
          </div>

          <div
            className={`flex items-center justify-between gap-2 p-1.5 pl-4 rounded-2xl border ${
              isDark ? 'bg-[#1C1C21] border-white/[0.10]' : 'bg-zinc-50 border-zinc-200/90'
            }`}
          >
            <span className={`text-[13px] font-medium truncate ${isDark ? 'text-zinc-200' : 'text-zinc-700'}`}>
              {displayUrl}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                copied
                  ? 'bg-emerald-600 text-white'
                  : isDark
                    ? 'bg-white hover:bg-zinc-200 text-zinc-950'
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
              className={`text-[12.5px] font-medium px-3.5 py-2 rounded-xl border ${
                isDark
                  ? 'text-rose-300 bg-rose-500/15 border-rose-500/30'
                  : 'text-rose-600 bg-rose-50 border-rose-100'
              }`}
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
                className={`flex-1 py-3 px-4 rounded-2xl text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 ${
                  isDark
                    ? 'bg-white hover:bg-zinc-200 text-zinc-950'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-white'
                }`}
              >
                {isDownloading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Preparing PNG...</span>
                  </>
                ) : downloaded ? (
                  <>
                    <Check className={`w-4 h-4 ${isDark ? 'text-emerald-600' : 'text-emerald-400'}`} />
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
                className={`h-[44px] px-4 rounded-2xl text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                  isDark
                    ? 'bg-white/[0.08] hover:bg-white/[0.14] text-zinc-200'
                    : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-800'
                }`}
              >
                <Share2 className="w-4 h-4" />
                <span>Share</span>
              </button>
            ) : null}
          </div>
        </div>

        {!isDemo ? (
          <form
            role="tabpanel"
            aria-labelledby={showcaseTabId}
            hidden={activeTab !== 'showcase'}
            onSubmit={(event) => void handleShowcaseSubmit(event)}
            className="p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-full border text-[12px] font-semibold ${statusPill.classes}`}
              >
                {statusPill.label}
              </span>
              {showcaseStatus === 'approved' ? (
                <Link
                  href="/showcase"
                  onClick={onClose}
                  className="text-[12.5px] font-semibold text-[#6C7CFF] hover:underline"
                >
                  View in Showcase →
                </Link>
              ) : null}
            </div>

            {showcaseStatus === 'rejected' ? (
              <div
                className={`rounded-2xl border px-4 py-3 text-[13px] leading-[1.45] ${
                  isDark
                    ? 'bg-[#1C1C21] border-white/[0.08] text-zinc-300'
                    : 'bg-zinc-50 border-zinc-200/80 text-zinc-600'
                }`}
              >
                Not featured this round — feel free to polish your page and resubmit anytime.
              </div>
            ) : null}

            {!meetsRequirements ? (
              <div
                className={`rounded-2xl border px-4 py-3 flex items-start gap-2.5 text-[13px] ${
                  isDark
                    ? 'bg-amber-500/10 border-amber-500/25 text-amber-200'
                    : 'bg-amber-50/80 border-amber-200/80 text-amber-900'
                }`}
              >
                <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-amber-400' : 'text-amber-600'}`} />
                <span>
                  {!hasDisplayName
                    ? 'Add a display name and at least 3 tiles before submitting to the Showcase.'
                    : `Add at least 3 tiles (${nonSectionCount}/3 added) before submitting to the Showcase.`}
                </span>
              </div>
            ) : null}

            <div>
              <label
                htmlFor="showcase-category-select"
                className={`block text-[12.5px] font-semibold mb-1.5 ${isDark ? 'text-zinc-300' : 'text-zinc-700'}`}
              >
                Category
              </label>
              <select
                id="showcase-category-select"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as ShowcaseCategory)
                }
                className={`w-full px-3.5 py-2.5 rounded-xl border text-[13.5px] font-medium focus:outline-none transition-colors ${
                  isDark
                    ? 'bg-[#1C1C21] border-white/[0.12] text-zinc-100 focus:border-white/40'
                    : 'bg-zinc-50 border-zinc-200 text-zinc-900 focus:bg-white focus:border-zinc-900'
                }`}
              >
                {SHOWCASE_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="showcase-tagline-input"
                  className={`text-[12.5px] font-semibold ${isDark ? 'text-zinc-300' : 'text-zinc-700'}`}
                >
                  Short tagline <span className={`font-normal ${isDark ? 'text-zinc-500' : 'text-zinc-400'}`}>(optional)</span>
                </label>
                <span className={`text-[11.5px] font-medium tabular-nums ${isDark ? 'text-zinc-500' : 'text-zinc-400'}`}>
                  {tagline.length}/100
                </span>
              </div>
              <input
                id="showcase-tagline-input"
                type="text"
                maxLength={100}
                value={tagline}
                onChange={(event) => setTagline(event.target.value)}
                placeholder={doc.profile.bio.slice(0, 72) || 'What are you building or creating?'}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-[13.5px] focus:outline-none transition-colors ${
                  isDark
                    ? 'bg-[#1C1C21] border-white/[0.12] text-zinc-100 placeholder:text-zinc-500 focus:border-white/40'
                    : 'bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:border-zinc-900'
                }`}
              />
            </div>

            {showcaseError ? (
              <p
                role="alert"
                className={`text-[12.5px] font-medium px-3.5 py-2 rounded-xl border ${
                  isDark
                    ? 'text-rose-300 bg-rose-500/15 border-rose-500/30'
                    : 'text-rose-600 bg-rose-50 border-rose-100'
                }`}
              >
                {showcaseError}
              </p>
            ) : null}

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={!meetsRequirements || isSubmittingShowcase || isWithdrawingShowcase}
                className={`flex-1 py-3 px-4 rounded-2xl text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  isDark
                    ? 'bg-white hover:bg-zinc-200 text-zinc-950'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-white'
                }`}
              >
                {isSubmittingShowcase ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : showcaseStatus === 'pending' ? (
                  <span>Update submission</span>
                ) : showcaseStatus === 'approved' ? (
                  <span>Save details</span>
                ) : showcaseStatus === 'rejected' ? (
                  <span>Resubmit for Showcase</span>
                ) : (
                  <span>Submit for Showcase</span>
                )}
              </button>

              {showcaseStatus === 'pending' || showcaseStatus === 'approved' ? (
                <button
                  type="button"
                  onClick={() => void handleWithdrawShowcase()}
                  disabled={isSubmittingShowcase || isWithdrawingShowcase}
                  className={`py-3 px-4 rounded-2xl text-[13px] font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap ${
                    isDark
                      ? 'bg-white/[0.08] hover:bg-white/[0.14] text-zinc-200'
                      : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700'
                  }`}
                >
                  {isWithdrawingShowcase
                    ? 'Updating...'
                    : showcaseStatus === 'approved'
                      ? 'Remove from Showcase'
                      : 'Withdraw submission'}
                </button>
              ) : null}
            </div>
          </form>
        ) : null}
      </div>
    </div>
  );
}
