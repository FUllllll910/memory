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
  { kind: "concert ticket", tags: ["music", "ticket"], patterns: [/concert/i, /show/i, /live/i, /music/i] },
  { kind: "travel ticket", tags: ["travel", "ticket"], patterns: [/train/i, /rail/i, /flight/i, /boarding/i, /bus/i, /ticket/i] },
  { kind: "receipt", tags: ["receipt", "daily"], patterns: [/receipt/i, /invoice/i, /bill/i, /order/i] },
  { kind: "instant photo", tags: ["photo", "instax"], patterns: [/instax/i, /polaroid/i, /photo/i] },
  { kind: "memory card", tags: ["memory", "keepsake"], patterns: [/card/i, /postcard/i, /note/i] },
];

export async function suggestMemoryMetadata(input: MemoryAiInput, settings: AiSettings, signal?: AbortSignal): Promise<MemoryAiSuggestion> {
  if (settings.mode === 'off') throw new Error('AI 已关闭，可以继续手动编辑。');
  try {
    const ai = getAiRequestConfig(settings);
    const imageDataUrl = input.imageDataUrl ? await shrinkImageDataUrl(input.imageDataUrl) : '';
    const payload = await requestAi({ ...input, imageDataUrl, ai }, signal);
    if (!payload.suggestion || !Array.isArray(payload.suggestion.tags)) throw new Error('AI 返回格式不完整，请重试。');
    return payload.suggestion;
  } catch (error) {
    if (signal?.aborted) throw error;
    return { ...createLocalSuggestion(input), warning: `${error instanceof Error ? error.message : 'AI 请求失败。'} 当前显示本地规则建议，可重试或手动编辑。` };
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
    if (!response.ok) throw new Error(payload?.error || `AI 服务暂不可用（${response.status}），请稍后重试。`);
    if (!payload) throw new Error('AI 服务返回格式异常，请重试。');
    return payload;
  } catch (error) {
    if (controller.signal.aborted) throw new Error('AI 请求已取消或超时，请重试。');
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
  if (!context) throw new Error('无法生成测试图。');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, 320, 120);
  context.fillStyle = '#111111';
  context.font = 'bold 52px sans-serif';
  context.textAlign = 'center';
  context.fillText(testCode, 160, 78);
  const payload = await requestAi({ action: 'test', ai, testCode, imageDataUrl: canvas.toDataURL('image/png') }, signal);
  if (!payload.visionVerified) throw new Error('模型未通过图片识别测试，请选择支持图片输入的模型。');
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
