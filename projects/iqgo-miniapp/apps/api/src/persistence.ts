import { QUESTIONS, QuizResult, QuizSubmission } from "@iqgo/shared";
import { withPrisma } from "./db";

type StoredResult = QuizResult & {
  telegramId?: string;
  sourceRefUserId?: string;
  finishedAt: string;
};

const latestResults = new Map<string, StoredResult>();
const referrals = new Map<string, Set<string>>();

function isAnswerCorrect(questionId: string, optionId: string): boolean {
  const question = QUESTIONS.find((item) => item.id === questionId);
  return question?.correctOptionId === optionId;
}

export function rememberResult(submission: QuizSubmission, result: QuizResult): void {
  const entry: StoredResult = {
    ...result,
    telegramId: submission.telegramId,
    sourceRefUserId: submission.sourceRefUserId,
    finishedAt: new Date().toISOString()
  };

  if (submission.telegramId) {
    latestResults.set(submission.telegramId, entry);

    if (submission.sourceRefUserId && submission.sourceRefUserId !== submission.telegramId) {
      const invited = referrals.get(submission.sourceRefUserId) ?? new Set<string>();
      invited.add(submission.telegramId);
      referrals.set(submission.sourceRefUserId, invited);
    }
  }
}

export function getLatestResult(telegramId: string): StoredResult | null {
  return latestResults.get(telegramId) ?? null;
}

export function getInvitedUsers(telegramId: string): string[] {
  return [...(referrals.get(telegramId) ?? new Set<string>())];
}

export async function persistResult(submission: QuizSubmission, result: QuizResult): Promise<void> {
  await withPrisma(async (prisma) => {
    const telegramId = submission.telegramId;

    let userId: string | null = null;
    let sourceRefUserId: string | null = null;

    if (telegramId) {
      const user = await prisma.user.upsert({
        where: { telegramId },
        update: {},
        create: { telegramId }
      });

      userId = user.id;
    }

    if (submission.sourceRefUserId) {
      const sourceRefUser = await prisma.user.upsert({
        where: { telegramId: submission.sourceRefUserId },
        update: {},
        create: { telegramId: submission.sourceRefUserId }
      });
      sourceRefUserId = sourceRefUser.id;
    }

    const createdSession = await prisma.session.create({
      data: {
        userId,
        sourceRefUserId,
        durationMs: submission.durationMs,
        finishedAt: new Date(),
        answers: {
          create: submission.answers.map((answer) => ({
            questionId: answer.questionId,
            optionId: answer.optionId,
            responseMs: answer.responseMs,
            isCorrect: isAnswerCorrect(answer.questionId, answer.optionId)
          }))
        },
        result: {
          create: {
            scoreRaw: result.scoreRaw,
            scoreIq: result.scoreIq,
            archetype: result.archetype,
            memeLine: result.memeLine,
            accuracy: result.accuracy,
            correctAnswers: result.correctAnswers,
            totalQuestions: result.totalQuestions,
            avgResponseMs: result.avgResponseMs
          }
        }
      }
    });

    if (sourceRefUserId && userId && sourceRefUserId !== userId) {
      await prisma.invite.create({
        data: {
          fromUserId: sourceRefUserId,
          toUserId: userId,
          sessionId: createdSession.id
        }
      });
    }

    if (userId) {
      await prisma.event.create({
        data: {
          userId,
          name: "quiz_completed",
          payloadJson: {
            scoreIq: result.scoreIq,
            archetype: result.archetype,
            sourceRefUserId: submission.sourceRefUserId ?? null
          }
        }
      });
    }
  });
}

export async function persistEvent(telegramId: string | undefined, name: string, payload: unknown): Promise<void> {
  await withPrisma(async (prisma) => {
    let userId: string | null = null;

    if (telegramId) {
      const user = await prisma.user.upsert({
        where: { telegramId },
        update: {},
        create: { telegramId }
      });

      userId = user.id;
    }

    await prisma.event.create({
      data: {
        userId,
        name,
        payloadJson: payload as object
      }
    });
  });
}
