import { PlatformId, Tile, TileSize } from '../types/kurotiles';
import { inspectLinkUrl, PLATFORM_REGISTRY } from './platforms';
import { sanitizeUrl } from './validation';

export type ProfessionOptionId =
  | 'developer'
  | 'designer'
  | 'photographer'
  | 'creator'
  | 'founder'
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
  { id: 'developer', label: 'Developer', subtitle: 'Code, OSS & tooling' },
  { id: 'designer', label: 'Product Designer', subtitle: 'Systems, shots & craft' },
  { id: 'photographer', label: 'Photographer', subtitle: 'Galleries & shoots' },
  { id: 'creator', label: 'Content Creator', subtitle: 'Video, feeds & brand' },
  { id: 'founder', label: 'Founder / Business', subtitle: 'Product, team & press' },
  { id: 'writer', label: 'Writer', subtitle: 'Essays, books & letters' },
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

const AVATAR_DESIGNER = '/assets/images/avatar_portrait_1797776559297.jpg';
const AVATAR_DEVELOPER = '/assets/images/avatar_developer_1797779847186.jpg';
const AVATAR_PHOTOGRAPHER = '/assets/images/avatar_photographer_1797779847166.jpg';
const AVATAR_FOUNDER = '/assets/images/avatar_founder_1797779847251.jpg';
const AVATAR_CREATOR = '/assets/images/avatar_musician_1797779847373.jpg';
const AVATAR_WRITER = '/assets/images/avatar_writer_1797779848599.jpg';

const PHOTO_DESK = '/assets/images/photo_desk_setup_1797776548291.jpg';
const PHOTO_WALK = '/assets/images/photo_city_walk_1797776548567.jpg';
const PHOTO_COFFEE = '/assets/images/photo_coffee_notes_1797776557829.jpg';
const PHOTO_HARDWARE = '/assets/images/photo_product_hardware_1797776550534.jpg';

const CITY_LOOKUP: Array<{ match: string; label: string; latitude: number; longitude: number; zoom: number }> = [
  { match: 'kolkata', label: 'Kolkata, India', latitude: 22.5726, longitude: 88.3639, zoom: 11 },
  { match: 'tokyo', label: 'Tokyo, Japan', latitude: 35.6762, longitude: 139.6503, zoom: 11 },
  { match: 'london', label: 'London, UK', latitude: 51.5072, longitude: -0.1276, zoom: 11 },
  { match: 'lisbon', label: 'Lisbon, Portugal', latitude: 38.7223, longitude: -9.1393, zoom: 11 },
  { match: 'barcelona', label: 'Barcelona, Spain', latitude: 41.3874, longitude: 2.1686, zoom: 11 },
  { match: 'san francisco', label: 'San Francisco, USA', latitude: 37.7749, longitude: -122.4194, zoom: 11 },
  { match: 'new york', label: 'New York, USA', latitude: 40.7128, longitude: -74.006, zoom: 11 },
  { match: 'berlin', label: 'Berlin, Germany', latitude: 52.52, longitude: 13.405, zoom: 11 },
  { match: 'paris', label: 'Paris, France', latitude: 48.8566, longitude: 2.3522, zoom: 11 },
];

function resolveCity(rawCity: string | undefined, fallbackLabel: string, fallbackLat: number, fallbackLng: number) {
  const cleaned = (rawCity || '').trim();
  if (!cleaned) {
    return { label: fallbackLabel, latitude: fallbackLat, longitude: fallbackLng, zoom: 11 };
  }
  const lower = cleaned.toLowerCase();
  const matched = CITY_LOOKUP.find((entry) => lower.includes(entry.match));
  if (matched) {
    return { label: cleaned, latitude: matched.latitude, longitude: matched.longitude, zoom: matched.zoom };
  }
  const hash = cleaned.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return {
    label: cleaned,
    latitude: 12 + (hash % 42),
    longitude: -10 + ((hash * 3) % 110),
    zoom: 11,
  };
}

function makeLinkTile(
  id: string,
  order: number,
  desktopSize: TileSize,
  mobileSize: TileSize,
  rawUrl: string | undefined,
  fallbackUrl: string,
  fallbackPlatform: PlatformId,
  fallbackTitle: string,
  fallbackHandle: string,
  subtitle?: string
): Tile {
  const cleanedUrl = rawUrl?.trim() ? sanitizeUrl(rawUrl) || fallbackUrl : fallbackUrl;
  const inspected = inspectLinkUrl(cleanedUrl);
  const platform = rawUrl?.trim() ? inspected.platform : fallbackPlatform;
  const meta = PLATFORM_REGISTRY[platform];
  const handle =
    rawUrl?.trim()
      ? inspected.suggestedHandle || fallbackHandle
      : fallbackHandle;

  return {
    id,
    type: 'link',
    content: {
      title: fallbackTitle,
      subtitle: subtitle || meta.hostLabel,
      url: cleanedUrl,
      platform,
      handle,
      actionLabel: meta.actionLabel,
      backgroundTint: meta.defaultTint,
    },
    layouts: {
      desktop: { size: desktopSize, order },
      mobile: { size: mobileSize, order },
    },
  };
}

function makePhotoTile(
  id: string,
  order: number,
  desktopSize: TileSize,
  mobileSize: TileSize,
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
      desktop: { size: desktopSize, order },
      mobile: { size: mobileSize, order },
    },
  };
}

function makeNoteTile(
  id: string,
  order: number,
  desktopSize: TileSize,
  mobileSize: TileSize,
  title: string,
  subtitle: string,
  noteTone: 'white' | 'blue' | 'pink' | 'mint' | 'cream' | 'black'
): Tile {
  return {
    id,
    type: 'text',
    content: {
      title,
      subtitle,
      noteTone,
    },
    layouts: {
      desktop: { size: desktopSize, order },
      mobile: { size: mobileSize, order },
    },
  };
}

function makeMapTile(
  id: string,
  order: number,
  desktopSize: TileSize,
  mobileSize: TileSize,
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
      desktop: { size: desktopSize, order },
      mobile: { size: mobileSize, order },
    },
  };
}

