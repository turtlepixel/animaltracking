// Design tokens. Palette: coral accent on deep navy with warm cream — the one
// place to change colours (screens must not hardcode them).
export const colors = {
  cream: '#FFF4E4',
  card: '#FFFDF8',
  cardAlt: '#FBEBD8',
  ink: '#1B2A41',
  inkSoft: '#3F4E66',
  muted: '#5D6A82', // quiet text: 4.5:1 on cream, card and tan
  faint: '#A3ADBF', // disabled icons and dashed outlines, too light for text

  primary: '#F2503E', // coral accent, for things you press and the track line
  primaryDark: '#BE3427', // the chunky bottom edge under coral surfaces, and coral text on light ones
  primaryTint: '#FFE2DE',
  forest: '#1F4E79', // mid-navy panel (name kept from the old green palette)

  sand: '#FFE9D2',
  sandEdge: '#EBCFAE',
  tan: '#F6E8D3', // neutral chip fill
  handle: '#D9C6AA', // sheet drag handle
  sandDim: '#E3E9F2',

  // dark scene backgrounds
  night: '#0A1F33',
  night2: '#11304D',
  night3: '#1A4266',

  gold: '#FFC53D',
  goldTint: '#FFF1C9',
  bronze: '#C98A5E',
  bronzeDeep: '#9C6440',
  goldDeep: '#F0A83A',
  goldInk: '#8F5E08',
  terracotta: '#BE3427', // destructive / error red, distinct from the coral accent

  ocean: '#1F7FA6',
  oceanDeep: '#0E3A5C',
  card2: '#16466B',

  onDark: '#FFF6EA',
  textShadow: 'rgba(0,0,0,0.6)', // keeps light text readable over a live camera or photo
  onDarkSoft: '#C7D6E8',
  onDarkFaint: '#8FA6C0',
} as const;

export const radius = { sm: 12, md: 16, lg: 20, xl: 28, pill: 999 } as const;
export const space = { xs: 6, sm: 10, md: 14, lg: 18, xl: 24, xxl: 32 } as const;

export const font = {
  regular: 'Nunito_400Regular',
  semibold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extrabold: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
  // Rounded headline face for titles; body text stays Nunito.
  display: 'Fredoka_700Bold',
  title: 'Fredoka_600SemiBold',
} as const;

// The floating tab bar overlays content; tab screens pad their bottom by
// insets.bottom + tabBarSpace so nothing hides behind it.
export const layout = { tabBarSpace: 112 } as const;

// The solid darker bottom edge that makes buttons and cards look pressable.
export const edge = { width: 4, pressed: 2 } as const;

// Hairline border on white cards over the cream background.
export const line = '#F0E2CC';

// IUCN Red List category colours (the scale's standard palette).
export const iucn = {
  EX: '#1B1B1B',
  EW: '#3D2B3D',
  CR: '#D81E05',
  EN: '#FC7F3F',
  VU: '#F9E814',
  NT: '#CCE226',
  LC: '#60C659',
  DD: '#D1D1C6',
  NE: '#FFFFFF',
} as const;

// Each habitat's colour family: `main` for borders, bars and icons, `deep` for
// the chunky bottom edge under a main-coloured surface, `tint` for soft fills
// (chips, progress tracks, locked slots).
export const habitat = {
  ocean: { main: '#29A3DB', deep: '#1679A8', tint: '#DCF1FB', ink: '#0F5F86' },
  savanna: { main: '#FFA62B', deep: '#D9820F', tint: '#FFEED3', ink: '#8F5306' },
  forest: { main: '#43B96A', deep: '#2E8F4F', tint: '#DDF4E4', ink: '#1F6B3A' },
  skies: { main: '#8A7CF0', deep: '#6656D1', tint: '#ECE8FF', ink: '#4B3DB0' },
  other: { main: '#5B6B85', deep: '#3F4E66', tint: '#E3E9F2', ink: '#3F4E66' },
} as const;

// One accent per biome (the habitat's main colour).
export const biome = {
  ocean: habitat.ocean.main,
  savanna: habitat.savanna.main,
  forest: habitat.forest.main,
  skies: habitat.skies.main,
} as const;

// Deep version of each biome colour: card and header backgrounds that keep
// white text readable over the painted scenes.
export const biomeDeep = {
  ocean: '#0E3A5C',
  savanna: '#6E3512',
  forest: '#123B32',
  skies: '#1F4E79',
} as const;

// Trading cards. The outer border takes the habitat's main colour (with its
// deep shade as the bottom edge); the inner metallic frame shows rarity.
export const card = {
  frame: { common: '#C98A5E', rare: '#FFC53D', legendary: '#FFC53D' },
  /** A lighter streak drawn across the frame so it reads as metal. */
  frameShine: { common: '#E2B28F', rare: '#FFE38A', legendary: '#FFE38A' },
  /** Text and symbols drawn directly on the frame. */
  frameInk: { common: '#45280F', rare: '#6B4A0E', legendary: '#6B4A0E' },
  plate: '#FFFDF8',
  holo: 'rgba(255,255,255,0.32)',
} as const;
