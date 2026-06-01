import { Question, PublicQuestion } from "./types";

export const QUESTIONS: Question[] = [
  {
    id: "q1",
    title: "Логическая последовательность",
    prompt: "2, 6, 12, 20, ?",
    options: [
      { id: "a", label: "26" },
      { id: "b", label: "30" },
      { id: "c", label: "32" },
      { id: "d", label: "42" }
    ],
    correctOptionId: "b"
  },
  {
    id: "q2",
    title: "Визуальный паттерн",
    prompt: "Если ▲ = 3 и ■ = 4, чему равно ▲ + ■ + ▲?",
    options: [
      { id: "a", label: "9" },
      { id: "b", label: "10" },
      { id: "c", label: "11" },
      { id: "d", label: "12" }
    ],
    correctOptionId: "b"
  },
  {
    id: "q3",
    title: "Сравнение фигур",
    prompt: "Что лишнее: круг, квадрат, треугольник, синий?",
    options: [
      { id: "a", label: "круг" },
      { id: "b", label: "квадрат" },
      { id: "c", label: "треугольник" },
      { id: "d", label: "синий" }
    ],
    correctOptionId: "d"
  },
  {
    id: "q4",
    title: "Быстрая арифметика",
    prompt: "15% от 200 = ?",
    options: [
      { id: "a", label: "20" },
      { id: "b", label: "25" },
      { id: "c", label: "30" },
      { id: "d", label: "35" }
    ],
    correctOptionId: "c"
  },
  {
    id: "q5",
    title: "Ротация",
    prompt: "Что произойдёт с буквой N при повороте на 180°?",
    options: [
      { id: "a", label: "станет Z" },
      { id: "b", label: "останется N" },
      { id: "c", label: "станет И" },
      { id: "d", label: "станет M" }
    ],
    correctOptionId: "b"
  },
  {
    id: "q6",
    title: "Интуиция и логика",
    prompt: "Все блики - зорки. Некоторые зорки - норды. Верно ли: некоторые блики - норды?",
    options: [
      { id: "a", label: "Да, всегда" },
      { id: "b", label: "Нет, никогда" },
      { id: "c", label: "Недостаточно данных" },
      { id: "d", label: "Верно только ночью" }
    ],
    correctOptionId: "c"
  }
];

export function getPublicQuestions(): PublicQuestion[] {
  return QUESTIONS.map(({ correctOptionId: _correctOptionId, ...question }) => question);
}
