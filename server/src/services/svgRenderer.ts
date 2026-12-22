import type { ParsedSummary, QuantitativeSeries } from "@shared/types";

export interface RenderOptions {
  refinementPrompt?: string | null;
  iterationIndex: number;
}

interface Palette {
  name: string;
  canvasBg: string;
  headerBg: string;
  headerText: string;
  cardBg: string;
  cardBorder: string;
  ink: string;
  mutedInk: string;
  primary: string;
  secondary: string;
  accent: string;
  highlight: string;
  softPrimary: string;
  softSecondary: string;
  softAccent: string;
  gridLine: string;
}

const PALETTES: Record<string, Palette> = {
  "journal-classic": {
    name: "Journal Classic (Okabe-Ito)",
    canvasBg: "#F8FAFC",
    headerBg: "#0F172A",
    headerText: "#FFFFFF",
    cardBg: "#FFFFFF",
    cardBorder: "#CBD5E1",
    ink: "#0F172A",
    mutedInk: "#475569",
    primary: "#0072B2",
    secondary: "#009E73",
    accent: "#E69F00",
    highlight: "#CC79A7",
    softPrimary: "#E0F2FE",
    softSecondary: "#DCFCE7",
    softAccent: "#FEF3C7",
    gridLine: "#E2E8F0",
  },
  "high-contrast": {
    name: "High-Contrast Editorial",
    canvasBg: "#FFFFFF",
    headerBg: "#000000",
    headerText: "#FFFFFF",
    cardBg: "#FFFFFF",
    cardBorder: "#0F172A",
    ink: "#000000",
    mutedInk: "#1E293B",
    primary: "#1D4ED8",
    secondary: "#047857",
    accent: "#D97706",
    highlight: "#BE185D",
    softPrimary: "#DBEAFE",
    softSecondary: "#D1FAE5",
    softAccent: "#FEF3C7",
    gridLine: "#CBD5E1",
  },
  "bio-teal": {
    name: "Bio-Teal & Amber",
    canvasBg: "#F4FBF9",
    headerBg: "#064E3B",
    headerText: "#FFFFFF",
    cardBg: "#FFFFFF",
    cardBorder: "#A7F3D0",
    ink: "#064E3B",
    mutedInk: "#374151",
    primary: "#0D9488",
    secondary: "#0284C7",
    accent: "#F59E0B",
    highlight: "#7C3AED",
    softPrimary: "#CCFBF1",
    softSecondary: "#E0F2FE",
    softAccent: "#FEF3C7",
    gridLine: "#D1FAE5",
  },
  "warm-editorial": {
    name: "Warm Nature Editorial",
    canvasBg: "#FFFBF5",
    headerBg: "#431407",
    headerText: "#FFF7ED",
    cardBg: "#FFFFFF",
    cardBorder: "#FED7AA",
    ink: "#292524",
    mutedInk: "#57534E",
    primary: "#C2410C",
    secondary: "#0369A1",
    accent: "#0D9488",
    highlight: "#9333EA",
    softPrimary: "#FFEDD5",
    softSecondary: "#E0F2FE",
    softAccent: "#CCFBF1",
    gridLine: "#F5E6D3",
  },
  "dark-slate": {
    name: "Dark Presentation Slate",
    canvasBg: "#0F172A",
    headerBg: "#1E293B",
    headerText: "#F8FAFC",
    cardBg: "#1E293B",
    cardBorder: "#334155",
    ink: "#F8FAFC",
    mutedInk: "#94A3B8",
    primary: "#38BDF8",
    secondary: "#34D399",
    accent: "#FBBF24",
    highlight: "#F472B6",
    softPrimary: "#0C4A6E",
    softSecondary: "#064E3B",
    softAccent: "#78350F",
    gridLine: "#334155",
  },
};

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];

  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word.length > maxChars ? `${word.slice(0, maxChars - 1)}…` : word;
      if (lines.length === maxLines) break;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length + 3) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] =
      last.length >= maxChars ? `${last.slice(0, maxChars - 1)}…` : `${last}…`;
  }

  return lines;
}

