import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), ".env") });
dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().default(4000),
  API_HOST: z.string().default("127.0.0.1"),
  WEBAPP_URL: z.string().optional(),
  APP_DOMAIN: z.string().optional(),
  TELEGRAM_BOT_USERNAME: z.string().optional(),
  DATABASE_URL: z.string().optional()
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("[api] Invalid environment config", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

function normalizeUrl(value: string): string {
  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value;
  }

  return `https://${value}`;
}

export const env = {
  ...parsed.data,
  WEBAPP_URL: normalizeUrl(parsed.data.WEBAPP_URL ?? parsed.data.APP_DOMAIN ?? "http://localhost:3000"),
  APP_DOMAIN: parsed.data.APP_DOMAIN ? normalizeUrl(parsed.data.APP_DOMAIN) : undefined
};
