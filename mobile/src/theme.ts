// Design tokens. Palette: coral accent on deep navy with warm cream — the one
// place to change colours (screens must not hardcode them).
export const colors = {
  cream: '#FDF1E1',
  card: '#FFF9F0',
  cardAlt: '#FBEBD8',
  ink: '#1B2A41',
  inkSoft: '#3F4E66',
  muted: '#75829A',
  faint: '#A3ADBF',

  primary: '#F0685F', // coral accent: buttons, active states, the track line
  primaryDark: '#D9544C',
  forest: '#1F4E79', // mid-navy panel (name kept from the old green palette)

  sand: '#FFE9D2',
  sandDim: '#E3E9F2',

  // dark scene backgrounds
  night: '#0A1F33',
  night2: '#11304D',
  night3: '#1A4266',

  gold: '#FFC857',
  goldDeep: '#F0A83A',
  goldInk: '#C98A1E',
  terracotta: '#C2362B', // destructive / error red, distinct from the coral accent

  ocean: '#1F7FA6',
  oceanDeep: '#0E3A5C',
  card2: '#16466B',

  onDark: '#FFF6EA',
  onDarkSoft: '#C7D6E8',
  onDarkFaint: '#8FA6C0',
} as const;

export const radius = { sm: 12, md: 16, lg: 20, xl: 26, pill: 999 } as const;
export const space = { xs: 6, sm: 10, md: 14, lg: 18, xl: 24, xxl: 32 } as const;

export const font = {
  regular: 'Nunito_400Regular',
  semibold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extrabold: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
  // Headline face for screen titles; body text stays Nunito.
  display: 'Fraunces_900Black',
} as const;

// The floating tab bar overlays content; tab screens pad their bottom by
// insets.bottom + tabBarSpace so nothing hides behind it.
export const layout = { tabBarSpace: 108 } as const;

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

// One accent per Impact biome.
export const biome = {
  ocean: colors.ocean,
  savanna: colors.goldDeep,
  forest: '#2E7D5B',
  skies: '#5E8FB8',
} as const;

// Deep version of each biome colour: card and header backgrounds that keep
// white text readable over the painted scenes.
export const biomeDeep = {
  ocean: '#0E3A5C',
  savanna: '#6E3512',
  forest: '#123B32',
  skies: '#1F4E79',
} as const;

// Trading cards. The outer border takes the habitat's deep colour (biomeDeep);
// the inner metallic frame shows rarity; plates and boxes sit on the frame.
export const card = {
  frame: { common: '#B8A07E', rare: '#FFC857', legendary: '#FFC857' },
  /** Text and symbols drawn directly on the frame. */
  frameInk: { common: '#5E4B2E', rare: '#6B4A0E', legendary: '#6B4A0E' },
  plate: '#FFF9F0',
  textBox: '#F6EBD9',
  routeBg: '#E6F1F8',
  otherBorder: '#3F4E66',
  lockedBg: '#F3E6D3',
  lockedLine: '#B9C1CF',
  holo: 'rgba(255,255,255,0.32)',
} as const;