function renderLines(
  lines: string[],
  x: number,
  y: number,
  lineHeight: number,
  attrs: string,
): string {
  return lines
    .map(
      (line, idx) =>
        `<text x="${x}" y="${y + idx * lineHeight}" ${attrs}>${esc(line)}</text>`,
    )
    .join("\n    ");
}

function pickStyle(prompt: string | null | undefined, iterationIndex: number): {
  palette: Palette;
  simplified: boolean;
  largeLabels: boolean;
  emphasizeResults: boolean;
  notes: string[];
} {
  const p = (prompt || "").toLowerCase();
  let palette = PALETTES["journal-classic"];
  const notes: string[] = [];

  if (p.includes("dark") || p.includes("night") || p.includes("slate")) {
    palette = PALETTES["dark-slate"];
    notes.push("Dark presentation slate palette");
  } else if (p.includes("high contrast") || p.includes("bold") || p.includes("print")) {
    palette = PALETTES["high-contrast"];
    notes.push("High-contrast editorial palette");
  } else if (p.includes("teal") || p.includes("bio") || p.includes("green")) {
    palette = PALETTES["bio-teal"];
    notes.push("Bio-teal palette");
  } else if (p.includes("warm") || p.includes("orange") || p.includes("amber")) {
    palette = PALETTES["warm-editorial"];
    notes.push("Warm editorial palette");
  } else if (iterationIndex > 0 && !p) {
    palette = PALETTES["bio-teal"];
  }

  const simplified = p.includes("simplif") || p.includes("clean") || p.includes("minimal");
  if (simplified) notes.push("Simplified panel annotations");

  const largeLabels = p.includes("larger") || p.includes("readab") || p.includes("font") || p.includes("bigger");
  if (largeLabels) notes.push("Enlarged typography scale");

  const emphasizeResults = p.includes("result") || p.includes("metric") || p.includes("off-target") || p.includes("chart") || p.includes("data");
  if (emphasizeResults) notes.push("Emphasized quantitative results");

  if (notes.length === 0) {
    notes.push(
      prompt
        ? `Refined layout (${palette.name}): "${prompt.slice(0, 60)}"`
        : `Standard journal layout (${palette.name})`,
    );
  }

  return { palette, simplified, largeLabels, emphasizeResults, notes };
}

