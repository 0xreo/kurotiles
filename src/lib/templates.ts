import {
  NoteTone,
  PlatformId,
  QuoteTone,
  Tile,
  TileSize,
} from '../types/kurotiles';
import { inspectLinkUrl, PLATFORM_REGISTRY } from './platforms';
import { sanitizeUrl } from './validation';

export type ProfessionOptionId =
  | 'developer'
  | 'designer'
  | 'founder'
  | 'visual-artist'
  | 'creator'
  | 'writer'
  | 'other';

export type TemplateCategory =
  | 'Featured'
  | 'Tech & Dev'
  | 'Art & Design'
  | 'Founders'
  | 'Creators'
  | 'Writing';

export interface ProfessionOption {
  id: ProfessionOptionId;
  label: string;
  subtitle: string;
}

export const PROFESSION_OPTIONS: ProfessionOption[] = [
  { id: 'developer', label: 'Full-Stack Engineer', subtitle: 'Code, OSS & tooling' },
  { id: 'designer', label: 'Product & Brand Designer', subtitle: 'Systems, shots & craft' },
  { id: 'founder', label: 'Indie Founder & Maker', subtitle: 'Products, metrics & notes' },
  { id: 'visual-artist', label: '3D & Visual Director', subtitle: 'Art, light & motion' },
  { id: 'creator', label: 'Video Creator & Host', subtitle: 'Videos, audio & community' },
  { id: 'writer', label: 'Essayist & Researcher', subtitle: 'Essays, books & quotes' },
  { id: 'other', label: 'Other', subtitle: 'General versatile grid' },
];

export interface TemplateField {
  key: string;
  label: string;
  placeholder: string;
  type: 'text' | 'textarea' | 'url' | 'city';
}

export type TemplateFieldValues = Record<string, string>;

export interface TemplatePreviewCell {
  id: string;
  size: TileSize;
  color: string;
  kind: 'link' | 'photo' | 'map' | 'note' | 'dark' | 'section';
  label?: string;
}

export interface BuiltTemplateProfile {
  displayName: string;
  bio: string;
  avatarUrl: string;
  tiles: Tile[];
}

export interface BentoTemplate {
  id: string;
  slug: string;
  profession: ProfessionOptionId;
  category: TemplateCategory;
  name: string;
  description: string;
  preview: TemplatePreviewCell[];
  fields: TemplateField[];
  defaultDisplayName: string;
  defaultBio: string;
  sampleName: string;
  sampleHandle: string;
  sampleBio: string;
  sampleAvatar: string;
  build: (handle: string, values: TemplateFieldValues, customProfession?: string) => BuiltTemplateProfile;
}

export interface TemplateShowcase {
  id: string;
  slug: string;
  profession: ProfessionOptionId;
  category: TemplateCategory;
  name: string;
  description: string;
  sampleName: string;
  sampleHandle: string;
  sampleBio: string;
  sampleAvatar: string;
  tiles: Tile[];
}

const CITY_LOOKUP: Array<{
  match: string;
  label: string;
  latitude: number;
  longitude: number;
  zoom: number;
}> = [
  { match: 'bengaluru', label: 'Bengaluru, India', latitude: 12.9716, longitude: 77.5946, zoom: 11 },
  { match: 'kolkata', label: 'Kolkata, India', latitude: 22.5726, longitude: 88.3639, zoom: 11 },
  { match: 'tokyo', label: 'Tokyo, Japan', latitude: 35.6762, longitude: 139.6503, zoom: 11 },
  { match: 'london', label: 'London, UK', latitude: 51.5072, longitude: -0.1276, zoom: 11 },
  { match: 'edinburgh', label: 'Edinburgh, UK', latitude: 55.9533, longitude: -3.1883, zoom: 11 },
  { match: 'lisbon', label: 'Lisbon, Portugal', latitude: 38.7223, longitude: -9.1393, zoom: 11 },
  { match: 'barcelona', label: 'Barcelona, Spain', latitude: 41.3874, longitude: 2.1686, zoom: 11 },
  { match: 'san francisco', label: 'San Francisco, USA', latitude: 37.7749, longitude: -122.4194, zoom: 11 },
  { match: 'new york', label: 'New York, USA', latitude: 40.7128, longitude: -74.006, zoom: 11 },
  { match: 'berlin', label: 'Berlin, Germany', latitude: 52.52, longitude: 13.405, zoom: 11 },
  { match: 'zurich', label: 'Zurich, Switzerland', latitude: 47.3769, longitude: 8.5417, zoom: 11 },
  { match: 'paris', label: 'Paris, France', latitude: 48.8566, longitude: 2.3522, zoom: 11 },
];

function resolveCity(
  rawCity: string | undefined,
  fallbackLabel: string,
  fallbackLat: number,
  fallbackLng: number
) {
  const cleaned = (rawCity || '').trim();
  if (!cleaned) {
    return { label: fallbackLabel, latitude: fallbackLat, longitude: fallbackLng, zoom: 11 };
  }
  const lower = cleaned.toLowerCase();
  const matched = CITY_LOOKUP.find((entry) => lower.includes(entry.match));
  if (matched) {
    return {
      label: cleaned,
      latitude: matched.latitude,
      longitude: matched.longitude,
      zoom: matched.zoom,
    };
  }
  const hash = cleaned.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return {
    label: cleaned,
    latitude: 12 + (hash % 42),
    longitude: -10 + ((hash * 3) % 110),
    zoom: 11,
  };
}

interface CoordSpec {
  size: TileSize;
  x: number;
  y: number;
}

function makeLinkTile(
  id: string,
  order: number,
  desktop: CoordSpec,
  mobile: CoordSpec,
  rawUrl: string | undefined,
  fallbackUrl: string,
  fallbackPlatform: PlatformId,
  fallbackTitle: string,
  fallbackHandle: string,
  subtitle?: string,
  previewImage?: string
): Tile {
  const cleanedUrl = rawUrl?.trim() ? sanitizeUrl(rawUrl) || fallbackUrl : fallbackUrl;
  const inspected = inspectLinkUrl(cleanedUrl);
  const platform = rawUrl?.trim() ? inspected.platform : fallbackPlatform;
  const meta = PLATFORM_REGISTRY[platform];
  const handle = rawUrl?.trim() ? inspected.suggestedHandle || fallbackHandle : fallbackHandle;

  return {
    id,
    type: 'link',
    content: {
      title: fallbackTitle,
      subtitle: subtitle || meta.hostLabel,
      url: cleanedUrl,
      platform,
      handle,
      actionLabel: cleanedUrl.startsWith('mailto:') ? 'Email' : meta.actionLabel,
      backgroundTint: meta.defaultTint,
      previewImage,
    },
    layouts: {
      desktop: { size: desktop.size, x: desktop.x, y: desktop.y, order },
      mobile: { size: mobile.size, x: mobile.x, y: mobile.y, order },
    },
  };
}

