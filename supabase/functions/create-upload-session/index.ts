// Creates a rate-limited upload session for the caller.
//
// Trust model for the rate-limit key:
//   * The browser cannot choose it. The request body and query string are
//     ignored, and the client never supplies an address.
//   * Supabase-hosted projects are fronted by Cloudflare, which sets (and
//     overwrites) `cf-connecting-ip` with the connecting client address. That
//     header is the only source accepted for hosted deployments.
//   * `x-forwarded-for` is never used: its first hop is supplied by the client
//     and cannot be trusted. A comma-separated header is rejected outright.
//   * Only a loopback/local deployment (SUPABASE_URL points at localhost, ::1
//     or the local Kong) may fall back to `x-real-ip`, which the local ingress
//     sets. Everything else fails closed when the trusted header is missing.
//
// The caller's JWT is verified here, and the verified user id is passed to a
// service-role-only database function. The session therefore keeps the same
// ownership semantics as auth.uid() without trusting a client-supplied id.

import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGINS = new Set([
  "https://iaura.deskwithpapa.workers.dev",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

const RATE_LIMIT_MESSAGE = "Too many upload sessions. Please wait a minute and try again.";
const ADDRESS_MESSAGE = "Unable to verify the client address.";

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
  }
  return headers;
}

function jsonResponse(request: Request, body: Record<string, unknown>, status = 200) {
  const headers = corsHeadersFor(request);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  return new Response(JSON.stringify(body), { status, headers });
}

function readServiceKey(): string | null {
  const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (secretKeys) {
    try {
      const parsed = JSON.parse(secretKeys) as Record<string, unknown>;
      const defaultKey = parsed["default"];
      if (typeof defaultKey === "string" && defaultKey.trim()) return defaultKey.trim();
    } catch {
      console.error("[create-upload-session] SUPABASE_SECRET_KEYS is invalid JSON.");
    }
  }

  const singleKey = Deno.env.get("SUPABASE_SECRET_KEY")?.trim();
  if (singleKey) return singleKey;

  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim() || null;
}

function readSupabaseUrl(): string | null {
  return Deno.env.get("SUPABASE_URL")?.trim().replace(/\/+$/, "") || null;
}

function randomDeletionSecret(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function isLoopbackSupabase(supabaseUrl: string): boolean {
  try {
    // WHATWG URL keeps the brackets around IPv6 hosts ("[::1]"), so strip them
    // before comparing.
    const host = new URL(supabaseUrl).hostname.toLowerCase().replace(/^\[|\]$/g, "");
    return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "kong";
  } catch {
    return false;
  }
}

function singleHeader(request: Request, name: string): string | null {
  const value = request.headers.get(name);
  if (!value) return null;
  // A comma means a forwarded list; the first entry is client-controlled.
  if (value.includes(",")) return null;
  return value.trim() || null;
}

function normalizeAddress(rawValue: string): string | null {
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

function trustedClientAddress(request: Request, supabaseUrl: string): string | null {
  const cloudflare = singleHeader(request, "cf-connecting-ip");
  if (cloudflare) return normalizeAddress(cloudflare);

  // Hosted Supabase always has the Cloudflare header. Only a loopback/local
  // deployment may use the local ingress header instead.
  if (isLoopbackSupabase(supabaseUrl)) {
    const realIp = singleHeader(request, "x-real-ip");
    if (realIp) return normalizeAddress(realIp);
  }

  return null;
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return null;
  try {
    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded)) as unknown;
    return payload && typeof payload === "object" ? (payload as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const UUID_PATTERN =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

Deno.serve(async (request) => {
  const origin = request.headers.get("Origin");

  if (request.method === "OPTIONS") {
    if (origin && !isAllowedOrigin(origin)) {
      return new Response("Forbidden", { status: 403, headers: { Vary: "Origin" } });
    }
    return new Response("ok", { headers: corsHeadersFor(request) });
  }

  if (request.method !== "POST") {
    return jsonResponse(request, { error: "Method not allowed." }, 405);
  }

  if (origin && !isAllowedOrigin(origin)) {
    return jsonResponse(request, { error: "Origin not allowed." }, 403);
  }

  const supabaseUrl = readSupabaseUrl();
  const serviceKey = readServiceKey();
  if (!supabaseUrl || !serviceKey) {
    console.error("[create-upload-session] Missing SUPABASE_URL or service-role credentials.");
    return jsonResponse(request, { error: "The upload service is not configured." }, 500);
  }

  const clientAddress = trustedClientAddress(request, supabaseUrl);
  if (!clientAddress) {
    console.error("[create-upload-session] No trusted client address header.");
    return jsonResponse(request, { error: ADDRESS_MESSAGE }, 503);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "").trim();

  let userId: string | null = null;

  if (token) {
    const payload = decodeJwtPayload(token);
    if (!payload) {
      return jsonResponse(request, { error: "Unauthorized." }, 401);
    }

    const role = typeof payload.role === "string" ? payload.role : null;
    const subject = typeof payload.sub === "string" ? payload.sub.trim() : null;

    if (role === "service_role") {
      return jsonResponse(request, { error: "Forbidden." }, 403);
    }

    if (subject) {
      if (!UUID_PATTERN.test(subject)) {
        return jsonResponse(request, { error: "Unauthorized." }, 401);
      }

      const { data, error } = await admin.auth.getUser(token);
      if (error || !data.user) {
        return jsonResponse(request, { error: "Unauthorized." }, 401);
      }
      userId = data.user.id;
    } else if (role !== "anon" && role !== null) {
      return jsonResponse(request, { error: "Unauthorized." }, 401);
    }
  }

  const deletionSecret = randomDeletionSecret();
  const deletionSecretHash = await sha256Hex(deletionSecret);

  const { data, error } = await admin.rpc("create_request_upload_session", {
    _client_ip: clientAddress,
    _user_id: userId,
    _deletion_secret_hash: deletionSecretHash,
  });

  if (error) {
    if (error.code === "P0001") {
      return jsonResponse(request, { error: RATE_LIMIT_MESSAGE }, 429);
    }
    if (error.code === "22023" || error.code === "22P02") {
      return jsonResponse(request, { error: ADDRESS_MESSAGE }, 400);
    }
    console.error("[create-upload-session] RPC failed:", error.message);
    return jsonResponse(request, { error: "Could not start an upload session." }, 500);
  }

  return jsonResponse(request, {
    token: data,
    deletion_secret: deletionSecret,
  });
});
