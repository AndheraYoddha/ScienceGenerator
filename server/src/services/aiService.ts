import type { ParsedSummary } from "@shared/types";
import type { AiMode } from "../config";
import { MockAiService } from "./mockAiService";

export interface GeneratedAbstractResult {
  svgMarkup: string;
  styleNotes: string;
}

/**
 * Swappable AI Service Interface.
 *
 * - AI_MODE=mock (default): Uses MockAiService for deterministic manuscript parsing
 *   and 1200x1200 SVG graphical abstract generation.
 * - AI_MODE=openai (future): Implement OpenAiService calling gpt-5.2 + image models.
 */
export interface IAiService {
  analyzeManuscript(text: string, filename: string): Promise<ParsedSummary>;
  generateAbstract(
    summary: ParsedSummary,
    refinementPrompt: string | null,
    iterationIndex: number,
  ): Promise<GeneratedAbstractResult>;
}

export function createAiService(mode: AiMode): IAiService {
  if (mode === "mock") {
    return new MockAiService();
  }

  throw new Error(
    `AI_MODE="${mode}" is not configured in this local PoC. Set AI_MODE=mock.`,
  );
}
