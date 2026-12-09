// The encyclopedia's content files (tools/content/encyclopedia/**.json) and
// the rules every one must pass before write-encyclopedia.mjs will load it.
// A species file: { species, cards, quiz }. A topic file: { topic, cards, quiz }.

export const LIMITS = { bodyMax: 220, speciesCards: 5, topicCardsMin: 4, topicCardsMax: 6, questions: 3, choices: 3 };

const BIOMES = ['ocean', 'savanna', 'forest', 'skies'];
const TONES = [...BIOMES, 'coral', 'gold'];

const blank = (v) => typeof v !== 'string' || v.trim() === '';

function checkSource(item, where, out) {
  if (blank(item.source_name)) out.push(`${where}: needs a source_name`);
  if (blank(item.source_url)) out.push(`${where}: needs a source_url`);
  else if (!/^https:\/\/\S+$/.test(item.source_url)) out.push(`${where}: source_url must be an https link`);
}

/** Every problem with one content file; an empty list means it can be loaded. */
export function validateContent(file) {
  const out = [];
  const isSpecies = Boolean(file && typeof file.species === 'string');
  const isTopic = Boolean(file && file.topic && typeof file.topic === 'object');
  if (isSpecies === isTopic) return ['the file must describe a species or a topic (exactly one)'];

  if (isSpecies && blank(file.species)) out.push('species: needs the common name as stored in the species table');

  if (isTopic) {
    const t = file.topic;
    if (blank(t.id) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.id)) out.push('topic: id must be a lower-case slug');
    for (const k of ['title', 'summary', 'icon']) if (blank(t[k])) out.push(`topic: needs ${k}`);
    if (!TONES.includes(t.tone)) out.push(`topic: tone must be one of ${TONES.join(', ')}`);
    if (t.biome != null && !BIOMES.includes(t.biome)) out.push(`topic: biome must be one of ${BIOMES.join(', ')} or null`);
    if (!Array.isArray(t.species)) out.push('topic: species must be a list of common names');
    if (!Number.isInteger(t.position)) out.push('topic: position must be a whole number');
  }

  const cards = Array.isArray(file.cards) ? file.cards : [];
  if (isSpecies && cards.length !== LIMITS.speciesCards) out.push(`a species needs exactly ${LIMITS.speciesCards} cards (has ${cards.length})`);
  if (isTopic && (cards.length < LIMITS.topicCardsMin || cards.length > LIMITS.topicCardsMax))
    out.push(`a topic needs ${LIMITS.topicCardsMin} to ${LIMITS.topicCardsMax} cards (has ${cards.length})`);
  cards.forEach((c, i) => {
    const where = `card ${i + 1}`;
    if (blank(c.title)) out.push(`${where}: needs a title`);
    if (blank(c.body)) out.push(`${where}: needs a body`);
    else if (c.body.length > LIMITS.bodyMax) out.push(`${where}: body is ${c.body.length} characters, over ${LIMITS.bodyMax}`);
    checkSource(c, where, out);
  });

  const quiz = Array.isArray(file.quiz) ? file.quiz : [];
  if (quiz.length !== LIMITS.questions) out.push(`a quiz needs exactly ${LIMITS.questions} questions (has ${quiz.length})`);
  quiz.forEach((q, i) => {
    const where = `question ${i + 1}`;
    if (blank(q.question)) out.push(`${where}: needs the question`);
    const choices = Array.isArray(q.choices) ? q.choices : [];
    if (choices.length !== LIMITS.choices || choices.some(blank)) out.push(`${where}: needs exactly ${LIMITS.choices} choices`);
    const norm = choices.filter((c) => !blank(c)).map((c) => c.trim().toLowerCase());
    if (new Set(norm).size !== norm.length) out.push(`${where}: has a duplicate choice`);
    if (!Number.isInteger(q.answer_index) || q.answer_index < 0 || q.answer_index >= choices.length)
      out.push(`${where}: answer_index must point at one of the choices`);
    if (blank(q.hint)) out.push(`${where}: needs a hint`);
    if (blank(q.explanation)) out.push(`${where}: needs an explanation`);
    checkSource(q, where, out);
  });

  return out;
}
