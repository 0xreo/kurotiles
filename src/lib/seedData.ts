import { ProfileDocument } from '../types/kurotiles';

const AVATAR_IMAGE = '/assets/images/avatar_portrait_1797776559297.jpg';
const DESK_IMAGE = '/assets/images/photo_desk_setup_1797776548291.jpg';
const WALK_IMAGE = '/assets/images/photo_city_walk_1797776548567.jpg';
const COFFEE_IMAGE = '/assets/images/photo_coffee_notes_1797776557829.jpg';
const HARDWARE_IMAGE = '/assets/images/photo_product_hardware_1797776550534.jpg';

export function createSeedProfile(): ProfileDocument {
  return {
    profile: {
      handle: 'ananyasen',
      displayName: 'Ananya Sen',
      bio: 'Product designer & frontend engineer crafting quiet, tactile software.\nBased in Kolkata — sharing interfaces, essays, and visual notes.',
      avatarUrl: AVATAR_IMAGE,
      updatedAt: '2026-12-20T00:00:00.000Z',
    },
    theme: 'light',
    tiles: [
      {
        id: 'tile-desk-photo',
        type: 'photo',
        content: {
          title: 'Morning studio desk',
          imageUrl: DESK_IMAGE,
          caption: 'Morning desk',
        },
        layouts: {
          desktop: { size: '2x1', order: 0 },
          mobile: { size: '2x1', order: 0 },
        },
      },
      {
        id: 'tile-map-kolkata',
        type: 'map',
        content: {
          title: 'Kolkata, India',
          locationLabel: 'Kolkata, India',
          latitude: 22.5726,
          longitude: 88.3639,
          zoom: 11,
        },
        layouts: {
          desktop: { size: '2x1', order: 1 },
          mobile: { size: '2x1', order: 1 },
        },
      },
      {
        id: 'tile-sec-socials',
        type: 'section',
        content: {
          title: 'Socials',
        },
        layouts: {
          desktop: { size: '4x1', order: 2 },
          mobile: { size: '2x1', order: 2 },
        },
      },
      {
        id: 'tile-github',
        type: 'link',
        content: {
          title: 'GitHub',
          handle: '@ananyasen',
          subtitle: 'github.com/ananyasen',
          url: 'https://github.com/ananyasen',
          platform: 'github',
          actionLabel: 'Follow',
          backgroundTint: '#F4F4F5',
        },
        layouts: {
          desktop: { size: '1x1', order: 3 },
          mobile: { size: '1x1', order: 4 },
        },
      },
      {
        id: 'tile-x',
        type: 'link',
        content: {
          title: 'Thoughts & UI',
          handle: '@ananyasen',
          subtitle: 'x.com',
          url: 'https://x.com/ananyasen',
          platform: 'x',
          actionLabel: 'Follow',
          backgroundTint: '#F0F7FF',
        },
        layouts: {
          desktop: { size: '1x1', order: 4 },
          mobile: { size: '1x1', order: 5 },
        },
      },
      {
        id: 'tile-instagram',
        type: 'link',
        content: {
          title: 'Instagram',
          handle: '@ananya.frames',
          subtitle: 'Film & street photography',
          url: 'https://instagram.com/ananya.frames',
          platform: 'instagram',
          actionLabel: 'Follow',
          backgroundTint: '#FFF0F5',
          previewImages: [WALK_IMAGE, COFFEE_IMAGE, DESK_IMAGE, HARDWARE_IMAGE],
        },
        layouts: {
          desktop: { size: '1x2', order: 5 },
          mobile: { size: '1x2', order: 6 },
        },
      },
      {
        id: 'tile-spotify',
        type: 'link',
        content: {
          title: 'Late Night Builds',
          handle: '24 songs',
          subtitle: 'Ambient & lo-fi synth',
          url: 'https://open.spotify.com/playlist/kurotiles',
          platform: 'spotify',
          actionLabel: 'Play',
          backgroundTint: '#F0FDF4',
          previewImages: [COFFEE_IMAGE, WALK_IMAGE, HARDWARE_IMAGE, DESK_IMAGE],
        },
        layouts: {
          desktop: { size: '1x2', order: 6 },
          mobile: { size: '1x2', order: 7 },
        },
      },
      {
        id: 'tile-note-open',
        type: 'text',
        content: {
          title: 'Open to Work',
          subtitle: 'Product design & frontend engineering',
          url: 'mailto:ananya@kurotiles.org',
          noteTone: 'black',
        },
        layouts: {
          desktop: { size: '2x1', order: 7 },
          mobile: { size: '2x1', order: 3 },
        },
      },
      {
        id: 'tile-sec-work',
        type: 'section',
        content: {
          title: 'Projects & Notes',
        },
        layouts: {
          desktop: { size: '4x1', order: 8 },
          mobile: { size: '2x1', order: 8 },
        },
      },
      {
        id: 'tile-project-dial',
        type: 'link',
        content: {
          title: 'Dial UI System',
          handle: 'ananyasen.design',
          subtitle: 'Tactile rotary controls & spring physics primitives',
          url: 'https://ananyasen.design/dial',
          platform: 'website',
          actionLabel: 'Visit',
          backgroundTint: '#F4F4F5',
          coverImageUrl: HARDWARE_IMAGE,
        },
        layouts: {
          desktop: { size: '2x2', order: 9 },
          mobile: { size: '2x2', order: 9 },
        },
      },
      {
        id: 'tile-photo-walk',
        type: 'photo',
        content: {
          title: 'Colonnade light study',
          imageUrl: WALK_IMAGE,
          caption: 'Golden hour',
        },
        layouts: {
          desktop: { size: '1x1', order: 10 },
          mobile: { size: '1x1', order: 10 },
        },
      },
      {
        id: 'tile-dribbble',
        type: 'link',
        content: {
          title: 'Dribbble',
          handle: '@ananyasen',
          subtitle: 'Interface shots',
          url: 'https://dribbble.com/ananyasen',
          platform: 'dribbble',
          actionLabel: 'Follow',
          backgroundTint: '#FFF0F5',
        },
        layouts: {
          desktop: { size: '1x1', order: 11 },
          mobile: { size: '1x1', order: 11 },
        },
      },
      {
        id: 'tile-linkedin',
        type: 'link',
        content: {
          title: "Let's connect",
          handle: 'linkedin.com/in/ananyasen',
          subtitle: 'Experience & collaborations',
          url: 'https://linkedin.com/in/ananyasen',
          platform: 'linkedin',
          actionLabel: 'Follow',
          backgroundTint: '#F0F7FF',
        },
        layouts: {
          desktop: { size: '2x1', order: 12 },
          mobile: { size: '2x1', order: 12 },
        },
      },
      {
        id: 'tile-note-quote',
        type: 'text',
        content: {
          title: 'Good interfaces disappear into habit.',
          subtitle: 'Current note on calm software',
          noteTone: 'cream',
        },
        layouts: {
          desktop: { size: '2x1', order: 13 },
          mobile: { size: '2x1', order: 13 },
        },
      },
      {
        id: 'tile-substack',
        type: 'link',
        content: {
          title: 'Grid Notes',
          handle: 'ananyasen.substack.com',
          subtitle: 'Weekly essays on web craft',
          url: 'https://ananyasen.substack.com',
          platform: 'substack',
          actionLabel: 'Subscribe',
          backgroundTint: '#FFF7ED',
        },
        layouts: {
          desktop: { size: '2x1', order: 14 },
          mobile: { size: '2x1', order: 14 },
        },
      },
      {
        id: 'tile-photo-coffee',
        type: 'photo',
        content: {
          title: 'Sketching grid wireframes',
          imageUrl: COFFEE_IMAGE,
          caption: 'Wireframes',
        },
        layouts: {
          desktop: { size: '1x1', order: 15 },
          mobile: { size: '1x1', order: 15 },
        },
      },
      {
        id: 'tile-youtube',
        type: 'link',
        content: {
          title: 'Design Logs',
          handle: '@ananyasen',
          subtitle: '18 videos',
          url: 'https://youtube.com/@ananyasen',
          platform: 'youtube',
          actionLabel: 'Subscribe',
          backgroundTint: '#FEF2F2',
        },
        layouts: {
          desktop: { size: '1x1', order: 16 },
          mobile: { size: '1x1', order: 16 },
        },
      },
      {
        id: 'tile-discord',
        type: 'link',
        content: {
          title: 'Design Guild',
          handle: '/kurotiles',
          subtitle: 'discord.gg',
          url: 'https://discord.gg/kurotiles',
          platform: 'discord',
          actionLabel: 'Join',
          backgroundTint: '#EEF2FF',
        },
        layouts: {
          desktop: { size: '1x1', order: 17 },
          mobile: { size: '1x1', order: 17 },
        },
      },
      {
        id: 'tile-tiktok',
        type: 'link',
        content: {
          title: 'UI Reels',
          handle: '@ananyasen',
          subtitle: 'Short motion studies',
          url: 'https://tiktok.com/@ananyasen',
          platform: 'tiktok',
          actionLabel: 'Follow',
          backgroundTint: '#F8FAFC',
        },
        layouts: {
          desktop: { size: '1x1', order: 18 },
          mobile: { size: '1x1', order: 18 },
        },
      },
    ],
  };
}
