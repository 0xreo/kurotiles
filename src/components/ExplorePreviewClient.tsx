'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Monitor, Smartphone } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useIsMobileViewport } from '@/hooks/useIsMobileViewport';
import { TemplateShowcase } from '@/lib/templates';
import { Profile, ViewportMode } from '@/types/kurotiles';
import { useAppSession } from './AppSessionProvider';
import { ProfileSidebar } from './ProfileSidebar';
import { SiteHeader } from './SiteHeader';
import { TileGrid } from './TileGrid';

interface ExplorePreviewClientProps {
  showcase: TemplateShowcase;
}

export function ExplorePreviewClient({ showcase }: ExplorePreviewClientProps) {
  const router = useRouter();
  const { currentUser } = useAppSession();
  const [previewViewport, setPreviewViewport] = useState<ViewportMode>('desktop');
  const { isMobileViewport, viewportReady } = useIsMobileViewport();
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const isSiteDark = mounted && resolvedTheme === 'dark';
  const effectiveViewport: ViewportMode = isMobileViewport ? 'mobile' : previewViewport;

  useEffect(() => {
    setMounted(true);
  }, []);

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
        !isMobileViewport && effectiveViewport === 'mobile'
          ? 'bg-zinc-50/70 dark:bg-[#0D0D10]'
          : 'bg-white dark:bg-[#09090B]'
      } transition-colors duration-200`}
    >
      <SiteHeader />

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
                ? 'w-full max-w-[390px] rounded-[40px] bg-white dark:bg-[#09090B] border border-black/8 dark:border-white/[0.10] shadow-[0_24px_64px_rgba(0,0,0,0.08)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.6)] px-5 pt-8 pb-10'
                : 'flex flex-col lg:flex-row gap-10 lg:gap-16 items-start'
          }
          data-testid={!isMobileViewport && effectiveViewport === 'mobile' ? 'mobile-frame' : undefined}
        >
          <ProfileSidebar
            profile={previewProfile}
            viewport={effectiveViewport}
            isEditMode={false}
            isDemo={false}
            isDark={isSiteDark}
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
              isDark={isSiteDark}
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
        <div className="bg-white/88 dark:bg-[#141417]/90 backdrop-blur-xl border border-black/8 dark:border-white/10 shadow-[0_12px_38px_rgba(0,0,0,0.12),0_2px_8px_rgba(0,0,0,0.05)] dark:shadow-[0_12px_38px_rgba(0,0,0,0.55),0_2px_8px_rgba(0,0,0,0.3)] rounded-2xl px-2 py-1.5 flex items-center gap-1.5 sm:gap-2 overflow-x-auto">
          <Link
            href="/templates"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12.5px] sm:text-[13px] font-semibold text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white whitespace-nowrap shrink-0 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Templates</span>
          </Link>

          {!isMobileViewport ? (
            <>
              <span className="w-px h-6 bg-black/10 dark:bg-white/10 shrink-0" aria-hidden="true" />
              <div
                className="flex items-center gap-0.5 p-0.5 rounded-xl bg-zinc-100/90 dark:bg-white/[0.08] shrink-0"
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
                      ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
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
                      ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : null}

          <span className="w-px h-6 bg-black/10 dark:bg-white/10 shrink-0" aria-hidden="true" />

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
