'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Monitor, Smartphone } from 'lucide-react';
import { useIsMobileViewport } from '@/hooks/useIsMobileViewport';
import { TemplateShowcase } from '@/lib/templates';
import { DEMO_HANDLE } from '@/services/profileService';
import { Profile, ViewportMode } from '@/types/kurotiles';
import { useAppSession } from './AppSessionProvider';
import { KurotilesLogo } from './KurotilesLogo';
import { ProfileSidebar } from './ProfileSidebar';
import { TileGrid } from './TileGrid';

interface ExplorePreviewClientProps {
  showcase: TemplateShowcase;
}

export function ExplorePreviewClient({ showcase }: ExplorePreviewClientProps) {
  const router = useRouter();
  const { currentUser } = useAppSession();
  const [previewViewport, setPreviewViewport] = useState<ViewportMode>('desktop');
  const { isMobileViewport, viewportReady } = useIsMobileViewport();
  const effectiveViewport: ViewportMode = isMobileViewport ? 'mobile' : previewViewport;

  const previewProfile: Profile = {
    handle: showcase.sampleHandle,
    displayName: showcase.sampleName,
    bio: showcase.sampleBio,
    avatarUrl: showcase.sampleAvatar,
    updatedAt: '',
  };

  function handleUseTemplate() {
    const onboardingTarget = `/onboarding?template=${encodeURIComponent(showcase.slug)}`;
    window.dispatchEvent(new Event('kurotiles:nav-start'));
    if (currentUser) {
      router.push(onboardingTarget);
      return;
    }
    router.push(`/login?next=${encodeURIComponent(onboardingTarget)}`);
  }

  return (
    <div
      className={`min-h-screen overflow-x-hidden ${
        !isMobileViewport && effectiveViewport === 'mobile' ? 'bg-zinc-50/70' : 'bg-white'
      } transition-colors duration-200`}
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 pt-5 flex items-center justify-between gap-4">
        <Link
          href="/"
          aria-label="Kurotiles home"
          className="inline-flex items-center gap-2 text-[14px] font-bold tracking-[-0.02em] text-zinc-900 hover:opacity-80 transition-opacity whitespace-nowrap shrink-0"
        >
          <KurotilesLogo size="sm" />
          <span>Kurotiles</span>
        </Link>

        <div className="flex items-center gap-4 text-[13px] font-medium text-zinc-500">
          <Link
            href="/templates"
            className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
          >
            Templates
          </Link>
          <Link
            href="/showcase"
            className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
          >
            Showcase
          </Link>
          <Link
            href={`/${DEMO_HANDLE}`}
            className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
          >
            Demo
          </Link>
          {currentUser?.handle ? (
            <Link
              href={`/${currentUser.handle}`}
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              My Page
            </Link>
          ) : currentUser ? (
            <Link
              href="/onboarding"
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              Claim Link
            </Link>
          ) : (
            <Link
              href="/login"
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              Log in
            </Link>
          )}
        </div>
      </div>

      <main
        className={
          isMobileViewport
            ? 'w-full max-w-[440px] mx-auto px-4 pt-6 pb-32'
            : effectiveViewport === 'mobile'
              ? 'min-h-[calc(100vh-56px)] flex flex-col items-center px-4 pt-6 pb-32'
              : 'max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 pt-8 lg:pt-10 pb-32'
        }
      >
        <div
          className={
            isMobileViewport
              ? 'w-full flex flex-col items-start'
              : effectiveViewport === 'mobile'
                ? 'w-full max-w-[390px] rounded-[40px] bg-white border border-black/8 shadow-[0_24px_64px_rgba(0,0,0,0.08)] px-5 pt-8 pb-10'
                : 'flex flex-col lg:flex-row gap-10 lg:gap-16 items-start'
          }
          data-testid={!isMobileViewport && effectiveViewport === 'mobile' ? 'mobile-frame' : undefined}
        >
          <ProfileSidebar
            profile={previewProfile}
            viewport={effectiveViewport}
            isEditMode={false}
            isDemo={false}
            onUpdateProfile={() => undefined}
            onUploadAvatar={async () => undefined}
            onResetDemo={() => undefined}
          />

          <section
            className={effectiveViewport === 'mobile' ? 'w-full' : 'w-full flex-1 min-w-0'}
            aria-label="Template preview grid"
          >
            <TileGrid
              tiles={showcase.tiles}
              viewport={effectiveViewport}
              viewportReady={viewportReady}
              isMobileViewport={isMobileViewport}
              isEditMode={false}
              onSectionsCommit={() => undefined}
              onResize={() => undefined}
              onEdit={() => undefined}
              onDelete={() => undefined}
              onInlineTitleChange={() => undefined}
              onQuickAddLink={() => undefined}
            />
          </section>
        </div>
      </main>

      <nav
        aria-label="Template preview dock"
        className="fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-16px)]"
      >
        <div className="kuro-dock rounded-2xl px-2 py-1.5 flex items-center gap-1.5 sm:gap-2 overflow-x-auto">
          <Link
            href="/templates"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12.5px] sm:text-[13px] font-semibold text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 whitespace-nowrap shrink-0 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Templates</span>
          </Link>

          {!isMobileViewport ? (
            <>
              <span className="w-px h-6 bg-black/10 shrink-0" aria-hidden="true" />
              <div
                className="flex items-center gap-0.5 p-0.5 rounded-xl bg-zinc-100/90 shrink-0"
                role="group"
                aria-label="Viewport preview"
              >
                <button
                  type="button"
                  onClick={() => setPreviewViewport('desktop')}
                  title="Desktop layout"
                  aria-label="Desktop view"
                  aria-pressed={effectiveViewport === 'desktop'}
                  className={`w-8 h-8 rounded-[10px] inline-flex items-center justify-center transition-colors cursor-pointer ${
                    effectiveViewport === 'desktop'
                      ? 'bg-zinc-900 text-white shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  <Monitor className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewViewport('mobile')}
                  title="Mobile layout"
                  aria-label="Mobile view"
                  aria-pressed={effectiveViewport === 'mobile'}
                  className={`w-8 h-8 rounded-[10px] inline-flex items-center justify-center transition-colors cursor-pointer ${
                    effectiveViewport === 'mobile'
                      ? 'bg-zinc-900 text-white shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : null}

          <span className="w-px h-6 bg-black/10 shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={handleUseTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-[#6C7CFF] hover:bg-[#5B6CF0] text-white text-[12.5px] sm:text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <span>Use this template</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </nav>
    </div>
  );
}
