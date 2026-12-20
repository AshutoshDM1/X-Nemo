import "./config/env.js";
import { createApp } from "./app.js";
import { requireEnv } from "./config/env.js";
import { closeMemoryQueue, startMemoryExtractionWorker } from "./queues/memory.queue.js";

const rawPort = requireEnv("PORT");
const port = Number(rawPort);
if (!Number.isInteger(port) || port <= 0) {
  throw new Error(`Invalid PORT environment variable: ${rawPort}`);
}

const app = createApp();
startMemoryExtractionWorker();

const server = app.listen(port, () => {
  console.log(`Express server running on http://localhost:${port}`);
});

const shutdown = async () => {
  await closeMemoryQueue();
  server.close(() => process.exit(0));
};

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());

export default app;
