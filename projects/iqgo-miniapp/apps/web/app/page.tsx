"use client";

import { PublicQuestion, QuizResult, SubmittedAnswer } from "@iqgo/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getTelegramWebApp } from "@/lib/telegram";

type QuizStage = "idle" | "loading" | "testing" | "submitting" | "result" | "error";

type SharePayload = {
  text: string;
  url: string;
};

const QUIZ_DURATION_SECONDS = 60;
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://api.iqgo.ru";

export default function HomePage() {
  const [stage, setStage] = useState<QuizStage>("idle");
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [secondsLeft, setSecondsLeft] = useState<number>(QUIZ_DURATION_SECONDS);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<SubmittedAnswer[]>([]);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [telegramId, setTelegramId] = useState<string | undefined>();
  const [refUserId, setRefUserId] = useState<string | undefined>();

  const testStartedAtRef = useRef<number>(0);
  const questionShownAtRef = useRef<number>(0);
  const answersRef = useRef<SubmittedAnswer[]>([]);
  const hasSubmittedRef = useRef<boolean>(false);
  const openTrackedRef = useRef<boolean>(false);

  const progress = useMemo(() => {
    if (questions.length === 0) {
      return 0;
    }

    return Math.round((currentQuestionIndex / questions.length) * 100);
  }, [currentQuestionIndex, questions.length]);

  const currentQuestion = questions[currentQuestionIndex];

  const trackEvent = useCallback(
    async (name: string, payload?: Record<string, unknown>) => {
      try {
        await fetch(`${API_BASE}/v1/events`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            telegramId,
            name,
            payload: payload ?? null
          })
        });
      } catch (error) {
        console.error("track_event_failed", error);
      }
    },
    [telegramId]
  );

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    const tg = getTelegramWebApp();
    tg?.ready();
    tg?.expand();

    const fromTelegram = tg?.initDataUnsafe?.user?.id;
    if (fromTelegram) {
      setTelegramId(String(fromTelegram));
    }

    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref) {
      setRefUserId(ref);
    }

    if (!openTrackedRef.current) {
      openTrackedRef.current = true;
      void trackEvent("app_opened", { refUserId: ref ?? null });
    }
  }, [trackEvent]);

  useEffect(() => {
    if (stage !== "testing") {
      return;
    }

    if (secondsLeft <= 0) {
      return;
    }

    const timerId = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, [stage, secondsLeft]);

  const submitQuiz = useCallback(
    async (finalAnswers: SubmittedAnswer[]) => {
      if (hasSubmittedRef.current) {
        return;
      }

      hasSubmittedRef.current = true;
      setStage("submitting");

      try {
        const durationMs = Math.max(Date.now() - testStartedAtRef.current, 1000);

        const response = await fetch(`${API_BASE}/v1/submit`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            telegramId,
            sourceRefUserId: refUserId,
            durationMs,
            answers: finalAnswers
          })
        });

        if (!response.ok) {
          throw new Error("api_submit_failed");
        }

        const data = (await response.json()) as {
          result: QuizResult;
          share: SharePayload;
        };

        setResult(data.result);
        setSharePayload(data.share);
        setStage("result");
        void trackEvent("quiz_finished", {
          scoreIq: data.result.scoreIq,
          archetype: data.result.archetype,
          refUserId: refUserId ?? null
        });
      } catch (error) {
        console.error(error);
        setErrorMessage("Не удалось отправить результат. Проверь API и повтори.");
        setStage("error");
      }
    },
    [refUserId, telegramId, trackEvent]
  );

  useEffect(() => {
    if (stage === "testing" && secondsLeft === 0) {
      void submitQuiz(answersRef.current);
    }
  }, [secondsLeft, stage, submitQuiz]);

  const startQuiz = useCallback(async () => {
    setStage("loading");
    setErrorMessage(null);
    setAnswers([]);
    setResult(null);
    setSharePayload(null);
    setSecondsLeft(QUIZ_DURATION_SECONDS);
    setCurrentQuestionIndex(0);
    hasSubmittedRef.current = false;

    try {
      const response = await fetch(`${API_BASE}/v1/questions`);
      if (!response.ok) {
        throw new Error("api_questions_failed");
      }

      const data = (await response.json()) as { questions: PublicQuestion[] };

      if (!data.questions || data.questions.length === 0) {
        throw new Error("empty_questions");
      }

      setQuestions(data.questions);
      testStartedAtRef.current = Date.now();
      questionShownAtRef.current = Date.now();
      setStage("testing");
      void trackEvent("quiz_started", {
        questionsCount: data.questions.length,
        refUserId: refUserId ?? null
      });
    } catch (error) {
      console.error(error);
      setErrorMessage("Не удалось загрузить задания. Проверь API и попробуй снова.");
      setStage("error");
    }
  }, [refUserId, trackEvent]);

  const answerQuestion = (optionId: string) => {
    if (stage !== "testing" || !currentQuestion) {
      return;
    }

    const existing = answersRef.current.find((answer) => answer.questionId === currentQuestion.id);
    if (existing) {
      return;
    }

    const responseMs = Math.max(Date.now() - questionShownAtRef.current, 200);
    const nextAnswers: SubmittedAnswer[] = [
      ...answersRef.current,
      {
        questionId: currentQuestion.id,
        optionId,
        responseMs
      }
    ];

    answersRef.current = nextAnswers;
    setAnswers(nextAnswers);

    const isLast = currentQuestionIndex >= questions.length - 1;

    if (isLast) {
      void submitQuiz(nextAnswers);
      return;
    }

    setCurrentQuestionIndex((index) => index + 1);
    questionShownAtRef.current = Date.now();
  };

  const shareResult = async () => {
    if (!sharePayload || !result) {
      return;
    }

    const message = `${sharePayload.text}\n${result.memeLine}`;
    const shareLink = `https://t.me/share/url?url=${encodeURIComponent(sharePayload.url)}&text=${encodeURIComponent(message)}`;

    const tg = getTelegramWebApp();

    if (tg) {
      tg.openTelegramLink(shareLink);
    } else {
      window.open(shareLink, "_blank", "noopener,noreferrer");
    }

    try {
      await navigator.clipboard.writeText(sharePayload.url);
    } catch (error) {
      console.error("clipboard_failed", error);
    }

    void trackEvent("result_shared_clicked", {
      scoreIq: result.scoreIq,
      shareUrl: sharePayload.url
    });
  };

  return (
    <main className="page-shell">
      <div className="backdrop" />
      <section className="card">
        <header className="header">
          <p className="eyebrow">IQGO / MINI APP</p>
          <h1>Насколько быстро работает твой мозг?</h1>
          <p className="sub">1 минута. 6 задач. Результат, которым хочется делиться.</p>
        </header>

        {stage === "idle" && (
          <div className="panel">
            <p className="stat-line">Формат: развлекательный интеллект-тест</p>
            <button className="primary" onClick={() => void startQuiz()}>
              Начать тест
            </button>
          </div>
        )}

        {(stage === "loading" || stage === "submitting") && (
          <div className="panel">
            <div className="pulse" />
            <p>{stage === "loading" ? "Готовим задания..." : "Считаем твой результат..."}</p>
          </div>
        )}

        {stage === "testing" && currentQuestion && (
          <div className="panel">
            <div className="quiz-meta">
              <span>Вопрос {currentQuestionIndex + 1} / {questions.length}</span>
              <span>Осталось: {secondsLeft}с</span>
            </div>

            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>

            <h2>{currentQuestion.title}</h2>
            <p className="prompt">{currentQuestion.prompt}</p>

            <div className="options">
              {currentQuestion.options.map((option) => (
                <button key={option.id} className="option" onClick={() => answerQuestion(option.id)}>
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {stage === "result" && result && sharePayload && (
          <div className="panel result-panel">
            <p className="result-kicker">Твой результат</p>
            <div className="iq-badge">IQ {result.scoreIq}</div>
            <h2>{result.archetype}</h2>
            <p className="meme">{result.memeLine}</p>

            <div className="result-grid">
              <div>
                <span>Точность</span>
                <strong>{Math.round(result.accuracy * 100)}%</strong>
              </div>
              <div>
                <span>Верно</span>
                <strong>{result.correctAnswers}/{result.totalQuestions}</strong>
              </div>
              <div>
                <span>Средняя скорость</span>
                <strong>{Math.round(result.avgResponseMs / 1000)}с</strong>
              </div>
            </div>

            <button className="primary" onClick={() => void shareResult()}>
              Бросить вызов другу
            </button>
            <button className="ghost" onClick={() => void startQuiz()}>
              Пройти заново
            </button>
          </div>
        )}

        {stage === "error" && (
          <div className="panel">
            <p>{errorMessage ?? "Что-то пошло не так"}</p>
            <button className="primary" onClick={() => void startQuiz()}>
              Попробовать снова
            </button>
          </div>
        )}

        <footer className="footer-note">IQGO - развлекательный тест и не является научным измерением IQ.</footer>
      </section>
    </main>
  );
}
