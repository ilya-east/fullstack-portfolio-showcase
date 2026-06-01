export type QuestionOption = {
  id: string;
  label: string;
};

export type Question = {
  id: string;
  title: string;
  prompt: string;
  options: QuestionOption[];
  correctOptionId: string;
};

export type PublicQuestion = Omit<Question, "correctOptionId">;

export type SubmittedAnswer = {
  questionId: string;
  optionId: string;
  responseMs: number;
};

export type QuizSubmission = {
  telegramId?: string;
  sourceRefUserId?: string;
  answers: SubmittedAnswer[];
  durationMs: number;
};

export type Archetype =
  | "Скрытый стратег"
  | "Умный хаос"
  | "Хладнокровный аналитик"
  | "Интуитивный тактик"
  | "Турбо-логик"
  | "Экспресс-гений";

export type QuizResult = {
  correctAnswers: number;
  totalQuestions: number;
  accuracy: number;
  avgResponseMs: number;
  scoreRaw: number;
  scoreIq: number;
  archetype: Archetype;
  memeLine: string;
};
