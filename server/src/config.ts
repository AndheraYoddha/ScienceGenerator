import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export type AuthMode = "anonymous" | "custom";
export type DbMode = "json" | "postgres";
export type AiMode = "mock" | "openai";

function parsePort(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

export const config = {
  port: parsePort(process.env.PORT, 8080),
  nodeEnv: process.env.NODE_ENV || "development",
  authMode: (process.env.AUTH_MODE === "custom" ? "custom" : "anonymous") as AuthMode,
  dbMode: (process.env.DB_MODE === "postgres" ? "postgres" : "json") as DbMode,
  aiMode: (process.env.AI_MODE === "openai" ? "openai" : "mock") as AiMode,
  maxUploadBytes: 15 * 1024 * 1024, // 15 MB safety limit
  dataDir: path.resolve(__dirname, "..", "data"),
  clientDistDir: path.resolve(__dirname, "..", "..", "client", "dist"),
};
