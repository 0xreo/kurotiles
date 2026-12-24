'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AuthUser,
  Profile,
  ProfileDocument,
  ProfileTheme,
  ShowcaseCategory,
  ShowcaseStatus,
  Tile,
  TileSize,
  TileType,
  ViewportMode,
} from '../types/kurotiles';
import {
  createPreviewUrl,
  DEMO_HANDLE,
  getMyProfile,
  resetDemoProfile,
  revokePreviewUrl,
  saveProfile,
  uploadImage,
} from '../services/profileService';
import { removeTile } from '../lib/layout';
import {
  appendTileToViewport,
  DESKTOP_COLS,
  flattenSections,
  GridSection,
  MOBILE_COLS,
  resizeTileInSections,
} from '../lib/gridEngine';
import { useIsMobileViewport } from '../hooks/useIsMobileViewport';
import { fileToDataUrl } from '../lib/cropImage';
import { runCircularThemeTransition } from '../lib/themeTransition';
import { AvatarEditorModal, AvatarEditorMode } from './AvatarEditorModal';
import { ProfileOwnerMenu } from './ProfileOwnerMenu';
import { ProfileSidebar } from './ProfileSidebar';
import { ProfileVisitorFooter } from './ProfileVisitorFooter';
import { TileGrid } from './TileGrid';
import { DockSaveStatus, FloatingDock } from './FloatingDock';
import { SelectedTileBar } from './SelectedTileBar';
import { TileEditorModal } from './TileEditorModal';
import { ShareModal, ShareModalTab } from './ShareModal';
import { SiteHeader } from './SiteHeader';
import { Toast, ToastState } from './Toast';

interface ProfileViewProps {
  initialDocument: ProfileDocument;
  currentUser: AuthUser | null;
  canEdit: boolean;
  onDocumentChange: (doc: ProfileDocument) => void;
}

interface ModalState {
  open: boolean;
  mode: 'create' | 'edit';
  tileType: TileType;
  tile: Tile | null;
}

function hasPendingBlobUrl(doc: ProfileDocument): boolean {
  if (doc.profile.avatarUrl.startsWith('blob:')) {
    return true;
  }
  return doc.tiles.some(
    (tile) =>
      tile.content.imageUrl?.startsWith('blob:') ||
      tile.content.coverImageUrl?.startsWith('blob:') ||
      tile.content.previewImages?.some((img) => img.startsWith('blob:'))
  );
}

function createTileId(type: TileType): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `tile-${type}-${Date.now()}-${randomPart}`;
}