function makePhotoTile(
  id: string,
  order: number,
  desktop: CoordSpec,
  mobile: CoordSpec,
  imageUrl: string,
  caption: string
): Tile {
  return {
    id,
    type: 'photo',
    content: {
      title: caption,
      imageUrl,
      caption,
    },
    layouts: {
      desktop: { size: desktop.size, x: desktop.x, y: desktop.y, order },
      mobile: { size: mobile.size, x: mobile.x, y: mobile.y, order },
    },
  };
}

function makeNoteTile(
  id: string,
  order: number,
  desktop: CoordSpec,
  mobile: CoordSpec,
  title: string,
  subtitle: string,
  noteTone: NoteTone
): Tile {
  return {
    id,
    type: 'text',
    content: {
      title,
      subtitle,
      noteTone,
      variant: 'note',
    },
    layouts: {
      desktop: { size: desktop.size, x: desktop.x, y: desktop.y, order },
      mobile: { size: mobile.size, x: mobile.x, y: mobile.y, order },
    },
  };
}

function makeQuoteTile(
  id: string,
  order: number,
  desktop: CoordSpec,
  mobile: CoordSpec,
  quote: string,
  author: string,
  tone: QuoteTone
): Tile {
  const noteTone: NoteTone = tone === 'dark' ? 'black' : tone;
  return {
    id,
    type: 'text',
    content: {
      title: quote,
      author,
      tone,
      noteTone,
      variant: 'quote',
    },
    layouts: {
      desktop: { size: desktop.size, x: desktop.x, y: desktop.y, order },
      mobile: { size: mobile.size, x: mobile.x, y: mobile.y, order },
    },
  };
}

function makeMapTile(
  id: string,
  order: number,
  desktop: CoordSpec,
  mobile: CoordSpec,
  rawCity: string | undefined,
  fallbackLabel: string,
  fallbackLat: number,
  fallbackLng: number
): Tile {
  const city = resolveCity(rawCity, fallbackLabel, fallbackLat, fallbackLng);
  return {
    id,
    type: 'map',
    content: {
      title: city.label,
      locationLabel: city.label,
      latitude: city.latitude,
      longitude: city.longitude,
      zoom: city.zoom,
    },
    layouts: {
      desktop: { size: desktop.size, x: desktop.x, y: desktop.y, order },
      mobile: { size: mobile.size, x: mobile.x, y: mobile.y, order },
    },
  };
}

function makeSectionTile(
  id: string,
  order: number,
  desktopY: number,
  mobileY: number,
  title: string
): Tile {
  return {
    id,
    type: 'section',
    content: { title },
    layouts: {
      desktop: { size: '4x1', x: 0, y: desktopY, order },
      mobile: { size: '2x1', x: 0, y: mobileY, order },
    },
  };
}

function resolveName(values: TemplateFieldValues, fallback: string, handle: string): string {
  const custom = (values.displayName || '').trim();
  if (custom) {
    return custom;
  }
  return handle ? handle : fallback;
}

function resolveBio(
  values: TemplateFieldValues,
  fallback: string,
  customProfession?: string
): string {
  const custom = (values.bio || '').trim();
  if (custom) {
    return custom;
  }
  if (customProfession && customProfession.trim()) {
    return `${customProfession.trim()}. Sharing selected work, links, and notes here.`;
  }
  return fallback;
}

