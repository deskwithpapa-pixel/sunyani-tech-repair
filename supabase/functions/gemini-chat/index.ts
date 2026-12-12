const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const MAX_MESSAGE_LENGTH = 2_000;
const REQUEST_TIMEOUT_MS = 35_000;
const MAX_ATTEMPTS = 1;
const QUOTA_TIMEOUT_MS = 3_000;
const RATE_LIMIT_MESSAGE =
  "You've reached the chat limit. Please try again later, or chat with our team on WhatsApp.";
const TEMPORARILY_UNAVAILABLE_MESSAGE =
  "The assistant is temporarily unavailable. Please try again shortly, or chat with our team on WhatsApp.";

const SYSTEM_INSTRUCTION = [
  "You are the iAURA AI assistant for a phone and electronics store and repair shop in Sunyani, Ghana.",
  "Be concise, friendly, and practical.",
  "Do not invent prices, stock levels, order statuses, booking confirmations, or delivery timelines.",
  "When you do not know exact inventory, pricing, or account details, ask the customer to contact the shop on WhatsApp at 0595061092.",
].join(" ");

const ALLOWED_ORIGINS = new Set([
  "https://iaura.deskwithpapa.workers.dev",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

function isAllowedOrigin(origin: string | null): origin is string {
  return origin !== null && ALLOWED_ORIGINS.has(origin);
}

function corsHeadersFor(request: Request) {
  const headers = new Headers({ Vary: "Origin" });
  const origin = request.headers.get("Origin");
  if (isAllowedOrigin(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set(
      "Access-Control-Allow-Headers",
      "authorization, x-client-info, apikey, content-type",
    );
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    headers.set("Access-Control-Expose-Headers", "Retry-After");
  }
  return headers;
}

type QuotaResult = {
  allowed: boolean;
  reason: string | null;
  retry_after_seconds: number;
};

function normalizeIp(rawValue: string): string | null {
  let value = rawValue.trim();
  if (!value) return null;

  if (value.startsWith("[")) {
    const closingBracket = value.indexOf("]");
    if (closingBracket === -1) return null;
    const suffix = value.slice(closingBracket + 1);
    if (suffix && !/^:\d{1,5}$/.test(suffix)) return null;
    value = value.slice(1, closingBracket);
  } else {
    const ipv4WithPort = value.match(/^(\d{1,3}(?:\.\d{1,3}){3}):\d{1,5}$/);
    if (ipv4WithPort?.[1]) value = ipv4WithPort[1];
  }

  if (value.includes(":")) {
    try {
      const parsed = new URL(`http://[${value}]`);
      const hostname = parsed.hostname;
      return hostname.startsWith("[") && hostname.endsWith("]")
        ? hostname.slice(1, -1).toLowerCase()
        : null;
    } catch {
      return null;
    }
  }

  const parts = value.split(".");
  if (parts.length !== 4) return null;
  const octets = parts.map((part) => (/^\d{1,3}$/.test(part) ? Number(part) : Number.NaN));
  if (octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)) return null;
  return octets.join(".");
}

function firstForwardedIp(header: string | null): string | null {
  const first = header?.split(",")[0];
  return first ? normalizeIp(first) : null;
}

async function hmacSha256Hex(secret: string, value: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(`chat:${value}`));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

function readServiceKey(): string | null {
  const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (secretKeys) {
    try {
      const parsed = JSON.parse(secretKeys) as Record<string, unknown>;
      const defaultKey = parsed["default"];
      if (typeof defaultKey === "string" && defaultKey.trim()) return defaultKey.trim();
    } catch {
      console.error("[gemini-chat] SUPABASE_SECRET_KEYS is invalid JSON.");
    }
  }

  const singleKey = Deno.env.get("SUPABASE_SECRET_KEY")?.trim();
  if (singleKey) return singleKey;

  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim() || null;
}

async function consumeQuota(ipHash: string): Promise<QuotaResult> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim().replace(/\/+$/, "");
  const serviceKey = readServiceKey();
  if (!supabaseUrl || !serviceKey) throw new Error("Quota service is not configured.");

  const headers = new Headers({
    apikey: serviceKey,
    "Content-Type": "application/json",
  });
  if (serviceKey.startsWith("eyJ")) headers.set("Authorization", `Bearer ${serviceKey}`);

  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/consume_chat_quota`, {
    method: "POST",
    headers,
    body: JSON.stringify({ _ip_hash: ipHash }),
    signal: AbortSignal.timeout(QUOTA_TIMEOUT_MS),
  });

  if (!response.ok) throw new Error(`Quota service returned HTTP ${response.status}.`);

  const payload = (await response.json().catch(() => null)) as unknown;
  const row = Array.isArray(payload) ? payload[0] : null;
  if (!row || typeof row !== "object" || typeof (row as QuotaResult).allowed !== "boolean") {
    throw new Error("Quota service returned an invalid response.");
  }

  const quota = row as Partial<QuotaResult>;
  const retryAfterSeconds =
    typeof quota.retry_after_seconds === "number" && Number.isFinite(quota.retry_after_seconds)
      ? Math.max(1, Math.ceil(quota.retry_after_seconds))
      : 60;

  return {
    allowed: quota.allowed === true,
    reason: typeof quota.reason === "string" ? quota.reason : null,
    retry_after_seconds: retryAfterSeconds,
  };
}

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

function jsonResponse(request: Request, body: unknown, status = 200) {
  const headers = corsHeadersFor(request);
  headers.set("Content-Type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(body), { status, headers });
}

function rateLimitResponse(request: Request, retryAfterSeconds: number) {
  const headers = corsHeadersFor(request);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Retry-After", String(retryAfterSeconds));
  return new Response(
    JSON.stringify({
      error: RATE_LIMIT_MESSAGE,
      code: "rate_limited",
      retryAfterSeconds,
    }),
    { status: 429, headers },
  );
}

function temporarilyUnavailableResponse(request: Request) {
  return jsonResponse(
    request,
    {
      error: TEMPORARILY_UNAVAILABLE_MESSAGE,
      code: "temporarily_unavailable",
    },
    503,
  );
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
            thinkingConfig: {
              thinkingLevel: "low",
            },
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
  const origin = request.headers.get("Origin");

  if (request.method === "OPTIONS") {
    if (origin && !isAllowedOrigin(origin)) {
      return new Response("Forbidden", {
        status: 403,
        headers: { Vary: "Origin" },
      });
    }
    return new Response("ok", { headers: corsHeadersFor(request) });
  }

  if (request.method !== "POST") {
    return jsonResponse(request, { error: "Method not allowed." }, 405);
  }

  if (origin && !isAllowedOrigin(origin)) {
    return jsonResponse(request, { error: "Origin not allowed." }, 403);
  }

  const apiKey = Deno.env.get("GEMINI_API_KEY")?.trim();
  if (!apiKey) {
    console.error("[gemini-chat] GEMINI_API_KEY is not configured.");
    return jsonResponse(request, { error: "The chat service is not configured." }, 500);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(request, { error: "Request body must be valid JSON." }, 400);
  }

  const rawMessage =
    body && typeof body === "object" && "userMessage" in body
      ? (body as { userMessage?: unknown }).userMessage
      : undefined;
  const userMessage = typeof rawMessage === "string" ? rawMessage.trim() : "";

  if (!userMessage) {
    return jsonResponse(request, { error: "userMessage must be a non-empty string." }, 400);
  }

  if (userMessage.length > MAX_MESSAGE_LENGTH) {
    return jsonResponse(
      request,
      { error: `userMessage must be ${MAX_MESSAGE_LENGTH} characters or fewer.` },
      400,
    );
  }

  const rateLimitSecret = Deno.env.get("CHAT_RATE_LIMIT_SECRET")?.trim();
  if (!rateLimitSecret) {
    console.error("[gemini-chat] CHAT_RATE_LIMIT_SECRET is not configured.");
    return temporarilyUnavailableResponse(request);
  }

  const clientIp = firstForwardedIp(request.headers.get("x-forwarded-for"));
  if (!clientIp) {
    console.error("[gemini-chat] Missing or invalid X-Forwarded-For header.");
    return jsonResponse(
      request,
      {
        error: "Unable to verify your connection. Please try again.",
        code: "invalid_client_ip",
      },
      400,
    );
  }

  let quota: QuotaResult;
  try {
    quota = await consumeQuota(await hmacSha256Hex(rateLimitSecret, clientIp));
  } catch (error) {
    console.error(`[gemini-chat] Quota check failed: ${errorText(error)}`);
    return temporarilyUnavailableResponse(request);
  }

  if (!quota.allowed) {
    return rateLimitResponse(request, quota.retry_after_seconds);
  }

  const model = Deno.env.get("GEMINI_MODEL")?.trim() || DEFAULT_GEMINI_MODEL;

  try {
    const reply = await generateReply(apiKey, model, userMessage);
    return jsonResponse(request, { reply });
  } catch (error) {
    console.error(`[gemini-chat] ${errorText(error)}`);
    return jsonResponse(
      request,
      { error: "Unable to get a reply from the assistant right now." },
      502,
    );
  }
});
