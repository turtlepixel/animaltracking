import type { SpeciesCategory } from './types';

// Species silhouettes on a 100x100 grid, drawn for the Animals species wheel.
// Each glyph is a list of parts: { d } a filled shape, or { d, w } a stroked
// line of width w; `cut` strokes in the background colour to carve detail.
export interface GlyphPart {
  d: string;
  w?: number;
  cut?: boolean;
}

export const GLYPHS = {
  turtle: [
    { d: 'M50 28c13 0 21 12 21 26s-9 24-21 24-21-10-21-24 8-26 21-26z' },
    { d: 'M50 10c5 0 8 5 8 10s-3 9-8 9-8-4-8-9 3-10 8-10z' },
    { d: 'M33 40C22 30 12 26 5 29c4 7 14 13 26 18z' },
    { d: 'M67 40c11-10 21-14 28-11-4 7-14 13-26 18z' },
    { d: 'M35 68c-6 4-10 10-11 16 6-1 12-6 15-11z' },
    { d: 'M65 68c6 4 10 10 11 16-6-1-12-6-15-11z' },
    { d: 'M47 77l3 9 3-9z' },
  ],
  whale: [
    { d: 'M6 54c4-12 22-18 42-18 18 0 30 6 38 9l6-9c2 6 1 12-2 16 4 3 6 8 5 13l-9-7c-9 4-22 10-38 10C24 68 9 64 6 54z' },
    { d: 'M38 62c-4 9-11 17-20 22 12-1 24-9 29-19z' },
    { d: 'M14 52c6 3 14 4 22 3', w: 1.6, cut: true },
  ],
  wolf: [
    {
      d: 'M6 42l13-4 6-8 3-12 6 10h4l3-10 5 12c12 2 24 4 36 4 8 0 13 4 15 11l1 9-5-4v18l-2 14h-6l2-14-4-8H46l-4 8 2 14h-6l-2-14V56c-6-2-12-6-15-10l-9 1z',
    },
    { d: 'M88 48c5 6 7 14 5 24', w: 6 },
  ],
  tortoise: [
    { d: 'M26 62c0-21 15-34 32-34s32 13 32 34z' },
    { d: 'M26 60c-6-1-10-6-13-11-2-4-7-5-9-1-1 3 0 6 3 8 5 4 11 7 19 8z' },
    { d: 'M32 60h11v18H32zM72 60h11v18H72z' },
    { d: 'M24 62h68v5H24z' },
  ],
  elephant: [
    { d: 'M38 30c6-8 18-10 30-8 12 2 20 10 22 22v36H80V66H66v14H56V64c-4 0-8-1-12-3z' },
    { d: 'M22 34c0-10 8-16 18-16 9 0 16 6 16 15 0 8-4 14-10 18l-6 2c-2 6-3 14-4 22-1 6 1 8 4 8v4c-6 1-11-2-11-10 0-6 1-14 1-22-5-4-8-11-8-21z' },
    { d: 'M44 24c-6 4-7 13-3 21', w: 2.2, cut: true },
  ],
  osprey: [
    {
      d: 'M50 44c-6-6-14-12-26-13-9 0-16 4-20 10 8-2 15 0 21 4l-6 2c8 1 15 4 21 8l-2 4h24l-2-4c6-4 13-7 21-8l-6-2c6-4 13-6 21-4-4-6-11-10-20-10-12 1-20 7-26 13z',
    },
    { d: 'M46 58h8l-1 10-3 6-3-6z' },
    { d: 'M50 36a5 5 0 110 10 5 5 0 010-10z' },
  ],
  vulture: [
    { d: 'M50 48C38 40 22 30 4 25l5 3-5 2 7 2-5 3 7 1-4 3c14 3 28 9 37 15h8c9-6 23-12 37-15l-4-3 7-1-5-3 7-2-5-2 5-3c-18 5-34 15-46 23z' },
    { d: 'M46 54h8l1 12-5 8-5-8z' },
    { d: 'M50 41a4 4 0 110 8 4 4 0 010-8z' },
  ],
  curlew: [
    { d: 'M40 36c10-6 26-4 33 6 4 6 2 13-6 16-8 3-18 2-25-2-7-4-9-13-2-20z' },
    { d: 'M38 22a8 8 0 110 16 8 8 0 010-16z' },
    { d: 'M32 30c-8 4-15 12-20 24', w: 3 },
    { d: 'M52 56l-2 30M60 56l3 30', w: 2.6 },
    { d: 'M72 46l14 4-12 2z' },
  ],
  oystercatcher: [
    { d: 'M36 40c10-8 28-8 38 2 6 6 4 14-4 18-10 4-22 3-30-2-7-4-9-12-4-18z' },
    { d: 'M34 26a9 9 0 110 18 9 9 0 010-18z' },
    { d: 'M27 34L8 40', w: 4 },
    { d: 'M50 58l-1 24M60 58l2 24', w: 3.4 },
    { d: 'M74 44l12 3-12 5z' },
  ],
  spoonbill: [
    { d: 'M48 46c10-6 26-4 32 6 3 6 0 12-8 14-10 2-20 0-26-6-4-4-3-10 2-14z' },
    { d: 'M48 52c-8-6-10-16-6-26l6 2c-3 8-1 15 4 20z' },
    { d: 'M44 18a7 7 0 110 14 7 7 0 010-14z' },
    { d: 'M38 24L19 31', w: 3 },
    { d: 'M16 27a6 6 0 110 12 6 6 0 010-12z' },
    { d: 'M58 64l-2 22M66 64l2 22', w: 2.6 },
  ],
  herringGull: [
    { d: 'M30 44c6-8 18-10 28-6 12 4 22 10 34 10-6 6-16 10-28 12-12 2-24 0-30-6-4-3-6-7-4-10z' },
    { d: 'M30 24a10 10 0 110 20 10 10 0 010-20z' },
    { d: 'M21 32l-11 3 9 4 3-2z' },
    { d: 'M46 62l-2 22M56 62l1 22', w: 2.6 },
  ],
  lesserBlackBackedGull: [
    { d: 'M50 52c-8-8-20-16-38-16 10 4 18 10 24 18 4 4 9 6 14 6s10-2 14-6c6-8 14-14 24-18-18 0-30 8-38 16z' },
    { d: 'M44 52l-6-1 3 4zM50 50a5 5 0 110 10 5 5 0 010-10z' },
  ],
  mediterraneanGull: [
    { d: 'M24 56c4-8 14-10 22-8 14 3 26 6 40 2-4 8-16 14-30 15-14 1-26-2-32-9z' },
    { d: 'M26 34a10 10 0 110 20 10 10 0 010-20z' },
    { d: 'M17 42l-10 3 8 3 3-2z' },
    { d: 'M6 74c6-4 12-4 18 0s12 4 18 0 12-4 18 0 12 4 18 0 12-4 18 0', w: 3 },
  ],
  harrier: [
    { d: 'M50 44C40 38 26 32 6 32c12 4 22 10 30 16l-4 2c6 1 12 3 16 6h4c4-3 10-5 16-6l-4-2c8-6 18-12 30-16-20 0-34 6-44 12z' },
    { d: 'M46 54h8l2 18c-2 2-10 2-12 0z' },
    { d: 'M50 37a5 5 0 110 10 5 5 0 010-10z' },
  ],
} satisfies Record<string, GlyphPart[]>;

