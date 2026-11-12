// Design tokens lifted from the Wanderwild prototype.
export const colors = {
  cream: '#F2EBDC',
  card: '#FBF7ED',
  cardAlt: '#F5EFE0',
  ink: '#22301E',
  inkSoft: '#4A5442',
  muted: '#77806B',
  faint: '#9AA08D',

  primary: '#3F6B44',
  primaryDark: '#35603B',
  forest: '#24422C',

  sand: '#E8DFC8',
  sandDim: '#DCE4D2',

  // dark scene backgrounds
  night: '#0B1710',
  night2: '#14251A',
  night3: '#1B3122',

  gold: '#F2C14E',
  goldDeep: '#D8A94E',
  goldInk: '#C2913A',
  terracotta: '#C06B3E',

  ocean: '#176080',
  oceanDeep: '#0B3345',
  card2: '#123B4C',

  onDark: '#F7F2E7',
  onDarkSoft: '#C9D3BE',
  onDarkFaint: '#9DAB92',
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
export const layout = { tabBarSpace: 96 } as const;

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
  forest: colors.forest,
  skies: '#5E8FB8',
} as const;