function renderDisciplineDiagram(
  discipline: ParsedSummary["discipline"],
  palette: Palette,
): string {
  if (discipline === "crispr-biotech") {
    // DNA double helix + Cas9 complex + edited locus
    return `
      <!-- DNA Helix & Cas9 Target -->
      <rect x="65" y="250" width="465" height="250" rx="14" fill="${palette.softPrimary}" stroke="${palette.primary}" stroke-width="2" />
      <path d="M 95 335 Q 145 280 195 335 T 295 335 T 395 335 T 495 335" fill="none" stroke="${palette.primary}" stroke-width="5" stroke-linecap="round" />
      <path d="M 95 395 Q 145 450 195 395 T 295 395 T 395 395 T 495 395" fill="none" stroke="${palette.secondary}" stroke-width="5" stroke-linecap="round" />
      <line x1="120" y1="316" x2="120" y2="414" stroke="${palette.mutedInk}" stroke-width="2.5" opacity="0.55" />
      <line x1="170" y1="318" x2="170" y2="412" stroke="${palette.mutedInk}" stroke-width="2.5" opacity="0.55" />
      <line x1="220" y1="358" x2="220" y2="372" stroke="${palette.mutedInk}" stroke-width="2.5" opacity="0.55" />
      <line x1="370" y1="318" x2="370" y2="412" stroke="${palette.mutedInk}" stroke-width="2.5" opacity="0.55" />
      <line x1="420" y1="318" x2="420" y2="412" stroke="${palette.mutedInk}" stroke-width="2.5" opacity="0.55" />
      <!-- Cas9 + pegRNA Ribonucleoprotein -->
      <ellipse cx="295" cy="365" rx="68" ry="52" fill="${palette.accent}" fill-opacity="0.24" stroke="${palette.accent}" stroke-width="3" stroke-dasharray="6 4" />
      <circle cx="295" cy="365" r="24" fill="${palette.accent}" />
      <text x="295" y="370" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">Cas9</text>
      <rect x="230" y="268" width="130" height="28" rx="14" fill="${palette.primary}" />
      <text x="295" y="287" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">pegRNA Guide</text>
      <rect x="390" y="445" width="120" height="32" rx="8" fill="${palette.secondary}" />
      <text x="450" y="466" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">Precision Edit</text>
    `;
  }

  if (discipline === "perovskite-solar") {
    // Multi-junction Tandem Solar Stack + Photon rays
    return `
      <rect x="65" y="250" width="465" height="250" rx="14" fill="${palette.softAccent}" stroke="${palette.accent}" stroke-width="2" />
      <!-- Sun & Photon Arrows -->
      <circle cx="120" cy="295" r="22" fill="${palette.accent}" />
      <line x1="146" y1="305" x2="205" y2="335" stroke="${palette.accent}" stroke-width="3.5" marker-end="url(#arrowAccent)" />
      <line x1="138" y1="322" x2="195" y2="352" stroke="${palette.accent}" stroke-width="3.5" marker-end="url(#arrowAccent)" />
      <!-- Tandem Stack -->
      <rect x="220" y="275" width="275" height="34" rx="6" fill="${palette.softPrimary}" stroke="${palette.primary}" stroke-width="2" />
      <text x="357" y="297" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="${palette.ink}">ITO / C60 Electron Transport</text>
      <rect x="220" y="317" width="275" height="48" rx="6" fill="${palette.accent}" fill-opacity="0.88" stroke="${palette.ink}" stroke-width="2" />
      <text x="357" y="346" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" font-weight="700" fill="#FFFFFF">Wide-Bandgap Perovskite (1.68 eV)</text>
      <rect x="220" y="373" width="275" height="34" rx="6" fill="${palette.secondary}" fill-opacity="0.85" stroke="${palette.ink}" stroke-width="2" />
      <text x="357" y="395" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">SAM Recombination Layer</text>
      <rect x="220" y="415" width="275" height="58" rx="6" fill="${palette.primary}" stroke="${palette.ink}" stroke-width="2" />
      <text x="357" y="449" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" font-weight="700" fill="#FFFFFF">Silicon Heterojunction Bottom (1.12 eV)</text>
    `;
  }

  if (discipline === "ocean-microplastics") {
    // Pelagic Column + Enzymatic PETase Depolymerization
    return `
      <rect x="65" y="250" width="465" height="250" rx="14" fill="${palette.softPrimary}" stroke="${palette.primary}" stroke-width="2" />
      <!-- Water Waves -->
      <path d="M 80 305 Q 130 285 180 305 T 280 305 T 380 305 T 480 305 L 480 480 L 80 480 Z" fill="${palette.primary}" fill-opacity="0.16" />
      <path d="M 80 305 Q 130 285 180 305 T 280 305 T 380 305 T 480 305" fill="none" stroke="${palette.primary}" stroke-width="3.5" />
      <!-- Microplastic Particles -->
      <polygon points="130,350 155,342 162,368 135,375" fill="${palette.accent}" stroke="${palette.ink}" stroke-width="1.5" />
      <polygon points="185,405 210,398 214,422 188,425" fill="${palette.highlight}" stroke="${palette.ink}" stroke-width="1.5" />
      <circle cx="152" cy="442" r="11" fill="${palette.accent}" stroke="${palette.ink}" stroke-width="1.5" />
      <text x="165" y="472" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="${palette.ink}">PET Microplastics</text>
      <!-- Enzyme Catalyst -->
      <line x1="230" y1="388" x2="295" y2="388" stroke="${palette.ink}" stroke-width="3" marker-end="url(#arrowInk)" />
      <circle cx="350" cy="388" r="44" fill="${palette.secondary}" fill-opacity="0.22" stroke="${palette.secondary}" stroke-width="3" />
      <text x="350" y="384" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="${palette.ink}">FAST-</text>
      <text x="350" y="402" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="${palette.ink}">PETase</text>
      <line x1="402" y1="388" x2="438" y2="388" stroke="${palette.ink}" stroke-width="3" marker-end="url(#arrowInk)" />
      <rect x="444" y="352" width="68" height="72" rx="10" fill="${palette.secondary}" />
      <text x="478" y="384" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">TPA +</text>
      <text x="478" y="402" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">EG</text>
    `;
  }

  if (discipline === "neural-transformer") {
    // Sparse Attention Matrix + Multi-Horizon Graph
    return `
      <rect x="65" y="250" width="465" height="250" rx="14" fill="${palette.softPrimary}" stroke="${palette.primary}" stroke-width="2" />
      <!-- Input Tokens -->
      <rect x="88" y="280" width="84" height="36" rx="8" fill="${palette.primary}" />
      <text x="130" y="303" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">ICU Vitals</text>
      <rect x="88" y="352" width="84" height="36" rx="8" fill="${palette.primary}" />
      <text x="130" y="375" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">Lab Series</text>
      <rect x="88" y="424" width="84" height="36" rx="8" fill="${palette.primary}" />
      <text x="130" y="447" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">Timestamps</text>
      <!-- Sparse Attention Links -->
      <line x1="172" y1="298" x2="255" y2="330" stroke="${palette.accent}" stroke-width="3" />
      <line x1="172" y1="370" x2="255" y2="330" stroke="${palette.secondary}" stroke-width="3" />
      <line x1="172" y1="370" x2="255" y2="415" stroke="${palette.primary}" stroke-width="3" />
      <line x1="172" y1="442" x2="255" y2="415" stroke="${palette.accent}" stroke-width="3" />
      <!-- Sparse Attention Nodes -->
      <rect x="255" y="292" width="122" height="156" rx="12" fill="${palette.cardBg}" stroke="${palette.secondary}" stroke-width="3" />
      <text x="316" y="324" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="${palette.ink}">Top-K Sparse</text>
      <text x="316" y="344" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="${palette.ink}">Attention</text>
      <circle cx="290" cy="385" r="10" fill="${palette.accent}" />
      <circle cx="342" cy="385" r="10" fill="${palette.secondary}" />
      <circle cx="316" cy="422" r="10" fill="${palette.primary}" />
      <line x1="377" y1="370" x2="415" y2="370" stroke="${palette.ink}" stroke-width="3" marker-end="url(#arrowInk)" />
      <!-- Prediction Output -->
      <rect x="422" y="315" width="90" height="110" rx="10" fill="${palette.secondary}" />
      <text x="467" y="365" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">Risk</text>
      <text x="467" y="385" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">Forecast</text>
    `;
  }

  // General Science Modular Experimental Pipeline
  return `
    <rect x="65" y="250" width="465" height="250" rx="14" fill="${palette.softPrimary}" stroke="${palette.primary}" stroke-width="2" />
    <!-- Sample Flask -->
    <rect x="92" y="300" width="110" height="145" rx="12" fill="${palette.cardBg}" stroke="${palette.primary}" stroke-width="2.5" />
    <circle cx="147" cy="348" r="24" fill="${palette.primary}" fill-opacity="0.2" stroke="${palette.primary}" stroke-width="2.5" />
    <text x="147" y="353" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="${palette.primary}">INPUT</text>
    <text x="147" y="404" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="${palette.ink}">Sample</text>
    <text x="147" y="422" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="${palette.mutedInk}">Preparation</text>
    <line x1="204" y1="372" x2="236" y2="372" stroke="${palette.ink}" stroke-width="3" marker-end="url(#arrowInk)" />
    <!-- Assay Chamber -->
    <rect x="242" y="300" width="110" height="145" rx="12" fill="${palette.cardBg}" stroke="${palette.secondary}" stroke-width="2.5" />
    <circle cx="297" cy="348" r="24" fill="${palette.secondary}" fill-opacity="0.2" stroke="${palette.secondary}" stroke-width="2.5" />
    <text x="297" y="353" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="${palette.secondary}">ASSAY</text>
    <text x="297" y="404" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="${palette.ink}">Controlled</text>
    <text x="297" y="422" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="${palette.mutedInk}">Reaction</text>
    <line x1="354" y1="372" x2="386" y2="372" stroke="${palette.ink}" stroke-width="3" marker-end="url(#arrowInk)" />
    <!-- Output Signal -->
    <rect x="392" y="300" width="110" height="145" rx="12" fill="${palette.secondary}" />
    <circle cx="447" cy="348" r="24" fill="#FFFFFF" fill-opacity="0.22" />
    <text x="447" y="353" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">OUT</text>
    <text x="447" y="404" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">Validated</text>
    <text x="447" y="422" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="#FFFFFF" opacity="0.9">Outcome</text>
  `;
}