export function ProfileView({
  initialDocument,
  currentUser,
  canEdit,
  onDocumentChange,
}: ProfileViewProps) {
  const [doc, setDoc] = useState<ProfileDocument>(initialDocument);
  const [editorViewport, setEditorViewport] = useState<ViewportMode>('desktop');
  const { isMobileViewport, viewportReady } = useIsMobileViewport();
  const effectiveViewport: ViewportMode = isMobileViewport ? 'mobile' : editorViewport;
  const [isEditMode, setIsEditMode] = useState(canEdit);
  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareModalTab, setShareModalTab] = useState<ShareModalTab>('share');
  const [saveStatus, setSaveStatus] = useState<DockSaveStatus>('idle');
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [avatarUploadProgress, setAvatarUploadProgress] = useState<number | null>(null);
  const [avatarModal, setAvatarModal] = useState<{
    open: boolean;
    mode: AvatarEditorMode;
    file: File | null;
  }>({
    open: false,
    mode: 'manage',
    file: null,
  });
  const [modal, setModal] = useState<ModalState>({
    open: false,
    mode: 'create',
    tileType: 'link',
    tile: null,
  });

  const toastTimerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const savedClearTimerRef = useRef<number | null>(null);
  const inFlightSaveRef = useRef<boolean>(false);
  const inFlightPromiseRef = useRef<Promise<void> | null>(null);
  const queuedDocRef = useRef<ProfileDocument | null>(null);
  const saveSeqRef = useRef<number>(0);
  const latestDocRef = useRef<ProfileDocument>(initialDocument);
  const activeUploadCountRef = useRef<number>(0);
  const initialBodyStyleRef = useRef<{ bg: string; color: string } | null>(null);

  const isDemo = doc.profile.handle === DEMO_HANDLE;
  const isDark = (doc.theme ?? 'light') === 'dark';

  useEffect(() => {
    if (initialBodyStyleRef.current === null) {
      initialBodyStyleRef.current = {
        bg: document.body.style.backgroundColor,
        color: document.body.style.color,
      };
    }
    document.body.style.backgroundColor = isDark ? '#09090B' : '#FFFFFF';
    document.body.style.color = isDark ? '#FAFAFA' : '#0F0F11';
  }, [isDark]);

  useEffect(() => {
    return () => {
      if (initialBodyStyleRef.current) {
        document.body.style.backgroundColor = initialBodyStyleRef.current.bg;
        document.body.style.color = initialBodyStyleRef.current.color;
      }
    };
  }, []);

  useEffect(() => {
    setDoc(initialDocument);
    latestDocRef.current = initialDocument;
    queuedDocRef.current = null;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    setEditorViewport('desktop');
    setIsEditMode(canEdit);
    setSelectedTileId(null);
    setShareModalOpen(false);
    setShareModalTab('share');
    setAvatarModal({ open: false, mode: 'manage', file: null });
  }, [initialDocument.profile.handle, canEdit]);

  useEffect(() => {
    if (!canEdit || isDemo) {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('share') === 'showcase') {
      setShareModalTab('showcase');
      setShareModalOpen(true);
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [canEdit, isDemo]);

  useEffect(() => {
    if (!canEdit || isDemo || doc.profile.showcaseStatus !== undefined) {
      return;
    }
    let active = true;
    void getMyProfile()
      .then((mine) => {
        if (!active || !mine) {
          return;
        }
        setDoc((prev) => {
          const updatedProfile: Profile = {
            ...prev.profile,
            showcaseStatus: mine.profile.showcaseStatus ?? 'none',
            showcaseCategory: mine.profile.showcaseCategory ?? null,
            showcaseTagline: mine.profile.showcaseTagline ?? null,
          };
          const next = { ...prev, profile: updatedProfile };
          latestDocRef.current = next;
          return next;
        });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [canEdit, isDemo, doc.profile.showcaseStatus]);

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'success') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      if (savedClearTimerRef.current !== null) {
        window.clearTimeout(savedClearTimerRef.current);
      }
    };
  }, []);

  const commitSave = useCallback(
    async (nextDoc: ProfileDocument) => {
      if (!isDemo && hasPendingBlobUrl(nextDoc)) {
        return;
      }
      if (inFlightSaveRef.current) {
        queuedDocRef.current = nextDoc;
        setSaveStatus('saving');
        if (inFlightPromiseRef.current) {
          await inFlightPromiseRef.current;
        }
        return;
      }

      inFlightSaveRef.current = true;
      setSaveStatus('saving');
      if (savedClearTimerRef.current !== null) {
        window.clearTimeout(savedClearTimerRef.current);
      }

      const run = (async () => {
        let targetDoc: ProfileDocument | null = nextDoc;
        while (targetDoc !== null) {
          const seq = ++saveSeqRef.current;
          try {
            await saveProfile(targetDoc);
            if (queuedDocRef.current !== null) {
              targetDoc = queuedDocRef.current;
              queuedDocRef.current = null;
              continue;
            }
            if (seq === saveSeqRef.current) {
              setSaveStatus('saved');
              savedClearTimerRef.current = window.setTimeout(() => {
                setSaveStatus('idle');
              }, 2000);
            }
            targetDoc = null;
          } catch (err) {
            if (queuedDocRef.current !== null) {
              targetDoc = queuedDocRef.current;
              queuedDocRef.current = null;
              continue;
            }
            if (seq === saveSeqRef.current) {
              setSaveStatus('error');
              const message = err instanceof Error ? err.message : 'Unable to save changes.';
              showToast(message, 'error');
            }
            targetDoc = null;
          }
        }
      })();

      inFlightPromiseRef.current = run;
      try {
        await run;
      } finally {
        inFlightSaveRef.current = false;
        inFlightPromiseRef.current = null;
      }
    },
    [isDemo, showToast]
  );

  const flushPendingSave = useCallback(async () => {
    if (isDemo) {
      return;
    }
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
      await commitSave(latestDocRef.current);
      return;
    }
    if (inFlightPromiseRef.current) {
      await inFlightPromiseRef.current;
    }
  }, [commitSave, isDemo]);

  const persistDocument = useCallback(
    (nextDoc: ProfileDocument, immediate: boolean = false) => {
      latestDocRef.current = nextDoc;
      setDoc(nextDoc);
      onDocumentChange(nextDoc);
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (immediate || isDemo) {
        void commitSave(nextDoc);
        return;
      }
      setSaveStatus('saving');
      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null;
        void commitSave(latestDocRef.current);
      }, 600);
    },
    [commitSave, isDemo, onDocumentChange]
  );

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (
        saveTimerRef.current !== null ||
        inFlightSaveRef.current ||
        queuedDocRef.current !== null ||
        activeUploadCountRef.current > 0
      ) {
        event.preventDefault();
        event.returnValue = '';
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'hidden' || saveTimerRef.current === null) {
        return;
      }
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
      const pendingDoc = latestDocRef.current;
      const handle = pendingDoc.profile.handle.trim().toLowerCase();
      if (!handle || handle === DEMO_HANDLE || hasPendingBlobUrl(pendingDoc)) {
        return;
      }
      void fetch(`/api/profiles/${encodeURIComponent(handle)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          displayName: pendingDoc.profile.displayName,
          bio: pendingDoc.profile.bio,
          avatarUrl: pendingDoc.profile.avatarUrl || null,
          theme: pendingDoc.theme === 'dark' ? 'dark' : 'light',
          tiles: pendingDoc.tiles,
        }),
      }).catch(() => undefined);
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const handleToggleTheme = useCallback(
    (triggerEl: HTMLElement) => {
      if (!canEdit) {
        return;
      }
      const nextTheme: ProfileTheme =
        (latestDocRef.current.theme ?? 'light') === 'dark' ? 'light' : 'dark';
      const nextDoc: ProfileDocument = {
        ...latestDocRef.current,
        theme: nextTheme,
      };
      runCircularThemeTransition(triggerEl, () => {
        if (initialBodyStyleRef.current === null) {
          initialBodyStyleRef.current = {
            bg: document.body.style.backgroundColor,
            color: document.body.style.color,
          };
        }
        document.body.style.backgroundColor = nextTheme === 'dark' ? '#09090B' : '#FFFFFF';
        document.body.style.color = nextTheme === 'dark' ? '#FAFAFA' : '#0F0F11';
        persistDocument(nextDoc);
      });
    },
    [canEdit, persistDocument]
  );

  const activeEditMode = canEdit && isEditMode;
  const isOwnerView = canEdit && !isDemo;
  const showVisitorFooter = !canEdit && !isDemo;

  function handleUpdateProfile(patch: Partial<Profile>) {
    if (!canEdit) {
      return;
    }
    const nextDoc: ProfileDocument = {
      ...doc,
      profile: { ...doc.profile, ...patch },
    };
    void persistDocument(nextDoc);
  }

  async function handleSaveCroppedAvatar(croppedFile: File) {
    if (!canEdit || avatarUploadProgress !== null) {
      return;
    }

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    if (isDemo) {
      const dataUrl = await fileToDataUrl(croppedFile);
      const nextDoc: ProfileDocument = {
        ...latestDocRef.current,
        profile: { ...latestDocRef.current.profile, avatarUrl: dataUrl },
      };
      latestDocRef.current = nextDoc;
      setDoc(nextDoc);
      onDocumentChange(nextDoc);
      await commitSave(nextDoc);
      showToast('Avatar updated');
      return;
    }

    const previewUrl = createPreviewUrl(croppedFile);
    setAvatarPreviewUrl(previewUrl);
    setAvatarUploadProgress(0);
    activeUploadCountRef.current += 1;
    try {
      const uploaded = await uploadImage(croppedFile, {
        isDemo: false,
        onProgress: (progress) => setAvatarUploadProgress(progress),
      });
      const nextDoc: ProfileDocument = {
        ...latestDocRef.current,
        profile: { ...latestDocRef.current.profile, avatarUrl: uploaded.url },
      };
      latestDocRef.current = nextDoc;
      setDoc(nextDoc);
      onDocumentChange(nextDoc);
      await commitSave(nextDoc);
      showToast('Avatar updated');
    } finally {
      activeUploadCountRef.current = Math.max(0, activeUploadCountRef.current - 1);
      revokePreviewUrl(previewUrl);
      setAvatarPreviewUrl(null);
      setAvatarUploadProgress(null);
    }
  }

  async function handleRemoveAvatar() {
    if (!canEdit) {
      return;
    }
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const nextDoc: ProfileDocument = {
      ...latestDocRef.current,
      profile: { ...latestDocRef.current.profile, avatarUrl: '' },
    };
    latestDocRef.current = nextDoc;
    setDoc(nextDoc);
    onDocumentChange(nextDoc);
    await commitSave(nextDoc);
    showToast('Photo removed');
  }

  const handleModalUploadImage = useCallback(
    async (file: File, onProgress?: (progress: number) => void) => {
      activeUploadCountRef.current += 1;
      try {
        return await uploadImage(file, { isDemo, onProgress });
      } catch (err) {
        if (err instanceof Error && err.message.includes('30-image limit')) {
          showToast(err.message, 'error');
        }
        throw err;
      } finally {
        activeUploadCountRef.current = Math.max(0, activeUploadCountRef.current - 1);
      }
    },
    [isDemo, showToast]
  );

  function handleSectionsCommit(sections: GridSection[], cols: number) {
    if (!canEdit) {
      return;
    }
    const nextTiles = flattenSections(sections, doc.tiles, effectiveViewport, cols);
    persistDocument({ ...doc, tiles: nextTiles });
  }

  function handleResize(tileId: string, size: TileSize, cols: number) {
    if (!canEdit) {
      return;
    }
    const finalTiles = resizeTileInSections(doc.tiles, tileId, size, effectiveViewport, cols);
    persistDocument({ ...doc, tiles: finalTiles });
  }

  function handleDelete(tileId: string) {
    if (!canEdit) {
      return;
    }
    if (selectedTileId === tileId) {
      setSelectedTileId(null);
    }
    const nextTiles = removeTile(doc.tiles, tileId);
    void persistDocument({ ...doc, tiles: nextTiles });
    showToast('Tile removed');
  }

  function handleInlineTitleChange(tileId: string, title: string) {
    if (!canEdit) {
      return;
    }
    const nextTiles = doc.tiles.map((tile) =>
      tile.id === tileId ? { ...tile, content: { ...tile.content, title } } : tile
    );
    void persistDocument({ ...doc, tiles: nextTiles });
  }

  function handleOpenCreate(type: TileType) {
    if (!canEdit) {
      return;
    }
    setIsEditMode(true);
    setModal({ open: true, mode: 'create', tileType: type, tile: null });
  }

  function handleOpenEdit(tile: Tile) {
    if (!canEdit) {
      return;
    }
    setModal({ open: true, mode: 'edit', tileType: tile.type, tile });
  }

  function handleSaveModal(payload: {
    type: TileType;
    size: TileSize;
    content: Tile['content'];
    existingId?: string;
  }) {
    if (!canEdit) {
      return;
    }

    if (payload.existingId) {
      const targetSize =
        payload.type === 'section'
          ? effectiveViewport === 'desktop'
            ? '4x1'
            : '2x1'
          : payload.size;
      const updatedContent = doc.tiles.map((tile) =>
        tile.id === payload.existingId ? { ...tile, content: payload.content } : tile
      );
      const cols = effectiveViewport === 'mobile' ? MOBILE_COLS : DESKTOP_COLS;
      const packedTiles =
        payload.type === 'section'
          ? updatedContent
          : resizeTileInSections(
              updatedContent,
              payload.existingId,
              targetSize,
              effectiveViewport,
              cols
            );
      void persistDocument({ ...doc, tiles: packedTiles });
      setModal((prev) => ({ ...prev, open: false, tile: null }));
      showToast('Tile updated');
      return;
    }

    const desktopSize: TileSize = payload.type === 'section' ? '4x1' : payload.size;
    const mobileSize: TileSize =
      payload.type === 'section' ? '2x1' : payload.size === '4x1' ? '2x1' : payload.size;

    const created: Tile = {
      id: createTileId(payload.type),
      type: payload.type,
      content: payload.content,
      layouts: {
        desktop: { size: desktopSize, order: doc.tiles.length },
        mobile: { size: mobileSize, order: doc.tiles.length },
      },
    };

    const withDesktop = appendTileToViewport(doc.tiles, created, 'desktop', DESKTOP_COLS);
    const withBoth = appendTileToViewport(withDesktop, created, 'mobile', MOBILE_COLS);
    void persistDocument({ ...doc, tiles: withBoth });
    setModal((prev) => ({ ...prev, open: false, tile: null }));
    showToast('Tile added');
  }

  async function handleResetDemo() {
    if (!isDemo) {
      return;
    }
    const fresh = await resetDemoProfile();
    setDoc(fresh);
    onDocumentChange(fresh);
    showToast('Demo profile restored');
  }

  function handleShowcaseChange(
    patch: {
      showcaseStatus: ShowcaseStatus;
      showcaseCategory: ShowcaseCategory | null;
      showcaseTagline: string | null;
    },
    message: string
  ) {
    const prev = latestDocRef.current;
    const next: ProfileDocument = {
      ...prev,
      profile: {
        ...prev.profile,
        showcaseStatus: patch.showcaseStatus,
        showcaseCategory: patch.showcaseCategory,
        showcaseTagline: patch.showcaseTagline,
      },
    };
    latestDocRef.current = next;
    setDoc(next);
    onDocumentChange(next);
    showToast(message);
  }

  return (
    <div
      className={`min-h-screen overflow-x-clip ${
        isDark
          ? 'bg-[#09090B] text-[#FAFAFA]'
          : !isMobileViewport && effectiveViewport === 'mobile'
            ? 'bg-zinc-50/70'
            : 'bg-white'
      } transition-colors duration-200`}
    >
      <Toast toast={toast} />

      {isDemo ? (
        <SiteHeader
          hideDemo
          currentHandle={doc.profile.handle}
          showDesktopSignOut
          showGithub={false}
          showThemeToggle={false}
          isDark={isDark}
        />
      ) : null}

      <main
        onClick={() => {
          if (selectedTileId !== null) {
            setSelectedTileId(null);
          }
        }}
        className={
          isMobileViewport
            ? `w-full max-w-[440px] mx-auto px-4 ${isDemo ? 'pt-6' : 'pt-10 sm:pt-12'} ${canEdit ? 'pb-32' : 'pb-12'}`
            : effectiveViewport === 'mobile'
              ? `min-h-[calc(100vh-56px)] flex flex-col items-center px-4 ${isDemo ? 'pt-6' : 'pt-10 sm:pt-12'} pb-32`
              : `max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 ${isDemo ? 'pt-8 lg:pt-10' : 'pt-10 sm:pt-12 lg:pt-16'} ${canEdit ? 'pb-32' : 'pb-16'}`
        }
      >
        <div
          className={
            isMobileViewport
              ? 'w-full flex flex-col items-start'
              : effectiveViewport === 'mobile'
                ? isDark
                  ? 'w-full max-w-[390px] rounded-[40px] bg-[#09090B] border border-white/[0.10] shadow-[0_24px_64px_rgba(0,0,0,0.6)] px-5 pt-8 pb-10'
                  : 'w-full max-w-[390px] rounded-[40px] bg-white border border-black/8 shadow-[0_24px_64px_rgba(0,0,0,0.08)] px-5 pt-8 pb-10'
                : 'flex flex-col lg:flex-row gap-10 lg:gap-16 items-start'
          }
          data-testid={!isMobileViewport && effectiveViewport === 'mobile' ? 'mobile-frame' : undefined}
        >
          <ProfileSidebar
            profile={doc.profile}
            viewport={effectiveViewport}
            isEditMode={activeEditMode}
            isDemo={isDemo}
            isDark={isDark}
            avatarPreviewUrl={avatarPreviewUrl}
            avatarUploadProgress={avatarUploadProgress}
            footerSlot={showVisitorFooter ? <ProfileVisitorFooter isDark={isDark} /> : undefined}
            onUpdateProfile={handleUpdateProfile}
            onOpenAvatarManager={() =>
              setAvatarModal({ open: true, mode: 'manage', file: null })
            }
            onAvatarFileSelected={(file) =>
              setAvatarModal({ open: true, mode: 'crop', file })
            }
            onResetDemo={() => void handleResetDemo()}
          />

          <section
            className={effectiveViewport === 'mobile' ? 'w-full' : 'w-full flex-1 min-w-0'}
            aria-label="Profile tiles grid"
          >
            <TileGrid
              tiles={doc.tiles}
              viewport={effectiveViewport}
              viewportReady={viewportReady}
              isMobileViewport={isMobileViewport}
              isEditMode={activeEditMode}
              isDark={isDark}
              selectedTileId={selectedTileId}
              onSelectTile={setSelectedTileId}
              onSectionsCommit={handleSectionsCommit}
              onResize={handleResize}
              onEdit={handleOpenEdit}
              onDelete={handleDelete}
              onInlineTitleChange={handleInlineTitleChange}
              onQuickAddLink={() => handleOpenCreate('link')}
            />
          </section>
        </div>

        {showVisitorFooter ? (
          <div
            className={`mt-12 mb-10 flex justify-center border-t pt-8 lg:hidden ${
              isDark ? 'border-white/10' : 'border-zinc-100'
            }`}
          >
            <ProfileVisitorFooter isDark={isDark} />
          </div>
        ) : null}
      </main>

      {canEdit ? (
        <>
          {activeEditMode && isMobileViewport && selectedTileId ? (() => {
            const selectedTile = doc.tiles.find((item) => item.id === selectedTileId);
            return selectedTile ? (
              <SelectedTileBar
                tile={selectedTile}
                cols={2}
                isDark={isDark}
                onResize={handleResize}
                onEdit={handleOpenEdit}
                onDelete={handleDelete}
                onClose={() => setSelectedTileId(null)}
              />
            ) : null;
          })() : null}

          <FloatingDock
            viewport={effectiveViewport}
            showViewportToggle={!isMobileViewport}
            isEditMode={activeEditMode}
            isDark={isDark}
            copiedShare={false}
            saveStatus={saveStatus}
            leadingSlot={isOwnerView ? <ProfileOwnerMenu isDark={isDark} /> : undefined}
            onShare={() => {
              setShareModalTab('share');
              setShareModalOpen(true);
            }}
            onAddTile={handleOpenCreate}
            onChangeViewport={setEditorViewport}
            onToggleEditMode={() => {
              setIsEditMode((prev) => {
                if (prev) {
                  setSelectedTileId(null);
                }
                return !prev;
              });
            }}
            onToggleTheme={handleToggleTheme}
          />

          <ShareModal
            open={shareModalOpen}
            doc={doc}
            isDemo={isDemo}
            isDark={isDark}
            initialTab={shareModalTab}
            onClose={() => setShareModalOpen(false)}
            onBeforeDownload={flushPendingSave}
            onShowcaseChange={handleShowcaseChange}
          />

          <AvatarEditorModal
            open={avatarModal.open}
            initialMode={avatarModal.mode}
            initialFile={avatarModal.file}
            currentAvatarUrl={doc.profile.avatarUrl}
            displayName={doc.profile.displayName}
            isDark={isDark}
            onClose={() => setAvatarModal({ open: false, mode: 'manage', file: null })}
            onSaveCroppedFile={handleSaveCroppedAvatar}
            onRemove={handleRemoveAvatar}
          />

          <TileEditorModal
            open={modal.open}
            mode={modal.mode}
            tileType={modal.tileType}
            initialTile={modal.tile}
            onClose={() => setModal((prev) => ({ ...prev, open: false, tile: null }))}
            onSave={handleSaveModal}
            onUploadImage={handleModalUploadImage}
            canScrapeMetadata={!isDemo && Boolean(currentUser)}
            isDemo={isDemo}
            isDark={isDark}
            viewport={effectiveViewport}
          />
        </>
      ) : null}
    </div>
  );
}
