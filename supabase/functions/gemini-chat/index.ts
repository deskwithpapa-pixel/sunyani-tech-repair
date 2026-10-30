const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const MAX_MESSAGE_LENGTH = 2_000;
const REQUEST_TIMEOUT_MS = 20_000;
const MAX_ATTEMPTS = 2;

const SYSTEM_INSTRUCTION = [
  "You are the iAURA Mobile AI assistant for a phone and electronics store and repair shop in Sunyani, Ghana.",
  "Be concise, friendly, and practical.",
  "Do not invent prices, stock levels, order statuses, booking confirmations, or delivery timelines.",
  "When you do not know exact inventory, pricing, or account details, ask the customer to contact the shop on WhatsApp at 0201801637.",
].join(" ");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type GeminiCandidate = {
  content?: {
    parts?: Array<{
      text?: string;
    }>;
  };
};

type GeminiPayload = {
  candidates?: GeminiCandidate[];
  error?: {
    message?: string;
  };
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

function replyFromPayload(payload: GeminiPayload | null): string {
  const parts = payload?.candidates?.[0]?.content?.parts ?? [];
  return parts
    .map((part) => part.text ?? "")
    .join("")
    .trim();
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown Gemini API error.";
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateReply(apiKey: string, model: string, userMessage: string): Promise<string> {
  const endpoint = `${GEMINI_API_BASE}/models/${encodeURIComponent(model)}:generateContent`;
  let lastError = "Gemini API request failed.";

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_INSTRUCTION }],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: userMessage }],
            },
          ],
          generationConfig: {
            temperature: 0.5,
            maxOutputTokens: 512,
          },
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      const payload = (await response.json().catch(() => null)) as GeminiPayload | null;

      if (response.ok) {
        const reply = replyFromPayload(payload);
        if (reply) return reply;
        lastError = "Gemini returned an empty reply.";
      } else {
        lastError =
          payload?.error?.message?.trim() || `Gemini API returned HTTP ${response.status}.`;
        if (response.status !== 429 && response.status < 500) break;
      }
    } catch (error) {
      lastError = errorText(error);
    }

    if (attempt < MAX_ATTEMPTS) await sleep(750);
  }

  throw new Error(lastError);
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const apiKey = Deno.env.get("GEMINI_API_KEY")?.trim();
  if (!apiKey) {
    console.error("[gemini-chat] GEMINI_API_KEY is not configured.");
    return jsonResponse({ error: "The chat service is not configured." }, 500);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Request body must be valid JSON." }, 400);
  }

  const rawMessage =
    body && typeof body === "object" && "userMessage" in body
      ? (body as { userMessage?: unknown }).userMessage
      : undefined;
  const userMessage = typeof rawMessage === "string" ? rawMessage.trim() : "";

  if (!userMessage) {
    return jsonResponse({ error: "userMessage must be a non-empty string." }, 400);
  }

  if (userMessage.length > MAX_MESSAGE_LENGTH) {
    return jsonResponse(
      { error: `userMessage must be ${MAX_MESSAGE_LENGTH} characters or fewer.` },
      400,
    );
  }

  const model = Deno.env.get("GEMINI_MODEL")?.trim() || DEFAULT_GEMINI_MODEL;

  try {
    const reply = await generateReply(apiKey, model, userMessage);
    return jsonResponse({ reply });
  } catch (error) {
    console.error(`[gemini-chat] ${errorText(error)}`);
    return jsonResponse({ error: "Unable to get a reply from the assistant right now." }, 502);
  }
});
