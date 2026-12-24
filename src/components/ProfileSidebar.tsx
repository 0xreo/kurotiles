'use client';

import { ReactNode, useRef, useState } from 'react';
import { Camera, RotateCcw } from 'lucide-react';
import { Profile, ViewportMode } from '../types/kurotiles';
import { UploadProgressOverlay } from './UploadProgressOverlay';

interface ProfileSidebarProps {
  profile: Profile;
  viewport: ViewportMode;
  isDark?: boolean;
  isEditMode: boolean;
  isDemo?: boolean;
  avatarPreviewUrl?: string | null;
  avatarUploadProgress?: number | null;
  footerSlot?: ReactNode;
  onUpdateProfile: (patch: Partial<Profile>) => void;
  onOpenAvatarManager?: () => void;
  onAvatarFileSelected?: (file: File) => void;
  onUploadAvatar?: (file: File) => Promise<void>;
  onResetDemo: () => void;
}

export function ProfileSidebar({
  profile,
  viewport,
  isDark = false,
  isEditMode,
  isDemo = false,
  avatarPreviewUrl = null,
  avatarUploadProgress = null,
  footerSlot,
  onUpdateProfile,
  onOpenAvatarManager,
  onAvatarFileSelected,
  onUploadAvatar,
  onResetDemo,
}: ProfileSidebarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const isMobileFrame = viewport === 'mobile';
  const isUploading = avatarUploadProgress !== null;
  const displayedAvatarUrl = avatarPreviewUrl || profile.avatarUrl;

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || isUploading) {
      return;
    }
    setAvatarFailed(false);
    if (onAvatarFileSelected) {
      onAvatarFileSelected(file);
      return;
    }
    await onUploadAvatar?.(file);
  }

  function handleAvatarClick() {
    if (!isEditMode || isUploading) {
      return;
    }
    if (profile.avatarUrl && onOpenAvatarManager) {
      onOpenAvatarManager();
      return;
    }
    fileInputRef.current?.click();
  }

  return (
    <aside
      className={
        isMobileFrame
          ? 'w-full flex flex-col items-start gap-4 mb-6'
          : footerSlot
            ? 'w-full lg:w-[340px] lg:shrink-0 lg:sticky lg:top-16 lg:self-start lg:h-[calc(100vh-8rem)] lg:flex lg:flex-col lg:justify-between items-start gap-8'
            : 'w-full lg:w-[340px] lg:shrink-0 lg:sticky lg:top-16 lg:self-start flex flex-col items-start'
      }
    >
      <div className={isMobileFrame ? 'w-full flex flex-col items-start gap-4' : 'w-full flex flex-col items-start'}>
        <div className="relative group">
        <button
          type="button"
          onClick={handleAvatarClick}
          disabled={!isEditMode || isUploading}
          title={isEditMode ? 'Edit photo' : undefined}
          aria-label={isEditMode ? 'Edit profile photo' : 'Profile avatar'}
          className={`relative block rounded-full overflow-hidden border shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
            isDark
              ? 'bg-[#18181B] border-white/10 focus-visible:ring-white/40'
              : 'bg-zinc-100 border-black/5 focus-visible:ring-zinc-900'
          } ${
            isMobileFrame ? 'w-[104px] h-[104px]' : 'w-[148px] h-[148px]'
          } ${isEditMode ? 'cursor-pointer' : 'cursor-default'}`}
        >
          {displayedAvatarUrl && !avatarFailed ? (
            <img
              src={displayedAvatarUrl}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div
              className={`w-full h-full flex items-center justify-center font-bold text-3xl ${
                isDark ? 'bg-[#18181B] text-[#FAFAFA]' : 'bg-zinc-100 text-zinc-700'
              }`}
            >
              {profile.displayName.slice(0, 1).toUpperCase() || 'K'}
            </div>
          )}

          {isUploading ? (
            <UploadProgressOverlay
              progress={avatarUploadProgress ?? 0}
              roundedClass="rounded-full"
              compact={isMobileFrame}
            />
          ) : isEditMode ? (
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/45 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-xs font-medium">
              <Camera className="w-5 h-5" />
              <span>Edit photo</span>
            </span>
          ) : null}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Choose avatar image"
        />
      </div>

      <div className={`w-full ${isMobileFrame ? 'mt-0' : 'mt-7'}`}>
        {isEditMode ? (
          <input
            type="text"
            value={profile.displayName}
            onChange={(event) => onUpdateProfile({ displayName: event.target.value })}
            aria-label="Display name"
            placeholder="Your name"
            className={`w-full bg-transparent font-extrabold tracking-[-0.035em] leading-[1.08] rounded-xl -mx-2 px-2 py-1 border border-transparent focus:outline-none transition-colors ${
              isDark
                ? 'text-[#FAFAFA] hover:border-white/15 focus:border-white/25 focus:bg-white/[0.04]'
                : 'text-[#0F0F11] hover:border-zinc-200 focus:border-zinc-300 focus:bg-zinc-50/70'
            } ${isMobileFrame ? 'text-[30px]' : 'text-[38px]'}`}
          />
        ) : (
          <h1
            className={`font-extrabold tracking-[-0.035em] leading-[1.08] text-balance ${
              isDark ? 'text-[#FAFAFA]' : 'text-[#0F0F11]'
            } ${isMobileFrame ? 'text-[30px]' : 'text-[38px]'}`}
          >
            {profile.displayName || 'Untitled'}
          </h1>
        )}

        <div className={isMobileFrame ? 'mt-2' : 'mt-3'}>
          {isEditMode ? (
            <textarea
              value={profile.bio}
              onChange={(event) => onUpdateProfile({ bio: event.target.value })}
              aria-label="Profile bio"
              placeholder="Write a short bio..."
              rows={4}
              className={`w-full bg-transparent text-[15px] leading-[1.6] resize-none rounded-xl -mx-2 px-2 py-1.5 border border-transparent focus:outline-none transition-colors ${
                isDark
                  ? 'text-[#A1A1AA] hover:border-white/15 focus:border-white/25 focus:bg-white/[0.04]'
                  : 'text-[#52525B] hover:border-zinc-200 focus:border-zinc-300 focus:bg-zinc-50/70'
              }`}
            />
          ) : (
            <p
              className={`text-[15px] leading-[1.6] whitespace-pre-line max-w-[300px] ${
                isDark ? 'text-[#A1A1AA]' : 'text-[#52525B]'
              }`}
            >
              {profile.bio}
            </p>
          )}
        </div>
      </div>

      {!isMobileFrame ? (
        <div
          className={`mt-8 flex items-center gap-3 text-[12px] ${
            isDark ? 'text-zinc-500' : 'text-zinc-400'
          }`}
        >
          <span className={`font-medium ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
            kurotiles.app/{profile.handle}
          </span>
          {isEditMode && isDemo ? (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onResetDemo}
                className={`inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  isDark ? 'text-zinc-500 hover:text-zinc-200' : 'text-zinc-400 hover:text-zinc-800'
                }`}
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset demo</span>
              </button>
            </>
          ) : null}
        </div>
      ) : null}
      </div>

      {!isMobileFrame && footerSlot ? (
        <div className="hidden lg:flex w-full pt-2">{footerSlot}</div>
      ) : null}
    </aside>
  );
}
