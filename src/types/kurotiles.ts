export type TileType = 'link' | 'photo' | 'map' | 'text' | 'section';

export type TileSize = '1x1' | '2x1' | '1x2' | '2x2' | '4x1';

export type ViewportMode = 'desktop' | 'mobile';

export type ProfileTheme = 'light' | 'dark';

export type ShowcaseStatus = 'none' | 'pending' | 'approved' | 'rejected';

export type ShowcaseCategory =
  | 'Tech & Dev'
  | 'Art & Design'
  | 'Founders'
  | 'Creators'
  | 'Writing';

export type PlatformId =
  | 'x'
  | 'instagram'
  | 'github'
  | 'linkedin'
  | 'youtube'
  | 'spotify'
  | 'dribbble'
  | 'tiktok'
  | 'substack'
  | 'discord'
  | 'website';

export type NoteTone = 'white' | 'blue' | 'pink' | 'mint' | 'cream' | 'black';

export type TextVariant = 'note' | 'quote';

export type QuoteTone = 'white' | 'cream' | 'dark';

export interface TileLayoutState {
  size: TileSize;
  order?: number;
  x?: number;
  y?: number;
}

export interface TileLayouts {
  desktop: TileLayoutState;
  mobile: TileLayoutState;
}

export interface TileContent {
  title: string;
  subtitle?: string;
  url?: string;
  platform?: PlatformId;
  actionLabel?: string;
  handle?: string;
  backgroundTint?: string;
  imageUrl?: string;
  coverImageUrl?: string;
  previewImage?: string;
  favicon?: string;
  previewImages?: string[];
  caption?: string;
  locationLabel?: string;
  latitude?: number;
  longitude?: number;
  zoom?: number;
  noteTone?: NoteTone;
  variant?: TextVariant;
  author?: string;
  tone?: QuoteTone;
}

export interface Tile {
  id: string;
  type: TileType;
  content: TileContent;
  layouts: TileLayouts;
}

export interface Profile {
  handle: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  updatedAt: string;
  ownerId?: string;
  showcaseStatus?: ShowcaseStatus;
  showcaseCategory?: ShowcaseCategory | null;
  showcaseTagline?: string | null;
}

export interface ProfileDocument {
  profile: Profile;
  tiles: Tile[];
  theme?: ProfileTheme;
}

export type AuthProvider = 'google' | 'github';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  image?: string | null;
  handle?: string;
}

export interface PlatformMeta {
  id: PlatformId;
  label: string;
  defaultTint: string;
  iconBg: string;
  iconColor: string;
  buttonBg: string;
  buttonText: string;
  actionLabel: string;
  hostLabel: string;
}

export interface CityPreset {
  label: string;
  latitude: number;
  longitude: number;
  zoom: number;
}
