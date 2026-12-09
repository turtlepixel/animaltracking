// The encyclopedia reads must never break a screen: before migration 0017 (or
// offline) they come back empty. Only saving a pass reports its error.
type Result = { data: unknown; error: { message: string } | null };
let mockResult: Result = { data: [], error: null };
let mockRpcResult: { error: { message: string } | null } = { error: null };
const mockCalls: { table?: string; method: string; args: unknown[] }[] = [];

function mockBuilder(table: string) {
  const b: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'order', 'limit']) {
    b[m] = (...args: unknown[]) => {
      mockCalls.push({ table, method: m, args });
      return b;
    };
  }
  b.maybeSingle = async () => mockResult;
  b.then = (resolve: (r: Result) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(mockResult).then(resolve, reject);
  return b;
}

jest.mock('@/supabase', () => ({
  supabase: {
    from: (table: string) => mockBuilder(table),
    rpc: async (name: string, args: unknown) => {
      mockCalls.push({ method: 'rpc', args: [name, args] });
      return mockRpcResult;
    },
  },
}));

import { getLearnCards, getMyQuizPasses, getQuiz, getTopic, getTopics, recordQuizPass } from '@/api';

const missing = { data: null, error: { message: 'relation "learn_cards" does not exist' } };

beforeEach(() => {
  mockCalls.length = 0;
  mockResult = { data: [], error: null };
  mockRpcResult = { error: null };
});

test('getLearnCards returns [] when the table is missing', async () => {
  mockResult = missing;
  await expect(getLearnCards({ speciesId: 's1' })).resolves.toEqual([]);
});

test('getLearnCards filters by species_id for a species subject and topic_id for a topic', async () => {
  await getLearnCards({ speciesId: 's1' });
  expect(mockCalls.find((c) => c.method === 'eq')?.args).toEqual(['species_id', 's1']);
  mockCalls.length = 0;
  await getLearnCards({ topicId: 'plastic-in-the-sea' });
  expect(mockCalls.find((c) => c.method === 'eq')?.args).toEqual(['topic_id', 'plastic-in-the-sea']);
  expect(mockCalls.find((c) => c.method === 'order')?.args[0]).toBe('position');
});

test('getLearnCards maps rows to cards', async () => {
  mockResult = { data: [{ id: 'c1', title: 'Big head', body: 'Strong jaws.', image: null, source_name: 'NOAA' }], error: null };
  await expect(getLearnCards({ speciesId: 's1' })).resolves.toEqual([
    { id: 'c1', title: 'Big head', body: 'Strong jaws.', image: null, sourceName: 'NOAA' },
  ]);
});

test('getQuiz drops a question with a bad answer_index', async () => {
  const row = (id: string, answer_index: number) => ({
    id,
    question: 'Q?',
    choices: ['A', 'B', 'C'],
    answer_index,
    hint: 'h',
    explanation: 'e',
    source_name: 'IUCN',
  });
  mockResult = { data: [row('ok', 2), row('bad', 3)], error: null };
  const quiz = await getQuiz({ speciesId: 's1' });
  expect(quiz.map((q) => q.id)).toEqual(['ok']);
});

test('getQuiz returns [] on error', async () => {
  mockResult = missing;
  await expect(getQuiz({ topicId: 't' })).resolves.toEqual([]);
});

test('getTopics returns [] on error and getTopic returns null', async () => {
  mockResult = missing;
  await expect(getTopics()).resolves.toEqual([]);
  await expect(getTopic('plastic-in-the-sea')).resolves.toBeNull();
});

test('getTopic maps the row', async () => {
  mockResult = {
    data: { id: 'the-ocean', title: 'The ocean', summary: 'S', biome: 'ocean', icon: 'wave', tone: 'ocean', species_ids: ['s1'], position: 1 },
    error: null,
  };
  const t = await getTopic('the-ocean');
  expect(t?.biome).toBe('ocean');
  expect(t?.speciesIds).toEqual(['s1']);
});

test('getMyQuizPasses splits rows into species and topic sets', async () => {
  mockResult = {
    data: [
      { species_id: 's1', topic_id: null },
      { species_id: null, topic_id: 'the-ocean' },
    ],
    error: null,
  };
  const p = await getMyQuizPasses();
  expect([...p.species]).toEqual(['s1']);
  expect([...p.topics]).toEqual(['the-ocean']);
});

test('getMyQuizPasses is empty on error', async () => {
  mockResult = missing;
  const p = await getMyQuizPasses();
  expect(p.species.size + p.topics.size).toBe(0);
});

test('recordQuizPass sends p_species_id or p_topic_id, never both', async () => {
  await recordQuizPass({ speciesId: 's1' });
  await recordQuizPass({ topicId: 'the-ocean' });
  const rpcs = mockCalls.filter((c) => c.method === 'rpc').map((c) => c.args);
  expect(rpcs).toEqual([
    ['record_quiz_pass', { p_species_id: 's1' }],
    ['record_quiz_pass', { p_topic_id: 'the-ocean' }],
  ]);
});

test('recordQuizPass throws the server error', async () => {
  mockRpcResult = { error: { message: 'not_owner' } };
  await expect(recordQuizPass({ speciesId: 's1' })).rejects.toThrow('not_owner');
});
