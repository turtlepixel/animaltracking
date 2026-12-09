// The encyclopedia quiz. A wrong answer greys that choice and keeps the child
// on the same question (the hint shows); a right answer shows the
// explanation, and Next moves on. Answering every question passes — mistakes
// never restart the quiz.

export interface QuizQuestion {
  id: string;
  question: string;
  choices: string[];
  answerIndex: number;
  hint: string;
  explanation: string;
  sourceName: string;
}

export interface QuizState {
  index: number;
  /** Wrong choices already tried on the current question. */
  wrong: number[];
  status: 'asking' | 'explaining' | 'passed';
}

const filled = (s: string) => s.trim().length > 0;

/** The questions that can actually be played: a question, two or more choices, a valid answer and a hint. */
export function usableQuestions(questions: QuizQuestion[]): QuizQuestion[] {
  return questions.filter(
    (q) =>
      filled(q.question) &&
      q.choices.length >= 2 &&
      Number.isInteger(q.answerIndex) &&
      q.answerIndex >= 0 &&
      q.answerIndex < q.choices.length &&
      filled(q.hint),
  );
}

export function startQuiz(): QuizState {
  return { index: 0, wrong: [], status: 'asking' };
}

export function answer(state: QuizState, questions: QuizQuestion[], choice: number): QuizState {
  const q = questions[state.index];
  if (state.status !== 'asking' || !q || !Number.isInteger(choice) || choice < 0 || choice >= q.choices.length) return state;
  if (choice === q.answerIndex) return { ...state, status: 'explaining' };
  if (state.wrong.includes(choice)) return state;
  return { ...state, wrong: [...state.wrong, choice] };
}

export function next(state: QuizState, questions: QuizQuestion[]): QuizState {
  if (state.status !== 'explaining') return state;
  if (state.index >= questions.length - 1) return { ...state, status: 'passed' };
  return { index: state.index + 1, wrong: [], status: 'asking' };
}
