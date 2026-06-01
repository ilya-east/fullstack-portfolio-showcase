import path from "node:path";
import dotenv from "dotenv";
import { Markup, Telegraf } from "telegraf";
import { z } from "zod";

dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), ".env") });
dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });

const envSchema = z.object({
  TELEGRAM_BOT_TOKEN: z.string().min(20),
  WEBAPP_URL: z.string().optional(),
  APP_DOMAIN: z.string().optional(),
  TELEGRAM_ADMIN_ID: z.string().optional()
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("[bot] Invalid environment config", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const env = parsed.data;

function normalizeUrl(value: string): string {
  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value;
  }

  return `https://${value}`;
}

const webAppBaseUrl = normalizeUrl(env.WEBAPP_URL ?? env.APP_DOMAIN ?? "http://localhost:3000");

const bot = new Telegraf(env.TELEGRAM_BOT_TOKEN);

function buildWebAppUrl(refTelegramId?: string): string {
  const url = new URL(webAppBaseUrl);

  if (refTelegramId) {
    url.searchParams.set("ref", refTelegramId);
  }

  return url.toString();
}

function parseRefPayload(payload: string | undefined): string | undefined {
  if (!payload) {
    return undefined;
  }

  if (!payload.startsWith("ref_")) {
    return undefined;
  }

  const refUserId = payload.slice("ref_".length).trim();
  return refUserId.length > 0 ? refUserId : undefined;
}

bot.start(async (ctx) => {
  const refTelegramId = parseRefPayload(ctx.startPayload);
  const webAppUrl = buildWebAppUrl(refTelegramId);
  const userId = String(ctx.from?.id ?? "");

  await ctx.reply(
    [
      "IQGO",
      "",
      "Проверь скорость мышления за 60 секунд.",
      "Получи результат и брось вызов друзьям."
    ].join("\n"),
    Markup.inlineKeyboard([Markup.button.webApp("Запустить IQGO", webAppUrl)])
  );

  await ctx.reply(
    `Твоя ссылка для вызова друзьям:\nhttps://t.me/${ctx.botInfo.username}?start=ref_${userId}`
  );
});

bot.command("link", async (ctx) => {
  const userId = String(ctx.from?.id ?? "");
  await ctx.reply(`https://t.me/${ctx.botInfo.username}?start=ref_${userId}`);
});

bot.command("ping", async (ctx) => {
  const userId = String(ctx.from?.id ?? "");

  if (!env.TELEGRAM_ADMIN_ID || userId !== env.TELEGRAM_ADMIN_ID) {
    await ctx.reply("Недостаточно прав");
    return;
  }

  await ctx.reply("bot_ok");
});

bot.launch().then(() => {
  console.log("[bot] IQGO bot launched");
});

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
