import { aSpecies, speciesInSentence } from '@/speciesName';

test('species names read naturally mid-sentence: lower case, except names of places and peoples', () => {
  expect(speciesInSentence('Gray wolf')).toBe('gray wolf');
  expect(speciesInSentence('African elephant')).toBe('African elephant');
  expect(speciesInSentence('Galápagos giant tortoise')).toBe('Galápagos giant tortoise');
  expect(speciesInSentence('Eurasian curlew')).toBe('Eurasian curlew');
});

test('with the right article', () => {
  expect(aSpecies('Osprey')).toBe('an osprey');
  expect(aSpecies('African elephant')).toBe('an African elephant');
  expect(aSpecies('Loggerhead sea turtle')).toBe('a loggerhead sea turtle');
  expect(aSpecies('European herring gull')).toBe('a European herring gull');
});
