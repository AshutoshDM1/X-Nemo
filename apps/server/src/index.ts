import "./config/env.js";
import { createApp } from "./app.js";
import { requireEnv } from "./config/env.js";

const rawPort = requireEnv("PORT");
const port = Number(rawPort);
if (!Number.isInteger(port) || port <= 0) {
  throw new Error(`Invalid PORT environment variable: ${rawPort}`);
}

const app = createApp();

app.listen(port, () => {
  console.log(`Express server running on http://localhost:${port}`);
});

export default app;
