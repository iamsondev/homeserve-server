import app from "./app";
import { env } from "./config/env";
import { prisma } from "./config/prisma";

const server = app.listen(env.PORT, () => {
  console.log(`HomeServe server listening on port ${env.PORT} (${env.NODE_ENV})`);
});

let isShuttingDown = false;

const shutdown = (signal: string): void => {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  console.log(`${signal} received. Shutting down gracefully...`);
  server.close(async (closeErr) => {
    let exitCode = 0;

    if (closeErr) {
      console.error("Error closing HTTP server:", closeErr);
      exitCode = 1;
    }

    try {
      await prisma.$disconnect();
    } catch (disconnectErr) {
      console.error("Error disconnecting Prisma:", disconnectErr);
      exitCode = 1;
    }

    process.exit(exitCode);
  });
};

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
