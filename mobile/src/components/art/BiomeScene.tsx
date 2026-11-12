import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Stop } from 'react-native-svg';
import type { BiomeId } from '@/biomes';

// Illustrated habitat scenes, drawn as layered flat vectors so they stay sharp
// at any size. Used behind biome headers and cards, relic cards and the welcome
// screen. Each scene has its own fixed palette (art, not UI chrome).

const SKY: Record<BiomeId, [string, string]> = {
  ocean: ['#0B2F52', '#1F8FB8'],
  savanna: ['#F6A04D', '#FFD98A'],
  forest: ['#123B3A', '#3F8F6B'],
  skies: ['#3F7CC4', '#BFE3F7'],
};

/** Fills its parent; crops from the centre like a cover photo. */
export function BiomeScene({ biome }: { biome: BiomeId }) {
  const [top, bottom] = SKY[biome];
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id={`sky-${biome}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={top} />
          <Stop offset="1" stopColor={bottom} />
        </LinearGradient>
      </Defs>
      <Path d="M0 0h400v240H0z" fill={`url(#sky-${biome})`} />
      {biome === 'ocean' ? <Ocean /> : biome === 'savanna' ? <Savanna /> : biome === 'forest' ? <Forest /> : <Skies />}
    </Svg>
  );
}

function Ocean() {
  return (
    <>
      {/* light shafts */}
      <Path d="M120 0l-50 240h40L150 0zM230 0l-20 240h36L262 0z" fill="#FFFFFF" opacity={0.06} />
      {/* whale tail breaking the surface */}
      <Path
        d="M286 132c-2-22 6-40 22-52-22 2-36-6-46-20 0 20 8 34 20 44-8 8-12 18-12 30z"
        fill="#0A2540"
      />
      <Path d="M0 128c40-14 70 12 110 0s70-14 110 0 70 12 110 0 50-8 70-4v116H0z" fill="#1672A0" />
      <Path d="M0 156c36-12 66 10 104 0s72-12 108 0 70 10 106 0 56-6 82-2v86H0z" fill="#115E8A" />
      <Path d="M0 190c44-12 80 10 124 0s80-12 124 0 76 10 152-2v52H0z" fill="#0C466C" />
      {/* bubbles */}
      <Circle cx={70} cy={176} r={4} fill="#BFE9F7" opacity={0.6} />
      <Circle cx={84} cy={160} r={2.5} fill="#BFE9F7" opacity={0.6} />
      <Circle cx={330} cy={206} r={3.5} fill="#BFE9F7" opacity={0.5} />
      {/* turtle silhouette */}
      <Ellipse cx={170} cy={206} rx={20} ry={12} fill="#0A2540" />
      <Path d="M188 204c8-4 14-2 16 2-4 4-10 4-16 2zM156 198l-14-10 4 14zM158 214l-12 12 16-4zM182 214l8 12 2-14z" fill="#0A2540" />
    </>
  );
}

function Savanna() {
  return (
    <>
      <Circle cx={292} cy={104} r={46} fill="#FFF1C2" opacity={0.9} />
      <Path d="M0 150c60-22 120-18 180-6s140 10 220-8v104H0z" fill="#E08A3C" />
      <Path d="M0 176c70-16 150-10 220 0s120 4 180-8v72H0z" fill="#B9652A" />
      {/* acacia */}
      <Path d="M92 196V132" stroke="#3B2314" strokeWidth={6} strokeLinecap="round" />
      <Path d="M92 150l-22-18M92 146l24-16" stroke="#3B2314" strokeWidth={4} strokeLinecap="round" />
      <Path d="M36 126c10-16 34-22 58-22s48 6 58 22c-18 6-38 8-58 8s-40-2-58-8z" fill="#3B2314" />
      {/* distant acacia */}
      <Path d="M330 176v-22" stroke="#6B3A1B" strokeWidth={3} strokeLinecap="round" />
      <Path d="M308 152c6-8 14-10 22-10s16 2 22 10c-14 4-30 4-44 0z" fill="#6B3A1B" />
      {/* elephant silhouette */}
      <Path
        d="M214 196v-22c0-12 10-20 26-20 12 0 22 4 26 14 6 0 10 4 10 12v10c0 4-6 4-6 0v-8c0-2-2-4-4-4v18h-8v-12h-22v12h-8v-10c-2 4-2 10-6 10z"
        fill="#3B2314"
      />
      <Path d="M0 210c80-10 160-8 240 0s100 4 160-2v32H0z" fill="#8C4A1F" />
    </>
  );
}

function Forest() {
  const pine = (x: number, y: number, s: number, fill: string) => (
    <Path
      key={`${x}-${y}`}
      d={`M${x} ${y - 46 * s}l${16 * s} ${22 * s}h-${8 * s}l${12 * s} ${18 * s}h-${14 * s}v${10 * s}h-${12 * s}v-${10 * s}h-${14 * s}l${12 * s}-${18 * s}h-${8 * s}z`}
      fill={fill}
    />
  );
  return (
    <>
      <Circle cx={310} cy={58} r={22} fill="#F3F7E0" opacity={0.85} />
      <Path d="M0 150l70-70 50 44 60-66 80 76 60-40 80 56v90H0z" fill="#2C6E5B" />
      <Path d="M130 58l-18 20 14-4 10 10 6-12 12 8z" fill="#EAF4EC" opacity={0.8} />
      {[30, 86, 150, 214, 280, 346].map((x, i) => pine(x, 186 - (i % 2) * 8, 1, '#1F5647'))}
      <Path d="M0 186c80-10 160-8 240 0s100 4 160-2v56H0z" fill="#1A4A3D" />
      {[10, 60, 118, 182, 246, 312, 372].map((x, i) => pine(x, 226 - (i % 2) * 10, 1.25, '#0F3329'))}
      {/* wolf silhouette on the ridge */}
      <Path d="M196 186l4-14 6 4 12-2 10 4 8-6-2 10 6 4h-8l-2 10h-4l-2-8h-12l-4 8h-4l2-10z" fill="#0A231C" />
    </>
  );
}

function Skies() {
  const cloud = (x: number, y: number, s: number, o: number) => (
    <Path
      key={`${x}-${y}`}
      d={`M${x} ${y}a${14 * s} ${14 * s} 0 0127-${4 * s} ${18 * s} ${18 * s} 0 0134 ${2 * s} ${12 * s} ${12 * s} 0 0120 ${14 * s}H${x - 6 * s}a${10 * s} ${10 * s} 0 016-${12 * s}z`}
      fill="#FFFFFF"
      opacity={o}
    />
  );
  const bird = (x: number, y: number, s: number) => (
    <Path key={`${x}-${y}`} d={`M${x} ${y}q${8 * s}-${10 * s} ${16 * s} 0q${8 * s}-${10 * s} ${16 * s} 0`} fill="none" stroke="#17324D" strokeWidth={2.4 * s} strokeLinecap="round" />
  );
  return (
    <>
      <Circle cx={316} cy={56} r={26} fill="#FFF6D6" />
      {cloud(40, 80, 1.2, 0.9)}
      {cloud(220, 120, 1, 0.75)}
      {cloud(300, 180, 1.4, 0.9)}
      {cloud(90, 190, 1.1, 0.8)}
      {bird(150, 70, 1.2)}
      {bird(196, 96, 0.8)}
      {bird(110, 110, 0.7)}
      <Path d="M0 214l60-30 50 22 70-36 70 34 60-24 90 30v30H0z" fill="#2F5F96" opacity={0.75} />
    </>
  );
}
