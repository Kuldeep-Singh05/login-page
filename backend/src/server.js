import cors from "cors";
import express from "express";
import { connectDb } from "./config/db.js";
import { env } from "./config/env.js";
import { seedUsers } from "./config/seed.js";
import { requireAdmin, requireAuth } from "./middleware/auth.js";
import adminRoutes from "./routes/adminRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";

const app = express();

app.use(
  cors({
    origin: env.clientOrigin,
  })
);
app.use(express.json());

app.get("/", (_req, res) => {
  res.type("html").send(`<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>NEXORA backend</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        background: #0b1220;
        color: #e8edff;
        font-family: "Segoe UI", sans-serif;
      }
      main {
        width: min(560px, calc(100% - 32px));
        padding: 28px;
        border-radius: 20px;
        background: #151c33;
      }
      h1 { margin: 0 0 8px; }
      p, li { color: #c7d2fe; line-height: 1.5; }
      a { color: #93c5fd; }
      code { color: #fff; }
    </style>
  </head>
  <body>
    <main>
      <h1>NEXORA backend is running</h1>
      <p>This port is only the API server. The website is on the frontend.</p>
      <ul>
        <li>Open the app: <a href="http://localhost:5173/">http://localhost:5173/</a></li>
        <li>Health check: <a href="/api/health"><code>/api/health</code></a></li>
        <li>Login API: <code>POST /api/auth/login</code></li>
      </ul>
    </main>
  </body>
</html>`);
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, message: "NEXORA backend is running." });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", requireAuth, userRoutes);
app.use("/api/admin", requireAuth, requireAdmin, adminRoutes);

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({
    ok: false,
    message: "Something went wrong. Please try again.",
  });
});

async function start() {
  await connectDb();
  await seedUsers();

  app.listen(env.port, () => {
    console.log(`NEXORA backend running on http://localhost:${env.port}`);
  });
}

start().catch((error) => {
  console.error("Failed to start backend", error);
  process.exit(1);
});
