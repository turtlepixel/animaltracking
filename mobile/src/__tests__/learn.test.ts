import {
  bigIdeas,
  neighbours,
  quizAccess,
  quizzesToTry,
  sourceNames,
  toLearnCard,
  toQuizQuestion,
  toTopic,
  topicsForHabitat,
  type Topic,
} from '../learn';
import type { Species } from '../types';

const topic = (id: string, biome: Topic['biome'], position: number): Topic => ({
  id,
  title: id,
  summary: '',
  biome,
  heroImage: null,
  icon: 'leaf',
  tone: 'gold',
  speciesIds: [],
  position,
});

const sp = (id: string, name: string, biome: Species['biome']) => ({ id, common_name: name, biome }) as Species;

test('toLearnCard maps snake_case and defaults a missing image to null', () => {
  expect(toLearnCard({ id: 'c1', title: 'T', body: 'B', source_name: 'NOAA', position: 1 })).toEqual({
    id: 'c1',
    title: 'T',
    body: 'B',
    image: null,
    sourceName: 'NOAA',
  });
});

test('toQuizQuestion maps snake_case and tolerates a missing choices array', () => {
  const row = { id: 'q1', question: 'Q?', choices: null, answer_index: 1, hint: 'h', explanation: 'e', source_name: 'IUCN' };
  expect(toQuizQuestion(row)).toEqual({ id: 'q1', question: 'Q?', choices: [], answerIndex: 1, hint: 'h', explanation: 'e', sourceName: 'IUCN' });
});

test('a non-string or blank choice empties the choices so the question is dropped, never shifting the answer', () => {
  // [null, 'Fish', 'Seeds'] with answer 1 must not become ['Fish', 'Seeds'] with 'Seeds' marked right.
  expect(toQuizQuestion({ id: 'q', choices: [null, 'Fish', 'Seeds'], answer_index: 1 }).choices).toEqual([]);
  expect(toQuizQuestion({ id: 'q', choices: ['Fish', ' ', 'Seeds'], answer_index: 0 }).choices).toEqual([]);
  expect(toQuizQuestion({ id: 'q', choices: ['Fish', 'Seeds'], answer_index: 0 }).choices).toEqual(['Fish', 'Seeds']);
});

test('toTopic defaults species_ids to [] and biome to null', () => {
  const t = toTopic({ id: 'plastic', title: 'Plastic', summary: 'S', icon: 'wave', tone: 'ocean', position: 2 });
  expect(t.speciesIds).toEqual([]);
  expect(t.biome).toBeNull();
  expect(t.heroImage).toBeNull();
});

test('toTopic drops a biome that is not a habitat', () => {
  expect(toTopic({ id: 'x', biome: 'desert' }).biome).toBeNull();
  expect(toTopic({ id: 'x', biome: 'ocean' }).biome).toBe('ocean');
});

test('topicsForHabitat returns that habitat only, by position', () => {
  const all = [topic('b', 'ocean', 2), topic('s', 'savanna', 1), topic('a', 'ocean', 1), topic('g', null, 1)];
  expect(topicsForHabitat(all, 'ocean').map((t) => t.id)).toEqual(['a', 'b']);
});

test('bigIdeas are the topics with no habitat, by position', () => {
  const all = [topic('late', null, 4), topic('o', 'ocean', 1), topic('early', null, 1)];
  expect(bigIdeas(all).map((t) => t.id)).toEqual(['early', 'late']);
});

test('neighbours share the habitat, exclude the species itself, sorted by name', () => {
  const turtle = sp('t', 'Loggerhead sea turtle', 'ocean');
  const all = [sp('w', 'Humpback whale', 'ocean'), turtle, sp('e', 'African elephant', 'savanna'), sp('a', 'Atlantic puffin', 'ocean')];
  expect(neighbours(all, turtle).map((s) => s.id)).toEqual(['a', 'w']);
});

test('a species with no habitat has no neighbours', () => {
  const lone = sp('x', 'Mystery', null);
  expect(neighbours([lone, sp('y', 'Other', null)], lone)).toEqual([]);
});

test('sourceNames are distinct, first seen first, blanks dropped', () => {
  const cards = [{ sourceName: 'NOAA' }, { sourceName: ' ' }, { sourceName: 'IUCN' }].map((c, i) => ({
    id: `${i}`,
    title: '',
    body: '',
    image: null,
    ...c,
  }));
  const questions = [{ sourceName: 'IUCN' }, { sourceName: 'BTO' }].map((c, i) => ({
    id: `${i}`,
    question: '',
    choices: [],
    answerIndex: 0,
    hint: '',
    explanation: '',
    ...c,
  }));
  expect(sourceNames(cards, questions)).toEqual(['NOAA', 'IUCN', 'BTO']);
});

test('quizAccess: no quiz → none; unowned species → locked; owned → open; passed → passed', () => {
  expect(quizAccess({ hasQuiz: false, owned: true, passed: true, needsOwnership: true })).toBe('none');
  expect(quizAccess({ hasQuiz: true, owned: false, passed: false, needsOwnership: true })).toBe('locked');
  expect(quizAccess({ hasQuiz: true, owned: true, passed: false, needsOwnership: true })).toBe('open');
  expect(quizAccess({ hasQuiz: true, owned: true, passed: true, needsOwnership: true })).toBe('passed');
});

test('quizAccess: a topic quiz is open without ownership', () => {
  expect(quizAccess({ hasQuiz: true, owned: false, passed: false, needsOwnership: false })).toBe('open');
  expect(quizAccess({ hasQuiz: true, owned: false, passed: true, needsOwnership: false })).toBe('passed');
});

test('quizAccess shows nothing while ownership or stickers are unknown (loading or offline)', () => {
  expect(quizAccess({ hasQuiz: true, owned: null, passed: false, needsOwnership: true })).toBe('none');
  expect(quizAccess({ hasQuiz: true, owned: true, passed: null, needsOwnership: true })).toBe('none');
  expect(quizAccess({ hasQuiz: true, owned: null, passed: null, needsOwnership: false })).toBe('none');
  // A topic quiz doesn't care about ownership, only about knowing the stickers.
  expect(quizAccess({ hasQuiz: true, owned: null, passed: false, needsOwnership: false })).toBe('open');
});

test('quizzes to try: each species you own once, in collection order, minus ones you have passed', () => {
  const owned = [
    { species_id: 'turtle', species: { common_name: 'Loggerhead sea turtle' } },
    { species_id: 'wolf', species: { common_name: 'Gray wolf' } },
    { species_id: 'turtle', species: { common_name: 'Loggerhead sea turtle' } },
    { species_id: 'osprey', species: null },
  ];
  expect(quizzesToTry(owned, new Set(['wolf']))).toEqual([
    { speciesId: 'turtle', name: 'Loggerhead sea turtle' },
    { speciesId: 'osprey', name: 'Your animal' },
  ]);
});
