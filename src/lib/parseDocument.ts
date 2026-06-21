const TEXT_EXTENSIONS = [".md", ".markdown", ".txt"] as const;
const PDF_EXTENSION = ".pdf";

export const ACCEPT_DOC_TYPES =
  ".md,.markdown,.txt,.pdf,text/markdown,text/plain,application/pdf";

export const MAX_DOC_BYTES = 5 * 1024 * 1024;

function extensionOf(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot === -1 ? "" : filename.slice(dot).toLowerCase();
}

function isTextDocument(file: File): boolean {
  const ext = extensionOf(file.name);
  if (TEXT_EXTENSIONS.includes(ext as (typeof TEXT_EXTENSIONS)[number])) {
    return true;
  }
  return file.type.startsWith("text/");
}

function isPdfDocument(file: File): boolean {
  const ext = extensionOf(file.name);
  return ext === PDF_EXTENSION || file.type === "application/pdf";
}

async function parseTextDocument(file: File): Promise<string> {
  const text = await file.text();
  return text.trim();
}

async function parsePdfDocument(file: File): Promise<string> {
  const { extractText } = await import("unpdf");
  const buffer = await file.arrayBuffer();
  const { text } = await extractText(new Uint8Array(buffer), {
    mergePages: true,
  });
  return text.trim();
}

export async function parseDocument(file: File): Promise<string> {
  if (file.size > MAX_DOC_BYTES) {
    throw new Error("File is too large (max 5 MB).");
  }

  if (isPdfDocument(file)) {
    const text = await parsePdfDocument(file);
    if (!text) throw new Error("No text found in PDF.");
    return text;
  }

  if (isTextDocument(file)) {
    const text = await parseTextDocument(file);
    if (!text) throw new Error("File is empty.");
    return text;
  }

  throw new Error("Unsupported file type. Upload .md, .txt, or .pdf.");
}
