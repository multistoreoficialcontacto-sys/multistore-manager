const corsHeaders = (origin, allowedOrigin) => ({
  "Access-Control-Allow-Origin": allowedOrigin === "*" ? "*" : (origin === allowedOrigin ? origin : allowedOrigin),
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400"
});

function json(data, status, origin, env) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders(origin, env.ALLOWED_ORIGIN || "*") }
  });
}

function decodeBase64Url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}

function decodeJwtPart(value) {
  return JSON.parse(new TextDecoder().decode(decodeBase64Url(value)));
}

async function verifyFirebaseToken(request, env) {
  const authorization = request.headers.get("Authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token || !env.FIREBASE_PROJECT_ID) return false;

  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const header = decodeJwtPart(parts[0]);
    const claims = decodeJwtPart(parts[1]);
    if (header.alg !== "RS256" || !header.kid) return false;
    const now = Math.floor(Date.now() / 1000);
    if (claims.exp <= now || claims.iat > now + 60 || claims.aud !== env.FIREBASE_PROJECT_ID) return false;
    if (claims.iss !== `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}` || !claims.sub) return false;

    const keysResponse = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
    if (!keysResponse.ok) return false;
    const { keys } = await keysResponse.json();
    const jwk = keys.find((key) => key.kid === header.kid);
    if (!jwk) return false;
    const publicKey = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    return crypto.subtle.verify("RSASSA-PKCS1-v1_5", publicKey, decodeBase64Url(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  } catch {
    return false;
  }
}

async function hmacSha1Hex(message, secret) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return [...new Uint8Array(signature)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(origin, env.ALLOWED_ORIGIN || "*") });

    const url = new URL(request.url);
    if (url.pathname !== "/auth" && url.pathname !== "/delete") return json({ error: "Ruta no encontrada." }, 404, origin, env);
    if (!(await verifyFirebaseToken(request, env))) return json({ error: "No autorizado. Iniciá sesión nuevamente." }, 401, origin, env);

    if (url.pathname === "/auth" && request.method === "GET") {
      if (!env.IMAGEKIT_PRIVATE_KEY) return json({ error: "Falta IMAGEKIT_PRIVATE_KEY." }, 500, origin, env);
      const token = crypto.randomUUID();
      const expire = Math.floor(Date.now() / 1000) + 60 * 10;
      const signature = await hmacSha1Hex(token + expire, env.IMAGEKIT_PRIVATE_KEY);
      return json({ token, expire, signature }, 200, origin, env);
    }

    if (url.pathname === "/delete" && request.method === "POST") {
      if (!env.IMAGEKIT_PRIVATE_KEY) return json({ error: "Falta IMAGEKIT_PRIVATE_KEY." }, 500, origin, env);
      const body = await request.json().catch(() => ({}));
      const fileId = String(body.fileId || "");
      if (!fileId || !/^[a-zA-Z0-9_-]+$/.test(fileId)) return json({ error: "fileId inválido." }, 400, origin, env);
      const auth = btoa(`${env.IMAGEKIT_PRIVATE_KEY}:`);
      const result = await fetch(`https://api.imagekit.io/v1/files/${encodeURIComponent(fileId)}`, { method: "DELETE", headers: { Authorization: `Basic ${auth}` } });
      if (!result.ok && result.status !== 404) return json({ error: "ImageKit no pudo eliminar el archivo." }, 502, origin, env);
      return json({ success: true }, 200, origin, env);
    }
    return json({ error: "Método no permitido." }, 405, origin, env);
  }
};
