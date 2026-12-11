const ALLOWED_ORIGINS = new Set([
  "https://campusguide.ng",
  "https://www.campusguide.ng",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

export function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowedOrigin = ALLOWED_ORIGINS.has(origin) ? origin : "https://campusguide.ng";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}
