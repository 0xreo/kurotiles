'use client';

import { ReactNode } from 'react';
import {
  Link2,
  Image as ImageIcon,
  Type,
  MapPin,
  Heading,
  Monitor,
  Smartphone,
  Eye,
  Pencil,
  Check,
  Share2,
} from 'lucide-react';
import { TileType, ViewportMode } from '../types/kurotiles';

export type DockSaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface FloatingDockProps {
  viewport: ViewportMode;
  showViewportToggle?: boolean;
  isEditMode: boolean;
  copiedShare: boolean;
  saveStatus?: DockSaveStatus;
  leadingSlot?: ReactNode;
  onShare: () => void;
  onAddTile: (type: TileType) => void;
  onChangeViewport: (mode: ViewportMode) => void;
  onToggleEditMode: () => void;
}

const ADD_ACTIONS: Array<{ type: TileType; label: string; icon: React.ReactNode }> = [
  { type: 'link', label: 'Add link', icon: <Link2 className="w-[17px] h-[17px]" /> },
  { type: 'photo', label: 'Add image', icon: <ImageIcon className="w-[17px] h-[17px]" /> },
  { type: 'text', label: 'Add note', icon: <Type className="w-[17px] h-[17px]" /> },
  { type: 'map', label: 'Add map', icon: <MapPin className="w-[17px] h-[17px]" /> },
  { type: 'section', label: 'Add section', icon: <Heading className="w-[17px] h-[17px]" /> },
];

export function FloatingDock({
  viewport,
  showViewportToggle = true,
  isEditMode,
  copiedShare,
  saveStatus = 'idle',
  leadingSlot,
  onShare,
  onAddTile,
  onChangeViewport,
  onToggleEditMode,
}: FloatingDockProps) {
  return (
    <nav
      aria-label="Kurotiles workspace toolbar"
      className="fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-16px)]"
    >
      <div className="kuro-dock rounded-2xl px-1.5 sm:px-2 py-1.5 flex items-center gap-1 sm:gap-1.5">
        {leadingSlot ? (
          <div className="flex items-center gap-1 shrink-0">
            {leadingSlot}
            <span className="h-5 w-px bg-zinc-200/80 mx-0.5 shrink-0" aria-hidden="true" />
          </div>
        ) : null}

        <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto min-w-0">
          <button
            type="button"
            onClick={onShare}
            aria-label={copiedShare ? 'Copied' : 'Share'}
            title={copiedShare ? 'Copied' : 'Share'}
            className={`inline-flex items-center justify-center gap-1.5 w-9 h-9 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              copiedShare
                ? 'bg-emerald-600 text-white'
                : 'bg-emerald-500 text-white hover:bg-emerald-600'
            }`}
          >
            {copiedShare ? <Check className="w-4 h-4 sm:w-3.5 sm:h-3.5" /> : <Share2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />}
            <span className="hidden sm:inline">{copiedShare ? 'Copied' : 'Share'}</span>
          </button>

          <span className="w-px h-6 bg-black/10 mx-0.5 shrink-0" aria-hidden="true" />

          <div className="flex items-center gap-0.5 shrink-0">
            {ADD_ACTIONS.map((action) => (
              <button
                key={action.type}
                type="button"
                onClick={() => onAddTile(action.type)}
                title={action.label}
                aria-label={action.label}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl inline-flex items-center justify-center text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 transition-colors cursor-pointer"
              >
                {action.icon}
              </button>
            ))}
          </div>

          <span className="w-px h-6 bg-black/10 mx-0.5 shrink-0" aria-hidden="true" />

          {showViewportToggle ? (
            <div
              className="flex items-center gap-0.5 p-0.5 rounded-xl bg-zinc-100/90 shrink-0"
              role="group"
              aria-label="Viewport preview"
            >
              <button
                type="button"
                onClick={() => onChangeViewport('desktop')}
                title="Desktop layout"
                aria-label="Desktop view"
                aria-pressed={viewport === 'desktop'}
                className={`w-8 h-8 rounded-[10px] inline-flex items-center justify-center transition-colors cursor-pointer ${
                  viewport === 'desktop'
                    ? 'bg-zinc-900 text-white shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                <Monitor className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onChangeViewport('mobile')}
                title="Mobile layout"
                aria-label="Mobile view"
                aria-pressed={viewport === 'mobile'}
                className={`w-8 h-8 rounded-[10px] inline-flex items-center justify-center transition-colors cursor-pointer ${
                  viewport === 'mobile'
                    ? 'bg-zinc-900 text-white shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                <Smartphone className="w-4 h-4" />
              </button>
            </div>
          ) : null}

          <button
            type="button"
            onClick={onToggleEditMode}
            aria-label={isEditMode ? 'Switch to preview mode' : 'Switch to edit mode'}
            aria-pressed={!isEditMode}
            title={isEditMode ? 'Preview' : 'Edit'}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-[12.5px] sm:text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isEditMode
                ? 'bg-zinc-100 text-zinc-800 hover:bg-zinc-200'
                : 'bg-zinc-900 text-white hover:bg-zinc-800'
            }`}
          >
            {isEditMode ? (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Preview</span>
              </>
            ) : (
              <>
                <Pencil className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Edit</span>
              </>
            )}
          </button>
          {saveStatus !== 'idle' ? (
            <span
              className={`px-2 text-[11.5px] font-medium whitespace-nowrap shrink-0 ${
                saveStatus === 'error'
                  ? 'text-rose-600'
                  : saveStatus === 'saving'
                    ? 'text-zinc-400'
                    : 'text-emerald-600'
              }`}
            >
              {saveStatus === 'saving'
                ? 'Saving…'
                : saveStatus === 'saved'
                  ? 'Saved'
                  : 'Save failed'}
            </span>
          ) : null}
        </div>
      </div>
    </nav>
  );
}
