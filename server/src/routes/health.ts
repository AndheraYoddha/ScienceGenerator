import { Router } from "express";
import { config } from "../config";
import { HealthResponseSchema } from "@shared/types";

export const healthRouter = Router();

healthRouter.get("/health", (_req, res) => {
  const payload = HealthResponseSchema.parse({
    status: "ok",
    authMode: config.authMode,
    dbMode: config.dbMode,
    aiMode: config.aiMode,
    timestamp: new Date().toISOString(),
  });
  res.json(payload);
});
