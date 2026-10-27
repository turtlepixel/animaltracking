// The four Impact biomes. Each species belongs to at most one (species.biome).
export type BiomeId = 'ocean' | 'savanna' | 'forest' | 'skies';

export const BIOMES: readonly { id: BiomeId; label: string }[] = [
  { id: 'ocean', label: 'Ocean' },
  { id: 'savanna', label: 'Savanna' },
  { id: 'forest', label: 'Forest' },
  { id: 'skies', label: 'Skies' },
];

export function biomeLabel(id: BiomeId): string {
  return BIOMES.find((b) => b.id === id)?.label ?? id;
}
