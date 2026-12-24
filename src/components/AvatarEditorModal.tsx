'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Cropper, { type Area, type Point } from 'react-easy-crop';
import 'react-easy-crop/react-easy-crop.css';
import {
  Loader2,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { cropImageToWebP } from '@/lib/cropImage';

const ACCEPTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);

const MAX_AVATAR_BYTES = 12 * 1024 * 1024;

export type AvatarEditorMode = 'manage' | 'crop';

interface AvatarEditorModalProps {
  open: boolean;
  initialMode: AvatarEditorMode;
  initialFile: File | null;
  currentAvatarUrl: string;
  displayName: string;
  isDark?: boolean;
  onClose: () => void;
  onSaveCroppedFile: (file: File) => Promise<void>;
  onRemove: () => Promise<void>;
}

function validateAvatarFile(file: File): string | null {
  if (!ACCEPTED_MIME_TYPES.has(file.type)) {
    return 'Please select a JPEG, PNG, WebP, AVIF, or GIF image.';
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return 'Please choose an image smaller than 12 MB.';
  }
  return null;
}

export function AvatarEditorModal({
  open,
  initialMode,
  initialFile,
  currentAvatarUrl,
  displayName,
  isDark = false,
  onClose,
  onSaveCroppedFile,
  onRemove,
}: AvatarEditorModalProps) {
  const [mode, setMode] = useState<AvatarEditorMode>(initialMode);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);

  const revokeActiveUrl = useCallback(() => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
  }, []);

  const loadFileIntoCropper = useCallback(
    (file: File) => {
      const validationError = validateAvatarFile(file);
      if (validationError) {
        setError(validationError);
        return false;
      }

      revokeActiveUrl();
      const nextUrl = URL.createObjectURL(file);
      activeObjectUrlRef.current = nextUrl;
      setCropSrc(nextUrl);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCroppedAreaPixels(null);
      setError(null);
      setMode('crop');
      return true;
    },
    [revokeActiveUrl]
  );

  useEffect(() => {
    if (!open) {
      revokeActiveUrl();
      setCropSrc(null);
      setError(null);
      setIsDraggingOver(false);
      setIsSaving(false);
      setIsRemoving(false);
      return;
    }

    setError(null);
    setIsDraggingOver(false);

    if (initialMode === 'crop' && initialFile) {
      const ok = loadFileIntoCropper(initialFile);
      if (!ok) {
        setMode(currentAvatarUrl ? 'manage' : 'crop');
      }
      return;
    }

    revokeActiveUrl();
    setCropSrc(null);
    setMode(currentAvatarUrl ? 'manage' : 'crop');
  }, [open, initialMode, initialFile, currentAvatarUrl, loadFileIntoCropper, revokeActiveUrl]);

  useEffect(() => {
    return () => {
      revokeActiveUrl();
    };
  }, [revokeActiveUrl]);

  const isBusy = isSaving || isRemoving;

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isBusy) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, isBusy, onClose]);

  if (!open) {
    return null;
  }

  function handleFileInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || isBusy) {
      return;
    }
    loadFileIntoCropper(file);
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDraggingOver(false);
    if (isBusy) {
      return;
    }
    const file = event.dataTransfer.files?.[0];
    if (file) {
      loadFileIntoCropper(file);
    }
  }

  async function handleSaveCrop() {
    if (!cropSrc || !croppedAreaPixels || isBusy) {
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      const croppedFile = await cropImageToWebP(cropSrc, croppedAreaPixels, 512);
      await onSaveCroppedFile(croppedFile);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save avatar. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleRemovePhoto() {
    if (isBusy) {
      return;
    }
    setIsRemoving(true);
    setError(null);
    try {
      await onRemove();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to remove photo. Please try again.'
      );
    } finally {
      setIsRemoving(false);
    }
  }

  const initialLetter = displayName.trim().slice(0, 1).toUpperCase() || 'K';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-editor-title"
    >
      <div
        onClick={() => {
          if (!isBusy) {
            onClose();
          }
        }}
        className={`absolute inset-0 backdrop-blur-[2px] ${isDark ? 'bg-black/65' : 'bg-black/35'}`}
      />

      <div
        className={`relative z-10 w-full sm:max-w-md max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl shadow-2xl ${
          isDark
            ? 'bg-[#141417] border border-white/[0.10] text-zinc-100'
            : 'bg-white border border-black/8'
        }`}
      >
        <div className={`flex items-center justify-between px-6 pt-5 pb-4 border-b ${isDark ? 'border-white/[0.08]' : 'border-zinc-100'}`}>
          <h2
            id="avatar-editor-title"
            className={`text-[17px] font-bold tracking-[-0.02em] ${isDark ? 'text-white' : 'text-zinc-900'}`}
          >
            {mode === 'manage' ? 'Profile photo' : 'Crop photo'}
          </h2>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label="Close modal"
            className={`w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 ${
              isDark
                ? 'text-zinc-400 hover:bg-white/10 hover:text-white'
                : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
          onChange={handleFileInputChange}
          className="hidden"
          aria-label="Select profile photo"
        />

        {mode === 'manage' ? (
          <div className="p-6 space-y-5">
            <div
              onDragOver={(event) => {
                event.preventDefault();
                if (!isBusy) {
                  setIsDraggingOver(true);
                }
              }}
              onDragLeave={() => setIsDraggingOver(false)}
              onDrop={handleDrop}
              className={`rounded-2xl border-2 border-dashed p-6 flex flex-col items-center justify-center gap-3 transition-colors ${
                isDraggingOver
                  ? isDark
                    ? 'border-[#6366F1] bg-indigo-500/15'
                    : 'border-[#6366F1] bg-indigo-50/40'
                  : isDark
                    ? 'border-white/15 bg-white/[0.03]'
                    : 'border-zinc-200 bg-zinc-50/60'
              }`}
            >
              <div
                className={`w-36 h-36 rounded-full overflow-hidden shadow-sm flex items-center justify-center ${
                  isDark
                    ? 'border border-white/15 bg-[#1C1C21]'
                    : 'border border-zinc-200/80 bg-white'
                }`}
              >
                {currentAvatarUrl ? (
                  <img
                    src={currentAvatarUrl}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className={`text-4xl font-bold ${isDark ? 'text-zinc-200' : 'text-zinc-700'}`}>
                    {initialLetter}
                  </span>
                )}
              </div>
              <p className={`text-[12px] font-medium ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
                Drop a new image here or choose one below
              </p>
            </div>

            {error ? (
              <p
                role="alert"
                className={`text-[12.5px] font-medium px-3.5 py-2 rounded-xl border ${
                  isDark
                    ? 'text-rose-300 bg-rose-500/15 border-rose-500/30'
                    : 'text-rose-600 bg-rose-50 border-rose-100'
                }`}
              >
                {error}
              </p>
            ) : null}

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => fileInputRef.current?.click()}
                className={`w-full py-3 px-4 rounded-2xl text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 ${
                  isDark
                    ? 'bg-white hover:bg-zinc-200 text-zinc-950'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-white'
                }`}
              >
                <Upload className="w-4 h-4" />
                <span>Upload new photo</span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleRemovePhoto()}
                className={`w-full py-2.5 px-4 rounded-2xl border text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 ${
                  isDark
                    ? 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/30 text-rose-300'
                    : 'bg-rose-50 hover:bg-rose-100 border-rose-200/80 text-rose-600'
                }`}
              >
                {isRemoving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Removing...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove photo</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-4">
            <div className="relative w-full aspect-square max-h-[340px] rounded-2xl overflow-hidden bg-zinc-950">
              {cropSrc ? (
                <Cropper
                  image={cropSrc}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  cropShape="round"
                  showGrid={false}
                  minZoom={1}
                  maxZoom={3}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={(_, croppedPixels) =>
                    setCroppedAreaPixels(croppedPixels)
                  }
                />
              ) : null}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <ZoomOut className={`w-4 h-4 shrink-0 ${isDark ? 'text-zinc-500' : 'text-zinc-400'}`} />
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={zoom}
                  disabled={isBusy}
                  onChange={(event) => setZoom(Number(event.target.value))}
                  aria-label="Zoom image"
                  className={`flex-1 cursor-pointer ${isDark ? 'accent-white' : 'accent-zinc-900'}`}
                />
                <ZoomIn className={`w-4 h-4 shrink-0 ${isDark ? 'text-zinc-500' : 'text-zinc-400'}`} />
              </div>
              <p className={`text-center text-[11.5px] font-medium ${isDark ? 'text-zinc-500' : 'text-zinc-400'}`}>
                Drag or pinch to frame
              </p>
            </div>

            {error ? (
              <p
                role="alert"
                className={`text-[12.5px] font-medium px-3.5 py-2 rounded-xl border ${
                  isDark
                    ? 'text-rose-300 bg-rose-500/15 border-rose-500/30'
                    : 'text-rose-600 bg-rose-50 border-rose-100'
                }`}
              >
                {error}
              </p>
            ) : null}

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => fileInputRef.current?.click()}
                className={`px-4 py-3 rounded-2xl text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50 ${
                  isDark
                    ? 'bg-white/[0.08] hover:bg-white/[0.14] text-zinc-200'
                    : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-800'
                }`}
              >
                Choose different
              </button>
              <button
                type="button"
                disabled={isBusy || !cropSrc || !croppedAreaPixels}
                onClick={() => void handleSaveCrop()}
                className={`flex-1 py-3 px-4 rounded-2xl text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 ${
                  isDark
                    ? 'bg-white hover:bg-zinc-200 text-zinc-950'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-white'
                }`}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save photo</span>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
