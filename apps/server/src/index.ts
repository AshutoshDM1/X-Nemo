import express from "express";
import { auth, trustedOrigins } from "./auth/index.js";
import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import { db, users } from "./db/index.js";

const app = express();
if (!process.env.PORT) {
  throw new Error("Missing required environment variable: PORT");
}
const port = Number(process.env.PORT);

// Enable CORS and parsing of JSON request bodies
app.use(
  cors({
    origin: trustedOrigins,
    credentials: true,
  }),
);
// Mount Better Auth endpoints (/api/auth/{*splat})
app.all("/api/auth/{*splat}", toNodeHandler(auth));

app.use(express.json());

// Root route
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to the Nemo Express API (Node.js)!",
    status: "healthy",
  });
});

// Health check route
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

// Example endpoint querying shared database package (Drizzle ORM)
app.get("/api/v1/user", async (req, res) => {
  try {
    const allUsers = await db.select().from(users);
    res.json({ users: allUsers });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`🚀 Express server running on http://localhost:${port}`);
});

export default app;
