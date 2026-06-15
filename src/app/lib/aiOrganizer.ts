export interface MemoryAiSuggestion {
  kind: string;
  confidence: number;
  title: string;
  tags: string[];
  note: string;
  visualHints: string[];
  source?: "cloud-ai" | "local";
}

interface MemoryAiInput {
  imageDataUrl?: string;
  imageName?: string;
  date: string;
  aspect?: number | null;
  existingTitle?: string;
  existingNote?: string;
  existingTags?: string[];
}

const KIND_RULES = [
  { kind: "concert ticket", tags: ["music", "ticket"], patterns: [/concert/i, /show/i, /live/i, /music/i] },
  { kind: "travel ticket", tags: ["travel", "ticket"], patterns: [/train/i, /rail/i, /flight/i, /boarding/i, /bus/i, /ticket/i] },
  { kind: "receipt", tags: ["receipt", "daily"], patterns: [/receipt/i, /invoice/i, /bill/i, /order/i] },
  { kind: "instant photo", tags: ["photo", "instax"], patterns: [/instax/i, /polaroid/i, /photo/i] },
  { kind: "memory card", tags: ["memory", "keepsake"], patterns: [/card/i, /postcard/i, /note/i] },
];

export async function suggestMemoryMetadata(input: MemoryAiInput): Promise<MemoryAiSuggestion> {
  if (input.imageDataUrl) {
    try {
      return await requestCloudSuggestion(input);
    } catch {
      // Keep the capture flow usable even when the AI backend is not configured yet.
    }
  }

  return createLocalSuggestion(input);
}

async function requestCloudSuggestion(input: MemoryAiInput): Promise<MemoryAiSuggestion> {
  const imageDataUrl = input.imageDataUrl ? await shrinkImageDataUrl(input.imageDataUrl) : "";
  const response = await fetch("/api/organize-memory", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...input,
      imageDataUrl,
    }),
  });

  if (!response.ok) {
    throw new Error("Cloud AI organizer failed");
  }

  const payload = await response.json();
  if (!payload?.suggestion) {
    throw new Error("Cloud AI organizer returned no suggestion");
  }
  return payload.suggestion;
}

function createLocalSuggestion(input: MemoryAiInput): MemoryAiSuggestion {
  const normalizedName = input.imageName || "";
  const matched = KIND_RULES.find((rule) => rule.patterns.some((pattern) => pattern.test(normalizedName)));
  const aspectKind = inferKindFromAspect(input.aspect);
  const kind = matched?.kind || aspectKind.kind;
  const tags = unique([
    ...(input.existingTags || []),
    ...(matched?.tags || aspectKind.tags),
    formatMonthTag(input.date),
  ]).slice(0, 6);
  const baseTitle = input.existingTitle?.trim() || titleFromKind(kind, input.date);

  return {
    kind,
    confidence: matched ? 0.72 : aspectKind.confidence,
    title: baseTitle,
    tags,
    note:
      input.existingNote?.trim() ||
      `A ${kind} saved from ${formatReadableDate(input.date)}. Keep the small details, colors, and feeling of this day here.`,
    visualHints: buildVisualHints(kind, input.aspect),
    source: "local",
  };
}

async function shrinkImageDataUrl(dataUrl: string, maxSide = 960, quality = 0.76): Promise<string> {
  const image = await loadImage(dataUrl);
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d");
  if (!context) return dataUrl;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Unable to prepare image for AI analysis"));
    image.src = src;
  });
}

function inferKindFromAspect(aspect?: number | null) {
  if (!aspect) return { kind: "memory scan", tags: ["memory"], confidence: 0.48 };
  if (aspect > 1.35) return { kind: "wide ticket", tags: ["ticket", "travel"], confidence: 0.58 };
  if (aspect < 0.78) return { kind: "receipt or portrait photo", tags: ["receipt", "daily"], confidence: 0.54 };
  return { kind: "instant photo or square keepsake", tags: ["photo", "keepsake"], confidence: 0.56 };
}

function titleFromKind(kind: string, date: string) {
  const prefix = kind.replace(/\b\w/g, (letter) => letter.toUpperCase());
  return `${prefix} - ${formatReadableDate(date)}`;
}

function buildVisualHints(kind: string, aspect?: number | null) {
  const hints = [`Recognized as ${kind}`];
  if (aspect) {
    hints.push(aspect > 1 ? "Landscape-shaped scan" : aspect < 1 ? "Portrait-shaped scan" : "Square-shaped scan");
  }
  hints.push("Review before planting");
  return hints;
}

function formatMonthTag(date: string) {
  return date ? date.slice(0, 7) : "undated";
}

function formatReadableDate(date: string) {
  if (!date) return "this day";
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });
}

function unique(values: string[]) {
  return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)));
}
