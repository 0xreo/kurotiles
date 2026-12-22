'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AuthUser,
  Profile,
  ProfileDocument,
  Tile,
  TileSize,
  TileType,
  ViewportMode,
} from '../types/kurotiles';
import {
  createPreviewUrl,
  DEMO_HANDLE,
  resetDemoProfile,
  revokePreviewUrl,
  saveProfile,
  uploadImage,
} from '../services/profileService';
import {
  appendTile,
  removeTile,
} from '../lib/layout';
import { clampX, getTileDimensions, GridRect, moveTile, normalizeLayout } from '../lib/gridEngine';
import { useIsMobileViewport } from '../hooks/useIsMobileViewport';
import { ProfileSidebar } from './ProfileSidebar';
import { TileGrid } from './TileGrid';
import { DockSaveStatus, FloatingDock } from './FloatingDock';
import { TileEditorModal } from './TileEditorModal';
import { KurotilesLogo } from './KurotilesLogo';
import { Toast, ToastState } from './Toast';

interface ProfileViewProps {
  initialDocument: ProfileDocument;
  currentUser: AuthUser | null;
  canEdit: boolean;
  onDocumentChange: (doc: ProfileDocument) => void;
  onGoHome: () => void;
  onOpenDemo: () => void;
  onOpenLogin: () => void;
  onOpenClaim: () => void;
  onOpenMyPage: (handle: string) => void;
  onSignOut: () => Promise<void>;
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
  onGoHome,
  onOpenDemo,
  onOpenLogin,
  onOpenClaim,
  onOpenMyPage,
  onSignOut,
}: ProfileViewProps) {
  const [doc, setDoc] = useState<ProfileDocument>(initialDocument);
  const [editorViewport, setEditorViewport] = useState<ViewportMode>('desktop');
  const { isMobileViewport, viewportReady } = useIsMobileViewport();
  const effectiveViewport: ViewportMode = isMobileViewport ? 'mobile' : editorViewport;
  const [isEditMode, setIsEditMode] = useState(canEdit);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);
  const [saveStatus, setSaveStatus] = useState<DockSaveStatus>('idle');
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [avatarUploadProgress, setAvatarUploadProgress] = useState<number | null>(null);
  const [modal, setModal] = useState<ModalState>({
    open: false,
    mode: 'create',
    tileType: 'link',
    tile: null,
  });

  const toastTimerRef = useRef<number | null>(null);
  const shareTimerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const savedClearTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setDoc(initialDocument);
    setEditorViewport('desktop');
    setIsEditMode(canEdit);
  }, [initialDocument.profile.handle, canEdit]);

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
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      if (savedClearTimerRef.current !== null) {
        window.clearTimeout(savedClearTimerRef.current);
      }
    };
  }, []);

  const isDemo = doc.profile.handle === DEMO_HANDLE;

  const commitSave = useCallback(
    async (nextDoc: ProfileDocument) => {
      if (!isDemo && hasPendingBlobUrl(nextDoc)) {
        return;
      }
      setSaveStatus('saving');
      if (savedClearTimerRef.current !== null) {
        window.clearTimeout(savedClearTimerRef.current);
      }
      try {
        await saveProfile(nextDoc);
        setSaveStatus('saved');
        savedClearTimerRef.current = window.setTimeout(() => {
          setSaveStatus('idle');
        }, 2000);
      } catch (err) {
        setSaveStatus('error');
        const message = err instanceof Error ? err.message : 'Unable to save changes.';
        showToast(message, 'error');
      }
    },
    [isDemo, showToast]
  );

  const persistDocument = useCallback(
    (nextDoc: ProfileDocument, immediate: boolean = false) => {
      setDoc(nextDoc);
      onDocumentChange(nextDoc);
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      if (immediate || isDemo) {
        void commitSave(nextDoc);
        return;
      }
      setSaveStatus('saving');
      saveTimerRef.current = window.setTimeout(() => {
        void commitSave(nextDoc);
      }, 600);
    },
    [commitSave, isDemo, onDocumentChange]
  );

  const activeEditMode = canEdit && isEditMode;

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

  async function handleUploadAvatar(file: File) {
    if (!canEdit || avatarUploadProgress !== null) {
      return;
    }
    const previewUrl = createPreviewUrl(file);
    setAvatarPreviewUrl(previewUrl);
    setAvatarUploadProgress(0);
    try {
      const uploaded = await uploadImage(file, {
        isDemo,
        onProgress: (progress) => setAvatarUploadProgress(progress),
      });
      const nextDoc: ProfileDocument = {
        ...doc,
        profile: { ...doc.profile, avatarUrl: uploaded.url },
      };
      persistDocument(nextDoc, true);
      showToast('Avatar updated');
    } catch {
      showToast('Could not update avatar', 'error');
    } finally {
      revokePreviewUrl(previewUrl);
      setAvatarPreviewUrl(null);
      setAvatarUploadProgress(null);
    }
  }

  function applyGridLayoutToTiles(
    sourceTiles: Tile[],
    layoutMap: Record<string, GridRect>,
    targetViewport: ViewportMode
  ): Tile[] {
    const orderedIds = Object.values(layoutMap)
      .sort((a, b) => a.y - b.y || a.x - b.x)
      .map((item) => item.id);
    const orderLookup = new Map<string, number>();
    orderedIds.forEach((id, index) => orderLookup.set(id, index));

    return sourceTiles.map((tile) => {
      const rect = layoutMap[tile.id];
      if (!rect) {
        return tile;
      }
      return {
        ...tile,
        layouts: {
          ...tile.layouts,
          [targetViewport]: {
            ...tile.layouts[targetViewport],
            x: rect.x,
            y: rect.y,
            order: orderLookup.get(tile.id) ?? tile.layouts[targetViewport].order,
          },
        },
      };
    });
  }

  function handleLayoutCommit(layoutMap: Record<string, GridRect>) {
    if (!canEdit) {
      return;
    }
    const nextTiles = applyGridLayoutToTiles(doc.tiles, layoutMap, effectiveViewport);
    persistDocument({ ...doc, tiles: nextTiles });
  }

  function handleResize(tileId: string, size: TileSize, cols: number) {
    if (!canEdit) {
      return;
    }
    const currentLayout = normalizeLayout(doc.tiles, effectiveViewport, cols);
    const targetRect = currentLayout[tileId];
    const resizedTiles = doc.tiles.map((tile) => {
      if (tile.id !== tileId || tile.type === 'section') {
        return tile;
      }
      const nextTile: Tile = {
        ...tile,
        layouts: {
          ...tile.layouts,
          [effectiveViewport]: {
            ...tile.layouts[effectiveViewport],
            size,
          },
        },
      };
      const { w } = getTileDimensions(nextTile, effectiveViewport, cols);
      const clampedX = clampX(targetRect?.x ?? tile.layouts[effectiveViewport].x ?? 0, w, cols);
      return {
        ...nextTile,
        layouts: {
          ...nextTile.layouts,
          [effectiveViewport]: {
            ...nextTile.layouts[effectiveViewport],
            x: clampedX,
          },
        },
      };
    });
    const movedLayout = targetRect
      ? moveTile(
          resizedTiles,
          tileId,
          targetRect.x,
          targetRect.y,
          effectiveViewport,
          cols
        )
      : normalizeLayout(resizedTiles, effectiveViewport, cols);
    const finalTiles = applyGridLayoutToTiles(resizedTiles, movedLayout, effectiveViewport);
    persistDocument({ ...doc, tiles: finalTiles });
  }

  function handleDelete(tileId: string) {
    if (!canEdit) {
      return;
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
      const nextTiles = doc.tiles.map((tile) => {
        if (tile.id !== payload.existingId) {
          return tile;
        }
        return {
          ...tile,
          content: payload.content,
          layouts: {
            ...tile.layouts,
            [effectiveViewport]: {
              ...tile.layouts[effectiveViewport],
              size:
                payload.type === 'section'
                  ? effectiveViewport === 'desktop'
                    ? '4x1'
                    : '2x1'
                  : payload.size,
            },
          },
        };
      });
      void persistDocument({ ...doc, tiles: nextTiles });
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

    const nextTiles = appendTile(doc.tiles, created);
    void persistDocument({ ...doc, tiles: nextTiles });
    setModal((prev) => ({ ...prev, open: false, tile: null }));
    showToast('Tile added');
  }

  async function handleShare() {
    const shareUrl = `${window.location.origin}/${doc.profile.handle}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.setAttribute('readonly', 'true');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopiedShare(true);
    showToast('Profile link copied');
    if (shareTimerRef.current !== null) {
      window.clearTimeout(shareTimerRef.current);
    }
    shareTimerRef.current = window.setTimeout(() => {
      setCopiedShare(false);
    }, 1800);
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

  return (
    <div
      className={`min-h-screen overflow-x-hidden ${
        !isMobileViewport && effectiveViewport === 'mobile' ? 'bg-zinc-50/70' : 'bg-white'
      } transition-colors duration-200`}
    >
      <Toast toast={toast} />

      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 pt-5 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onGoHome}
          aria-label="Kurotiles home"
          className="inline-flex items-center gap-2 text-[14px] font-bold tracking-[-0.02em] text-zinc-900 hover:opacity-80 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
        >
          <KurotilesLogo size="sm" />
          <span>Kurotiles</span>
        </button>

        <div className="flex items-center gap-4 text-[13px] font-medium text-zinc-500">
          {!isDemo ? (
            <button
              type="button"
              onClick={onOpenDemo}
              className="hover:text-zinc-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Demo
            </button>
          ) : null}

          {currentUser?.handle && doc.profile.handle !== currentUser.handle ? (
            <button
              type="button"
              onClick={() => onOpenMyPage(currentUser.handle as string)}
              className="hover:text-zinc-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              My Page
            </button>
          ) : null}

          {currentUser && !currentUser.handle ? (
            <button
              type="button"
              onClick={onOpenClaim}
              className="hover:text-zinc-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Claim Link
            </button>
          ) : null}

          {currentUser ? (
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="hover:text-zinc-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Log out
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="hover:text-zinc-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Log in
            </button>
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
            profile={doc.profile}
            viewport={effectiveViewport}
            isEditMode={activeEditMode}
            isDemo={isDemo}
            avatarPreviewUrl={avatarPreviewUrl}
            avatarUploadProgress={avatarUploadProgress}
            onUpdateProfile={handleUpdateProfile}
            onUploadAvatar={handleUploadAvatar}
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
              isEditMode={activeEditMode}
              onLayoutCommit={handleLayoutCommit}
              onResize={handleResize}
              onEdit={handleOpenEdit}
              onDelete={handleDelete}
              onInlineTitleChange={handleInlineTitleChange}
              onQuickAddLink={() => handleOpenCreate('link')}
            />
          </section>
        </div>
      </main>

      {canEdit ? (
        <>
          <FloatingDock
            viewport={effectiveViewport}
            showViewportToggle={!isMobileViewport}
            isEditMode={activeEditMode}
            copiedShare={copiedShare}
            saveStatus={saveStatus}
            onShare={() => void handleShare()}
            onAddTile={handleOpenCreate}
            onChangeViewport={setEditorViewport}
            onToggleEditMode={() => setIsEditMode((prev) => !prev)}
          />

          <TileEditorModal
            open={modal.open}
            mode={modal.mode}
            tileType={modal.tileType}
            initialTile={modal.tile}
            onClose={() => setModal((prev) => ({ ...prev, open: false, tile: null }))}
            onSave={handleSaveModal}
            onUploadImage={(file, onProgress) => uploadImage(file, { isDemo, onProgress })}
            canScrapeMetadata={!isDemo && Boolean(currentUser)}
            viewport={effectiveViewport}
          />
        </>
      ) : null}
    </div>
  );
}
