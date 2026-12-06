import { getAiRequestConfig, type AiSettings } from "./aiSettings";

export interface MemoryAiSuggestion {
  warning?: string;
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
  { kind: "Concert ticket", tags: ["Music", "Ticket"], patterns: [/concert/i, /show/i, /live/i, /music/i, /演出|音乐|演唱会/] },
  { kind: "Travel ticket", tags: ["Travel", "Ticket"], patterns: [/train/i, /rail/i, /flight/i, /boarding/i, /bus/i, /ticket/i, /车票|机票|旅行/] },
  { kind: "Receipt", tags: ["Receipt", "Everyday"], patterns: [/receipt/i, /invoice/i, /bill/i, /order/i, /小票|收据/] },
  { kind: "Instant photo", tags: ["Photo", "Instant photo"], patterns: [/instax/i, /polaroid/i, /photo/i, /照片|拍立得/] },
  { kind: "Keepsake card", tags: ["Memories", "Keepsake"], patterns: [/card/i, /postcard/i, /note/i, /明信片|卡片|来信/] },
];

export async function suggestMemoryMetadata(input: MemoryAiInput, settings: AiSettings, signal?: AbortSignal): Promise<MemoryAiSuggestion> {
  if (settings.mode === 'off') throw new Error('AI is off. You can continue editing by hand.');
  try {
    const ai = getAiRequestConfig(settings);
    const imageDataUrl = input.imageDataUrl ? await shrinkImageDataUrl(input.imageDataUrl) : '';
    const payload = await requestAi({ ...input, imageDataUrl, ai }, signal);
    if (!payload.suggestion || !Array.isArray(payload.suggestion.tags)) throw new Error('The AI response is incomplete. Please try again.');
    return payload.suggestion;
  } catch (error) {
    if (signal?.aborted) throw error;
    return { ...createLocalSuggestion(input), warning: `${error instanceof Error ? error.message : 'The AI request failed.'} Showing local rule-based suggestions. Try again or edit them yourself.` };
  }
}

async function requestAi(body: Record<string, unknown>, signal?: AbortSignal) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  if (signal?.aborted) controller.abort();
  const timer = window.setTimeout(abort, 35000);
  try {
    const response = await fetch('/api/organize-memory', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal: controller.signal,
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) throw new Error(payload?.error || `The AI service is unavailable (${response.status}). Please try again later.`);
    if (!payload) throw new Error('The AI service returned an unexpected response. Please try again.');
    return payload;
  } catch (error) {
    if (controller.signal.aborted) throw new Error('The AI request was canceled or timed out. Please try again.');
    throw error;
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

export async function testAiConnection(settings: AiSettings, signal?: AbortSignal) {
  const ai = getAiRequestConfig(settings);
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  const testCode = String(100000 + values[0] % 900000);
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 120;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('The test image could not be created.');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, 320, 120);
  context.fillStyle = '#111111';
  context.font = 'bold 52px sans-serif';
  context.textAlign = 'center';
  context.fillText(testCode, 160, 78);
  const payload = await requestAi({ action: 'test', ai, testCode, imageDataUrl: canvas.toDataURL('image/png') }, signal);
  if (!payload.visionVerified) throw new Error('The model did not pass the image test. Choose a model that supports images.');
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
      `A little moment from ${formatReadableDate(input.date)}, kept close for another day.`,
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
    image.onerror = () => reject(new Error("The image could not be prepared. Please choose it again."));
    image.src = src;
  });
}

function inferKindFromAspect(aspect?: number | null) {
  if (!aspect) return { kind: "Everyday moment", tags: ["Memories"], confidence: 0.48 };
  if (aspect > 1.35) return { kind: "Landscape ticket", tags: ["Ticket", "Travel"], confidence: 0.58 };
  if (aspect < 0.78) return { kind: "Receipt or portrait photo", tags: ["Receipt", "Everyday"], confidence: 0.54 };
  return { kind: "Photo or square keepsake", tags: ["Photo", "Keepsake"], confidence: 0.56 };
}

function titleFromKind(kind: string, date: string) {
  const prefix = kind.replace(/\b\w/g, (letter) => letter.toUpperCase());
  return `${prefix} - ${formatReadableDate(date)}`;
}

function buildVisualHints(kind: string, aspect?: number | null) {
  const hints = [`Inferred from file information: ${kind}`];
  if (aspect) {
    hints.push(aspect > 1 ? "Landscape format" : aspect < 1 ? "Portrait format" : "Square format");
  }
  hints.push("Review suggestions before saving");
  return hints;
}

function formatMonthTag(date: string) {
  return date ? date.slice(0, 7) : "Undated";
}

function formatReadableDate(date: string) {
  if (!date) return "this day";
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function unique(values: string[]) {
  return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)));
}
