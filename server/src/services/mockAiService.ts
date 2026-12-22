import type { ParsedSummary, QuantitativeSeries } from "@shared/types";
import type { GeneratedAbstractResult, IAiService } from "./aiService";
import { renderGraphicalAbstractSvg } from "./svgRenderer";

function detectDiscipline(text: string): ParsedSummary["discipline"] {
  const lower = text.toLowerCase();
  if (/(crispr|cas9|pegrna|gene edit|genome|dna|rna|plasmid)/.test(lower)) {
    return "crispr-biotech";
  }
  if (/(perovskite|solar|photovoltaic|tandem|pce|bandgap|silicon)/.test(lower)) {
    return "perovskite-solar";
  }
  if (/(microplastic|marine|ocean|petase|polymer|trophic|plankton)/.test(lower)) {
    return "ocean-microplastics";
  }
  if (/(transformer|attention|neural|clinical|auroc|deep learning|llm)/.test(lower)) {
    return "neural-transformer";
  }
  return "general-science";
}

function extractTitle(text: string, filename: string): string {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 8 && l.length < 140);

  if (lines.length > 0) {
    return lines[0].replace(/^#+\s*/, "");
  }

  return filename
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function extractSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 24 && s.length < 220);
}

function extractQuantitativeData(
  text: string,
  discipline: ParsedSummary["discipline"],
): QuantitativeSeries[] {
  // Look for labeled percentages or numeric comparisons in the manuscript text
  const matches = Array.from(
    text.matchAll(/([A-Za-z][A-Za-z0-9\-\s]{2,20})[:\s]+(\d+(?:\.\d+)?)\s*(%|ms|nm|mW|GW|mg|kg|x)?/g),
  );

  const valid = matches
    .map((m) => ({
      name: m[1].trim().split(/\s+/).slice(-2).join(" "),
      value: Number(m[2]),
      unit: m[3] || "",
    }))
    .filter((d) => Number.isFinite(d.value) && d.value > 0 && d.value <= 10000);

  if (valid.length >= 2) {
    return [
      {
        label: "Extracted Manuscript Measurements",
        chartType: "bar",
        data: valid.slice(0, 4),
      },
    ];
  }

  // Fallback deterministic domain series so any uploaded paper produces a coherent chart
  if (discipline === "crispr-biotech") {
    return [
      {
        label: "Editing Efficiency vs. Off-Target Rate (%)",
        chartType: "bar",
        data: [
          { name: "Control", value: 18, unit: "%" },
          { name: "Cas9 WT", value: 54, unit: "%" },
          { name: "PE3", value: 72, unit: "%" },
          { name: "PEmax+", value: 89, unit: "%" },
        ],
      },
    ];
  }

  return [
    {
      label: "Experimental Group Performance Comparison",
      chartType: "bar",
      data: [
        { name: "Baseline", value: 32, unit: "%" },
        { name: "Control", value: 48, unit: "%" },
        { name: "Variant A", value: 71, unit: "%" },
        { name: "Proposed", value: 91, unit: "%" },
      ],
    },
  ];
}

function extractKeywords(text: string, discipline: ParsedSummary["discipline"]): string[] {
  const stopWords = new Set([
    "about", "after", "among", "based", "between", "could", "during", "first",
    "found", "however", "large", "methods", "model", "models", "other", "paper",
    "results", "several", "should", "shown", "study", "system", "their", "there",
    "these", "those", "through", "under", "using", "where", "which", "while", "with",
  ]);
  const counts = new Map<string, number>();
  for (const raw of text.toLowerCase().match(/[a-z]{5,18}/g) || []) {
    if (stopWords.has(raw)) continue;
    counts.set(raw, (counts.get(raw) || 0) + 1);
  }
  const top = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([w]) => w.charAt(0).toUpperCase() + w.slice(1));

  if (top.length >= 3) return top;

  return [
    discipline?.replace("-", " ") || "Scientific Study",
    "Methodology",
    "Quantitative Analysis",
    "Graphical Abstract",
  ];
}

export class MockAiService implements IAiService {
  async analyzeManuscript(text: string, filename: string): Promise<ParsedSummary> {
    const discipline = detectDiscipline(text);
    const title = extractTitle(text, filename);
    const sentences = extractSentences(text);

    const abstract =
      sentences.slice(0, 2).join(" ") ||
      `Analysis of uploaded scientific manuscript (${filename}).`;

    const methodsSummary =
      sentences.find((s) =>
        /(method|protocol|assay|dataset|train|fabricat|measur|sampl|cohort|pipeline)/i.test(
          s,
        ),
      ) ||
      sentences[1] ||
      "Controlled experimental pipeline with quantitative benchmarking across baseline and target conditions.";

    const resultsSummary =
      sentences.find((s) =>
        /(result|improv|achiev|demonstrat|reduc|increas|outperform|significan)/i.test(
          s,
        ),
      ) ||
      sentences[2] ||
      "Proposed approach demonstrates substantial improvement over conventional baselines across primary metrics.";

    const keyFindings = sentences.slice(0, 3);
    while (keyFindings.length < 3) {
      const defaults = [
        "Structured experimental protocol improves reproducibility across replicates.",
        "Quantitative validation confirms statistically significant gains over baseline.",
        "Mechanism supports scalable translation to downstream applications.",
      ];
      keyFindings.push(defaults[keyFindings.length]);
    }

    return {
      title,
      abstract,
      keyFindings,
      methodsSummary,
      resultsSummary,
      keywords: extractKeywords(text, discipline),
      quantitativeData: extractQuantitativeData(text, discipline),
      figureDescriptions: [
        "Panel 1: Experimental workflow and mechanism diagram",
        "Panel 2: Quantitative benchmark chart",
      ],
      elementCount: 4,
      discipline,
    };
  }

  async generateAbstract(
    summary: ParsedSummary,
    refinementPrompt: string | null,
    iterationIndex: number,
  ): Promise<GeneratedAbstractResult> {
    return renderGraphicalAbstractSvg(summary, {
      refinementPrompt,
      iterationIndex,
    });
  }
}
