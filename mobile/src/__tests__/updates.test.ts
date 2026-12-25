import { buildUpdates } from '@/updates';

const day = 86_400_000,
  adoptedAt = '2026-10-01T00:00:00Z',
  t0 = Date.parse(adoptedAt);

test('new follower sees only the met item', () => {
  const u = buildUpdates({ animalName: 'Nyx', adoptedAt, milestones: [], funFacts: ['a', 'b'], now: t0 + day });
  expect(u).toHaveLength(1);
  expect(u[0]).toMatchObject({ kind: 'met', title: 'The day you first met Nyx', at: t0 });
});
test('facts release weekly', () => {
  const u = buildUpdates({ animalName: 'Nyx', adoptedAt, milestones: [], funFacts: ['a', 'b', 'c'], now: t0 + 15 * day });
  expect(u.map((x) => x.kind)).toEqual(['fact', 'fact', 'met']);
  expect(u[0].body).toBe('b');
});
test('milestones keep their own date and media', () => {
  const m = {
    day: 3,
    t: t0 - 400 * day,
    title: 'Crossed the Gulf',
    description: null,
    place: null,
    km: 900,
    image_url: 'https://x/y.jpg',
    credit: 'Photo: X',
  };
  const u = buildUpdates({ animalName: 'Nyx', adoptedAt, milestones: [m], funFacts: [], now: t0 });
  expect(u[1]).toMatchObject({ kind: 'milestone', at: m.t, imageUrl: 'https://x/y.jpg', credit: 'Photo: X' });
});
