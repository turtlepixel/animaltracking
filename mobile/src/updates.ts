import type { JourneyMilestone } from './types';

// The Updates tab timeline: the day you met the animal, its recorded
// milestones, and one species fact released per week of following.
export interface UpdateItem {
  key: string;
  at: number;
  kind: 'met' | 'milestone' | 'fact';
  title: string;
  body: string | null;
  imageUrl: string | null;
  credit: string | null;
}

const WEEK_MS = 7 * 86_400_000;

export function buildUpdates(input: {
  animalName: string;
  adoptedAt: string;
  milestones: JourneyMilestone[];
  funFacts: string[];
  now: number;
}): UpdateItem[] {
  const { animalName: name, milestones, funFacts, now } = input;
  const adopted = Date.parse(input.adoptedAt);

  const items: UpdateItem[] = [
    {
      key: 'met',
      at: adopted,
      kind: 'met',
      title: `The day you first met ${name}`,
      body: `This is the day you started following ${name}'s journey.`,
      imageUrl: null,
      credit: null,
    },
  ];

  milestones.forEach((m, i) => {
    items.push({
      key: `milestone-${m.day}-${i}`,
      at: m.t,
      kind: 'milestone',
      title: m.title,
      body: m.description,
      imageUrl: m.image_url ?? null,
      credit: m.credit ?? null,
    });
  });

  funFacts.forEach((fact, i) => {
    const at = adopted + (i + 1) * WEEK_MS;
    if (at > now) return;
    items.push({ key: `fact-${i}`, at, kind: 'fact', title: 'Did you know?', body: fact, imageUrl: null, credit: null });
  });

  return items.sort((a, b) => b.at - a.at || a.key.localeCompare(b.key));
}
