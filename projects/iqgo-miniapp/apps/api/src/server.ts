import Fastify from "fastify";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import { evaluateSubmission, getPublicQuestions, QuizSubmission } from "@iqgo/shared";
import { z } from "zod";
import { env } from "./env";
import { getInvitedUsers, getLatestResult, persistEvent, persistResult, rememberResult } from "./persistence";

const submitSchema = z.object({
  telegramId: z.string().optional(),
  sourceRefUserId: z.string().optional(),
  durationMs: z.coerce.number().int().min(0).max(120000),
  answers: z
    .array(
      z.object({
        questionId: z.string(),
        optionId: z.string(),
        responseMs: z.coerce.number().int().min(0).max(120000)
      })
    )
    .max(20)
});

const eventSchema = z.object({
  telegramId: z.string().optional(),
  name: z.string().min(1).max(100),
  payload: z.unknown().optional()
});

function buildShareLink(telegramId?: string): string {
  const username = env.TELEGRAM_BOT_USERNAME?.replace(/^@/, "");

  if (username && telegramId) {
    return `https://t.me/${username}?start=ref_${encodeURIComponent(telegramId)}`;
  }

  if (telegramId) {
    const url = new URL(env.WEBAPP_URL);
    url.searchParams.set("ref", telegramId);
    return url.toString();
  }

  return env.WEBAPP_URL;
}

function allowedOrigins(): Set<string> {
  const values = [env.WEBAPP_URL, env.APP_DOMAIN]
    .filter((item): item is string => Boolean(item))
    .map((item) => {
      try {
        return new URL(item).origin;
      } catch {
        return item;
      }
    });

  values.push("http://localhost:3000", "http://127.0.0.1:3000");

  return new Set(values);
}

export async function createServer() {
  const app = Fastify({ logger: true });
  const origins = allowedOrigins();

  await app.register(rateLimit, {
    global: true,
    max: 120,
    timeWindow: "1 minute"
  });

  await app.register(cors, {
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }

      try {
        const parsedOrigin = new URL(origin).origin;
        callback(null, origins.has(parsedOrigin));
        return;
      } catch {
        callback(null, origins.has(origin));
        return;
      }
    }
  });

  app.get("/health", async () => ({
    ok: true,
    service: "iqgo-api",
    now: new Date().toISOString()
  }));

  app.get("/v1/questions", async () => ({
    durationSeconds: 60,
    questions: getPublicQuestions()
  }));

  app.post(
    "/v1/events",
    {
      config: {
        rateLimit: {
          max: 60,
          timeWindow: "1 minute"
        }
      }
    },
    async (request, reply) => {
    const parsed = eventSchema.safeParse(request.body);

    if (!parsed.success) {
      reply.code(400);
      return { error: "invalid_payload", details: parsed.error.flatten() };
    }

      await persistEvent(parsed.data.telegramId, parsed.data.name, parsed.data.payload ?? null);

      return { ok: true };
    }
  );

  app.post(
    "/v1/submit",
    {
      config: {
        rateLimit: {
          max: 20,
          timeWindow: "1 minute"
        }
      }
    },
    async (request, reply) => {
    const parsed = submitSchema.safeParse(request.body);

    if (!parsed.success) {
      reply.code(400);
      return { error: "invalid_payload", details: parsed.error.flatten() };
    }

      const submission = parsed.data as QuizSubmission;
      const result = evaluateSubmission(submission);

      rememberResult(submission, result);
      await persistResult(submission, result);

      const shareText = `Мой результат в IQGO: IQ ${result.scoreIq} (${result.archetype}). Сможешь лучше?`;

      return {
        result,
        share: {
          text: shareText,
          url: buildShareLink(submission.telegramId)
        }
      };
    }
  );

  app.get("/v1/results/:telegramId/latest", async (request, reply) => {
    const paramsSchema = z.object({ telegramId: z.string() });
    const parsedParams = paramsSchema.safeParse(request.params);

    if (!parsedParams.success) {
      reply.code(400);
      return { error: "invalid_params" };
    }

    const entry = getLatestResult(parsedParams.data.telegramId);

    if (!entry) {
      reply.code(404);
      return { error: "not_found" };
    }

    return { result: entry };
  });

  app.get("/v1/referrals/:telegramId", async (request, reply) => {
    const paramsSchema = z.object({ telegramId: z.string() });
    const parsedParams = paramsSchema.safeParse(request.params);

    if (!parsedParams.success) {
      reply.code(400);
      return { error: "invalid_params" };
    }

    const invitedUsers = getInvitedUsers(parsedParams.data.telegramId);

    return {
      telegramId: parsedParams.data.telegramId,
      invitedCount: invitedUsers.length,
      invitedUsers
    };
  });

  app.get("/v1/compare", async (request, reply) => {
    const querySchema = z.object({ userA: z.string(), userB: z.string() });
    const parsedQuery = querySchema.safeParse(request.query);

    if (!parsedQuery.success) {
      reply.code(400);
      return { error: "invalid_query" };
    }

    const a = getLatestResult(parsedQuery.data.userA);
    const b = getLatestResult(parsedQuery.data.userB);

    if (!a || !b) {
      reply.code(404);
      return { error: "not_enough_data" };
    }

    const winner = a.scoreIq === b.scoreIq ? "draw" : a.scoreIq > b.scoreIq ? parsedQuery.data.userA : parsedQuery.data.userB;

    return {
      userA: { telegramId: parsedQuery.data.userA, scoreIq: a.scoreIq, archetype: a.archetype },
      userB: { telegramId: parsedQuery.data.userB, scoreIq: b.scoreIq, archetype: b.archetype },
      winner
    };
  });

  return app;
}
