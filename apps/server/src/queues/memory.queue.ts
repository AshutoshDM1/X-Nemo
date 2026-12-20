import { Redis } from "ioredis";
import { requireEnv } from "../config/env.js";
import { extractMemoriesFromTurn } from "../modules/memory/memory.service.js";

export type MemoryExtractionJobData = {
  userId: string;
  conversationId?: string;
  userText: string;
  assistantText: string;
  attempt?: number;
};

const MEMORY_QUEUE_KEY = "nemo:queue:memory-extraction";
const MAX_ATTEMPTS = 2;

let publisherClient: Redis | null = null;
let workerClient: Redis | null = null;
let workerRunning = false;

let lastLoggedRedisErrorAt = 0;

function createRedisClient(label: string): Redis {
  const redisUrl = requireEnv("REDIS_URL");
  const client = new Redis(redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    lazyConnect: true,
    retryStrategy: (times) => Math.min(times * 2000, 30000),
  });
  client.on("error", (err) => {
    const now = Date.now();
    if (now - lastLoggedRedisErrorAt > 30000) {
      lastLoggedRedisErrorAt = now;
      console.warn(`[MemoryQueue:${label}] Redis error:`, err.message);
    }
  });
  return client;
}

function getPublisherClient(): Redis {
  if (!publisherClient) {
    publisherClient = createRedisClient("publisher");
  }
  return publisherClient;
}

async function processJob(rawPayload: string): Promise<void> {
  let job: MemoryExtractionJobData;
  try {
    job = JSON.parse(rawPayload) as MemoryExtractionJobData;
  } catch {
    return;
  }

  try {
    await extractMemoriesFromTurn({
      userId: job.userId,
      conversationId: job.conversationId,
      userText: job.userText,
      assistantText: job.assistantText,
    });
  } catch (err) {
    const attempt = (job.attempt ?? 0) + 1;
    console.warn(`[MemoryWorker] Extraction attempt ${attempt} failed:`, err);
    if (attempt < MAX_ATTEMPTS) {
      await getPublisherClient()
        .lpush(MEMORY_QUEUE_KEY, JSON.stringify({ ...job, attempt }))
        .catch(() => undefined);
    }
  }
}

async function runWorkerLoop(): Promise<void> {
  const client = createRedisClient("worker");
  workerClient = client;

  while (workerRunning) {
    try {
      const result = await client.brpop(MEMORY_QUEUE_KEY, 5);
      if (result?.[1]) {
        await processJob(result[1]);
      }
    } catch (err) {
      if (!workerRunning) break;
      console.warn(
        "[MemoryWorker] Redis poll error:",
        err instanceof Error ? err.message : String(err),
      );
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }
}

export function startMemoryExtractionWorker(): void {
  if (workerRunning) return;
  workerRunning = true;
  void runWorkerLoop();
}

export async function enqueueMemoryExtraction(data: MemoryExtractionJobData): Promise<void> {
  try {
    await getPublisherClient().lpush(MEMORY_QUEUE_KEY, JSON.stringify({ ...data, attempt: 0 }));
  } catch (err) {
    console.warn("[MemoryQueue] Failed to enqueue memory extraction:", err);
  }
}

export async function closeMemoryQueue(): Promise<void> {
  workerRunning = false;
  if (workerClient) {
    workerClient.disconnect();
    workerClient = null;
  }
  if (publisherClient) {
    await publisherClient.quit().catch(() => undefined);
    publisherClient = null;
  }
}
