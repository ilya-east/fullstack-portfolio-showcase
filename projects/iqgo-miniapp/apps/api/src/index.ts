import { env } from "./env";
import { createServer } from "./server";

async function bootstrap() {
  const app = await createServer();

  try {
    await app.listen({
      host: env.API_HOST,
      port: env.API_PORT
    });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

void bootstrap();
