import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidEmail, sanitizeUrl, validateHandle } from './validation';
import { detectPlatform, extractHandleFromUrl, inspectLinkUrl } from './platforms';
import {
  appendTile,
  getSortedTiles,
  removeTile,
  reorderTilesForViewport,
  resizeTileForViewport,
} from './layout';
import { parseRoute } from './router';
import { hashFileSha256 } from './fileHash';
import {
  appendTileToViewport,
  collides,
  computeSectionsMetrics,
  flattenSections,
  partitionIntoSections,
  resizeTileInSections,
  SectionItem,
  solveCrossSectionMove,
  solveSectionHeaderMove,
  solveSectionMove,
} from './gridEngine';
import { Tile } from '../types/kurotiles';

function sampleTiles(): Tile[] {
  return [
    {
      id: 'a',
      type: 'link',
      content: { title: 'GitHub', url: 'https://github.com/octocat', platform: 'github' },
      layouts: { desktop: { size: '1x1', order: 0 }, mobile: { size: '1x1', order: 1 } },
    },
    {
      id: 'b',
      type: 'link',
      content: { title: 'Spotify', url: 'https://open.spotify.com/playlist/123', platform: 'spotify' },
      layouts: { desktop: { size: '1x2', order: 1 }, mobile: { size: '2x1', order: 0 } },
    },
    {
      id: 'c',
      type: 'text',
      content: { title: 'Open to Work', noteTone: 'black' },
      layouts: { desktop: { size: '2x1', order: 2 }, mobile: { size: '2x1', order: 2 } },
    },
  ];
}

