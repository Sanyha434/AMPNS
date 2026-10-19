import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { config } from "./config";
import { ensureSchema, pool, queryOne } from "./db";
import { seedAll } from "./seed";
import authRoutes from "./routes/auth";
import adminRoutes from "./routes/admin";
import departmentRoutes from "./routes/departments";
import profileRoutes from "./routes/profiles";
import jobRoutes from "./routes/jobs";
import mentorshipRoutes from "./routes/mentorships";
import eventRoutes from "./routes/events";
import notificationRoutes from "./routes/notifications";
import reportRoutes from "./routes/reports";
import dashboardRoutes from "./routes/dashboard";
import { apiLimiter } from "./middleware/rateLimit";

const app = express();
app.set("trust proxy", 1);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const allowed =
        origin === config.webOrigin ||
        /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin) ||
        /^https?:\/\/(10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/.test(origin);
      callback(null, allowed);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use("/api", apiLimiter);

app.get("/api/health", async (_req, res) => {
  try {
    await queryOne("SELECT 1 AS ok");
    res.json({ ok: true, service: "ampns-api" });
  } catch {
    res.status(503).json({ ok: false });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/profiles", profileRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/mentorships", mentorshipRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.use((_req, res) => res.status(404).json({ error: "Not found" }));
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Unexpected server error" });
});

async function boot() {
  for (let i = 0; i < 30; i++) {
    try {
      await ensureSchema();
      break;
    } catch (err) {
      console.log("Waiting for MySQL…", (err as Error).message);
      await new Promise((r) => setTimeout(r, 2000));
      if (i === 29) throw err;
    }
  }
  if (config.seedOnBoot) {
    await seedAll(false);
  }
  app.listen(config.port, () => {
    console.log(`AMS API listening on ${config.port}`);
  });
}

boot().catch((err) => {
  console.error(err);
  pool.end();
  process.exit(1);
});
