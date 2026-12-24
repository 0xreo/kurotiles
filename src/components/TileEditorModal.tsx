'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, MapPin, RefreshCw, Upload, X } from 'lucide-react';
import {
  NoteTone,
  PlatformId,
  QuoteTone,
  TextVariant,
  Tile,
  TileSize,
  TileType,
  ViewportMode,
} from '../types/kurotiles';
import { CITY_PRESETS, inspectLinkUrl, PLATFORM_REGISTRY, TINT_SWATCHES } from '../lib/platforms';
import { sanitizeUrl } from '../lib/validation';
import { createPreviewUrl, revokePreviewUrl } from '../services/profileService';
import { BrandIcon } from './BrandIcon';
import { UploadProgressOverlay } from './UploadProgressOverlay';

interface TileEditorModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  tileType: TileType;
  initialTile?: Tile | null;
  onClose: () => void;
  onSave: (payload: {
    type: TileType;
    size: TileSize;
    content: Tile['content'];
    existingId?: string;
  }) => void;
  onUploadImage: (
    file: File,
    onProgress?: (progress: number) => void
  ) => Promise<{ url: string; byteSize: number; mimeType: string; key?: string; isNew?: boolean }>;
  canScrapeMetadata?: boolean;
  isDemo?: boolean;
  isDark?: boolean;
  viewport?: ViewportMode;
}

const NOTE_TONES: Array<{ value: NoteTone; label: string; bg: string; ring: string }> = [
  { value: 'white', label: 'White', bg: '#FFFFFF', ring: 'border-zinc-200' },
  { value: 'blue', label: 'Ice Blue', bg: '#F0F7FF', ring: 'border-blue-200' },
  { value: 'pink', label: 'Blush', bg: '#FFF0F5', ring: 'border-pink-200' },
  { value: 'mint', label: 'Mint', bg: '#F0FDF4', ring: 'border-emerald-200' },
  { value: 'cream', label: 'Butter', bg: '#FEFCE8', ring: 'border-amber-200' },
  { value: 'black', label: 'Solid Black', bg: '#111113', ring: 'border-zinc-900' },
];

const QUOTE_TONES: Array<{ value: QuoteTone; label: string; bg: string; ring: string }> = [
  { value: 'white', label: 'White', bg: '#FFFFFF', ring: 'border-zinc-200' },
  { value: 'cream', label: 'Cream', bg: '#FDF9E7', ring: 'border-amber-200' },
  { value: 'dark', label: 'Dark', bg: '#09090B', ring: 'border-zinc-900' },
];

const MODAL_TITLES: Record<TileType, string> = {
  link: 'Link Tile',
  photo: 'Photo Tile',
  text: 'Note Tile',
  map: 'Map Tile',
  section: 'Section Header',
};

const WALLED_GARDEN_PLATFORMS = new Set<PlatformId>(['x', 'instagram', 'tiktok', 'linkedin']);

function defaultSizeForType(type: TileType): TileSize {
  if (type === 'section') {
    return '4x1';
  }
  if (type === 'map' || type === 'photo') {
    return '2x1';
  }
  if (type === 'text') {
    return '2x1';
  }
  return '1x1';
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  return `${Math.round(bytes / 1024)} KB`;
}