export type GlyphKey = keyof typeof GLYPHS;

// Most specific first: "lesser black-backed gull" before plain "gull".
const MATCHERS: [RegExp, GlyphKey][] = [
  [/turtle/, 'turtle'],
  [/whale/, 'whale'],
  [/wolf/, 'wolf'],
  [/tortoise/, 'tortoise'],
  [/elephant/, 'elephant'],
  [/osprey/, 'osprey'],
  [/vulture/, 'vulture'],
  [/curlew/, 'curlew'],
  [/oystercatcher/, 'oystercatcher'],
  [/spoonbill/, 'spoonbill'],
  [/black-backed/, 'lesserBlackBackedGull'],
  [/mediterranean/, 'mediterraneanGull'],
  [/gull/, 'herringGull'],
  [/harrier/, 'harrier'],
];

const BY_CATEGORY: Record<SpeciesCategory, GlyphKey> = { sea: 'turtle', land: 'wolf', air: 'osprey' };

/** The silhouette for a species, by its common name; unknown species fall back by category. */
export function glyphKeyFor(commonName: string, category: SpeciesCategory): GlyphKey {
  const n = commonName.toLowerCase();
  return MATCHERS.find(([re]) => re.test(n))?.[1] ?? BY_CATEGORY[category] ?? 'osprey';
}
