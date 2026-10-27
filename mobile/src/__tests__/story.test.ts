import { storyFallback } from '@/story';

const base = { name: 'Diego', tagged_place: null, tagged_on: null, tracker_type: null };

test('uses every recorded field', () => {
  expect(storyFallback({ ...base, tagged_place: 'Santa Cruz Island', tagged_on: '2009-06-01', tracker_type: 'Satellite telemetry' })).toBe(
    'Diego was tagged by researchers in Santa Cruz Island on June 1, 2009 (Satellite telemetry).',
  );
});
test('drops clauses for missing fields', () => {
  expect(storyFallback({ ...base, tagged_on: '2009-06-01' })).toBe('Diego was tagged by researchers on June 1, 2009.');
  expect(storyFallback(base)).toBe('Diego was tagged by researchers.');
});
test('never prints null or undefined', () => {
  const s = storyFallback({ name: 'Kai', tagged_place: '', tagged_on: 'not-a-date', tracker_type: undefined as unknown as null });
  expect(s).not.toMatch(/null|undefined|Invalid/);
});