function renderChartPanel(
  series: QuantitativeSeries | undefined,
  palette: Palette,
  emphasize: boolean,
): string {
  const x0 = 640;
  const y0 = 250;
  const w = 495;
  const h = 330;

  if (!series || series.data.length === 0) {
    return `
      <rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="14" fill="${palette.softSecondary}" stroke="${palette.secondary}" stroke-width="2" />
      <text x="${x0 + w / 2}" y="${y0 + h / 2}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" font-weight="600" fill="${palette.ink}">Qualitative Mechanism Synthesis</text>
    `;
  }

  const items = series.data.slice(0, 5);
  const maxVal = Math.max(...items.map((d) => d.value), 1) * 1.15;
  const plotLeft = x0 + 68;
  const plotRight = x0 + w - 28;
  const plotTop = y0 + 62;
  const plotBottom = y0 + h - 54;
  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;

  const borderStroke = emphasize ? palette.accent : palette.cardBorder;
  const borderWidth = emphasize ? 3 : 2;
  const seriesColors = [
    palette.primary,
    palette.secondary,
    palette.accent,
    palette.highlight,
    palette.primary,
  ];

  // Grid lines
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const gridSvg = ticks
    .map((t) => {
      const y = plotBottom - t * plotH;
      const val = Math.round(t * maxVal);
      return `
        <line x1="${plotLeft}" y1="${y}" x2="${plotRight}" y2="${y}" stroke="${palette.gridLine}" stroke-width="1.2" />
        <text x="${plotLeft - 10}" y="${y + 4}" text-anchor="end" font-family="monospace" font-size="12" fill="${palette.mutedInk}">${val}</text>
      `;
    })
    .join("");

  let dataSvg = "";
  if (series.chartType === "line") {
    const pts = items.map((d, i) => {
      const x =
        items.length === 1
          ? plotLeft + plotW / 2
          : plotLeft + (i / (items.length - 1)) * plotW;
      const y = plotBottom - (d.value / maxVal) * plotH;
      return { x, y, d };
    });
    const pathD = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
    dataSvg = `
      <path d="${pathD}" fill="none" stroke="${palette.primary}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
      ${pts
        .map(
          (p, i) => `
          <circle cx="${p.x}" cy="${p.y}" r="8" fill="${seriesColors[i % seriesColors.length]}" stroke="${palette.cardBg}" stroke-width="2.5" />
          <text x="${p.x}" y="${p.y - 14}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="${palette.ink}">${p.d.value}${esc(p.d.unit ? ` ${p.d.unit}` : "")}</text>
          <text x="${p.x}" y="${plotBottom + 22}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="600" fill="${palette.mutedInk}">${esc(p.d.name.slice(0, 14))}</text>
        `,
        )
        .join("")}
    `;
  } else {
    const slotW = plotW / items.length;
    const barW = Math.min(64, slotW * 0.58);
    dataSvg = items
      .map((d, i) => {
        const barH = Math.max(8, (d.value / maxVal) * plotH);
        const bx = plotLeft + i * slotW + (slotW - barW) / 2;
        const by = plotBottom - barH;
        const color = seriesColors[i % seriesColors.length];
        return `
          <rect x="${bx}" y="${by}" width="${barW}" height="${barH}" rx="6" fill="${color}" />
          <text x="${bx + barW / 2}" y="${by - 8}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="${palette.ink}">${d.value}${esc(d.unit ? `${d.unit}` : "")}</text>
          <text x="${bx + barW / 2}" y="${plotBottom + 22}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="600" fill="${palette.mutedInk}">${esc(d.name.slice(0, 13))}</text>
        `;
      })
      .join("");
  }

  return `
    <rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="14" fill="${palette.cardBg}" stroke="${borderStroke}" stroke-width="${borderWidth}" />
    <text x="${x0 + 24}" y="${y0 + 34}" font-family="system-ui, sans-serif" font-size="17" font-weight="700" fill="${palette.ink}">${esc(series.label.slice(0, 48))}</text>
    <line x1="${plotLeft}" y1="${plotTop}" x2="${plotLeft}" y2="${plotBottom}" stroke="${palette.ink}" stroke-width="1.8" />
    <line x1="${plotLeft}" y1="${plotBottom}" x2="${plotRight}" y2="${plotBottom}" stroke="${palette.ink}" stroke-width="1.8" />
    ${gridSvg}
    ${dataSvg}
  `;
}

