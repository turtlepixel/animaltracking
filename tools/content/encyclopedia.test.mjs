import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateContent, LIMITS } from './encyclopedia.mjs';

const card = (n) => ({ title: `Card ${n}`, body: `Fact number ${n}.`, source_name: 'IUCN Red List', source_url: 'https://www.iucnredlist.org/' });
const question = (n) => ({
  question: `Question ${n}?`,
  choices: ['One', 'Two', 'Three'],
  answer_index: 1,
  hint: 'Think about it.',
  explanation: 'Because two.',
  source_name: 'IUCN Red List',
  source_url: 'https://www.iucnredlist.org/',
});
const species = () => ({ species: 'Loggerhead sea turtle', cards: [1, 2, 3, 4, 5].map(card), quiz: [1, 2, 3].map(question) });
const topic = (cards = 5) => ({
  topic: { id: 'why-animals-migrate', title: 'Why animals migrate', summary: 'Long trips.', biome: null, icon: 'route', tone: 'gold', species: ['Osprey'], position: 1 },
  cards: Array.from({ length: cards }, (_, i) => card(i + 1)),
  quiz: [1, 2, 3].map(question),
});
const errs = (f) => validateContent(f).join('\n');

test('limits match the design', () => {
  assert.deepEqual(LIMITS, { bodyMax: 220, speciesCards: 5, topicCardsMin: 4, topicCardsMax: 6, questions: 3, choices: 3 });
});

test('a complete species file is valid', () => assert.deepEqual(validateContent(species()), []));

test('a complete topic file is valid', () => assert.deepEqual(validateContent(topic()), []));

test('a species needs exactly 5 cards', () => {
  const f = species();
  f.cards.pop();
  assert.match(errs(f), /5 cards/);
});

test('a body over 220 characters is rejected', () => {
  const f = species();
  f.cards[2].body = 'x'.repeat(221);
  assert.match(errs(f), /card 3.*220/);
});

test('a card without source_url is rejected', () => {
  const f = species();
  delete f.cards[0].source_url;
  assert.match(errs(f), /card 1.*source_url/);
});

test('a source_url that is not https is rejected', () => {
  const f = species();
  f.quiz[1].source_url = 'http://example.com';
  assert.match(errs(f), /question 2.*https/);
});

test('a quiz needs exactly 3 questions', () => {
  const f = species();
  f.quiz.push(question(4));
  assert.match(errs(f), /3 questions/);
});

test('a question needs exactly 3 choices', () => {
  const f = species();
  f.quiz[0].choices = ['One', 'Two'];
  assert.match(errs(f), /question 1.*3 choices/);
});

test('answer_index must point at a choice', () => {
  const f = species();
  f.quiz[2].answer_index = 3;
  assert.match(errs(f), /question 3.*answer_index/);
});

test('a question needs a hint and an explanation', () => {
  const f = species();
  f.quiz[0].hint = ' ';
  f.quiz[1].explanation = '';
  assert.match(errs(f), /question 1.*hint/);
  assert.match(errs(f), /question 2.*explanation/);
});

test('two identical choices are rejected', () => {
  const f = species();
  f.quiz[0].choices = ['One', 'one', 'Three'];
  assert.match(errs(f), /question 1.*duplicate/);
});

test('a topic accepts 4 to 6 cards and rejects 3 and 7', () => {
  assert.deepEqual(validateContent(topic(4)), []);
  assert.deepEqual(validateContent(topic(6)), []);
  assert.match(errs(topic(3)), /4 to 6 cards/);
  assert.match(errs(topic(7)), /4 to 6 cards/);
});

test('a topic biome must be a habitat id or null', () => {
  const f = topic();
  f.topic.biome = 'desert';
  assert.match(errs(f), /biome/);
});

test('a topic needs an id, title, summary, icon and tone', () => {
  const f = topic();
  delete f.topic.icon;
  f.topic.id = 'Not A Slug';
  assert.match(errs(f), /icon/);
  assert.match(errs(f), /id/);
});

test('a file that is neither species nor topic is rejected', () => {
  assert.match(errs({ cards: [], quiz: [] }), /species or a topic/);
});
