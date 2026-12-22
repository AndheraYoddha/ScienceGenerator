import { createRequire } from "module";
import path from "path";
import mammoth from "mammoth";

const require = createRequire(import.meta.url);
// Import internal pdf-parse module directly to bypass index.js's !module.parent test-file bug in ESM
const pdfParse = require("pdf-parse/lib/pdf-parse.js") as (
  dataBuffer: Buffer,
) => Promise<{ text: string }>;

const SUPPORTED_EXTENSIONS = new Set([".pdf", ".docx", ".txt"]);

export function isSupportedDocument(mimetype: string, originalName: string): boolean {
  const ext = path.extname(originalName).toLowerCase();
  if (SUPPORTED_EXTENSIONS.has(ext)) return true;

  return (
    mimetype === "application/pdf" ||
    mimetype ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    mimetype === "text/plain"
  );
}

export async function parseDocument(
  buffer: Buffer,
  mimetype: string,
  originalName = "",
): Promise<string> {
  const ext = path.extname(originalName).toLowerCase();

  if (mimetype === "application/pdf" || ext === ".pdf") {
    const data = await pdfParse(buffer);
    const cleaned = data.text.trim();
    if (!cleaned) {
      throw new Error("PDF appears to contain no extractable text (scanned image PDFs are not supported in mock mode).");
    }
    return cleaned;
  }

  if (
    mimetype ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    ext === ".docx"
  ) {
    const result = await mammoth.extractRawText({ buffer });
    const cleaned = result.value.trim();
    if (!cleaned) {
      throw new Error("DOCX document appears to be empty.");
    }
    return cleaned;
  }

  if (mimetype === "text/plain" || ext === ".txt") {
    const cleaned = buffer.toString("utf-8").trim();
    if (!cleaned) {
      throw new Error("Text file appears to be empty.");
    }
    return cleaned;
  }

  throw new Error(
    `Unsupported file type (${mimetype || ext || "unknown"}). Please upload a PDF, DOCX, or TXT manuscript.`,
  );
}