export function renderGraphicalAbstractSvg(
  summary: ParsedSummary,
  options: RenderOptions,
): { svgMarkup: string; styleNotes: string } {
  const { palette, simplified, largeLabels, emphasizeResults, notes } = pickStyle(
    options.refinementPrompt,
    options.iterationIndex,
  );

  const titleLines = wrapText(summary.title, largeLabels ? 44 : 52, 2);
  const methodLines = wrapText(summary.methodsSummary, simplified ? 42 : 48, simplified ? 3 : 4);
  const resultsLines = wrapText(summary.resultsSummary, simplified ? 42 : 48, simplified ? 3 : 4);
  const findings = summary.keyFindings.slice(0, 3);
  const keywords = summary.keywords.slice(0, 4);

  const titleFontSize = largeLabels ? 30 : 26;
  const panelHeadingSize = largeLabels ? 20 : 18;
  const bodyFontSize = largeLabels ? 16 : 14;
  const primarySeries = summary.quantitativeData[0];

  const versionLabel = `v${options.iterationIndex + 1}`;
  const refinementBadge = options.refinementPrompt
    ? `Refined: ${options.refinementPrompt.slice(0, 46)}`
    : "Initial AI Synthesis";

  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1200 1200">
  <defs>
    <marker id="arrowInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${palette.ink}" />
    </marker>
    <marker id="arrowAccent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${palette.accent}" />
    </marker>
  </defs>

  <!-- Canvas Background -->
  <rect width="1200" height="1200" fill="${palette.canvasBg}" />

  <!-- Top Header Banner -->
  <rect x="36" y="32" width="1128" height="136" rx="18" fill="${palette.headerBg}" />
  <rect x="60" y="52" width="160" height="26" rx="13" fill="${palette.primary}" />
  <text x="140" y="70" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="700" letter-spacing="0.8" fill="#FFFFFF">GRAPHICAL ABSTRACT</text>

  <rect x="1062" y="52" width="76" height="26" rx="13" fill="${palette.accent}" />
  <text x="1100" y="70" text-anchor="middle" font-family="monospace" font-size="13" font-weight="700" fill="#FFFFFF">${esc(versionLabel)}</text>

  ${renderLines(
    titleLines,
    60,
    108,
    32,
    `font-family="system-ui, -apple-system, sans-serif" font-size="${titleFontSize}" font-weight="700" fill="${palette.headerText}"`,
  )}

  <!-- Left Column: Panel 1 (Mechanism & Methodology) -->
  <rect x="36" y="192" width="525" height="535" rx="18" fill="${palette.cardBg}" stroke="${palette.cardBorder}" stroke-width="2" />
  <rect x="60" y="212" width="28" height="24" rx="6" fill="${palette.primary}" />
  <text x="74" y="229" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">1</text>
  <text x="98" y="230" font-family="system-ui, -apple-system, sans-serif" font-size="${panelHeadingSize}" font-weight="700" fill="${palette.ink}">Experimental Design &amp; Mechanism</text>

  ${renderDisciplineDiagram(summary.discipline, palette)}

  <text x="65" y="534" font-family="system-ui, sans-serif" font-size="13" font-weight="700" letter-spacing="0.6" fill="${palette.primary}">METHODOLOGY OVERVIEW</text>
  ${renderLines(
    methodLines,
    65,
    562,
    24,
    `font-family="system-ui, -apple-system, sans-serif" font-size="${bodyFontSize}" font-weight="500" fill="${palette.mutedInk}"`,
  )}

  <!-- Center Directional Flow Arrow -->
  <line x1="572" y1="455" x2="604" y2="455" stroke="${palette.ink}" stroke-width="4" marker-end="url(#arrowInk)" />

  <!-- Right Column: Panel 2 (Quantitative Validation) -->
  <rect x="615" y="192" width="549" height="535" rx="18" fill="${palette.cardBg}" stroke="${emphasizeResults ? palette.accent : palette.cardBorder}" stroke-width="${emphasizeResults ? 3 : 2}" />
  <rect x="640" y="212" width="28" height="24" rx="6" fill="${palette.secondary}" />
  <text x="654" y="229" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">2</text>
  <text x="678" y="230" font-family="system-ui, -apple-system, sans-serif" font-size="${panelHeadingSize}" font-weight="700" fill="${palette.ink}">Quantitative Validation &amp; Results</text>

  ${renderChartPanel(primarySeries, palette, emphasizeResults)}

  <text x="640" y="612" font-family="system-ui, sans-serif" font-size="13" font-weight="700" letter-spacing="0.6" fill="${palette.secondary}">PRIMARY OUTCOME</text>
  ${renderLines(
    resultsLines,
    640,
    638,
    24,
    `font-family="system-ui, -apple-system, sans-serif" font-size="${bodyFontSize}" font-weight="500" fill="${palette.mutedInk}"`,
  )}

  <!-- Bottom Row: Panel 3 (Key Scientific Takeaways) -->
  <rect x="36" y="752" width="1128" height="356" rx="18" fill="${palette.cardBg}" stroke="${palette.cardBorder}" stroke-width="2" />
  <rect x="60" y="776" width="28" height="24" rx="6" fill="${palette.accent}" />
  <text x="74" y="793" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">3</text>
  <text x="98" y="794" font-family="system-ui, -apple-system, sans-serif" font-size="${panelHeadingSize}" font-weight="700" fill="${palette.ink}">Key Takeaways &amp; Impact</text>

  ${findings
    .map((finding, idx) => {
      const cardX = 60 + idx * 366;
      const cardW = 344;
      const accentColors = [palette.primary, palette.secondary, palette.accent];
      const softColors = [palette.softPrimary, palette.softSecondary, palette.softAccent];
      const badgeColor = accentColors[idx % accentColors.length];
      const cardFill = softColors[idx % softColors.length];
      const fLines = wrapText(finding, 32, 4);
      return `
    <rect x="${cardX}" y="822" width="${cardW}" height="186" rx="14" fill="${cardFill}" stroke="${badgeColor}" stroke-width="2" />
    <circle cx="${cardX + 28}" cy="852" r="14" fill="${badgeColor}" />
    <text x="${cardX + 28}" y="857" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">0${idx + 1}</text>
    <text x="${cardX + 52}" y="857" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="${palette.ink}">FINDING ${idx + 1}</text>
    ${renderLines(
      fLines,
      cardX + 20,
      894,
      25,
      `font-family="system-ui, sans-serif" font-size="${bodyFontSize + 1}" font-weight="600" fill="${palette.ink}"`,
    )}
      `;
    })
    .join("")}

  <!-- Keywords Strip -->
  <text x="60" y="1062" font-family="system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="0.6" fill="${palette.mutedInk}">KEYWORDS:</text>
  ${keywords
    .map((kw, idx) => {
      const kx = 148 + idx * 246;
      return `
    <rect x="${kx}" y="1042" width="232" height="30" rx="15" fill="${palette.canvasBg}" stroke="${palette.cardBorder}" stroke-width="1.5" />
    <text x="${kx + 116}" y="1062" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="600" fill="${palette.ink}">${esc(kw.slice(0, 26))}</text>
      `;
    })
    .join("")}

  <!-- Footer Metadata -->
  <text x="36" y="1148" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="${palette.mutedInk}">GraphAbstract PoC • Color-Blind Safe Palette (${esc(palette.name)}) • 1200×1200 Vector</text>
  <text x="1164" y="1148" text-anchor="end" font-family="monospace" font-size="12" fill="${palette.mutedInk}">${esc(refinementBadge)}</text>
</svg>`;

  return {
    svgMarkup,
    styleNotes: notes.join(" • "),
  };
}
