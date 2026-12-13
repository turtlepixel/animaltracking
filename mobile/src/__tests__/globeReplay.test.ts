import type { GlobePoint } from '@/api';
import { atTodaysPlace } from '@/globeReplay';
import type { Replay } from '@/replay';

const gp = (id: string) => ({ animal_id: id, name: id, lat: 50, lng: 10, from_lat: 49, from_lng: 9 }) as GlobePoint;
const replay = {
  position: { lat: 1, lng: 2 },
  path: [
    { t: 0, lat: 0, lng: 0, km: 0 },
    { t: 1, lat: 1, lng: 2, km: 5 },
  ],
} as Replay;

test('your animals sit at today’s replay position, heading from the point before; one whose replay is not known yet is not shown', () => {
  const shown = atTodaysPlace([gp('a'), gp('b')], new Map([['a', replay]]));
  expect(shown).toHaveLength(1);
  expect(shown[0]).toMatchObject({ animal_id: 'a', lat: 1, lng: 2, from_lat: 0, from_lng: 0 });
});

test('on day 1 there is no direction yet', () => {
  const day1 = { position: { lat: 3, lng: 4 }, path: [{ t: 0, lat: 3, lng: 4, km: 0 }] } as Replay;
  expect(atTodaysPlace([gp('a')], new Map([['a', day1]]))[0]).toMatchObject({ lat: 3, lng: 4, from_lat: null, from_lng: null });
});