function makeSectionTile(id: string, order: number, title: string): Tile {
  return {
    id,
    type: 'section',
    content: { title },
    layouts: {
      desktop: { size: '4x1', order },
      mobile: { size: '2x1', order },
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

function resolveBio(values: TemplateFieldValues, fallback: string, customProfession?: string): string {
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
    id: 'dev-minimal',
    slug: 'developer',
    profession: 'developer',
    category: 'Tech & Dev',
    name: 'Minimal Dev',
    description: 'Clean GitHub card, X updates, city map, and desk shot.',
    defaultDisplayName: 'Alex Mercer',
    defaultBio: 'Software engineer building fast web apps, calm interfaces, and open-source tools.',
    sampleName: 'Alex Mercer',
    sampleHandle: 'alexmercer',
    sampleBio: 'Software engineer building fast web apps, calm interfaces, and open-source tools.',
    sampleAvatar: AVATAR_DEVELOPER,
    preview: [
      { id: 'p1', size: '2x1', color: '#F4F4F5', kind: 'link', label: 'GitHub' },
      { id: 'p2', size: '1x1', color: '#F0F7FF', kind: 'link', label: 'X' },
      { id: 'p3', size: '1x1', color: '#111113', kind: 'dark', label: 'OSS' },
      { id: 'p4', size: '2x1', color: '#E2E8F0', kind: 'photo', label: 'Desk' },
      { id: 'p5', size: '2x1', color: '#DCFCE7', kind: 'map', label: 'Map' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Alex Mercer', type: 'text' },
      { key: 'bio', label: 'Short Bio', placeholder: 'Software engineer building fast web apps.', type: 'textarea' },
      { key: 'githubUrl', label: 'GitHub URL', placeholder: 'https://github.com/yourname', type: 'url' },
      { key: 'xUrl', label: 'X / Twitter URL', placeholder: 'https://x.com/yourhandle', type: 'url' },
      { key: 'portfolioUrl', label: 'Portfolio URL', placeholder: 'https://yoursite.dev', type: 'url' },
      { key: 'city', label: 'City', placeholder: 'Tokyo, Japan', type: 'city' },
    ],
    build: (handle, values) => ({
      displayName: resolveName(values, 'Alex Mercer', handle),
      bio: resolveBio(values, 'Software engineer building fast web apps, calm interfaces, and open-source tools.'),
      avatarUrl: '',
      tiles: [
        makeLinkTile('dev-m-gh', 0, '2x1', '2x1', values.githubUrl, `https://github.com/${handle}`, 'github', 'GitHub', `@${handle}`, 'Open source & experiments'),
        makeLinkTile('dev-m-x', 1, '1x1', '1x1', values.xUrl, `https://x.com/${handle}`, 'x', 'X', `@${handle}`),
        makeNoteTile('dev-m-open', 2, '1x1', '1x1', 'Open to\nbuild', 'TypeScript · Rust', 'black'),
        makePhotoTile('dev-m-desk', 3, '2x1', '2x1', PHOTO_DESK, 'Desk setup 2026'),
        makeMapTile('dev-m-map', 4, '2x1', '2x1', values.city, 'Tokyo, Japan', 35.6762, 139.6503),
        makeLinkTile('dev-m-site', 5, '2x1', '2x1', values.portfolioUrl, `https://${handle}.dev`, 'website', 'Portfolio', `${handle}.dev`, 'Case studies & live demos'),
        makeNoteTile('dev-m-now', 6, '2x1', '2x1', 'Currently building', 'Local-first tools & crisp web interfaces', 'blue'),
      ],
    }),
  },
  {
    id: 'dev-oss',
    slug: 'open-source',
    profession: 'developer',
    category: 'Tech & Dev',
    name: 'Open Source Showcase',
    description: 'Highlight pinned projects, GitHub activity, and technical links.',
    defaultDisplayName: 'Kenji Sato',
    defaultBio: 'Systems engineer maintaining open-source developer tooling and local-first libraries.',
    sampleName: 'Kenji Sato',
    sampleHandle: 'kenjisato',
    sampleBio: 'Systems engineer maintaining open-source developer tooling and local-first libraries.',
    sampleAvatar: AVATAR_DEVELOPER,
    preview: [
      { id: 'p1', size: '2x2', color: '#111113', kind: 'dark', label: 'Repos' },
      { id: 'p2', size: '2x1', color: '#F4F4F5', kind: 'link', label: 'GitHub' },
      { id: 'p3', size: '1x1', color: '#F0F7FF', kind: 'link', label: 'LinkedIn' },
      { id: 'p4', size: '1x1', color: '#FFF7ED', kind: 'link', label: 'Substack' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Kenji Sato', type: 'text' },
      { key: 'bio', label: 'Short Bio', placeholder: 'Systems engineer maintaining OSS tooling.', type: 'textarea' },
      { key: 'githubUrl', label: 'GitHub URL', placeholder: 'https://github.com/yourname', type: 'url' },
      { key: 'linkedinUrl', label: 'LinkedIn URL', placeholder: 'https://linkedin.com/in/yourname', type: 'url' },
      { key: 'blogUrl', label: 'Technical Blog / Newsletter', placeholder: 'https://yourname.substack.com', type: 'url' },
    ],
    build: (handle, values) => ({
      displayName: resolveName(values, 'Kenji Sato', handle),
      bio: resolveBio(values, 'Systems engineer maintaining open-source developer tooling and local-first libraries.'),
      avatarUrl: '',
      tiles: [
        makeNoteTile('dev-o-repos', 0, '2x2', '2x1', 'Shipping small,\nfast libraries', 'gridkit-react · tiny-webp · edge-kv-cli', 'black'),
        makeLinkTile('dev-o-gh', 1, '2x1', '2x1', values.githubUrl, `https://github.com/${handle}`, 'github', 'GitHub', `@${handle}`, 'Sponsor & star projects'),
        makeLinkTile('dev-o-li', 2, '1x1', '1x1', values.linkedinUrl, `https://linkedin.com/in/${handle}`, 'linkedin', 'LinkedIn', `@${handle}`),
        makeLinkTile('dev-o-sub', 3, '1x1', '1x1', values.blogUrl, `https://${handle}.substack.com`, 'substack', 'Notes', 'Engineering log'),
        makeSectionTile('dev-o-sec', 4, 'Setup & Stack'),
        makePhotoTile('dev-o-desk', 5, '2x1', '2x1', PHOTO_DESK, 'Home lab & dotfiles'),
        makeNoteTile('dev-o-stack', 6, '2x1', '2x1', 'Current stack', 'TypeScript, React 19, Go, Postgres, WebGL', 'blue'),
      ],
    }),
  },
  {
    id: 'dev-builder',
    slug: 'indie-builder',
    profession: 'developer',
    category: 'Tech & Dev',
    name: 'Indie Builder',
    description: 'Compact product showcase mixed with changelog notes and socials.',
    defaultDisplayName: 'Samir Patel',
    defaultBio: 'Building calm, useful software products in public. One shipped experiment at a time.',
    sampleName: 'Samir Patel',
    sampleHandle: 'samirpatel',
    sampleBio: 'Building calm, useful software products in public. One shipped experiment at a time.',
    sampleAvatar: AVATAR_FOUNDER,
    preview: [
      { id: 'p1', size: '2x1', color: '#E2E8F0', kind: 'photo', label: 'App' },
      { id: 'p2', size: '1x1', color: '#F0F7FF', kind: 'link', label: 'X' },
      { id: 'p3', size: '1x1', color: '#FEFCE8', kind: 'note', label: 'Log' },
      { id: 'p4', size: '1x1', color: '#F4F4F5', kind: 'link', label: 'GH' },
      { id: 'p5', size: '1x1', color: '#DCFCE7', kind: 'link', label: 'Web' },
      { id: 'p6', size: '2x1', color: '#111113', kind: 'dark', label: 'Say hi' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Samir Patel', type: 'text' },
      { key: 'bio', label: 'Short Bio', placeholder: 'Building calm software products in public.', type: 'textarea' },
      { key: 'productUrl', label: 'Main Product URL', placeholder: 'https://yourproduct.app', type: 'url' },
      { key: 'githubUrl', label: 'GitHub URL', placeholder: 'https://github.com/yourname', type: 'url' },
      { key: 'xUrl', label: 'X / Twitter URL', placeholder: 'https://x.com/yourhandle', type: 'url' },
    ],
    build: (handle, values) => ({
      displayName: resolveName(values, 'Samir Patel', handle),
      bio: resolveBio(values, 'Building calm, useful software products in public. One shipped experiment at a time.'),
      avatarUrl: '',
      tiles: [
        makePhotoTile('dev-b-app', 0, '2x1', '2x1', PHOTO_HARDWARE, 'Latest launch'),
        makeLinkTile('dev-b-x', 1, '1x1', '1x1', values.xUrl, `https://x.com/${handle}`, 'x', 'X', `@${handle}`),
        makeNoteTile('dev-b-log', 2, '1x1', '1x1', 'Building\nin public', 'Weekly changelogs', 'cream'),
        makeLinkTile('dev-b-gh', 3, '1x1', '1x1', values.githubUrl, `https://github.com/${handle}`, 'github', 'GitHub', `@${handle}`),
        makeLinkTile('dev-b-prod', 4, '1x1', '1x1', values.productUrl, `https://${handle}.app`, 'website', 'Product', 'Try it live'),
        makeNoteTile('dev-b-hi', 5, '2x1', '2x1', 'Always happy to chat about products', 'Open for advising & collaborations', 'black'),
      ],
    }),
  },
  {
    id: 'des-portfolio',
    slug: 'designer',
    profession: 'designer',
    category: 'Art & Design',
    name: 'Visual Portfolio',
    description: 'Image-forward bento grid paired with Dribbble, X, and availability.',
    defaultDisplayName: 'Ananya Sen',
    defaultBio: 'Product designer crafting quiet interfaces, design systems, and tactile interactions.',
    sampleName: 'Ananya Sen',
    sampleHandle: 'ananyasen',
    sampleBio: 'Product designer crafting quiet interfaces, design systems, and tactile interactions.',
    sampleAvatar: AVATAR_DESIGNER,
    preview: [
      { id: 'p1', size: '2x2', color: '#E2E8F0', kind: 'photo', label: 'Work' },
      { id: 'p2', size: '1x1', color: '#FFF0F5', kind: 'link', label: 'Dribbble' },
      { id: 'p3', size: '1x1', color: '#111113', kind: 'dark', label: 'Hire' },
      { id: 'p4', size: '2x1', color: '#DCFCE7', kind: 'map', label: 'Map' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Ananya Sen', type: 'text' },
      { key: 'bio', label: 'Short Bio', placeholder: 'Product designer crafting quiet interfaces.', type: 'textarea' },
      { key: 'dribbbleUrl', label: 'Dribbble URL', placeholder: 'https://dribbble.com/yourname', type: 'url' },
      { key: 'xUrl', label: 'X / Twitter URL', placeholder: 'https://x.com/yourhandle', type: 'url' },
      { key: 'portfolioUrl', label: 'Portfolio Website', placeholder: 'https://yourname.design', type: 'url' },
      { key: 'city', label: 'City', placeholder: 'Kolkata, India', type: 'city' },
    ],
    build: (handle, values) => ({
      displayName: resolveName(values, 'Ananya Sen', handle),
      bio: resolveBio(values, 'Product designer crafting quiet interfaces, design systems, and tactile interactions.'),
      avatarUrl: '',
      tiles: [
        makePhotoTile('des-p-hero', 0, '2x2', '2x1', PHOTO_HARDWARE, 'Selected Work · 2026'),
        makeLinkTile('des-p-dr', 1, '1x1', '1x1', values.dribbbleUrl, `https://dribbble.com/${handle}`, 'dribbble', 'Dribbble', `@${handle}`),
        makeNoteTile('des-p-avail', 2, '1x1', '1x1', 'Open to\nWork', 'Q1 roles & sprints', 'black'),
        makeMapTile('des-p-map', 3, '2x1', '2x1', values.city, 'Kolkata, India', 22.5726, 88.3639),
        makeLinkTile('des-p-web', 4, '2x1', '2x1', values.portfolioUrl, `https://${handle}.design`, 'website', 'Case Studies', `${handle}.design`, 'Full project breakdowns'),
        makeLinkTile('des-p-x', 5, '2x1', '2x1', values.xUrl, `https://x.com/${handle}`, 'x', 'Design Notes', `@${handle}`, 'Daily UI explorations'),
      ],
    }),
  },
  {
    id: 'des-systems',
    slug: 'design-systems',
    profession: 'designer',
    category: 'Art & Design',
    name: 'Design Systems Lead',
    description: 'Structured case-study rhythm with LinkedIn, notes, and studio setup.',
    defaultDisplayName: 'Maya Lin',
    defaultBio: 'Staff designer specializing in multi-brand design systems and accessibility craft.',
    sampleName: 'Maya Lin',
    sampleHandle: 'mayalin',
    sampleBio: 'Staff designer specializing in multi-brand design systems and accessibility craft.',
    sampleAvatar: AVATAR_DESIGNER,
    preview: [
      { id: 'p1', size: '2x1', color: '#E2E8F0', kind: 'photo', label: 'Tokens' },
      { id: 'p2', size: '2x1', color: '#F0F7FF', kind: 'link', label: 'LinkedIn' },
      { id: 'p3', size: '1x1', color: '#FFF0F5', kind: 'link', label: 'Shots' },
      { id: 'p4', size: '2x1', color: '#FEFCE8', kind: 'note', label: 'Notes' },
      { id: 'p5', size: '1x1', color: '#F4F4F5', kind: 'link', label: 'GitHub' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Maya Lin', type: 'text' },
      { key: 'bio', label: 'Short Bio', placeholder: 'Staff designer specializing in design systems.', type: 'textarea' },
      { key: 'linkedinUrl', label: 'LinkedIn URL', placeholder: 'https://linkedin.com/in/yourname', type: 'url' },
      { key: 'dribbbleUrl', label: 'Dribbble URL', placeholder: 'https://dribbble.com/yourname', type: 'url' },
      { key: 'githubUrl', label: 'GitHub URL', placeholder: 'https://github.com/yourname', type: 'url' },
    ],
    build: (handle, values) => ({
      displayName: resolveName(values, 'Maya Lin', handle),
      bio: resolveBio(values, 'Staff designer specializing in multi-brand design systems and accessibility craft.'),
      avatarUrl: '',
      tiles: [
        makePhotoTile('des-s-desk', 0, '2x1', '2x1', PHOTO_DESK, 'System workspace'),
        makeLinkTile('des-s-li', 1, '2x1', '2x1', values.linkedinUrl, `https://linkedin.com/in/${handle}`, 'linkedin', 'LinkedIn', `@${handle}`, 'Leadership & advisory'),
        makeLinkTile('des-s-dr', 2, '1x1', '1x1', values.dribbbleUrl, `https://dribbble.com/${handle}`, 'dribbble', 'Components', `@${handle}`),
        makeNoteTile('des-s-note', 3, '2x1', '2x1', 'Systems should feel invisible', 'Writing on tokens, grids & craft', 'cream'),
        makeLinkTile('des-s-gh', 4, '1x1', '1x1', values.githubUrl, `https://github.com/${handle}`, 'github', 'GitHub', 'UI tokens'),
      ],
    }),
  },
  {
    id: 'des-studio',
    slug: 'design-studio',
    profession: 'designer',
    category: 'Art & Design',
    name: 'Studio & Services',
    description: 'Showcase your creative offerings, portfolio site, and contact callout.',
    defaultDisplayName: 'Leo Vance',
    defaultBio: 'Independent brand & web designer partnering with early-stage founders.',
    sampleName: 'Leo Vance',
    sampleHandle: 'leovance',
    sampleBio: 'Independent brand & web designer partnering with early-stage founders.',
    sampleAvatar: AVATAR_CREATOR,
    preview: [
      { id: 'p1', size: '2x1', color: '#111113', kind: 'dark', label: 'Book' },
      { id: 'p2', size: '2x1', color: '#E2E8F0', kind: 'photo', label: 'Studio' },
      { id: 'p3', size: '2x1', color: '#FFFFFF', kind: 'note', label: 'Services' },
      { id: 'p4', size: '1x1', color: '#FFF0F5', kind: 'link', label: 'IG' },
      { id: 'p5', size: '1x1', color: '#F0F7FF', kind: 'link', label: 'Web' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Leo Vance', type: 'text' },
      { key: 'bio', label: 'Short Bio', placeholder: 'Independent brand & web designer.', type: 'textarea' },
      { key: 'portfolioUrl', label: 'Studio Website', placeholder: 'https://yourstudio.co', type: 'url' },
      { key: 'instagramUrl', label: 'Instagram URL', placeholder: 'https://instagram.com/yourstudio', type: 'url' },
      { key: 'xUrl', label: 'X / Twitter URL', placeholder: 'https://x.com/yourstudio', type: 'url' },
    ],
    build: (handle, values) => ({
      displayName: resolveName(values, 'Leo Vance', handle),
      bio: resolveBio(values, 'Independent brand & web designer partnering with early-stage founders.'),
      avatarUrl: '',
      tiles: [
        makeNoteTile('des-st-book', 0, '2x1', '2x1', 'Booking 2 clients for next month', 'Brand identity, landing pages & systems', 'black'),
        makePhotoTile('des-st-img', 1, '2x1', '2x1', PHOTO_COFFEE, 'Studio moodboard'),
        makeNoteTile('des-st-srv', 2, '2x1', '2x1', 'Sprints & Retainers', '1-week design sprint · Full brand kit · Launch site', 'white'),
        makeLinkTile('des-st-ig', 3, '1x1', '1x1', values.instagramUrl, `https://instagram.com/${handle}`, 'instagram', 'Instagram', `@${handle}`),
        makeLinkTile('des-st-web', 4, '1x1', '1x1', values.portfolioUrl, `https://${handle}.co`, 'website', 'Studio', 'View work'),
        makeLinkTile('des-st-x', 5, '2x1', '2x1', values.xUrl, `https://x.com/${handle}`, 'x', 'X', `@${handle}`, 'Process notes & launches'),
      ],
    }),
  },
  {
    id: 'photo-gallery',
    slug: 'photographer',
    profession: 'photographer',
    category: 'Art & Design',
    name: 'Editorial Gallery',
    description: 'Generous photo tiles front and center with Instagram and city map.',
    defaultDisplayName: 'Mila Hart',
    defaultBio: 'Portrait and travel photographer capturing quiet morning light and honest frames.',
    sampleName: 'Mila Hart',
    sampleHandle: 'milahart',
    sampleBio: 'Portrait and travel photographer capturing quiet morning light and honest frames.',
    sampleAvatar: AVATAR_PHOTOGRAPHER,
    preview: [
      { id: 'p1', size: '2x2', color: '#E2E8F0', kind: 'photo', label: 'Series' },
      { id: 'p2', size: '2x1', color: '#FFF0F5', kind: 'link', label: 'Instagram' },
      { id: 'p3', size: '1x1', color: '#E2E8F0', kind: 'photo', label: 'Frame' },
      { id: 'p4', size: '1x1', color: '#DCFCE7', kind: 'map', label: 'Map' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Mila Hart', type: 'text' },
      { key: 'bio', label: 'Short Bio', placeholder: 'Portrait & travel photographer.', type: 'textarea' },
      { key: 'instagramUrl', label: 'Instagram URL', placeholder: 'https://instagram.com/yourhandle', type: 'url' },
      { key: 'portfolioUrl', label: 'Portfolio URL', placeholder: 'https://yourphoto.studio', type: 'url' },
      { key: 'city', label: 'Based In', placeholder: 'Lisbon, Portugal', type: 'city' },
    ],
    build: (handle, values) => ({
      displayName: resolveName(values, 'Mila Hart', handle),
      bio: resolveBio(values, 'Portrait and travel photographer capturing quiet morning light and honest frames.'),
      avatarUrl: '',
      tiles: [
        makePhotoTile('pho-g-main', 0, '2x2', '2x1', PHOTO_WALK, 'Lisbon, 6 am'),
        makeLinkTile('pho-g-ig', 1, '2x1', '2x1', values.instagramUrl, `https://instagram.com/${handle}`, 'instagram', 'Instagram', `@${handle}`, 'Daily frames & film rolls'),
        makePhotoTile('pho-g-sub', 2, '1x1', '1x1', PHOTO_COFFEE, 'Morning light'),
        makeMapTile('pho-g-map', 3, '1x1', '1x1', values.city, 'Lisbon, Portugal', 38.7223, -9.1393),
        makeLinkTile('pho-g-web', 4, '2x1', '2x1', values.portfolioUrl, `https://${handle}.studio`, 'website', 'Full Archive', 'Prints & galleries'),
        makeNoteTile('pho-g-book', 5, '2x1', '2x1', 'Booking editorial shoots', 'Portraits, travel & brand stories', 'black'),
      ],
    }),
  },
  {
    id: 'photo-booking',
    slug: 'film-booking',
    profession: 'photographer',
    category: 'Art & Design',
    name: 'Booking & Film',
    description: 'Session notes, social channels, and featured film frame strip.',
    defaultDisplayName: 'Noah Brooks',
    defaultBio: '35mm and digital photographer available for portraits, events, and brand shoots.',
    sampleName: 'Noah Brooks',
    sampleHandle: 'noahbrooks',
    sampleBio: '35mm and digital photographer available for portraits, events, and brand shoots.',
    sampleAvatar: AVATAR_PHOTOGRAPHER,
    preview: [
      { id: 'p1', size: '2x1', color: '#E2E8F0', kind: 'photo', label: '35mm' },
      { id: 'p2', size: '2x1', color: '#111113', kind: 'dark', label: 'Book' },
      { id: 'p3', size: '1x1', color: '#FFF0F5', kind: 'link', label: 'IG' },
      { id: 'p4', size: '1x1', color: '#F4F4F5', kind: 'link', label: 'TikTok' },
      { id: 'p5', size: '2x1', color: '#FFFFFF', kind: 'note', label: 'Rates' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Noah Brooks', type: 'text' },
      { key: 'bio', label: 'Short Bio', placeholder: 'Available for portraits and brand shoots.', type: 'textarea' },
      { key: 'instagramUrl', label: 'Instagram URL', placeholder: 'https://instagram.com/yourhandle', type: 'url' },
      { key: 'tiktokUrl', label: 'TikTok URL', placeholder: 'https://tiktok.com/@yourhandle', type: 'url' },
      { key: 'city', label: 'City', placeholder: 'London, UK', type: 'city' },
    ],
    build: (handle, values) => ({
      displayName: resolveName(values, 'Noah Brooks', handle),
      bio: resolveBio(values, '35mm and digital photographer available for portraits, events, and brand shoots.'),
      avatarUrl: '',
      tiles: [
        makePhotoTile('pho-b-1', 0, '2x1', '2x1', PHOTO_WALK, 'Film series · 35mm'),
        makeNoteTile('pho-b-cta', 1, '2x1', '2x1', 'Book a session', 'Portraits, editorial & commercial', 'black'),
        makeLinkTile('pho-b-ig', 2, '1x1', '1x1', values.instagramUrl, `https://instagram.com/${handle}`, 'instagram', 'Instagram', `@${handle}`),
        makeLinkTile('pho-b-tt', 3, '1x1', '1x1', values.tiktokUrl, `https://tiktok.com/@${handle}`, 'tiktok', 'TikTok', `@${handle}`),
        makeNoteTile('pho-b-rates', 4, '2x1', '2x1', 'Sessions & Prints', 'Portrait 1 hr · Half-day brand shoot · Full editorial day', 'white'),
        makeMapTile('pho-b-map', 5, '2x1', '2x1', values.city, 'London, UK', 51.5072, -0.1276),
      ],
    }),
  },
  {
    id: 'creator-social',
    slug: 'creator',
    profession: 'creator',
    category: 'Creators',
    name: 'Video & Social Hub',
    description: 'Connect YouTube, TikTok, Instagram, and Spotify in one vibrant grid.',
    defaultDisplayName: 'Kai Rivera',
    defaultBio: 'Making short films, gear breakdowns, and weekly deep dives on creative tools.',
    sampleName: 'Kai Rivera',
    sampleHandle: 'kairivera',
    sampleBio: 'Making short films, gear breakdowns, and weekly deep dives on creative tools.',
    sampleAvatar: AVATAR_CREATOR,
    preview: [
      { id: 'p1', size: '2x1', color: '#FEF2F2', kind: 'link', label: 'YouTube' },
      { id: 'p2', size: '1x1', color: '#FFF0F5', kind: 'link', label: 'IG' },
      { id: 'p3', size: '1x1', color: '#F4F4F5', kind: 'link', label: 'TikTok' },
      { id: 'p4', size: '2x1', color: '#F0FDF4', kind: 'link', label: 'Spotify' },
      { id: 'p5', size: '2x1', color: '#E2E8F0', kind: 'photo', label: 'Reel' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Kai Rivera', type: 'text' },
      { key: 'bio', label: 'Short Bio', placeholder: 'Making videos on gear, tools & creativity.', type: 'textarea' },
      { key: 'youtubeUrl', label: 'YouTube URL', placeholder: 'https://youtube.com/@yourchannel', type: 'url' },
      { key: 'instagramUrl', label: 'Instagram URL', placeholder: 'https://instagram.com/yourhandle', type: 'url' },
      { key: 'tiktokUrl', label: 'TikTok URL', placeholder: 'https://tiktok.com/@yourhandle', type: 'url' },
      { key: 'spotifyUrl', label: 'Spotify / Podcast URL', placeholder: 'https://open.spotify.com/show/...', type: 'url' },
    ],
    build: (handle, values) => ({
      displayName: resolveName(values, 'Kai Rivera', handle),
      bio: resolveBio(values, 'Making short films, gear breakdowns, and weekly deep dives on creative tools.'),
      avatarUrl: '',
      tiles: [
        makeLinkTile('cre-v-yt', 0, '2x1', '2x1', values.youtubeUrl, `https://youtube.com/@${handle}`, 'youtube', 'YouTube', `@${handle}`, 'New video every Sunday'),
        makeLinkTile('cre-v-ig', 1, '1x1', '1x1', values.instagramUrl, `https://instagram.com/${handle}`, 'instagram', 'Instagram', `@${handle}`),
        makeLinkTile('cre-v-tt', 2, '1x1', '1x1', values.tiktokUrl, `https://tiktok.com/@${handle}`, 'tiktok', 'TikTok', `@${handle}`),
        makeLinkTile('cre-v-sp', 3, '2x1', '2x1', values.spotifyUrl, 'https://open.spotify.com', 'spotify', 'Podcast', `@${handle}`, 'Weekly creator chats'),
        makePhotoTile('cre-v-img', 4, '2x1', '2x1', PHOTO_HARDWARE, 'Favorite desk gear'),
      ],
    }),
  },
  {
    id: 'creator-starter',
    slug: 'creator-starter',
    profession: 'creator',
    category: 'Creators',
    name: 'Creator Starter',
    description: 'Balanced hub for newsletter, sponsorships, and top social links.',
    defaultDisplayName: 'Zoe Park',
    defaultBio: 'Independent creator sharing honest tutorials, templates, and behind-the-scenes clips.',
    sampleName: 'Zoe Park',
    sampleHandle: 'zoepark',
    sampleBio: 'Independent creator sharing honest tutorials, templates, and behind-the-scenes clips.',
    sampleAvatar: AVATAR_DESIGNER,
    preview: [
      { id: 'p1', size: '2x1', color: '#E2E8F0', kind: 'photo', label: 'Drop' },
      { id: 'p2', size: '2x1', color: '#FFF7ED', kind: 'link', label: 'Letter' },
      { id: 'p3', size: '1x1', color: '#F0F7FF', kind: 'link', label: 'X' },
      { id: 'p4', size: '1x1', color: '#EEF2FF', kind: 'link', label: 'Discord' },
      { id: 'p5', size: '2x1', color: '#111113', kind: 'dark', label: 'Sponsors' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Zoe Park', type: 'text' },
      { key: 'bio', label: 'Short Bio', placeholder: 'Sharing tutorials, templates & clips.', type: 'textarea' },
      { key: 'newsletterUrl', label: 'Newsletter URL', placeholder: 'https://yourname.substack.com', type: 'url' },
      { key: 'xUrl', label: 'X / Twitter URL', placeholder: 'https://x.com/yourhandle', type: 'url' },
      { key: 'discordUrl', label: 'Community / Discord URL', placeholder: 'https://discord.gg/yourserver', type: 'url' },
    ],
    build: (handle, values) => ({
      displayName: resolveName(values, 'Zoe Park', handle),
      bio: resolveBio(values, 'Independent creator sharing honest tutorials, templates, and behind-the-scenes clips.'),
      avatarUrl: '',
      tiles: [
        makePhotoTile('cre-s-img', 0, '2x1', '2x1', PHOTO_DESK, 'Behind the scenes'),
        makeLinkTile('cre-s-sub', 1, '2x1', '2x1', values.newsletterUrl, `https://${handle}.substack.com`, 'substack', 'Newsletter', `@${handle}`, 'Free weekly issue'),
        makeLinkTile('cre-s-x', 2, '1x1', '1x1', values.xUrl, `https://x.com/${handle}`, 'x', 'X', `@${handle}`),
        makeLinkTile('cre-s-dc', 3, '1x1', '1x1', values.discordUrl, 'https://discord.gg', 'discord', 'Community', 'Join us'),
        makeNoteTile('cre-s-biz', 4, '2x1', '2x1', 'Partnerships & sponsorships', 'Reach out for collaborations', 'black'),
      ],
    }),
  },
  {
    id: 'founder-metrics',
    slug: 'founder',
    profession: 'founder',
    category: 'Founders',
    name: 'Company & Metrics',
    description: 'Highlight your startup link, traction notes, LinkedIn, and HQ city.',
    defaultDisplayName: 'Darius Cole',
    defaultBio: 'Co-founder & CEO building calm B2B software with a small, focused team.',
    sampleName: 'Darius Cole',
    sampleHandle: 'dariuscole',
    sampleBio: 'Co-founder & CEO building calm B2B software with a small, focused team.',
    sampleAvatar: AVATAR_FOUNDER,
    preview: [
      { id: 'p1', size: '2x1', color: '#E2E8F0', kind: 'photo', label: 'HQ' },
      { id: 'p2', size: '1x1', color: '#F0F7FF', kind: 'note', label: '420+' },
      { id: 'p3', size: '1x1', color: '#F0FDF4', kind: 'note', label: 'Live' },
      { id: 'p4', size: '2x1', color: '#F0F7FF', kind: 'link', label: 'LinkedIn' },
      { id: 'p5', size: '2x1', color: '#111113', kind: 'dark', label: 'Intro' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Darius Cole', type: 'text' },
      { key: 'bio', label: 'Short Bio', placeholder: 'Co-founder & CEO building calm software.', type: 'textarea' },
      { key: 'companyUrl', label: 'Company Website', placeholder: 'https://yourcompany.com', type: 'url' },
      { key: 'linkedinUrl', label: 'LinkedIn URL', placeholder: 'https://linkedin.com/in/yourname', type: 'url' },
      { key: 'xUrl', label: 'X / Twitter URL', placeholder: 'https://x.com/yourhandle', type: 'url' },
      { key: 'city', label: 'HQ City', placeholder: 'San Francisco, USA', type: 'city' },
    ],
    build: (handle, values) => ({
      displayName: resolveName(values, 'Darius Cole', handle),
      bio: resolveBio(values, 'Co-founder & CEO building calm B2B software with a small, focused team.'),
      avatarUrl: '',
      tiles: [
        makePhotoTile('fnd-m-hq', 0, '2x1', '2x1', PHOTO_DESK, 'Company HQ'),
        makeNoteTile('fnd-m-stat1', 1, '1x1', '1x1', '420+', 'Active teams', 'blue'),
        makeNoteTile('fnd-m-stat2', 2, '1x1', '1x1', 'v2.0', 'Now live', 'mint'),
        makeLinkTile('fnd-m-li', 3, '2x1', '2x1', values.linkedinUrl, `https://linkedin.com/in/${handle}`, 'linkedin', 'LinkedIn', `@${handle}`, 'Updates & hiring notes'),
        makeNoteTile('fnd-m-call', 4, '2x1', '2x1', 'Book an intro call', 'Founders, investors & early hires welcome', 'black'),
        makeLinkTile('fnd-m-co', 5, '2x1', '2x1', values.companyUrl, `https://${handle}.com`, 'website', 'Company', 'Visit site', 'Product overview & careers'),
        makeMapTile('fnd-m-map', 6, '2x1', '2x1', values.city, 'San Francisco, USA', 37.7749, -122.4194),
      ],
    }),
  },
  {
    id: 'founder-operator',
    slug: 'operator',
    profession: 'founder',
    category: 'Founders',
    name: 'Operator Profile',
    description: 'Minimal executive card focused on writing, LinkedIn, and advising.',
    defaultDisplayName: 'Elena Novak',
    defaultBio: 'Product operator, angel investor, and advisor to seed-stage teams.',
    sampleName: 'Elena Novak',
    sampleHandle: 'elenanovak',
    sampleBio: 'Product operator, angel investor, and advisor to seed-stage teams.',
    sampleAvatar: AVATAR_WRITER,
    preview: [
      { id: 'p1', size: '2x1', color: '#F0F7FF', kind: 'link', label: 'LinkedIn' },
      { id: 'p2', size: '2x1', color: '#FFF7ED', kind: 'link', label: 'Substack' },
      { id: 'p3', size: '2x1', color: '#FFFFFF', kind: 'note', label: 'Focus' },
      { id: 'p4', size: '1x1', color: '#F0F7FF', kind: 'link', label: 'X' },
      { id: 'p5', size: '1x1', color: '#111113', kind: 'dark', label: 'Email' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Elena Novak', type: 'text' },
      { key: 'bio', label: 'Short Bio', placeholder: 'Operator & advisor to seed-stage teams.', type: 'textarea' },
      { key: 'linkedinUrl', label: 'LinkedIn URL', placeholder: 'https://linkedin.com/in/yourname', type: 'url' },
      { key: 'newsletterUrl', label: 'Newsletter URL', placeholder: 'https://yourname.substack.com', type: 'url' },
      { key: 'xUrl', label: 'X / Twitter URL', placeholder: 'https://x.com/yourhandle', type: 'url' },
    ],
    build: (handle, values) => ({
      displayName: resolveName(values, 'Elena Novak', handle),
      bio: resolveBio(values, 'Product operator, angel investor, and advisor to seed-stage teams.'),
      avatarUrl: '',
      tiles: [
        makeLinkTile('fnd-o-li', 0, '2x1', '2x1', values.linkedinUrl, `https://linkedin.com/in/${handle}`, 'linkedin', 'LinkedIn', `@${handle}`, 'Connect for partnerships'),
        makeLinkTile('fnd-o-sub', 1, '2x1', '2x1', values.newsletterUrl, `https://${handle}.substack.com`, 'substack', 'Field Notes', `@${handle}`, 'Monthly operator essays'),
        makeNoteTile('fnd-o-focus', 2, '2x1', '2x1', 'What I back', 'Dev tools, workflow software & small calm teams', 'white'),
        makeLinkTile('fnd-o-x', 3, '1x1', '1x1', values.xUrl, `https://x.com/${handle}`, 'x', 'X', `@${handle}`),
        makeNoteTile('fnd-o-cta', 4, '1x1', '1x1', 'Say\nhello', 'Advisory slots', 'black'),
      ],
    }),
  },
  {
    id: 'writer-monograph',
    slug: 'writer',
    profession: 'writer',
    category: 'Writing',
    name: 'Essayist Monograph',
    description: 'Calm reading layout with featured essay photo, quote, and Substack.',
    defaultDisplayName: 'Hannah Reed',
    defaultBio: 'Essayist exploring slow technology, interface craft, and independent publishing.',
    sampleName: 'Hannah Reed',
    sampleHandle: 'hannahreed',
    sampleBio: 'Essayist exploring slow technology, interface craft, and independent publishing.',
    sampleAvatar: AVATAR_WRITER,
    preview: [
      { id: 'p1', size: '2x1', color: '#E2E8F0', kind: 'photo', label: 'Essay' },
      { id: 'p2', size: '2x1', color: '#FFFBEB', kind: 'note', label: 'Quote' },
      { id: 'p3', size: '2x1', color: '#FFF7ED', kind: 'link', label: 'Substack' },
      { id: 'p4', size: '2x1', color: '#FFFFFF', kind: 'note', label: 'Archive' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Hannah Reed', type: 'text' },
      { key: 'bio', label: 'Short Bio', placeholder: 'Essayist exploring slow technology & craft.', type: 'textarea' },
      { key: 'newsletterUrl', label: 'Substack / Newsletter URL', placeholder: 'https://yourname.substack.com', type: 'url' },
      { key: 'xUrl', label: 'X / Twitter URL', placeholder: 'https://x.com/yourhandle', type: 'url' },
      { key: 'websiteUrl', label: 'Personal Website', placeholder: 'https://yourname.com', type: 'url' },
    ],
    build: (handle, values) => ({
      displayName: resolveName(values, 'Hannah Reed', handle),
      bio: resolveBio(values, 'Essayist exploring slow technology, interface craft, and independent publishing.'),
      avatarUrl: '',
      tiles: [
        makePhotoTile('wri-m-img', 0, '2x1', '2x1', PHOTO_COFFEE, 'Notes on Calm Tools'),
        makeNoteTile('wri-m-quote', 1, '2x1', '2x1', '“Good software feels like a quiet room you want to return to.”', 'Issue #48 · Weekly letter', 'cream'),
        makeLinkTile('wri-m-sub', 2, '2x1', '2x1', values.newsletterUrl, `https://${handle}.substack.com`, 'substack', 'Weekly Letter', `@${handle}`, 'Long-form essays'),
        makeNoteTile('wri-m-arc', 3, '2x1', '2x1', 'Selected Essays', 'Why small software lasts · Designing without noise', 'white'),
        makeLinkTile('wri-m-x', 4, '2x1', '2x1', values.xUrl, `https://x.com/${handle}`, 'x', 'Reading Notes', `@${handle}`),
        makeLinkTile('wri-m-web', 5, '2x1', '2x1', values.websiteUrl, `https://${handle}.com`, 'website', 'Archive', 'All publications'),
      ],
    }),
  },
  {
    id: 'writer-newsletter',
    slug: 'newsletter-club',
    profession: 'writer',
    category: 'Writing',
    name: 'Newsletter & Club',
    description: 'Pair your Substack publication with a reader Discord and city map.',
    defaultDisplayName: 'Clara Morales',
    defaultBio: 'Writer, researcher, and host of a quiet weekly book & essay club.',
    sampleName: 'Clara Morales',
    sampleHandle: 'claramorales',
    sampleBio: 'Writer, researcher, and host of a quiet weekly book & essay club.',
    sampleAvatar: AVATAR_WRITER,
    preview: [
      { id: 'p1', size: '2x1', color: '#FFF7ED', kind: 'link', label: 'Substack' },
      { id: 'p2', size: '2x1', color: '#EEF2FF', kind: 'link', label: 'Discord' },
      { id: 'p3', size: '1x1', color: '#FEFCE8', kind: 'note', label: 'Now' },
      { id: 'p4', size: '1x1', color: '#F0F7FF', kind: 'link', label: 'X' },
      { id: 'p5', size: '2x1', color: '#DCFCE7', kind: 'map', label: 'Map' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Clara Morales', type: 'text' },
      { key: 'bio', label: 'Short Bio', placeholder: 'Writer & host of a weekly reader club.', type: 'textarea' },
      { key: 'newsletterUrl', label: 'Substack URL', placeholder: 'https://yourname.substack.com', type: 'url' },
      { key: 'discordUrl', label: 'Reader Club / Discord URL', placeholder: 'https://discord.gg/yourclub', type: 'url' },
      { key: 'xUrl', label: 'X / Twitter URL', placeholder: 'https://x.com/yourhandle', type: 'url' },
      { key: 'city', label: 'City', placeholder: 'London, UK', type: 'city' },
    ],
    build: (handle, values) => ({
      displayName: resolveName(values, 'Clara Morales', handle),
      bio: resolveBio(values, 'Writer, researcher, and host of a quiet weekly book & essay club.'),
      avatarUrl: '',
      tiles: [
        makeLinkTile('wri-n-sub', 0, '2x1', '2x1', values.newsletterUrl, `https://${handle}.substack.com`, 'substack', 'Newsletter', `@${handle}`, 'Published every Tuesday'),
        makeLinkTile('wri-n-dc', 1, '2x1', '2x1', values.discordUrl, 'https://discord.gg', 'discord', 'Reader Club', 'Join 3K+ readers', 'Weekly discussions'),
        makeNoteTile('wri-n-now', 2, '1x1', '1x1', 'Currently\nreading', 'Essays on craft', 'cream'),
        makeLinkTile('wri-n-x', 3, '1x1', '1x1', values.xUrl, `https://x.com/${handle}`, 'x', 'X', `@${handle}`),
        makeMapTile('wri-n-map', 4, '2x1', '2x1', values.city, 'London, UK', 51.5072, -0.1276),
      ],
    }),
  },
  {
    id: 'other-clean',
    slug: 'starter',
    profession: 'other',
    category: 'Featured',
    name: 'Clean Bento Starter',
    description: 'Versatile layout with website, two socials, photo, and location map.',
    defaultDisplayName: 'Jordan Ellis',
    defaultBio: 'Sharing what I am working on, favorite links, and places around the web.',
    sampleName: 'Jordan Ellis',
    sampleHandle: 'jordanellis',
    sampleBio: 'Sharing what I am working on, favorite links, and places around the web.',
    sampleAvatar: AVATAR_CREATOR,
    preview: [
      { id: 'p1', size: '2x1', color: '#E2E8F0', kind: 'photo', label: 'Photo' },
      { id: 'p2', size: '1x1', color: '#F0F7FF', kind: 'link', label: 'X' },
      { id: 'p3', size: '1x1', color: '#FFF0F5', kind: 'link', label: 'IG' },
      { id: 'p4', size: '2x1', color: '#F4F4F5', kind: 'link', label: 'Web' },
      { id: 'p5', size: '2x1', color: '#DCFCE7', kind: 'map', label: 'Map' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Jordan Ellis', type: 'text' },
      { key: 'bio', label: 'Short Bio', placeholder: 'A short intro about what you do.', type: 'textarea' },
      { key: 'websiteUrl', label: 'Website URL', placeholder: 'https://yourname.com', type: 'url' },
      { key: 'instagramUrl', label: 'Instagram URL', placeholder: 'https://instagram.com/yourhandle', type: 'url' },
      { key: 'xUrl', label: 'X / Twitter URL', placeholder: 'https://x.com/yourhandle', type: 'url' },
      { key: 'city', label: 'City', placeholder: 'Barcelona, Spain', type: 'city' },
    ],
    build: (handle, values, customProfession) => ({
      displayName: resolveName(values, 'Jordan Ellis', handle),
      bio: resolveBio(values, 'Sharing what I am working on, favorite links, and places around the web.', customProfession),
      avatarUrl: '',
      tiles: [
        makePhotoTile('oth-c-img', 0, '2x1', '2x1', PHOTO_WALK, 'Lately'),
        makeLinkTile('oth-c-x', 1, '1x1', '1x1', values.xUrl, `https://x.com/${handle}`, 'x', 'X', `@${handle}`),
        makeLinkTile('oth-c-ig', 2, '1x1', '1x1', values.instagramUrl, `https://instagram.com/${handle}`, 'instagram', 'Instagram', `@${handle}`),
        makeLinkTile('oth-c-web', 3, '2x1', '2x1', values.websiteUrl, `https://${handle}.com`, 'website', 'Website', `${handle}.com`, 'Main home on the web'),
        makeMapTile('oth-c-map', 4, '2x1', '2x1', values.city, 'Barcelona, Spain', 41.3874, 2.1686),
      ],
    }),
  },
  {
    id: 'other-social-notes',
    slug: 'social-notes',
    profession: 'other',
    category: 'Featured',
    name: 'Social & Notes Grid',
    description: 'Simple personal link card with room for notes, playlists, and socials.',
    defaultDisplayName: 'Robin Taylor',
    defaultBio: 'Curating favorite links, playlists, and ideas in one calm corner.',
    sampleName: 'Robin Taylor',
    sampleHandle: 'robintaylor',
    sampleBio: 'Curating favorite links, playlists, and ideas in one calm corner.',
    sampleAvatar: AVATAR_FOUNDER,
    preview: [
      { id: 'p1', size: '2x1', color: '#FEFCE8', kind: 'note', label: 'About' },
      { id: 'p2', size: '2x1', color: '#F0FDF4', kind: 'link', label: 'Spotify' },
      { id: 'p3', size: '1x1', color: '#F0F7FF', kind: 'link', label: 'LinkedIn' },
      { id: 'p4', size: '1x1', color: '#FFF0F5', kind: 'link', label: 'IG' },
      { id: 'p5', size: '2x1', color: '#111113', kind: 'dark', label: 'Contact' },
    ],
    fields: [
      { key: 'displayName', label: 'Display Name', placeholder: 'Robin Taylor', type: 'text' },
      { key: 'bio', label: 'Short Bio', placeholder: 'Curating links, playlists & ideas.', type: 'textarea' },
      { key: 'spotifyUrl', label: 'Spotify Playlist URL', placeholder: 'https://open.spotify.com/playlist/...', type: 'url' },
      { key: 'linkedinUrl', label: 'LinkedIn URL', placeholder: 'https://linkedin.com/in/yourname', type: 'url' },
      { key: 'instagramUrl', label: 'Instagram URL', placeholder: 'https://instagram.com/yourhandle', type: 'url' },
    ],
    build: (handle, values, customProfession) => ({
      displayName: resolveName(values, 'Robin Taylor', handle),
      bio: resolveBio(values, 'Curating favorite links, playlists, and ideas in one calm corner.', customProfession),
      avatarUrl: '',
      tiles: [
        makeNoteTile('oth-s-about', 0, '2x1', '2x1', 'Welcome to my page', customProfession?.trim() || 'Always exploring new ideas', 'cream'),
        makeLinkTile('oth-s-sp', 1, '2x1', '2x1', values.spotifyUrl, 'https://open.spotify.com', 'spotify', 'On Repeat', 'Favorite tracks', 'Updated monthly'),
        makeLinkTile('oth-s-li', 2, '1x1', '1x1', values.linkedinUrl, `https://linkedin.com/in/${handle}`, 'linkedin', 'LinkedIn', `@${handle}`),
        makeLinkTile('oth-s-ig', 3, '1x1', '1x1', values.instagramUrl, `https://instagram.com/${handle}`, 'instagram', 'Instagram', `@${handle}`),
        makeNoteTile('oth-s-hi', 4, '2x1', '2x1', 'Get in touch', 'Open for interesting conversations', 'black'),
      ],
    }),
  },
];

export function getTemplatesForProfession(profession: ProfessionOptionId): BentoTemplate[] {
  return BENTO_TEMPLATES.filter((template) => template.profession === profession);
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
