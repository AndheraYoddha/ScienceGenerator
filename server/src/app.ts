import express, { type Express, type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import multer from "multer";
import { config } from "./config";
import { JsonSessionRepository } from "./repositories/jsonSessionRepo";
import { createAiService } from "./services/aiService";
import { healthRouter } from "./routes/health";
import { createDemoRouter } from "./routes/demo";
import { createSessionsRouter } from "./routes/sessions";

export function createApp(): Express {
  const app = express();

  const repo = new JsonSessionRepository(config.dataDir);
  const aiService = createAiService(config.aiMode);

  app.use(cors({ credentials: true, origin: true }));
  app.use(express.json({ limit: "20mb" }));
  app.use(express.urlencoded({ extended: true }));

  app.use("/api", healthRouter);
  app.use("/api", createDemoRouter(repo));
  app.use("/api", createSessionsRouter(repo, aiService));

  // Serve built frontend in production
  if (config.nodeEnv === "production" && fs.existsSync(config.clientDistDir)) {
    app.use(express.static(config.clientDistDir));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.sendFile(path.join(config.clientDistDir, "index.html"));
    });
  }

  // Centralized error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        res.status(413).json({ error: "File exceeds the 15 MB upload limit." });
        return;
      }
      res.status(400).json({ error: err.message });
      return;
    }

    const message = err instanceof Error ? err.message : "Internal server error";
    console.error("[server error]", err);
    res.status(500).json({ error: message });
  });

  return app;
}
