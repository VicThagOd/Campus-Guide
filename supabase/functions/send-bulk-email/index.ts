import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ALLOWED_EXACT_ORIGINS = new Set([
  "https://campusguide.ng",
  "https://www.campusguide.ng",
  "https://admin.campusguide.ng",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5174",
]);

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const isAllowed =
    ALLOWED_EXACT_ORIGINS.has(origin) ||
    origin.endsWith(".vercel.app") ||
    origin.endsWith(".campusguide.ng");
  return {
    "Access-Control-Allow-Origin": isAllowed ? origin : "https://campusguide.ng",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-admin-key",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatMessageHtml(subject: string, message: string): string {
  const paragraphs = message
    .trim()
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px 0;line-height:1.6;color:#111827;">${escapeHtml(p).replace(/\n/g, "<br/>")}</p>`)
    .join("");

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:24px;background-color:#F7F8FA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E7EB;border-radius:12px;overflow:hidden;">
    <tr>
      <td style="padding:24px 28px 16px 28px;border-bottom:1px solid #F3F4F6;">
        <span style="font-size:18px;font-weight:700;color:#2F4EA2;letter-spacing:-0.01em;">Campus Guide</span>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 28px;font-size:15px;">
        ${paragraphs}
      </td>
    </tr>
    <tr>
      <td style="padding:16px 28px 24px 28px;border-top:1px solid #F3F4F6;font-size:12px;color:#6B7280;">
        Sent by Campus Guide &middot; <a href="https://campusguide.ng" style="color:#2F4EA2;text-decoration:none;">campusguide.ng</a>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_ADMIN_KEY_SHA256 = "e1870bf73e7ef20a6a3fd2472e95b75db2147845145ae225f7cb257e0587ac9d";

async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

const ALLOWED_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.uk",
  "yahoo.fr",
  "ymail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "proton.me",
  "protonmail.com",
  "pm.me",
  "zoho.com",
  "aol.com",
]);
const EDU_NG_RE = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.edu\.ng$/;

function isAllowedEmail(email: string): boolean {
  if (!EMAIL_RE.test(email) || email.includes("..")) return false;
  const domain = email.split("@")[1] || "";
  return ALLOWED_EMAIL_DOMAINS.has(domain) || EDU_NG_RE.test(domain);
}

