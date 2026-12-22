import { z } from "zod";

export const QuantitativeDatumSchema = z.object({
  name: z.string(),
  value: z.number(),
  unit: z.string().optional(),
});

export const QuantitativeSeriesSchema = z.object({
  label: z.string(),
  chartType: z.enum(["bar", "line", "pie", "scatter", "none"]),
  data: z.array(QuantitativeDatumSchema),
});

export const ParsedSummarySchema = z.object({
  title: z.string(),
  abstract: z.string(),
  keyFindings: z.array(z.string()),
  methodsSummary: z.string(),
  resultsSummary: z.string(),
  keywords: z.array(z.string()),
  quantitativeData: z.array(QuantitativeSeriesSchema),
  figureDescriptions: z.array(z.string()),
  elementCount: z.number().int().min(3).max(7),
  discipline: z
    .enum([
      "crispr-biotech",
      "perovskite-solar",
      "ocean-microplastics",
      "neural-transformer",
      "general-science",
    ])
    .optional(),
});

export type QuantitativeDatum = z.infer<typeof QuantitativeDatumSchema>;
export type QuantitativeSeries = z.infer<typeof QuantitativeSeriesSchema>;
export type ParsedSummary = z.infer<typeof ParsedSummarySchema>;

export const IterationSchema = z.object({
  index: z.number().int().nonnegative(),
  svgMarkup: z.string(),
  refinementPrompt: z.string().nullable(),
  styleNotes: z.string().optional(),
  createdAt: z.string(),
});

export type Iteration = z.infer<typeof IterationSchema>;

export const SessionSchema = z.object({
  id: z.string(),
  ownerUserId: z.string(),
  title: z.string().nullable().optional(),
  documentName: z.string().nullable(),
  hasDocument: z.boolean(),
  isSeeded: z.boolean().optional(),
  iterations: z.array(IterationSchema),
  currentIteration: z.number().int().nonnegative(),
  createdAt: z.string(),
});

export type Session = z.infer<typeof SessionSchema>;

export const RefineRequestSchema = z.object({
  prompt: z.string().trim().min(1, "Refinement prompt cannot be empty").max(1000),
});

export type RefineRequest = z.infer<typeof RefineRequestSchema>;

export const HealthResponseSchema = z.object({
  status: z.literal("ok"),
  authMode: z.string(),
  dbMode: z.string(),
  aiMode: z.string(),
  timestamp: z.string(),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;
