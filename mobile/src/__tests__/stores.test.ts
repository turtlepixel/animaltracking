import { distanceKm, filterStores, sortByDistance } from '@/stores';

const s = (name: string, city: string, lat: number, lng: number) => ({
  id: name,
  name,
  address: null,
  city,
  country: 'Albania',
  lat,
  lng,
  url: null,
  phone: null,
});
const tirana = s('Pet Corner', 'Tiranë', 41.3275, 19.8187);
const durres = s('Sea Shop', 'Durrës', 41.3231, 19.4414);

test('distance', () => expect(Math.round(distanceKm(tirana, durres))).toBe(32));
test('filter ignores case and accents', () => {
  expect(filterStores([tirana, durres], 'tirane')).toEqual([tirana]);
  expect(filterStores([tirana, durres], '')).toHaveLength(2);
});
test('sort', () => expect(sortByDistance([tirana, durres], { lat: 41.32, lng: 19.45 })[0].name).toBe('Sea Shop'));
