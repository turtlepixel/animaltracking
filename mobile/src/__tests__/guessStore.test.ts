jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
import { addResult, getGuessData, savePrediction, settlePrediction } from '@/guessStore';

const p = { animalId: 'a', guess: { lat: 1, lng: 2 }, startT: 1, dueT: 2, madeAt: 3 };

test('a prediction is kept until settled, which records its stars once', async () => {
  await savePrediction(p);
  expect((await getGuessData()).predictions.a).toEqual(p);
  await settlePrediction('a', 2);
  await settlePrediction('a', 2); // a second settle (e.g. two screens) changes nothing
  const d = await getGuessData();
  expect(d.predictions.a).toBeUndefined();
  expect(d.results.map((r) => r.stars)).toEqual([2]);
});

test('quick-play results add up', async () => {
  await addResult(3);
  const d = await getGuessData();
  expect(d.results.reduce((n, r) => n + r.stars, 0)).toBe(5);
});

test('settling the same guess twice at once (a double tap) records its stars once', async () => {
  await savePrediction({ ...p, animalId: 'b' });
  const before = (await getGuessData()).results.length;
  await Promise.all([settlePrediction('b', 3), settlePrediction('b', 3)]);
  expect((await getGuessData()).results.length).toBe(before + 1);
});