export const BENTO_TEMPLATES: BentoTemplate[] = [
  {
    id: 'developer',
    slug: 'developer',
    profession: 'developer',
    category: 'Tech & Dev',
    name: 'Full-Stack Engineer',
    description: 'Portfolio & resume previews, OSS highlights, city map, quotes, and desk shots.',
    defaultDisplayName: 'Rohan Iyer',
    defaultBio: 'Full-stack engineer building distributed web systems, local-first tools, and crisp UI.',
    sampleName: 'Rohan Iyer',
    sampleHandle: 'rohaniyer',
    sampleBio: 'Full-stack engineer building distributed web systems, local-first tools, and crisp UI.',
    sampleAvatar: '/templates/avatar-dev.webp',
    preview: [
      { id: 'p1', size: '2x1', color: '#18181B', kind: 'dark', label: 'Portfolio' },
      { id: 'p2', size: '1x1', color: '#F4F4F5', kind: 'link', label: 'GitHub' },
      { id: 'p3', size: '1x1', color: '#F0F7FF', kind: 'link', label: 'X' },
      { id: 'p4', size: '2x1', color: '#F0FDF4', kind: 'link', label: 'Spotify' },
      { id: 'p5', size: '2x1', color: '#FFFFFF', kind: 'note', label: 'Quote' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Rohan Iyer', type: 'text' },
      {
        key: 'bio',
        label: 'Short Bio',
        placeholder: 'Full-stack engineer building fast web systems.',
        type: 'textarea',
      },
      { key: 'portfolioUrl', label: 'Portfolio URL', placeholder: 'https://rohaniyer.dev', type: 'url' },
      { key: 'githubUrl', label: 'GitHub URL', placeholder: 'https://github.com/yourname', type: 'url' },
      { key: 'xUrl', label: 'X / Twitter URL', placeholder: 'https://x.com/yourhandle', type: 'url' },
      { key: 'city', label: 'City', placeholder: 'Bengaluru, India', type: 'city' },
    ],
    build: (handle, values, customProfession) => ({
      displayName: resolveName(values, 'Rohan Iyer', handle),
      bio: resolveBio(
        values,
        'Full-stack engineer building distributed web systems, local-first tools, and crisp UI.',
        customProfession
      ),
      avatarUrl: '',
      tiles: [
        makeSectionTile('dev-sec-1', 0, 0, 0, 'My Space'),
        makeLinkTile(
          'dev-site',
          1,
          { size: '2x1', x: 0, y: 1 },
          { size: '2x1', x: 0, y: 1 },
          values.portfolioUrl,
          `https://${handle}.dev`,
          'website',
          'Portfolio',
          `${handle}.dev`,
          'Systems, essays & benchmarks',
          '/templates/dev-portfolio.webp'
        ),
        makeLinkTile(
          'dev-gh',
          2,
          { size: '1x1', x: 2, y: 1 },
          { size: '1x1', x: 0, y: 2 },
          values.githubUrl,
          `https://github.com/${handle}`,
          'github',
          'GitHub',
          `@${handle}`
        ),
        makeLinkTile(
          'dev-x',
          3,
          { size: '1x1', x: 3, y: 1 },
          { size: '1x1', x: 1, y: 2 },
          values.xUrl,
          `https://x.com/${handle}`,
          'x',
          'X',
          `@${handle}`
        ),
        makeLinkTile(
          'dev-sp',
          4,
          { size: '2x1', x: 0, y: 2 },
          { size: '2x1', x: 0, y: 3 },
          undefined,
          'https://open.spotify.com',
          'spotify',
          'Currently Listening',
          'Late Night Compiler',
          'Focus synth & ambient'
        ),
        makeQuoteTile(
          'dev-q1',
          5,
          { size: '2x1', x: 2, y: 2 },
          { size: '2x1', x: 0, y: 4 },
          'Simplicity is prerequisite for reliability.',
          'Edsger Dijkstra',
          'white'
        ),
        makeSectionTile('dev-sec-2', 6, 3, 5, 'Selected Work'),
        makeLinkTile(
          'dev-oss',
          7,
          { size: '2x1', x: 0, y: 4 },
          { size: '2x1', x: 0, y: 6 },
          values.githubUrl,
          `https://github.com/${handle}`,
          'github',
          'gridkit-core',
          '4.8k stars',
          'Zero-dependency spatial layout engine'
        ),
        makeLinkTile(
          'dev-resume',
          8,
          { size: '2x1', x: 2, y: 4 },
          { size: '2x1', x: 0, y: 7 },
          values.portfolioUrl,
          `https://${handle}.dev`,
          'website',
          'Interactive Resume',
          `${handle}.dev/cv`,
          '7+ years systems & UI',
          '/templates/dev-resume.webp'
        ),
        makeLinkTile(
          'dev-li',
          9,
          { size: '1x1', x: 0, y: 5 },
          { size: '1x1', x: 0, y: 8 },
          undefined,
          `https://linkedin.com/in/${handle}`,
          'linkedin',
          'LinkedIn',
          `@${handle}`
        ),
        makeMapTile(
          'dev-map',
          10,
          { size: '1x1', x: 1, y: 5 },
          { size: '1x1', x: 1, y: 8 },
          values.city,
          'Bengaluru, India',
          12.9716,
          77.5946
        ),
        makeNoteTile(
          'dev-avail',
          11,
          { size: '2x1', x: 2, y: 5 },
          { size: '2x1', x: 0, y: 9 },
          'Open to interesting systems work',
          'Advisory & staff engineering roles',
          'black'
        ),
        makeSectionTile('dev-sec-3', 12, 6, 10, 'Few Clicks'),
        makePhotoTile(
          'dev-p1',
          13,
          { size: '2x2', x: 0, y: 7 },
          { size: '2x2', x: 0, y: 11 },
          '/templates/dev-shot-1.webp',
          'Morning desk light'
        ),
        makePhotoTile(
          'dev-p2',
          14,
          { size: '1x1', x: 2, y: 7 },
          { size: '1x1', x: 0, y: 13 },
          '/templates/dev-shot-2.webp',
          'Split mechanical'
        ),
        makePhotoTile(
          'dev-p3',
          15,
          { size: '1x1', x: 3, y: 7 },
          { size: '1x1', x: 1, y: 13 },
          '/templates/dev-shot-3.webp',
          'Pour over'
        ),
        makeQuoteTile(
          'dev-q2',
          16,
          { size: '1x1', x: 2, y: 8 },
          { size: '1x1', x: 0, y: 14 },
          'Make it work, make it right, make it fast.',
          'Kent Beck',
          'dark'
        ),
        makeLinkTile(
          'dev-uses',
          17,
          { size: '1x1', x: 3, y: 8 },
          { size: '1x1', x: 1, y: 14 },
          values.portfolioUrl,
          `https://${handle}.dev`,
          'website',
          'Uses & Dotfiles',
          'Neovim · Ghostty'
        ),
      ],
    }),
  },
  {
    id: 'designer',
    slug: 'designer',
    profession: 'designer',
    category: 'Art & Design',
    name: 'Product & Brand Designer',
    description: 'Asymmetric Swiss visual hero, writing section, and curated editorial Quote Wall.',
    defaultDisplayName: 'Ananya Sen',
    defaultBio: 'Product designer crafting quiet interfaces, design systems, and tactile typography.',
    sampleName: 'Ananya Sen',
    sampleHandle: 'ananyasen',
    sampleBio: 'Product designer crafting quiet interfaces, design systems, and tactile typography.',
    sampleAvatar: '/templates/avatar-designer.webp',
    preview: [
      { id: 'p1', size: '2x2', color: '#E2E8F0', kind: 'photo', label: 'Case' },
      { id: 'p2', size: '1x2', color: '#FDBA74', kind: 'photo', label: 'Arch' },
      { id: 'p3', size: '1x1', color: '#FFF0F5', kind: 'link', label: 'Dribbble' },
      { id: 'p4', size: '1x1', color: '#FFF0F5', kind: 'link', label: 'IG' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Ananya Sen', type: 'text' },
      {
        key: 'bio',
        label: 'Short Bio',
        placeholder: 'Product designer crafting quiet interfaces.',
        type: 'textarea',
      },
      { key: 'portfolioUrl', label: 'Portfolio URL', placeholder: 'https://ananyasen.design', type: 'url' },
      { key: 'dribbbleUrl', label: 'Dribbble URL', placeholder: 'https://dribbble.com/yourname', type: 'url' },
      { key: 'instagramUrl', label: 'Instagram URL', placeholder: 'https://instagram.com/yourhandle', type: 'url' },
      { key: 'city', label: 'City', placeholder: 'Berlin, Germany', type: 'city' },
    ],
    build: (handle, values, customProfession) => ({
      displayName: resolveName(values, 'Ananya Sen', handle),
      bio: resolveBio(
        values,
        'Product designer crafting quiet interfaces, design systems, and tactile typography.',
        customProfession
      ),
      avatarUrl: '',
      tiles: [
        makePhotoTile(
          'des-hero',
          0,
          { size: '2x2', x: 0, y: 0 },
          { size: '2x2', x: 0, y: 0 },
          '/templates/design-hero.webp',
          'Swiss System Study'
        ),
        makePhotoTile(
          'des-tall',
          1,
          { size: '1x2', x: 2, y: 0 },
          { size: '1x2', x: 0, y: 2 },
          '/templates/design-arch-tall.webp',
          'Warm Concrete, 2026'
        ),
        makeLinkTile(
          'des-dr',
          2,
          { size: '1x1', x: 3, y: 0 },
          { size: '1x1', x: 1, y: 2 },
          values.dribbbleUrl,
          `https://dribbble.com/${handle}`,
          'dribbble',
          'Dribbble',
          `@${handle}`
        ),
        makeLinkTile(
          'des-ig',
          3,
          { size: '1x1', x: 3, y: 1 },
          { size: '1x1', x: 1, y: 3 },
          values.instagramUrl,
          `https://instagram.com/${handle}`,
          'instagram',
          'Instagram',
          `@${handle}`
        ),
        makeMapTile(
          'des-map',
          4,
          { size: '2x1', x: 0, y: 2 },
          { size: '2x1', x: 0, y: 4 },
          values.city,
          'Berlin, Germany',
          52.52,
          13.405
        ),
        makeNoteTile(
          'des-man',
          5,
          { size: '2x1', x: 2, y: 2 },
          { size: '2x1', x: 0, y: 5 },
          'Craft Manifesto',
          'Restraint, proportion, and honest software materials.',
          'cream'
        ),
        makeSectionTile('des-sec-2', 6, 3, 6, 'Writing & Systems'),
        makeLinkTile(
          'des-essay',
          7,
          { size: '2x1', x: 0, y: 4 },
          { size: '2x1', x: 0, y: 7 },
          values.portfolioUrl,
          `https://${handle}.design`,
          'website',
          'Tactile Grids',
          'Featured Essay',
          'Spacing, optical balance & rhythm',
          '/templates/design-essay.webp'
        ),
        makeLinkTile(
          'des-sub',
          8,
          { size: '1x1', x: 2, y: 4 },
          { size: '1x1', x: 0, y: 8 },
          undefined,
          `https://${handle}.substack.com`,
          'substack',
          'Substack',
          `@${handle}`
        ),
        makeLinkTile(
          'des-x',
          9,
          { size: '1x1', x: 3, y: 4 },
          { size: '1x1', x: 1, y: 8 },
          undefined,
          `https://x.com/${handle}`,
          'x',
          'X',
          `@${handle}`
        ),
        makeLinkTile(
          'des-sys',
          10,
          { size: '2x1', x: 0, y: 5 },
          { size: '2x1', x: 0, y: 9 },
          values.portfolioUrl,
          `https://${handle}.design`,
          'website',
          'Kuro Design System',
          `${handle}.design/tokens`,
          'Figma tokens & React primitives'
        ),
        makePhotoTile(
          'des-snap',
          11,
          { size: '2x1', x: 2, y: 5 },
          { size: '2x1', x: 0, y: 10 },
          '/templates/dev-shot-2.webp',
          'Studio desk'
        ),
        makeSectionTile('des-sec-3', 12, 6, 11, 'On my mind'),
        makeQuoteTile(
          'des-q1',
          13,
          { size: '1x2', x: 0, y: 7 },
          { size: '1x2', x: 0, y: 12 },
          'Details are not the details. They make the design.',
          'Charles Eames',
          'white'
        ),
        makeQuoteTile(
          'des-q2',
          14,
          { size: '2x1', x: 1, y: 7 },
          { size: '2x1', x: 0, y: 14 },
          'Good design is as little design as possible.',
          'Dieter Rams',
          'cream'
        ),
        makeQuoteTile(
          'des-q3',
          15,
          { size: '1x1', x: 3, y: 7 },
          { size: '1x1', x: 1, y: 12 },
          'Clarity over cleverness.',
          'Ananya Sen',
          'dark'
        ),
        makeQuoteTile(
          'des-q4',
          16,
          { size: '2x1', x: 1, y: 8 },
          { size: '2x1', x: 0, y: 15 },
          'The grid is an aid, not a guarantee.',
          'Josef Müller-Brockmann',
          'white'
        ),
        makeLinkTile(
          'des-mail',
          17,
          { size: '1x1', x: 3, y: 8 },
          { size: '1x1', x: 1, y: 13 },
          undefined,
          `mailto:hello@${handle}.design`,
          'website',
          'Say Hello',
          `hello@${handle}.design`
        ),
      ],
    }),
  },
  {
    id: 'founder',
    slug: 'founder',
    profession: 'founder',
    category: 'Founders',
    name: 'Indie Founder & Maker',
    description: 'High-contrast builder page with flagship product preview, shipped tools, and notes.',
    defaultDisplayName: 'Darius Cole',
    defaultBio: 'Co-founder building calm, profitable software tools in public.',
    sampleName: 'Darius Cole',
    sampleHandle: 'dariuscole',
    sampleBio: 'Co-founder building calm, profitable software tools in public.',
    sampleAvatar: '/templates/avatar-founder.webp',
    preview: [
      { id: 'p1', size: '2x2', color: '#EEF2FF', kind: 'photo', label: 'Product' },
      { id: 'p2', size: '2x1', color: '#09090B', kind: 'dark', label: 'Note' },
      { id: 'p3', size: '1x1', color: '#F0F7FF', kind: 'link', label: 'X' },
      { id: 'p4', size: '1x1', color: '#FFF7ED', kind: 'link', label: 'Substack' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Darius Cole', type: 'text' },
      {
        key: 'bio',
        label: 'Short Bio',
        placeholder: 'Building calm, profitable tools in public.',
        type: 'textarea',
      },
      { key: 'companyUrl', label: 'Flagship Product URL', placeholder: 'https://northline.app', type: 'url' },
      { key: 'xUrl', label: 'X / Twitter URL', placeholder: 'https://x.com/yourhandle', type: 'url' },
      { key: 'linkedinUrl', label: 'LinkedIn URL', placeholder: 'https://linkedin.com/in/yourname', type: 'url' },
      { key: 'city', label: 'City', placeholder: 'New York, USA', type: 'city' },
    ],
    build: (handle, values, customProfession) => ({
      displayName: resolveName(values, 'Darius Cole', handle),
      bio: resolveBio(
        values,
        'Co-founder building calm, profitable software tools in public.',
        customProfession
      ),
      avatarUrl: '',
      tiles: [
        makePhotoTile(
          'fnd-prod',
          0,
          { size: '2x2', x: 0, y: 0 },
          { size: '2x2', x: 0, y: 0 },
          '/templates/founder-product.webp',
          'Northline Analytics · $42k MRR'
        ),
        makeNoteTile(
          'fnd-note',
          1,
          { size: '2x1', x: 2, y: 0 },
          { size: '2x1', x: 0, y: 2 },
          'Building calm, profitable tools in public.',
          'Small team, zero meetings before noon',
          'black'
        ),
        makeLinkTile(
          'fnd-x',
          2,
          { size: '1x1', x: 2, y: 1 },
          { size: '1x1', x: 0, y: 3 },
          values.xUrl,
          `https://x.com/${handle}`,
          'x',
          'X',
          `@${handle}`
        ),
        makeLinkTile(
          'fnd-sub',
          3,
          { size: '1x1', x: 3, y: 1 },
          { size: '1x1', x: 1, y: 3 },
          undefined,
          `https://${handle}.substack.com`,
          'substack',
          'Memo',
          'Founder notes'
        ),
        makeSectionTile('fnd-sec-2', 4, 2, 4, 'Shipped Projects'),
        makeLinkTile(
          'fnd-p1',
          5,
          { size: '2x1', x: 0, y: 3 },
          { size: '2x1', x: 0, y: 5 },
          values.companyUrl,
          `https://${handle}.app`,
          'website',
          'LaunchKit v2',
          `${handle}.app`,
          'Productized onboarding flows',
          '/templates/founder-launch.webp'
        ),
        makeLinkTile(
          'fnd-p2',
          6,
          { size: '2x1', x: 2, y: 3 },
          { size: '2x1', x: 0, y: 6 },
          values.companyUrl,
          `https://cal.${handle}.co`,
          'website',
          'TinyQueue',
          '420+ active teams',
          'Lightweight background workers'
        ),
        makeLinkTile(
          'fnd-gh',
          7,
          { size: '1x1', x: 0, y: 4 },
          { size: '1x1', x: 0, y: 7 },
          undefined,
          `https://github.com/${handle}`,
          'github',
          'GitHub',
          `@${handle}`
        ),
        makeLinkTile(
          'fnd-yt',
          8,
          { size: '1x1', x: 1, y: 4 },
          { size: '1x1', x: 1, y: 7 },
          undefined,
          `https://youtube.com/@${handle}`,
          'youtube',
          'Demos',
          'Walkthroughs'
        ),
        makeNoteTile(
          'fnd-log',
          9,
          { size: '2x1', x: 2, y: 4 },
          { size: '2x1', x: 0, y: 8 },
          'Changelog · Q4 2026',
          'Shipped SSO, zero-downtime migrations & mobile SDK',
          'cream'
        ),
        makeSectionTile('fnd-sec-3', 10, 5, 9, 'Connect'),
        makeMapTile(
          'fnd-map',
          11,
          { size: '2x1', x: 0, y: 6 },
          { size: '2x1', x: 0, y: 10 },
          values.city,
          'New York, USA',
          40.7128,
          -74.006
        ),
        makeLinkTile(
          'fnd-li',
          12,
          { size: '1x1', x: 2, y: 6 },
          { size: '1x1', x: 0, y: 11 },
          values.linkedinUrl,
          `https://linkedin.com/in/${handle}`,
          'linkedin',
          'LinkedIn',
          `@${handle}`
        ),
        makeLinkTile(
          'fnd-mail',
          13,
          { size: '1x1', x: 3, y: 6 },
          { size: '1x1', x: 1, y: 11 },
          undefined,
          `mailto:darius@${handle}.app`,
          'website',
          'Email',
          `darius@${handle}.app`
        ),
        makeQuoteTile(
          'fnd-q1',
          14,
          { size: '2x1', x: 0, y: 7 },
          { size: '2x1', x: 0, y: 12 },
          'Make something people want.',
          'Paul Graham',
          'white'
        ),
        makeNoteTile(
          'fnd-adv',
          15,
          { size: '2x1', x: 2, y: 7 },
          { size: '2x1', x: 0, y: 13 },
          'Advisory & Office Hours',
          'Open for seed-stage product & GTM chats',
          'black'
        ),
      ],
    }),
  },
  {
    id: 'visual-artist',
    slug: 'visual-artist',
    profession: 'visual-artist',
    category: 'Art & Design',
    name: '3D & Visual Director',
    description: 'Moody dark-accented art gallery mixing obsidian 2x2 plates with social blocks.',
    defaultDisplayName: 'Kaito Ren',
    defaultBio: '3D director and visual artist exploring light, motion, and generative form.',
    sampleName: 'Kaito Ren',
    sampleHandle: 'kaitoren',
    sampleBio: '3D director and visual artist exploring light, motion, and generative form.',
    sampleAvatar: '/templates/avatar-visual.webp',
    preview: [
      { id: 'p1', size: '2x2', color: '#09090B', kind: 'photo', label: '3D' },
      { id: 'p2', size: '1x1', color: '#FFF0F5', kind: 'link', label: 'IG' },
      { id: 'p3', size: '1x1', color: '#FEF2F2', kind: 'link', label: 'YT' },
      { id: 'p4', size: '2x1', color: '#09090B', kind: 'dark', label: 'Bio' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Kaito Ren', type: 'text' },
      {
        key: 'bio',
        label: 'Short Bio',
        placeholder: 'Exploring light, motion, and generative form.',
        type: 'textarea',
      },
      { key: 'instagramUrl', label: 'Instagram URL', placeholder: 'https://instagram.com/yourhandle', type: 'url' },
      { key: 'youtubeUrl', label: 'YouTube URL', placeholder: 'https://youtube.com/@yourchannel', type: 'url' },
      { key: 'dribbbleUrl', label: 'Dribbble URL', placeholder: 'https://dribbble.com/yourname', type: 'url' },
      { key: 'city', label: 'City', placeholder: 'Tokyo, Japan', type: 'city' },
    ],
    build: (handle, values, customProfession) => ({
      displayName: resolveName(values, 'Kaito Ren', handle),
      bio: resolveBio(
        values,
        '3D director and visual artist exploring light, motion, and generative form.',
        customProfession
      ),
      avatarUrl: '',
      tiles: [
        makePhotoTile(
          'vis-3d',
          0,
          { size: '2x2', x: 0, y: 0 },
          { size: '2x2', x: 0, y: 0 },
          '/templates/visual-3d-dark.webp',
          'Orbital Study IV'
        ),
        makeLinkTile(
          'vis-ig',
          1,
          { size: '1x1', x: 2, y: 0 },
          { size: '1x1', x: 0, y: 2 },
          values.instagramUrl,
          `https://instagram.com/${handle}`,
          'instagram',
          'Instagram',
          `@${handle}`
        ),
        makeLinkTile(
          'vis-yt',
          2,
          { size: '1x1', x: 3, y: 0 },
          { size: '1x1', x: 1, y: 2 },
          values.youtubeUrl,
          `https://youtube.com/@${handle}`,
          'youtube',
          'Reels',
          `@${handle}`
        ),
        makeNoteTile(
          'vis-bio',
          3,
          { size: '2x1', x: 2, y: 1 },
          { size: '2x1', x: 0, y: 3 },
          'Exploring light, motion, and generative form.',
          'Directed at Atelier Kaito · Commissions open',
          'black'
        ),
        makeSectionTile('vis-sec-2', 4, 2, 4, "Things I'm proud of"),
        makePhotoTile(
          'vis-kin',
          5,
          { size: '1x2', x: 0, y: 3 },
          { size: '1x2', x: 0, y: 7 },
          '/templates/visual-kinetic.webp',
          'Kinetic Poster'
        ),
        makePhotoTile(
          'vis-aur',
          6,
          { size: '2x2', x: 1, y: 3 },
          { size: '2x2', x: 0, y: 5 },
          '/templates/visual-aurora.webp',
          'Spectral Field'
        ),
        makePhotoTile(
          'vis-mon',
          7,
          { size: '1x2', x: 3, y: 3 },
          { size: '1x2', x: 1, y: 7 },
          '/templates/visual-monolith.webp',
          'Amber Monolith'
        ),
        makeSectionTile('vis-sec-3', 8, 5, 9, 'Find me elsewhere'),
        makeLinkTile(
          'vis-dr',
          9,
          { size: '1x1', x: 0, y: 6 },
          { size: '1x1', x: 0, y: 10 },
          values.dribbbleUrl,
          `https://dribbble.com/${handle}`,
          'dribbble',
          'Dribbble',
          `@${handle}`
        ),
        makeLinkTile(
          'vis-x',
          10,
          { size: '1x1', x: 1, y: 6 },
          { size: '1x1', x: 1, y: 10 },
          undefined,
          `https://x.com/${handle}`,
          'x',
          'X',
          `@${handle}`
        ),
        makeLinkTile(
          'vis-sp',
          11,
          { size: '1x1', x: 2, y: 6 },
          { size: '1x1', x: 0, y: 11 },
          undefined,
          'https://open.spotify.com',
          'spotify',
          'Studio Mix',
          'Render audio'
        ),
        makeLinkTile(
          'vis-mail',
          12,
          { size: '1x1', x: 3, y: 6 },
          { size: '1x1', x: 1, y: 11 },
          undefined,
          `mailto:studio@${handle}.art`,
          'website',
          'Contact',
          'Studio inbox'
        ),
        makeQuoteTile(
          'vis-q1',
          13,
          { size: '2x1', x: 0, y: 7 },
          { size: '2x1', x: 0, y: 12 },
          'Form follows light, and light follows stillness.',
          'Kaito Ren',
          'dark'
        ),
        makeMapTile(
          'vis-map',
          14,
          { size: '2x1', x: 2, y: 7 },
          { size: '2x1', x: 0, y: 13 },
          values.city,
          'Tokyo, Japan',
          35.6762,
          139.6503
        ),
      ],
    }),
  },
  {
    id: 'creator',
    slug: 'creator',
    profession: 'creator',
    category: 'Creators',
    name: 'Video Creator & Host',
    description: 'Vibrant creator showcase with video thumbnail hero, studio gear, audio, and collabs.',
    defaultDisplayName: 'Kai Rivera',
    defaultBio: 'Filmmaker & host breaking down creative tools, studio gear, and visual storytelling.',
    sampleName: 'Kai Rivera',
    sampleHandle: 'kairivera',
    sampleBio: 'Filmmaker & host breaking down creative tools, studio gear, and visual storytelling.',
    sampleAvatar: '/templates/avatar-creator.webp',
    preview: [
      { id: 'p1', size: '2x2', color: '#18181B', kind: 'photo', label: 'Video' },
      { id: 'p2', size: '2x1', color: '#F0FDF4', kind: 'link', label: 'Spotify' },
      { id: 'p3', size: '1x1', color: '#FEF2F2', kind: 'link', label: 'YT' },
      { id: 'p4', size: '1x1', color: '#FFF0F5', kind: 'link', label: 'IG' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Kai Rivera', type: 'text' },
      {
        key: 'bio',
        label: 'Short Bio',
        placeholder: 'Making films on gear, tools & storytelling.',
        type: 'textarea',
      },
      { key: 'youtubeUrl', label: 'YouTube URL', placeholder: 'https://youtube.com/@yourchannel', type: 'url' },
      { key: 'instagramUrl', label: 'Instagram URL', placeholder: 'https://instagram.com/yourhandle', type: 'url' },
      { key: 'spotifyUrl', label: 'Podcast / Spotify URL', placeholder: 'https://open.spotify.com', type: 'url' },
      { key: 'city', label: 'City', placeholder: 'London, UK', type: 'city' },
    ],
    build: (handle, values, customProfession) => ({
      displayName: resolveName(values, 'Kai Rivera', handle),
      bio: resolveBio(
        values,
        'Filmmaker & host breaking down creative tools, studio gear, and visual storytelling.',
        customProfession
      ),
      avatarUrl: '',
      tiles: [
        makePhotoTile(
          'cre-hero',
          0,
          { size: '2x2', x: 0, y: 0 },
          { size: '2x2', x: 0, y: 0 },
          '/templates/creator-thumb.webp',
          'Latest Episode · Ep 42'
        ),
        makeLinkTile(
          'cre-sp',
          1,
          { size: '2x1', x: 2, y: 0 },
          { size: '2x1', x: 0, y: 2 },
          values.spotifyUrl,
          'https://open.spotify.com',
          'spotify',
          'Frame by Frame',
          'Weekly Podcast',
          'Conversations with makers'
        ),
        makeLinkTile(
          'cre-yt',
          2,
          { size: '1x1', x: 2, y: 1 },
          { size: '1x1', x: 0, y: 3 },
          values.youtubeUrl,
          `https://youtube.com/@${handle}`,
          'youtube',
          'YouTube',
          `@${handle}`
        ),
        makeLinkTile(
          'cre-ig',
          3,
          { size: '1x1', x: 3, y: 1 },
          { size: '1x1', x: 1, y: 3 },
          values.instagramUrl,
          `https://instagram.com/${handle}`,
          'instagram',
          'Instagram',
          `@${handle}`
        ),
        makeSectionTile('cre-sec-2', 4, 2, 4, 'Drops & Setup'),
        makePhotoTile(
          'cre-stu',
          5,
          { size: '2x1', x: 0, y: 3 },
          { size: '2x1', x: 0, y: 5 },
          '/templates/creator-studio.webp',
          'Desk & camera rig'
        ),
        makePhotoTile(
          'cre-bts',
          6,
          { size: '1x2', x: 2, y: 3 },
          { size: '1x2', x: 0, y: 6 },
          '/templates/creator-bts.webp',
          'Behind the scenes'
        ),
        makeLinkTile(
          'cre-dc',
          7,
          { size: '1x1', x: 3, y: 3 },
          { size: '1x1', x: 1, y: 6 },
          undefined,
          'https://discord.gg',
          'discord',
          'Discord',
          'Creator club'
        ),
        makeLinkTile(
          'cre-sub',
          8,
          { size: '2x1', x: 0, y: 4 },
          { size: '2x1', x: 0, y: 8 },
          undefined,
          `https://${handle}.substack.com`,
          'substack',
          'Weekly Dispatch',
          `@${handle}`,
          'LUTs, editing notes & gear'
        ),
        makeLinkTile(
          'cre-x',
          9,
          { size: '1x1', x: 3, y: 4 },
          { size: '1x1', x: 1, y: 7 },
          undefined,
          `https://x.com/${handle}`,
          'x',
          'X',
          `@${handle}`
        ),
        makeSectionTile('cre-sec-3', 10, 5, 9, 'Collabs & Notes'),
        makeNoteTile(
          'cre-spon',
          11,
          { size: '2x1', x: 0, y: 6 },
          { size: '2x1', x: 0, y: 10 },
          'Brand partnerships & sponsorships',
          'Q1 media kit & availability',
          'black'
        ),
        makeQuoteTile(
          'cre-q1',
          12,
          { size: '2x1', x: 2, y: 6 },
          { size: '2x1', x: 0, y: 11 },
          'Consistency beats intensity when building an audience.',
          'Kai Rivera',
          'cream'
        ),
        makeMapTile(
          'cre-map',
          13,
          { size: '2x1', x: 0, y: 7 },
          { size: '2x1', x: 0, y: 12 },
          values.city,
          'London, UK',
          51.5072,
          -0.1276
        ),
        makeLinkTile(
          'cre-tt',
          14,
          { size: '1x1', x: 2, y: 7 },
          { size: '1x1', x: 0, y: 13 },
          undefined,
          `https://tiktok.com/@${handle}`,
          'tiktok',
          'TikTok',
          `@${handle}`
        ),
        makeLinkTile(
          'cre-mail',
          15,
          { size: '1x1', x: 3, y: 7 },
          { size: '1x1', x: 1, y: 13 },
          undefined,
          `mailto:hello@${handle}.tv`,
          'website',
          'Booking',
          'Media inbox'
        ),
      ],
    }),
  },
  {
    id: 'writer',
    slug: 'writer',
    profession: 'writer',
    category: 'Writing',
    name: 'Essayist & Researcher',
    description: 'Literary commonplace book centered on Substack, long-form essays, and quotes.',
    defaultDisplayName: 'Hannah Reed',
    defaultBio: 'Essayist and researcher writing on slow technology, books, and independent publishing.',
    sampleName: 'Hannah Reed',
    sampleHandle: 'hannahreed',
    sampleBio: 'Essayist and researcher writing on slow technology, books, and independent publishing.',
    sampleAvatar: '/templates/avatar-writer.webp',
    preview: [
      { id: 'p1', size: '2x1', color: '#FFF7ED', kind: 'link', label: 'Substack' },
      { id: 'p2', size: '2x1', color: '#FDF9E7', kind: 'note', label: 'Quote' },
      { id: 'p3', size: '1x1', color: '#F0F7FF', kind: 'link', label: 'X' },
      { id: 'p4', size: '1x1', color: '#F0F7FF', kind: 'link', label: 'LI' },
      { id: 'p5', size: '2x1', color: '#FFFFFF', kind: 'note', label: 'Reading' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Hannah Reed', type: 'text' },
      {
        key: 'bio',
        label: 'Short Bio',
        placeholder: 'Essayist exploring slow technology & books.',
        type: 'textarea',
      },
      { key: 'newsletterUrl', label: 'Substack URL', placeholder: 'https://yourname.substack.com', type: 'url' },
      { key: 'xUrl', label: 'X / Twitter URL', placeholder: 'https://x.com/yourhandle', type: 'url' },
      { key: 'websiteUrl', label: 'Website URL', placeholder: 'https://hannahreed.org', type: 'url' },
      { key: 'city', label: 'City', placeholder: 'Edinburgh, UK', type: 'city' },
    ],
    build: (handle, values, customProfession) => ({
      displayName: resolveName(values, 'Hannah Reed', handle),
      bio: resolveBio(
        values,
        'Essayist and researcher writing on slow technology, books, and independent publishing.',
        customProfession
      ),
      avatarUrl: '',
      tiles: [
        makeLinkTile(
          'wri-sub',
          0,
          { size: '2x1', x: 0, y: 0 },
          { size: '2x1', x: 0, y: 0 },
          values.newsletterUrl,
          `https://${handle}.substack.com`,
          'substack',
          'Weekly Letter',
          `@${handle}`,
          '18,000+ readers every Sunday'
        ),
        makeQuoteTile(
          'wri-q1',
          1,
          { size: '2x1', x: 2, y: 0 },
          { size: '2x1', x: 0, y: 1 },
          'Clear writing is clear thinking made visible on the page.',
          'William Zinsser',
          'cream'
        ),
        makeLinkTile(
          'wri-x',
          2,
          { size: '1x1', x: 0, y: 1 },
          { size: '1x1', x: 0, y: 2 },
          values.xUrl,
          `https://x.com/${handle}`,
          'x',
          'X',
          `@${handle}`
        ),
        makeLinkTile(
          'wri-li',
          3,
          { size: '1x1', x: 1, y: 1 },
          { size: '1x1', x: 1, y: 2 },
          undefined,
          `https://linkedin.com/in/${handle}`,
          'linkedin',
          'LinkedIn',
          `@${handle}`
        ),
        makeNoteTile(
          'wri-read',
          4,
          { size: '2x1', x: 2, y: 1 },
          { size: '2x1', x: 0, y: 3 },
          'Currently reading',
          'A Pattern Language · Christopher Alexander',
          'white'
        ),
        makeSectionTile('wri-sec-2', 5, 2, 4, 'Featured Essays'),
        makeLinkTile(
          'wri-cov',
          6,
          { size: '2x2', x: 0, y: 3 },
          { size: '2x2', x: 0, y: 5 },
          values.websiteUrl,
          `https://${handle}.org`,
          'website',
          'Notes on Quiet Software',
          'Long-form Monograph',
          'Why humane tools age better than feeds',
          '/templates/writer-cover.webp'
        ),
        makeLinkTile(
          'wri-e2',
          7,
          { size: '2x1', x: 2, y: 3 },
          { size: '2x1', x: 0, y: 7 },
          values.newsletterUrl,
          `https://${handle}.substack.com`,
          'substack',
          'The Architecture of White Space',
          'Issue #48',
          '5 min read'
        ),
        makeLinkTile(
          'wri-pod',
          8,
          { size: '2x1', x: 2, y: 4 },
          { size: '2x1', x: 0, y: 8 },
          undefined,
          'https://open.spotify.com',
          'spotify',
          'Guest Appearance',
          'Longform Podcast',
          'Writing without algorithmic noise'
        ),
        makeSectionTile('wri-sec-3', 9, 5, 9, 'Commonplace Book'),
        makeQuoteTile(
          'wri-q2',
          10,
          { size: '1x2', x: 0, y: 6 },
          { size: '1x2', x: 0, y: 10 },
          'Attention is the rarest and purest form of generosity.',
          'Simone Weil',
          'white'
        ),
        makeQuoteTile(
          'wri-q3',
          11,
          { size: '2x1', x: 1, y: 6 },
          { size: '2x1', x: 0, y: 12 },
          'Write what should not be forgotten.',
          'Isabel Allende',
          'dark'
        ),
        makeMapTile(
          'wri-map',
          12,
          { size: '1x1', x: 3, y: 6 },
          { size: '1x1', x: 1, y: 10 },
          values.city,
          'Edinburgh, UK',
          55.9533,
          -3.1883
        ),
        makeQuoteTile(
          'wri-q4',
          13,
          { size: '2x1', x: 1, y: 7 },
          { size: '2x1', x: 0, y: 13 },
          'Good software, like good prose, removes every piece that does not earn its keep.',
          'Hannah Reed',
          'cream'
        ),
        makeLinkTile(
          'wri-mail',
          14,
          { size: '1x1', x: 3, y: 7 },
          { size: '1x1', x: 1, y: 11 },
          undefined,
          `mailto:hello@${handle}.org`,
          'website',
          'Email',
          'Inquiries'
        ),
      ],
    }),
  },
];

export function getTemplatesForProfession(profession: ProfessionOptionId): BentoTemplate[] {
  if (profession === 'other') {
    return BENTO_TEMPLATES;
  }
  const matched = BENTO_TEMPLATES.filter((template) => template.profession === profession);
  return matched.length > 0 ? matched : BENTO_TEMPLATES;
}

export function getTemplateById(id: string): BentoTemplate | undefined {
  return BENTO_TEMPLATES.find((template) => template.id === id);
}

function buildTemplateShowcase(template: BentoTemplate): TemplateShowcase {
  const built = template.build(template.sampleHandle, {
    displayName: template.sampleName,
    bio: template.sampleBio,
  });
  return {
    id: template.id,
    slug: template.slug,
    profession: template.profession,
    category: template.category,
    name: template.name,
    description: template.description,
    sampleName: template.sampleName,
    sampleHandle: template.sampleHandle,
    sampleBio: template.sampleBio,
    sampleAvatar: template.sampleAvatar,
    tiles: built.tiles,
  };
}

export function getAllTemplateShowcases(): TemplateShowcase[] {
  return BENTO_TEMPLATES.map(buildTemplateShowcase);
}

export function getTemplateShowcaseBySlug(slug: string): TemplateShowcase | undefined {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) {
    return undefined;
  }
  const found = BENTO_TEMPLATES.find(
    (template) =>
      template.slug.toLowerCase() === normalized || template.id.toLowerCase() === normalized
  );
  return found ? buildTemplateShowcase(found) : undefined;
}
