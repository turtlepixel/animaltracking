import { answer, next, startQuiz, usableQuestions, type QuizQuestion } from '../quiz';

const q = (id: string, answerIndex: number): QuizQuestion => ({
  id,
  question: `${id}?`,
  choices: ['A', 'B', 'C'],
  answerIndex,
  hint: 'A hint',
  explanation: 'Because.',
  sourceName: 'IUCN',
});
// Answers are 1, 0, 2.
const qs = [q('q1', 1), q('q2', 0), q('q3', 2)];

test('a quiz starts on the first question, asking', () => {
  expect(startQuiz()).toEqual({ index: 0, wrong: [], status: 'asking' });
});

test('a wrong answer stays on the question and remembers the choice', () => {
  expect(answer(startQuiz(), qs, 0)).toEqual({ index: 0, wrong: [0], status: 'asking' });
});

test('the same wrong choice twice is counted once', () => {
  const s = answer(answer(startQuiz(), qs, 0), qs, 0);
  expect(s.wrong).toEqual([0]);
});

test('a right answer moves to explaining', () => {
  expect(answer(startQuiz(), qs, 1)).toEqual({ index: 0, wrong: [], status: 'explaining' });
});

test('a right answer after a wrong one keeps the greyed choice while explaining', () => {
  const s = answer(answer(startQuiz(), qs, 2), qs, 1);
  expect(s).toEqual({ index: 0, wrong: [2], status: 'explaining' });
});

test('answering while explaining changes nothing', () => {
  const s = answer(startQuiz(), qs, 1);
  expect(answer(s, qs, 0)).toBe(s);
});

test('next moves on and clears the wrong choices', () => {
  const s = answer(answer(startQuiz(), qs, 0), qs, 1);
  expect(next(s, qs)).toEqual({ index: 1, wrong: [], status: 'asking' });
});

test('next after the last explanation passes', () => {
  let s = startQuiz();
  for (const [i, right] of [1, 0, 2].entries()) {
    s = answer(s, qs, right);
    expect(s.index).toBe(i);
    s = next(s, qs);
  }
  expect(s.status).toBe('passed');
});

test('next while still asking changes nothing', () => {
  const s = startQuiz();
  expect(next(s, qs)).toBe(s);
});

test('a choice outside the list changes nothing', () => {
  const s = startQuiz();
  expect(answer(s, qs, 7)).toBe(s);
  expect(answer(s, qs, -1)).toBe(s);
});

test('a passed quiz ignores further answers and next', () => {
  const passed = { index: 2, wrong: [], status: 'passed' as const };
  expect(answer(passed, qs, 2)).toBe(passed);
  expect(next(passed, qs)).toBe(passed);
});

test('usableQuestions drops a bad answer index, fewer than 2 choices, or a blank hint', () => {
  const bad = [
    { ...q('a', 1) },
    { ...q('b', 3) },
    { ...q('c', 0), choices: ['Only one'] },
    { ...q('d', 0), hint: '  ' },
    { ...q('e', 0), question: '' },
  ];
  expect(usableQuestions(bad).map((x) => x.id)).toEqual(['a']);
});

test('an empty quiz never passes', () => {
  expect(next(startQuiz(), []).status).toBe('asking');
  expect(answer(startQuiz(), [], 0).status).toBe('asking');
});
