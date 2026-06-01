import { PrismaClient } from "@prisma/client";
import { env } from "./env";

let prismaClient: PrismaClient | null = null;

if (env.DATABASE_URL) {
  prismaClient = new PrismaClient();
}

export const prisma = prismaClient;

export async function withPrisma<T>(operation: (client: PrismaClient) => Promise<T>): Promise<T | null> {
  if (!prisma) {
    return null;
  }

  try {
    return await operation(prisma);
  } catch (error) {
    console.error("[api] Prisma operation failed", error);
    return null;
  }
}
