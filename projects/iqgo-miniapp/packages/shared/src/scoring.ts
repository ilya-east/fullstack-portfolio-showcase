import { QUESTIONS } from "./questions";
import { Archetype, QuizResult, QuizSubmission } from "./types";

const memeLinesByTier: Record<"low" | "mid" | "high", string[]> = {
  low: [
    "Ты умный хаос: иногда импровизация быстрее логики.",
    "Не гонишься за идеалом, зато заходишь с неожиданной стороны.",
    "Ты ловишь суть быстро, а детали оставляешь драматургии."
  ],
  mid: [
    "Логика есть, и она в отличной форме.",
    "Ты стабильно умный: без лишнего шума, с результатом.",
    "В твоей голове порядок, но с ноткой дерзкой импровизации."
  ],
  high: [
    "Опасно сообразительный. Спорить с тобой рискованно.",
    "Мозг как браузер с 30 вкладками: хаос, но всё работает.",
    "Ты решаешь так быстро, что задачам становится неловко."
  ]
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function pick<T>(items: T[], seed: number): T {
  return items[Math.abs(seed) % items.length];
}

function getArchetype(accuracy: number, avgResponseMs: number): Archetype {
  if (accuracy >= 0.85 && avgResponseMs <= 5200) {
    return "Экспресс-гений";
  }

  if (accuracy >= 0.85) {
    return "Хладнокровный аналитик";
  }

  if (accuracy >= 0.65 && avgResponseMs <= 4200) {
    return "Турбо-логик";
  }

  if (accuracy >= 0.65) {
    return "Скрытый стратег";
  }

  if (avgResponseMs <= 4200) {
    return "Интуитивный тактик";
  }

  return "Умный хаос";
}

export function evaluateSubmission(submission: QuizSubmission): QuizResult {
  const answersByQuestion = new Map(submission.answers.map((answer) => [answer.questionId, answer]));
  const totalQuestions = QUESTIONS.length;

  const correctAnswers = QUESTIONS.reduce((total, question) => {
    const answer = answersByQuestion.get(question.id);
    if (!answer) {
      return total;
    }

    return total + (answer.optionId === question.correctOptionId ? 1 : 0);
  }, 0);

  const accuracy = totalQuestions === 0 ? 0 : correctAnswers / totalQuestions;
  const avgResponseMs =
    submission.answers.length === 0
      ? submission.durationMs
      : Math.round(submission.answers.reduce((sum, answer) => sum + answer.responseMs, 0) / submission.answers.length);

  const speedComponent = clamp((7000 - avgResponseMs) / 1000, 0, 6);
  const scoreRaw = Math.round(correctAnswers * 12 + speedComponent * 5);
  const scoreIq = clamp(Math.round(85 + scoreRaw * 1.35), 85, 145);

  const archetype = getArchetype(accuracy, avgResponseMs);
  const tier = scoreIq < 105 ? "low" : scoreIq < 125 ? "mid" : "high";
  const memeLine = pick(memeLinesByTier[tier], scoreIq + avgResponseMs);

  return {
    correctAnswers,
    totalQuestions,
    accuracy,
    avgResponseMs,
    scoreRaw,
    scoreIq,
    archetype,
    memeLine
  };
}
