const MAX_IMAGE_DATA_URL_LENGTH = 3_800_000;

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    return response.status(503).json({ error: "AI organizer is not configured" });
  }

  try {
    const body = request.body || {};
    const imageDataUrl = typeof body.imageDataUrl === "string" ? body.imageDataUrl : "";
    if (!imageDataUrl.startsWith("data:image/")) {
      return response.status(400).json({ error: "A scan image is required" });
    }
    if (imageDataUrl.length > MAX_IMAGE_DATA_URL_LENGTH) {
      return response.status(413).json({ error: "Scan image is too large for AI analysis" });
    }

    const suggestion = await requestAiSuggestion({
      apiKey,
      imageDataUrl,
      imageName: safeString(body.imageName),
      date: safeString(body.date),
      aspect: typeof body.aspect === "number" ? body.aspect : null,
      existingTitle: safeString(body.existingTitle),
      existingNote: safeString(body.existingNote),
      existingTags: Array.isArray(body.existingTags) ? body.existingTags.map(safeString).filter(Boolean).slice(0, 8) : [],
    });

    return response.status(200).json({ suggestion });
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI organizer failed";
    console.error("[organize-memory]", message);
    return response.status(500).json({ error: message });
  }
}

async function requestAiSuggestion(input) {
  const baseUrl = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.AI_MODEL || "gpt-4o-mini";
  const inputMode = getInputMode(baseUrl);
  const provider = getProvider(baseUrl);

  const aiResponse = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(removeUndefined({
      model,
      temperature: 0.35,
      max_tokens: 650,
      response_format: provider === "dashscope" ? undefined : { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are the AI organizer for Memory Garden, a gentle Chinese/English memory collection mini program. Analyze the scan image and return only compact JSON.",
        },
        {
          role: "user",
          content: inputMode === "vision" ? buildVisionContent(input) : buildTextOnlyPrompt(input),
        },
      ],
    })),
  });

  if (!aiResponse.ok) {
    const detail = await aiResponse.text();
    throw new Error(`AI provider error: ${aiResponse.status} ${detail.slice(0, 180)}`);
  }

  const payload = await aiResponse.json();
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== "string") {
    throw new Error("AI provider returned an empty response");
  }

  const parsed = parseJsonObject(content);
  return normalizeSuggestion(parsed, inputMode);
}

function buildPrompt(input) {
  return [
    "Return JSON with this exact shape:",
    '{"kind":"string","confidence":0.0,"title":"string","tags":["string"],"note":"string","visualHints":["string"]}',
    "Rules:",
    "- Identify whether this is a ticket, receipt, instant photo, travel pass, postcard, note, or other memory scan.",
    "- Recommend 3 to 6 short tags.",
    "- Write a warm memory note in the same language as visible text when obvious; otherwise use simple English.",
    "- Do not invent private facts, names, locations, dates, prices, or event details that are not visible.",
    "- Keep the note under 45 words.",
    "- The user will manually confirm all suggestions before saving.",
    `Image name: ${input.imageName || "unknown"}`,
    `Selected date: ${input.date || "unknown"}`,
    `Aspect ratio: ${input.aspect || "unknown"}`,
    `Existing title: ${input.existingTitle || "none"}`,
    `Existing note: ${input.existingNote || "none"}`,
    `Existing tags: ${(input.existingTags || []).join(", ") || "none"}`,
  ].join("\n");
}

function buildVisionContent(input) {
  return [
    {
      type: "text",
      text: buildPrompt(input),
    },
    {
      type: "image_url",
      image_url: {
        url: input.imageDataUrl,
        detail: "low",
      },
    },
  ];
}

function buildTextOnlyPrompt(input) {
  return [
    buildPrompt(input),
    "",
    "Important provider note:",
    "The configured model is text-only here, so do not claim that you saw the image.",
    "Infer gently from filename, selected date, aspect ratio, and existing user input only.",
    "Set kind to a cautious value such as memory scan, ticket-like scan, receipt-like scan, or photo-like scan.",
  ].join("\n");
}

function getInputMode(baseUrl) {
  if (process.env.AI_INPUT_MODE === "vision" || process.env.AI_INPUT_MODE === "text") {
    return process.env.AI_INPUT_MODE;
  }
  return /deepseek/i.test(baseUrl) ? "text" : "vision";
}

function getProvider(baseUrl) {
  if (/dashscope|aliyuncs/i.test(baseUrl)) return "dashscope";
  if (/deepseek/i.test(baseUrl)) return "deepseek";
  return "openai-compatible";
}

function parseJsonObject(content) {
  const trimmed = content.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
    if (fenced) return JSON.parse(fenced.trim());
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error(`AI provider returned non-JSON content: ${trimmed.slice(0, 160)}`);
  }
}

function removeUndefined(value) {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined));
}

function normalizeSuggestion(value, inputMode) {
  return {
    kind: limitText(value?.kind, "memory scan", 40),
    confidence: clamp(Number(value?.confidence) || 0.72, 0, 1),
    title: limitText(value?.title, "New Memory Scan", 80),
    tags: normalizeTags(value?.tags),
    note: limitText(value?.note, "A small memory saved for later.", 260),
    visualHints: [
      ...normalizeHints(value?.visualHints),
      inputMode === "text" ? "Text-only AI整理" : "Image analyzed by cloud AI",
    ].slice(0, 4),
    source: "cloud-ai",
  };
}

function normalizeTags(tags) {
  const values = Array.isArray(tags) ? tags : [];
  return Array.from(new Set(values.map((tag) => limitText(tag, "", 18).toLowerCase()).filter(Boolean))).slice(0, 6);
}

function normalizeHints(hints) {
  const values = Array.isArray(hints) ? hints : [];
  return values.map((hint) => limitText(hint, "", 52)).filter(Boolean).slice(0, 4);
}

function limitText(value, fallback, maxLength) {
  const text = safeString(value) || fallback;
  return text.slice(0, maxLength);
}

function safeString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