async function fetchAllEmails(
  supabaseAdmin: ReturnType<typeof createClient>,
  audience: string
): Promise<{ recipients: string[]; excluded: number }> {
  const emailSet = new Set<string>();
  const excludedSet = new Set<string>();
  const addEmail = (raw: string | null | undefined) => {
    const clean = (raw || "").trim().toLowerCase();
    if (!clean || !EMAIL_RE.test(clean)) return;
    if (isAllowedEmail(clean)) {
      emailSet.add(clean);
    } else {
      excludedSet.add(clean);
    }
  };

  const pageSize = 1000;

  if (audience === "active_jamb") {
    const activeIds: string[] = [];
    for (let from = 0; ; from += pageSize) {
      const { data, error } = await supabaseAdmin
        .from("user_access")
        .select("user_id, cbt_expires_at")
        .eq("cbt_access", true)
        .range(from, from + pageSize - 1);
      if (error) throw error;
      if (!data || data.length === 0) break;
      const now = Date.now();
      for (const row of data) {
        if (!row.cbt_expires_at || new Date(row.cbt_expires_at).getTime() > now) {
          if (row.user_id) activeIds.push(row.user_id);
        }
      }
      if (data.length < pageSize) break;
    }

    for (let i = 0; i < activeIds.length; i += 200) {
      const chunk = activeIds.slice(i, i + 200);
      const { data, error } = await supabaseAdmin
        .from("profiles")
        .select("email")
        .in("id", chunk);
      if (error) throw error;
      for (const row of data || []) addEmail(row.email);
    }
    return { recipients: Array.from(emailSet), excluded: excludedSet.size };
  }

  // Profiles query for all_users, all_contacts, or opt_in
  for (let from = 0; ; from += pageSize) {
    let query = supabaseAdmin.from("profiles").select("email").range(from, from + pageSize - 1);
    if (audience === "opt_in") {
      query = query.eq("email_opt_in", true);
    }
    const { data, error } = await query;
    if (error) throw error;
    if (!data || data.length === 0) break;
    for (const row of data) addEmail(row.email);
    if (data.length < pageSize) break;
  }

  if (audience === "all_contacts") {
    for (let from = 0; ; from += pageSize) {
      const { data, error } = await supabaseAdmin
        .from("newsletter_subscribers")
        .select("email")
        .range(from, from + pageSize - 1);
      if (error) throw error;
      if (!data || data.length === 0) break;
      for (const row of data) addEmail(row.email);
      if (data.length < pageSize) break;
    }
  }

  return { recipients: Array.from(emailSet), excluded: excludedSet.size };
}

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const adminEmailEnv = (Deno.env.get("ADMIN_EMAIL") || "onyib4m@gmail.com").toLowerCase();

    if (!supabaseUrl || !serviceRoleKey) {
      return json({ error: "Server Supabase configuration missing." }, 500);
    }

    const authHeader = req.headers.get("authorization") || "";
    const apiKeyHeader = req.headers.get("apikey") || "";
    const adminKeyHeader = (req.headers.get("x-admin-key") || "").trim();
    const token = authHeader.replace(/^Bearer\s+/i, "").trim() || apiKeyHeader.trim();

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
    const expectedHash = (Deno.env.get("ADMIN_KEY_SHA256") || DEFAULT_ADMIN_KEY_SHA256).toLowerCase();

    // Allow: (1) service_role key, (2) valid Admin Master Key hash, or (3) authenticated admin user JWT
    let authorized = token === serviceRoleKey;
    if (!authorized && adminKeyHeader) {
      const providedHash = await sha256Hex(adminKeyHeader);
      authorized = timingSafeEqual(providedHash, expectedHash);
    }
    if (!authorized && token) {
      const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
      const userEmail = (userData?.user?.email || "").toLowerCase();
      if (!userErr && userEmail && (userEmail === adminEmailEnv || userEmail === "talktocampusguide@gmail.com")) {
        authorized = true;
      }
    }
    if (!authorized) {
      return json({ error: "Admin access required. Enter the Admin Master Key." }, 403);
    }

    const sendbyteKey = Deno.env.get("SENDBYTE_API_KEY") || "";
    const resendKey = Deno.env.get("RESEND_API_KEY") || "";
    const apiKey = sendbyteKey || resendKey;
    const apiUrl = sendbyteKey
      ? "https://api.sendbyte.africa/v1/emails"
      : "https://api.resend.com/emails";
    const fromEmail =
      Deno.env.get("SENDBYTE_FROM_EMAIL") ||
      Deno.env.get("BULK_FROM_EMAIL") ||
      "Campus Guide <noreply@campusguide.ng>";

    if (!apiKey) {
      return json(
        {
          error:
            "SENDBYTE_API_KEY is not set in Supabase Edge Function Secrets (Auth SMTP settings are separate and cannot be read by Edge Functions). Add SENDBYTE_API_KEY in Supabase Dashboard > Edge Functions > Secrets.",
        },
        500
      );
    }

    const payload = await req.json();
    const subject = String(payload?.subject || "").trim();
    const message = String(payload?.message || "").trim();
    const audience = String(payload?.audience || "all_users");
    const testEmail = String(payload?.testEmail || "").trim().toLowerCase();

    if (!subject || !message) {
      return json({ error: "Subject and message are required." }, 400);
    }

    let recipients: string[] = [];
    let excluded = 0;
    if (audience === "test") {
      if (!EMAIL_RE.test(testEmail)) {
        return json({ error: "Provide a valid test email address." }, 400);
      }
      recipients = [testEmail];
    } else {
      const fetched = await fetchAllEmails(supabaseAdmin, audience);
      recipients = fetched.recipients;
      excluded = fetched.excluded;
    }

    if (recipients.length === 0) {
      return json({ total: 0, excluded, sent: 0, failed: 0, errors: ["No valid recipient emails found."] });
    }

    const html = formatMessageHtml(subject, message);
    let sent = 0;
    let failed = 0;
    const errors: string[] = [];

    // Send individually in batches of 10 so recipients stay private
    const batchSize = 10;
    for (let i = 0; i < recipients.length; i += batchSize) {
      const batch = recipients.slice(i, i + batchSize);
      const results = await Promise.allSettled(
        batch.map(async (to) => {
          const res = await fetch(apiUrl, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: fromEmail,
              to: [to],
              subject,
              html,
              text: message,
            }),
          });
          if (!res.ok) {
            const errText = await res.text().catch(() => `HTTP ${res.status}`);
            throw new Error(`${to}: ${errText}`);
          }
        })
      );

      for (const r of results) {
        if (r.status === "fulfilled") {
          sent += 1;
        } else {
          failed += 1;
          if (errors.length < 5) {
            errors.push(r.reason instanceof Error ? r.reason.message : String(r.reason));
          }
        }
      }
    }

    return json({ total: recipients.length, excluded, sent, failed, errors });
  } catch (err) {
    return json(
      { error: err instanceof Error ? err.message : "Failed to send bulk email." },
      500
    );
  }
});