export function TileEditorModal({
  open,
  mode,
  tileType,
  initialTile,
  onClose,
  onSave,
  onUploadImage,
  canScrapeMetadata = false,
  isDemo = false,
  isDark = false,
  viewport = 'desktop',
}: TileEditorModalProps) {
  const labelClass = `block text-[12px] font-semibold mb-1.5 ${isDark ? 'text-zinc-300' : 'text-zinc-700'}`;
  const inputClass = `w-full px-3.5 py-2.5 rounded-xl border text-[14px] focus:outline-none transition-colors ${
    isDark
      ? 'bg-[#1C1C21] border-white/[0.12] text-zinc-100 placeholder:text-zinc-500 focus:border-white/40'
      : 'bg-zinc-50 border-zinc-200 text-zinc-900 focus:bg-white focus:border-zinc-900'
  }`;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [handle, setHandle] = useState('');
  const [actionLabel, setActionLabel] = useState('');
  const [platform, setPlatform] = useState<PlatformId>('website');
  const [tint, setTint] = useState('#FFFFFF');
  const [hasCustomTint, setHasCustomTint] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [previewImage, setPreviewImage] = useState('');
  const [favicon, setFavicon] = useState('');
  const [caption, setCaption] = useState('');
  const [locationLabel, setLocationLabel] = useState('Kolkata, India');
  const [latitude, setLatitude] = useState(22.5726);
  const [longitude, setLongitude] = useState(88.3639);
  const [noteTone, setNoteTone] = useState<NoteTone>('white');
  const [textVariant, setTextVariant] = useState<TextVariant>('note');
  const [quoteTone, setQuoteTone] = useState<QuoteTone>('white');
  const [author, setAuthor] = useState('');
  const [size, setSize] = useState<TileSize>(defaultSizeForType(tileType));
  const [error, setError] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadTarget, setUploadTarget] = useState<'photo' | 'cover' | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isFetchingMetadata, setIsFetchingMetadata] = useState(false);
  const [manualTitle, setManualTitle] = useState(false);
  const [manualSubtitle, setManualSubtitle] = useState(false);
  const [manualCover, setManualCover] = useState(false);
  const lastScrapedUrlRef = useRef<string>('');
  const initialUrlRef = useRef<string>('');
  const metadataAbortRef = useRef<AbortController | null>(null);
  const isOpenRef = useRef<boolean>(open);
  const unsubmittedUrlToKeyRef = useRef<Map<string, string>>(new Map());

  isOpenRef.current = open;

  function abortMetadataScrape() {
    if (metadataAbortRef.current) {
      metadataAbortRef.current.abort();
      metadataAbortRef.current = null;
    }
  }

  function releaseMediaKeys(keys: string[]) {
    if (isDemo || keys.length === 0) {
      return;
    }
    for (const key of keys) {
      void fetch('/api/media', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileKey: key }),
        keepalive: true,
      }).catch(() => undefined);
    }
  }

  function cleanupUnsubmittedUploads(excludeUrl?: string) {
    if (unsubmittedUrlToKeyRef.current.size === 0) {
      return;
    }
    const keysToDelete: string[] = [];
    for (const [uploadedUrl, key] of unsubmittedUrlToKeyRef.current.entries()) {
      if (!excludeUrl || uploadedUrl !== excludeUrl) {
        keysToDelete.push(key);
      }
    }
    unsubmittedUrlToKeyRef.current.clear();
    releaseMediaKeys(keysToDelete);
  }

  useEffect(() => {
    return () => {
      abortMetadataScrape();
      cleanupUnsubmittedUploads();
    };
  }, []);

  useEffect(() => {
    if (!open) {
      abortMetadataScrape();
      cleanupUnsubmittedUploads();
      setIsFetchingMetadata(false);
      return;
    }
    unsubmittedUrlToKeyRef.current.clear();
    setError(null);
    setUploadStatus(null);
    setIsFetchingMetadata(false);
    setManualTitle(false);
    setManualSubtitle(false);
    setManualCover(false);
    if (mode === 'edit' && initialTile) {
      const initialClean = inspectLinkUrl(initialTile.content.url || '').cleanUrl || '';
      initialUrlRef.current = initialClean;
      lastScrapedUrlRef.current = initialClean;
      setUrl(initialTile.content.url || '');
      setTitle(initialTile.content.title || '');
      setSubtitle(initialTile.content.subtitle || '');
      setHandle(initialTile.content.handle || '');
      setActionLabel(initialTile.content.actionLabel || '');
      setPlatform(initialTile.content.platform || 'website');
      setTint(initialTile.content.backgroundTint || '#FFFFFF');
      setHasCustomTint(Boolean(initialTile.content.backgroundTint));
      setImageUrl(initialTile.content.imageUrl || '');
      setCoverImageUrl(initialTile.content.coverImageUrl || '');
      setPreviewImage(initialTile.content.previewImage || '');
      setFavicon(initialTile.content.favicon || '');
      setCaption(initialTile.content.caption || '');
      setLocationLabel(initialTile.content.locationLabel || 'Kolkata, India');
      setLatitude(initialTile.content.latitude ?? 22.5726);
      setLongitude(initialTile.content.longitude ?? 88.3639);
      const loadedNoteTone = initialTile.content.noteTone || 'white';
      setNoteTone(loadedNoteTone);
      setTextVariant(initialTile.content.variant === 'quote' ? 'quote' : 'note');
      setQuoteTone(
        initialTile.content.tone ||
          (loadedNoteTone === 'black'
            ? 'dark'
            : loadedNoteTone === 'cream'
              ? 'cream'
              : 'white')
      );
      setAuthor(initialTile.content.author || '');
      setSize(initialTile.layouts[viewport].size);
      return;
    }
    initialUrlRef.current = '';
    lastScrapedUrlRef.current = '';
    setUrl('');
    setTitle('');
    setSubtitle('');
    setHandle('');
    setActionLabel('');
    setPlatform('website');
    setTint('#FFFFFF');
    setHasCustomTint(false);
    setImageUrl('');
    setCoverImageUrl('');
    setPreviewImage('');
    setFavicon('');
    setCaption('');
    setLocationLabel('Kolkata, India');
    setLatitude(22.5726);
    setLongitude(88.3639);
    setNoteTone('white');
    setTextVariant('note');
    setQuoteTone('white');
    setAuthor('');
    setSize(defaultSizeForType(tileType));
  }, [open, mode, initialTile, tileType, viewport]);

  const detected = useMemo(() => inspectLinkUrl(url), [url]);

  async function scrapeWebsiteMetadata(targetUrl: string, force: boolean = false) {
    if (!canScrapeMetadata || tileType !== 'link') {
      return;
    }
    const info = inspectLinkUrl(targetUrl);
    if (!info.cleanUrl || WALLED_GARDEN_PLATFORMS.has(info.platform)) {
      return;
    }
    if (!force && lastScrapedUrlRef.current === info.cleanUrl) {
      return;
    }
    abortMetadataScrape();
    const controller = new AbortController();
    metadataAbortRef.current = controller;
    lastScrapedUrlRef.current = info.cleanUrl;
    setIsFetchingMetadata(true);
    try {
      const response = await fetch('/api/metadata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ url: info.cleanUrl }),
      });
      if (
        !response.ok ||
        controller.signal.aborted ||
        !isOpenRef.current ||
        lastScrapedUrlRef.current !== info.cleanUrl
      ) {
        return;
      }
      const data = (await response.json()) as {
        title?: string | null;
        description?: string | null;
        image?: string | null;
        favicon?: string | null;
      };
      if (
        controller.signal.aborted ||
        !isOpenRef.current ||
        lastScrapedUrlRef.current !== info.cleanUrl
      ) {
        return;
      }
      if (data.title && (!manualTitle || force)) {
        setTitle(data.title);
      }
      if (data.description && (!manualSubtitle || force)) {
        setSubtitle(data.description);
      }
      if (data.image && (!manualCover || force)) {
        setPreviewImage(data.image);
      }
      if (data.favicon) {
        setFavicon(data.favicon);
      }
    } catch {
      void 0;
    } finally {
      if (metadataAbortRef.current === controller) {
        metadataAbortRef.current = null;
        setIsFetchingMetadata(false);
      }
    }
  }

  function handleUrlChange(nextUrl: string) {
    setUrl(nextUrl);
    setError(null);
    const info = inspectLinkUrl(nextUrl);
    const nextClean = info.cleanUrl || '';
    if (nextClean !== lastScrapedUrlRef.current) {
      abortMetadataScrape();
      setIsFetchingMetadata(false);
      setPreviewImage('');
      setFavicon('');
    }
    if (info.cleanUrl) {
      const domainChanged = info.platform !== platform;
      setPlatform(info.platform);
      if (!hasCustomTint || domainChanged) {
        setTint(info.meta.defaultTint);
      }
      if (!actionLabel || mode === 'create' || domainChanged) {
        setActionLabel(info.meta.actionLabel);
      }
      if (!handle || mode === 'create' || domainChanged) {
        setHandle(info.suggestedHandle);
      }
      if ((!title || mode === 'create') && !manualTitle) {
        setTitle(info.suggestedTitle);
      }
    }
  }

  async function handleImageUpload(file: File, target: 'photo' | 'cover') {
    if (isUploading) {
      return;
    }
    const previousUrl = target === 'photo' ? imageUrl : coverImageUrl;
    const previewUrl = createPreviewUrl(file);
    if (target === 'photo') {
      setImageUrl(previewUrl);
    } else {
      setCoverImageUrl(previewUrl);
    }
    setIsUploading(true);
    setUploadTarget(target);
    setUploadProgress(0);
    setUploadStatus(null);
    setError(null);
    try {
      const result = await onUploadImage(file, (progress) => setUploadProgress(progress));
      if (!isOpenRef.current) {
        if (result.isNew && result.key) {
          releaseMediaKeys([result.key]);
        }
        return;
      }
      const replacedKey = unsubmittedUrlToKeyRef.current.get(previousUrl);
      if (replacedKey) {
        unsubmittedUrlToKeyRef.current.delete(previousUrl);
        if (replacedKey !== result.key) {
          releaseMediaKeys([replacedKey]);
        }
      }
      if (result.isNew && result.key) {
        unsubmittedUrlToKeyRef.current.set(result.url, result.key);
      }
      if (target === 'photo') {
        setImageUrl(result.url);
      } else {
        setCoverImageUrl(result.url);
      }
      setUploadStatus(`Optimized ${formatBytes(result.byteSize)} WebP`);
    } catch (err) {
      if (target === 'photo') {
        setImageUrl(previousUrl);
      } else {
        setCoverImageUrl(previousUrl);
      }
      setError(
        err instanceof Error && err.message.includes('30-image limit')
          ? err.message
          : 'Could not process that image. Please try another file.'
      );
    } finally {
      revokePreviewUrl(previewUrl);
      setIsUploading(false);
      setUploadProgress(null);
      setUploadTarget(null);
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isUploading || imageUrl.startsWith('blob:') || coverImageUrl.startsWith('blob:')) {
      return;
    }
    setError(null);

    if (tileType === 'link') {
      const safe = sanitizeUrl(url);
      if (!safe) {
        setError('Enter a valid https://, http://, or mailto: URL.');
        return;
      }
      const meta = PLATFORM_REGISTRY[platform];
      cleanupUnsubmittedUploads(coverImageUrl || undefined);
      onSave({
        type: 'link',
        size,
        existingId: initialTile?.id,
        content: {
          title: title.trim() || meta.label,
          subtitle: subtitle.trim() || undefined,
          handle: handle.trim() || detected.suggestedHandle || undefined,
          url: safe,
          platform,
          actionLabel: actionLabel.trim() || meta.actionLabel,
          backgroundTint: tint,
          coverImageUrl: coverImageUrl || undefined,
          previewImage: previewImage || undefined,
          favicon: favicon || undefined,
          previewImages: initialTile?.content.previewImages,
        },
      });
      return;
    }

    if (tileType === 'photo') {
      if (!imageUrl) {
        setError('Upload a photo before saving this tile.');
        return;
      }
      cleanupUnsubmittedUploads(imageUrl);
      onSave({
        type: 'photo',
        size,
        existingId: initialTile?.id,
        content: {
          title: caption.trim() || title.trim() || 'Photo',
          imageUrl,
          caption: caption.trim() || undefined,
        },
      });
      return;
    }

    if (tileType === 'map') {
      if (!locationLabel.trim()) {
        setError('Enter a city or location label.');
        return;
      }
      onSave({
        type: 'map',
        size,
        existingId: initialTile?.id,
        content: {
          title: locationLabel.trim(),
          locationLabel: locationLabel.trim(),
          latitude: Number.isFinite(latitude) ? latitude : 22.5726,
          longitude: Number.isFinite(longitude) ? longitude : 88.3639,
          zoom: 11,
        },
      });
      return;
    }

    if (tileType === 'text') {
      if (!title.trim()) {
        setError(textVariant === 'quote' ? 'Enter a quote.' : 'Write a short note or headline.');
        return;
      }
      const cleanOptionalUrl = url.trim() ? sanitizeUrl(url) : null;
      if (url.trim() && !cleanOptionalUrl) {
        setError('Optional link must use https://, http://, or mailto:.');
        return;
      }
      const resolvedNoteTone: NoteTone =
        textVariant === 'quote'
          ? quoteTone === 'dark'
            ? 'black'
            : quoteTone
          : noteTone;
      onSave({
        type: 'text',
        size,
        existingId: initialTile?.id,
        content: {
          title: title.trim(),
          subtitle: textVariant === 'note' ? subtitle.trim() || undefined : undefined,
          url: cleanOptionalUrl || undefined,
          noteTone: resolvedNoteTone,
          variant: textVariant,
          author: textVariant === 'quote' ? author.trim().slice(0, 80) || undefined : undefined,
          tone: textVariant === 'quote' ? quoteTone : undefined,
        },
      });
      return;
    }

    if (!title.trim()) {
      setError('Enter a section title.');
      return;
    }
    onSave({
      type: 'section',
      size: '4x1',
      existingId: initialTile?.id,
      content: { title: title.trim() },
    });
  }

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tile-editor-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className={`absolute inset-0 ${isDark ? 'bg-black/60' : 'bg-black/25'}`}
          />

          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`relative z-10 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden ${
              isDark
                ? 'bg-[#141417] border border-white/[0.10] text-zinc-100'
                : 'bg-white border border-black/8'
            }`}
          >
            <div className={`flex items-center justify-between px-6 pt-5 pb-4 border-b ${isDark ? 'border-white/[0.08]' : 'border-zinc-100'}`}>
              <h2 id="tile-editor-title" className={`text-[17px] font-bold tracking-[-0.02em] ${isDark ? 'text-white' : 'text-zinc-900'}`}>
                {mode === 'create' ? `Add ${MODAL_TITLES[tileType]}` : `Edit ${MODAL_TITLES[tileType]}`}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className={`w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                  isDark
                    ? 'text-zinc-400 hover:bg-white/10 hover:text-white'
                    : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
              {tileType === 'link' ? (
                <>
                  <div>
                    <label htmlFor="tile-url" className={labelClass}>
                      URL
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="tile-url"
                        type="text"
                        value={url}
                        onChange={(event) => handleUrlChange(event.target.value)}
                        onBlur={() => void scrapeWebsiteMetadata(url)}
                        placeholder="https://github.com/username"
                        autoFocus
                        className={inputClass}
                      />
                      {canScrapeMetadata && detected.cleanUrl && !WALLED_GARDEN_PLATFORMS.has(detected.platform) ? (
                        <button
                          type="button"
                          onClick={() => void scrapeWebsiteMetadata(url, true)}
                          disabled={isFetchingMetadata}
                          title="Refresh preview"
                          aria-label="Refresh preview"
                          className={`w-10 h-10 rounded-xl border inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-50 ${
                            isDark
                              ? 'border-white/[0.12] bg-[#1C1C21] hover:bg-white/[0.08] text-zinc-300 hover:text-white'
                              : 'border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-600 hover:text-zinc-900'
                          }`}
                        >
                          {isFetchingMetadata ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <RefreshCw className="w-4 h-4" />
                          )}
                        </button>
                      ) : null}
                    </div>
                    {isFetchingMetadata ? (
                      <p className={`mt-1.5 text-[11.5px] ${isDark ? 'text-zinc-400' : 'text-zinc-400'}`}>
                        Fetching page details...
                      </p>
                    ) : null}
                    {detected.cleanUrl ? (
                      <div
                        style={{ backgroundColor: isDark ? '#1C1C21' : tint }}
                        className={`mt-2.5 px-3 py-2 rounded-xl border flex items-center justify-between gap-2 ${
                          isDark ? 'border-white/[0.10]' : 'border-black/6'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            style={{
                              backgroundColor: PLATFORM_REGISTRY[platform].iconBg,
                              color: PLATFORM_REGISTRY[platform].iconColor,
                            }}
                            className="w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0"
                          >
                            <BrandIcon platform={platform} className="w-3.5 h-3.5" />
                          </span>
                          <div className="min-w-0">
                            <p className={`text-[12px] font-semibold truncate ${isDark ? 'text-zinc-100' : 'text-zinc-900'}`}>
                              Detected {PLATFORM_REGISTRY[platform].label}
                            </p>
                            <p className={`text-[11px] truncate ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>{detected.displayHost}</p>
                          </div>
                        </div>
                        <span
                          style={{
                            backgroundColor: PLATFORM_REGISTRY[platform].buttonBg,
                            color: PLATFORM_REGISTRY[platform].buttonText,
                          }}
                          className="px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0"
                        >
                          {actionLabel || PLATFORM_REGISTRY[platform].actionLabel}
                        </span>
                      </div>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="tile-title" className={labelClass}>
                        Title
                      </label>
                      <input
                        id="tile-title"
                        type="text"
                        value={title}
                        onChange={(event) => {
                          setTitle(event.target.value);
                          setManualTitle(event.target.value.trim().length > 0);
                        }}
                        placeholder="GitHub"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="tile-action" className={labelClass}>
                        Button Label
                      </label>
                      <input
                        id="tile-action"
                        type="text"
                        value={actionLabel}
                        onChange={(event) => setActionLabel(event.target.value)}
                        placeholder="Follow"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="tile-handle" className={labelClass}>
                        Handle
                      </label>
                      <input
                        id="tile-handle"
                        type="text"
                        value={handle}
                        onChange={(event) => setHandle(event.target.value)}
                        placeholder="@username"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="tile-subtitle" className={labelClass}>
                        Subtitle
                      </label>
                      <input
                        id="tile-subtitle"
                        type="text"
                        value={subtitle}
                        onChange={(event) => {
                          setSubtitle(event.target.value);
                          setManualSubtitle(event.target.value.trim().length > 0);
                        }}
                        placeholder="Optional note"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <span className={`block text-[12px] font-semibold mb-2 ${isDark ? 'text-zinc-300' : 'text-zinc-700'}`}>
                      Background Tint
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {TINT_SWATCHES.map((swatch) => (
                        <button
                          key={swatch.value}
                          type="button"
                          onClick={() => {
                            setTint(swatch.value);
                            setHasCustomTint(true);
                          }}
                          title={swatch.label}
                          aria-label={`Set tint ${swatch.label}`}
                          style={{ backgroundColor: swatch.value }}
                          className={`w-7 h-7 rounded-full border cursor-pointer transition-transform ${
                            tint === swatch.value
                              ? isDark
                                ? 'border-white scale-110 ring-2 ring-white/25'
                                : 'border-zinc-900 scale-110 ring-2 ring-zinc-900/15'
                              : isDark
                                ? 'border-white/15 hover:scale-105'
                                : 'border-black/10 hover:scale-105'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`text-[12px] font-semibold ${isDark ? 'text-zinc-300' : 'text-zinc-700'}`}>Cover Image (optional)</span>
                      {coverImageUrl && !isUploading ? (
                        <button
                          type="button"
                          onClick={() => {
                            setCoverImageUrl('');
                            setManualCover(false);
                          }}
                          className={`text-[12px] cursor-pointer ${isDark ? 'text-zinc-400 hover:text-white' : 'text-zinc-500 hover:text-zinc-900'}`}
                        >
                          Remove
                        </button>
                      ) : null}
                    </div>
                    {coverImageUrl ? (
                      <div className={`relative rounded-xl overflow-hidden border h-28 mb-2 ${isDark ? 'border-white/10 bg-[#1C1C21]' : 'border-black/8 bg-zinc-100'}`}>
                        <img src={coverImageUrl} alt="Cover preview" className="w-full h-full object-cover" />
                        {uploadTarget === 'cover' && uploadProgress !== null ? (
                          <UploadProgressOverlay progress={uploadProgress} roundedClass="rounded-xl" compact />
                        ) : (
                          <button
                            type="button"
                            disabled={isUploading}
                            onClick={() => coverInputRef.current?.click()}
                            className="absolute bottom-2 right-2 px-2.5 py-1 rounded-full bg-zinc-900/85 text-white text-[11.5px] font-medium hover:bg-zinc-900 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            Replace
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => coverInputRef.current?.click()}
                        disabled={isUploading}
                        className={`w-full px-3.5 py-2.5 rounded-xl border border-dashed text-[13px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 ${
                          isDark
                            ? 'border-white/15 bg-[#1C1C21] hover:bg-white/[0.08] text-zinc-300'
                            : 'border-zinc-300 bg-zinc-50 hover:bg-zinc-100 text-zinc-700'
                        }`}
                      >
                        <Upload className="w-4 h-4" />
                        <span>Upload cover image</span>
                      </button>
                    )}
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/*"
                      disabled={isUploading}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = '';
                        if (file) {
                          void handleImageUpload(file, 'cover');
                        }
                      }}
                      className="hidden"
                    />
                  </div>
                </>
              ) : null}

              {tileType === 'photo' ? (
                <>
                  <div>
                    <span className={labelClass}>
                      Image
                    </span>
                    {imageUrl ? (
                      <div className={`relative rounded-2xl overflow-hidden border h-48 ${isDark ? 'border-white/10 bg-[#1C1C21]' : 'border-black/8 bg-zinc-100'}`}>
                        <img src={imageUrl} alt="Upload preview" className="w-full h-full object-cover" />
                        {uploadTarget === 'photo' && uploadProgress !== null ? (
                          <UploadProgressOverlay progress={uploadProgress} roundedClass="rounded-2xl" />
                        ) : (
                          <button
                            type="button"
                            disabled={isUploading}
                            onClick={() => fileInputRef.current?.click()}
                            className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-zinc-900/85 text-white text-[12px] font-medium hover:bg-zinc-900 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            Replace
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                        className={`w-full h-40 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 ${
                          isDark
                            ? 'border-white/15 bg-[#1C1C21] hover:bg-white/[0.08] text-zinc-300'
                            : 'border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-600'
                        }`}
                      >
                        <Upload className="w-5 h-5" />
                        <span className="text-[13px] font-semibold">Choose a photo</span>
                        <span className={`text-[12px] ${isDark ? 'text-zinc-500' : 'text-zinc-400'}`}>Resized to max 1200px</span>
                      </button>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      disabled={isUploading}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = '';
                        if (file) {
                          void handleImageUpload(file, 'photo');
                        }
                      }}
                      className="hidden"
                    />
                    {uploadStatus ? (
                      <p className={`mt-1.5 text-[12px] font-medium ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>{uploadStatus}</p>
                    ) : null}
                  </div>

                  <div>
                    <label htmlFor="photo-caption" className={labelClass}>
                      Floating Caption
                    </label>
                    <input
                      id="photo-caption"
                      type="text"
                      value={caption}
                      onChange={(event) => setCaption(event.target.value)}
                      placeholder="Morning desk"
                      className={inputClass}
                    />
                  </div>
                </>
              ) : null}

              {tileType === 'map' ? (
                <>
                  <div>
                    <label htmlFor="map-label" className={labelClass}>
                      City / Location Label
                    </label>
                    <input
                      id="map-label"
                      type="text"
                      value={locationLabel}
                      onChange={(event) => setLocationLabel(event.target.value)}
                      placeholder="Kolkata, India"
                      autoFocus
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <span className={labelClass}>Quick Presets</span>
                    <div className="flex flex-wrap gap-1.5">
                      {CITY_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setLocationLabel(preset.label);
                            setLatitude(preset.latitude);
                            setLongitude(preset.longitude);
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-medium border transition-colors cursor-pointer ${
                            locationLabel === preset.label
                              ? isDark
                                ? 'bg-white text-zinc-950 border-white'
                                : 'bg-zinc-900 text-white border-zinc-900'
                              : isDark
                                ? 'bg-[#1C1C21] text-zinc-300 border-white/[0.10] hover:bg-white/[0.08]'
                                : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                          }`}
                        >
                          <MapPin className="w-3 h-3" />
                          <span>{preset.label.split(',')[0]}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="map-lat" className={labelClass}>
                        Latitude
                      </label>
                      <input
                        id="map-lat"
                        type="number"
                        step="0.0001"
                        value={latitude}
                        onChange={(event) => setLatitude(Number(event.target.value))}
                        className={`${inputClass} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label htmlFor="map-lng" className={labelClass}>
                        Longitude
                      </label>
                      <input
                        id="map-lng"
                        type="number"
                        step="0.0001"
                        value={longitude}
                        onChange={(event) => setLongitude(Number(event.target.value))}
                        className={`${inputClass} tabular-nums`}
                      />
                    </div>
                  </div>
                </>
              ) : null}

              {tileType === 'text' ? (
                <>
                  <div>
                    <span className={`block text-[12px] font-semibold mb-2 ${isDark ? 'text-zinc-300' : 'text-zinc-700'}`}>Type</span>
                    <div className={`grid grid-cols-2 gap-1 p-1 rounded-xl ${isDark ? 'bg-white/[0.06]' : 'bg-zinc-100'}`}>
                      {(['note', 'quote'] as TextVariant[]).map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setTextVariant(option)}
                          className={`py-1.5 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
                            textVariant === option
                              ? isDark
                                ? 'bg-[#222228] text-white shadow-xs'
                                : 'bg-white text-zinc-900 shadow-xs'
                              : isDark
                                ? 'text-zinc-400 hover:text-white'
                                : 'text-zinc-500 hover:text-zinc-900'
                          }`}
                        >
                          {option === 'note' ? 'Note' : 'Quote'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="note-title" className={labelClass}>
                      {textVariant === 'quote' ? 'Quote' : 'Headline / Thought'}
                    </label>
                    <textarea
                      id="note-title"
                      rows={textVariant === 'quote' ? 3 : 2}
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      placeholder={
                        textVariant === 'quote'
                          ? 'Simplicity is prerequisite for reliability.'
                          : 'Open to Work'
                      }
                      autoFocus
                      className={`${inputClass} resize-none`}
                    />
                  </div>

                  {textVariant === 'quote' ? (
                    <div>
                      <label htmlFor="quote-author" className={labelClass}>
                        Author (optional)
                      </label>
                      <input
                        id="quote-author"
                        type="text"
                        maxLength={80}
                        value={author}
                        onChange={(event) => setAuthor(event.target.value)}
                        placeholder="Edsger Dijkstra"
                        className={inputClass}
                      />
                    </div>
                  ) : (
                    <div>
                      <label htmlFor="note-subtitle" className={labelClass}>
                        Subtitle (optional)
                      </label>
                      <input
                        id="note-subtitle"
                        type="text"
                        value={subtitle}
                        onChange={(event) => setSubtitle(event.target.value)}
                        placeholder="Product design & frontend roles"
                        className={inputClass}
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="note-url" className={labelClass}>
                      Optional Link
                    </label>
                    <input
                      id="note-url"
                      type="text"
                      value={url}
                      onChange={(event) => setUrl(event.target.value)}
                      placeholder="mailto:hello@example.com"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <span className={`block text-[12px] font-semibold mb-2 ${isDark ? 'text-zinc-300' : 'text-zinc-700'}`}>Card Style</span>
                    {textVariant === 'quote' ? (
                      <div className="flex flex-wrap gap-2">
                        {QUOTE_TONES.map((tone) => (
                          <button
                            key={tone.value}
                            type="button"
                            onClick={() => setQuoteTone(tone.value)}
                            title={tone.label}
                            aria-label={`Set card style ${tone.label}`}
                            style={{ backgroundColor: tone.bg }}
                            className={`w-8 h-8 rounded-full border cursor-pointer transition-transform ${tone.ring} ${
                              quoteTone === tone.value
                                ? isDark
                                  ? 'scale-110 ring-2 ring-white/30 border-white'
                                  : 'scale-110 ring-2 ring-zinc-900/25 border-zinc-900'
                                : 'hover:scale-105'
                            }`}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {NOTE_TONES.map((tone) => (
                          <button
                            key={tone.value}
                            type="button"
                            onClick={() => setNoteTone(tone.value)}
                            title={tone.label}
                            aria-label={`Set card style ${tone.label}`}
                            style={{ backgroundColor: tone.bg }}
                            className={`w-8 h-8 rounded-full border cursor-pointer transition-transform ${tone.ring} ${
                              noteTone === tone.value
                                ? isDark
                                  ? 'scale-110 ring-2 ring-white/30 border-white'
                                  : 'scale-110 ring-2 ring-zinc-900/25 border-zinc-900'
                                : 'hover:scale-105'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : null}

              {tileType === 'section' ? (
                <div>
                  <label htmlFor="section-title" className={labelClass}>
                    Section Title
                  </label>
                  <input
                    id="section-title"
                    type="text"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="Writings"
                    autoFocus
                    className={inputClass}
                  />
                </div>
              ) : null}

              {tileType !== 'section' ? (
                <div>
                  <span className={`block text-[12px] font-semibold mb-2 ${isDark ? 'text-zinc-300' : 'text-zinc-700'}`}>Size</span>
                  <div className="grid grid-cols-4 gap-2">
                    {(['1x1', '2x1', '1x2', '2x2'] as TileSize[]).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setSize(option)}
                        className={`py-2 rounded-xl text-[13px] font-semibold border transition-colors cursor-pointer ${
                          size === option
                            ? isDark
                              ? 'bg-white text-zinc-950 border-white'
                              : 'bg-zinc-900 text-white border-zinc-900'
                            : isDark
                              ? 'bg-[#1C1C21] text-zinc-300 border-white/[0.10] hover:bg-white/[0.08]'
                              : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {error ? (
                <p
                  role="alert"
                  className={`text-[13px] font-medium px-3.5 py-2 rounded-xl border ${
                    isDark
                      ? 'text-rose-300 bg-rose-500/15 border-rose-500/30'
                      : 'text-rose-600 bg-rose-50 border-rose-100'
                  }`}
                >
                  {error}
                </p>
              ) : null}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className={`px-4 py-2 rounded-full text-[13px] font-semibold transition-colors cursor-pointer ${
                    isDark ? 'text-zinc-400 hover:bg-white/10 hover:text-white' : 'text-zinc-600 hover:bg-zinc-100'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className={`px-5 py-2 rounded-full text-[13px] font-semibold disabled:opacity-50 transition-colors cursor-pointer ${
                    isDark
                      ? 'bg-white text-zinc-950 hover:bg-zinc-200'
                      : 'bg-zinc-900 text-white hover:bg-zinc-800'
                  }`}
                >
                  {mode === 'create' ? 'Add tile' : 'Save changes'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