test('sanitizeUrl allows safe schemes and blocks unsafe schemes', () => {
  assert.equal(sanitizeUrl('https://github.com/ananyasen'), 'https://github.com/ananyasen');
  assert.equal(sanitizeUrl('http://example.com'), 'http://example.com/');
  assert.equal(sanitizeUrl('mailto:hello@kurotiles.org'), 'mailto:hello@kurotiles.org');
  assert.equal(sanitizeUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(sanitizeUrl('   '), null);
});

test('validateHandle enforces pattern and reserved slugs', () => {
  assert.equal(validateHandle('ab').valid, false);
  assert.equal(validateHandle('admin').valid, false);
  assert.equal(validateHandle('login').valid, false);
  assert.equal(validateHandle('onboarding').valid, false);
  assert.equal(validateHandle('signup').valid, false);
  assert.equal(validateHandle('claim').valid, false);
  assert.equal(validateHandle('demo').valid, false);
  assert.equal(validateHandle('dashboard').valid, false);
  assert.equal(validateHandle('explore').valid, false);
  assert.equal(validateHandle('maya!').valid, false);
  assert.equal(validateHandle('ananyasen').valid, true);
  assert.equal(validateHandle('@ananya_dev-2').valid, true);
});

test('isValidEmail validates basic email format', () => {
  assert.equal(isValidEmail('ananya@kurotiles.app'), true);
  assert.equal(isValidEmail('invalid-email'), false);
  assert.equal(isValidEmail(''), false);
});

test('parseRoute resolves landing, login, onboarding, claim, demo, and username paths', () => {
  assert.deepEqual(parseRoute('/'), { page: 'landing' });
  assert.deepEqual(parseRoute('/login'), { page: 'login', prefillHandle: '' });
  assert.deepEqual(parseRoute('/login', '?handle=Alex'), { page: 'login', prefillHandle: 'alex' });
  assert.deepEqual(parseRoute('/onboarding'), { page: 'onboarding', prefillHandle: '' });
  assert.deepEqual(parseRoute('/onboarding', '?handle=Nova'), { page: 'onboarding', prefillHandle: 'nova' });
  assert.deepEqual(parseRoute('/claim', '?handle=Maya'), { page: 'claim', prefillHandle: 'maya' });
  assert.deepEqual(parseRoute('/demo'), { page: 'profile', username: 'demo' });
  assert.deepEqual(parseRoute('/ananya_ui/'), { page: 'profile', username: 'ananya_ui' });
});

test('detectPlatform matches requested platforms and generic websites', () => {
  assert.equal(detectPlatform('https://x.com/ananyasen'), 'x');
  assert.equal(detectPlatform('https://twitter.com/ananyasen'), 'x');
  assert.equal(detectPlatform('https://instagram.com/ananya.frames'), 'instagram');
  assert.equal(detectPlatform('https://github.com/ananyasen'), 'github');
  assert.equal(detectPlatform('https://linkedin.com/in/ananyasen'), 'linkedin');
  assert.equal(detectPlatform('https://youtube.com/@ananyasen'), 'youtube');
  assert.equal(detectPlatform('https://open.spotify.com/playlist/xyz'), 'spotify');
  assert.equal(detectPlatform('https://dribbble.com/ananyasen'), 'dribbble');
  assert.equal(detectPlatform('https://tiktok.com/@ananyasen'), 'tiktok');
  assert.equal(detectPlatform('https://ananyasen.substack.com'), 'substack');
  assert.equal(detectPlatform('https://discord.gg/kurotiles'), 'discord');
  assert.equal(detectPlatform('https://example.org'), 'website');
});

test('extractHandleFromUrl and inspectLinkUrl return expected metadata', () => {
  assert.equal(extractHandleFromUrl('https://linkedin.com/in/ananyasen', 'linkedin'), '@ananyasen');
  assert.equal(extractHandleFromUrl('https://ananyasen.substack.com', 'substack'), '@ananyasen');
  const spotify = inspectLinkUrl('https://open.spotify.com/playlist/abc');
  assert.equal(spotify.platform, 'spotify');
  assert.equal(spotify.meta.defaultTint, '#F0FDF4');
  assert.equal(spotify.meta.actionLabel, 'Play');
});

test('desktop and mobile layouts stay independent when reordering and resizing', () => {
  const initial = sampleTiles();
  const reorderedMobile = reorderTilesForViewport(initial, 'c', 'b', 'mobile');
  assert.deepEqual(getSortedTiles(reorderedMobile, 'desktop').map((t) => t.id), ['a', 'b', 'c']);
  assert.deepEqual(getSortedTiles(reorderedMobile, 'mobile').map((t) => t.id), ['c', 'b', 'a']);

  const resizedDesktop = resizeTileForViewport(reorderedMobile, 'a', '2x2', 'desktop');
  const tileA = resizedDesktop.find((t) => t.id === 'a');
  assert.equal(tileA?.layouts.desktop.size, '2x2');
  assert.equal(tileA?.layouts.mobile.size, '1x1');
});

test('appendTile and removeTile maintain compact sequential orders', () => {
  const appended = appendTile(sampleTiles(), {
    id: 'd',
    type: 'section',
    content: { title: 'Writings' },
    layouts: { desktop: { size: '4x1', order: 0 }, mobile: { size: '2x1', order: 0 } },
  });
  const tileD = appended.find((t) => t.id === 'd');
  assert.equal(tileD?.layouts.desktop.order, 3);
  assert.equal(tileD?.layouts.mobile.order, 3);

  const removed = removeTile(appended, 'b');
  assert.deepEqual(getSortedTiles(removed, 'desktop').map((t) => t.layouts.desktop.order), [0, 1, 2]);
  assert.deepEqual(getSortedTiles(removed, 'mobile').map((t) => t.layouts.mobile.order), [0, 1, 2]);
});

test('template registry provides 2 to 3 templates for every profession and builds valid tiles', async () => {
  const { getTemplatesForProfession, PROFESSION_OPTIONS } = await import('./templates');
  for (const option of PROFESSION_OPTIONS) {
    const list = getTemplatesForProfession(option.id);
    assert.ok(list.length >= 2 && list.length <= 3, `Expected 2-3 templates for ${option.id}`);
    const builtDefault = list[0].build('sampleuser', {}, option.id === 'other' ? 'Architect' : undefined);
    assert.ok(builtDefault.displayName.length > 0);
    assert.ok(builtDefault.bio.length > 0);
    assert.ok(builtDefault.tiles.length >= 4);
  }

  const devTemplate = getTemplatesForProfession('developer')[0];
  const customized = devTemplate.build('novadev', {
    displayName: 'Nova Dev',
    bio: 'Building fast tools.',
    githubUrl: 'https://github.com/novadev',
    city: 'Berlin, Germany',
  });
  assert.equal(customized.displayName, 'Nova Dev');
  assert.equal(customized.bio, 'Building fast tools.');
  const ghTile = customized.tiles.find((t) => t.content.platform === 'github');
  assert.equal(ghTile?.content.url, 'https://github.com/novadev');
  const mapTile = customized.tiles.find((t) => t.type === 'map');
  assert.equal(mapTile?.content.locationLabel, 'Berlin, Germany');
});

test('gridEngine partitions sections, solves Rules A/B/C, handles cross-section and header moves', () => {
  const items: SectionItem[] = [
    { id: 't1', type: 'link', x: 0, y: 0, w: 1, h: 1 },
    { id: 't2', type: 'link', x: 1, y: 0, w: 1, h: 1 },
    { id: 'w1', type: 'link', x: 2, y: 0, w: 2, h: 1 },
  ];

  const ruleA = solveSectionMove(items, 't1', 1, 0, 4);
  assert.deepEqual(ruleA.find((i) => i.id === 't1'), { id: 't1', type: 'link', x: 1, y: 0, w: 1, h: 1 });
  assert.deepEqual(ruleA.find((i) => i.id === 't2'), { id: 't2', type: 'link', x: 0, y: 0, w: 1, h: 1 });
  assert.equal(ruleA.find((i) => i.id === 'w1')?.x, 2);

  const ruleB = solveSectionMove(items, 'w1', 0, 0, 4);
  assert.equal(ruleB.find((i) => i.id === 'w1')?.x, 0);
  assert.equal(ruleB.find((i) => i.id === 't1')?.x, 2);
  assert.equal(ruleB.find((i) => i.id === 't2')?.x, 3);

  const withLower: SectionItem[] = [
    { id: 'a', type: 'link', x: 0, y: 0, w: 2, h: 1 },
    { id: 'b', type: 'link', x: 0, y: 1, w: 1, h: 1 },
    { id: 'c', type: 'link', x: 1, y: 1, w: 1, h: 1 },
  ];
  const ruleC = solveSectionMove(withLower, 'a', 0, 1, 4);
  const movedA = ruleC.find((i) => i.id === 'a')!;
  const pushedB = ruleC.find((i) => i.id === 'b')!;
  const pushedC = ruleC.find((i) => i.id === 'c')!;
  assert.equal(pushedB.x, 0);
  assert.equal(pushedC.x, 1);
  assert.equal(collides(movedA, pushedB), false);
  assert.equal(collides(movedA, pushedC), false);

  const withSec: Tile[] = [
    {
      id: 'top1',
      type: 'link',
      content: { title: 'Top' },
      layouts: { desktop: { size: '1x1', x: 0, y: 0, order: 0 }, mobile: { size: '1x1', x: 0, y: 0, order: 0 } },
    },
    {
      id: 'sec1',
      type: 'section',
      content: { title: 'Socials' },
      layouts: { desktop: { size: '4x1', x: 0, y: 1, order: 1 }, mobile: { size: '2x1', x: 0, y: 1, order: 1 } },
    },
    {
      id: 'bot1',
      type: 'link',
      content: { title: 'GitHub' },
      layouts: { desktop: { size: '1x1', x: 2, y: 2, order: 2 }, mobile: { size: '1x1', x: 0, y: 2, order: 2 } },
    },
  ];

  const sections = partitionIntoSections(withSec, 'desktop', 4);
  assert.equal(sections.length, 2);
  const cross = solveCrossSectionMove(sections, 'top1', 1, 1, 0, 4);
  assert.equal(cross[0].items.length, 0);
  assert.equal(cross[1].items.find((i) => i.id === 'top1')?.x, 1);
  assert.equal(cross[1].items.find((i) => i.id === 'bot1')?.x, 2);

  const flattened = flattenSections(cross, withSec, 'desktop', 4);
  assert.equal(flattened.find((t) => t.id === 'sec1')?.layouts.desktop.y, 0);
  assert.equal(flattened.find((t) => t.id === 'top1')?.layouts.desktop.y, 1);

  const headerMoved = solveSectionHeaderMove(sections, 'sec1', 0, 4);
  assert.equal(headerMoved[0].headerTile?.id, 'sec1');

  const resized = resizeTileInSections(withSec, 'bot1', '2x1', 'desktop', 4);
  assert.equal(resized.find((t) => t.id === 'bot1')?.layouts.desktop.size, '2x1');

  const appended = appendTileToViewport(
    withSec,
    {
      id: 'new1',
      type: 'link',
      content: { title: 'New' },
      layouts: { desktop: { size: '1x1', order: 3 }, mobile: { size: '1x1', order: 3 } },
    },
    'desktop',
    4
  );
  assert.ok(appended.find((t) => t.id === 'new1')?.layouts.desktop.x !== undefined);

  const metrics = computeSectionsMetrics(sections, 176, 20, 4);
  assert.equal(metrics.positions.sec1.height, 52);
});

test('hashFileSha256 computes deterministic 64-char hex digest', async () => {
  const fileA = new File(['kurotiles-image'], 'photo.png', { type: 'image/png' });
  const fileB = new File(['kurotiles-image'], 'copy.png', { type: 'image/png' });
  const hashA = await hashFileSha256(fileA);
  const hashB = await hashFileSha256(fileB);
  assert.ok(hashA && /^[a-f0-9]{64}$/.test(hashA));
  assert.equal(hashA, hashB);
});
