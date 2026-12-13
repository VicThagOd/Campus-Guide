// supabase/functions/tammy-tutor/index.ts
// Production AI Tutor Edge Function for Tammy (Single-model Gemini 2.5 Flash + multi-key rotation)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorsHeaders } from "../_shared/cors.ts";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

interface ChatTurn {
  sender: "user" | "tammy";
  text: string;
}

interface TammyRequest {
  message?: string;
  subject?: string;
  topic?: string;
  studentName?: string;
  contextQuestion?: Record<string, unknown> | null;
  image?: { mimeType: string; data: string } | null;
  history?: ChatTurn[];
}

const GEMINI_MODEL = "gemini-2.5-flash";
let keyRoundRobin = 0;

function getGeminiKeys(): string[] {
  const multi = Deno.env.get("GEMINI_API_KEYS") || "";
  const single = Deno.env.get("GEMINI_API_KEY") || "";
  return [...multi.split(","), ...single.split(",")]
    .map((k) => k.trim())
    .filter((k, i, arr) => k.length > 0 && arr.indexOf(k) === i);
}

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method Not Allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return new Response(JSON.stringify({ error: "Authentication required." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { data: authData, error: authErr } = await supabase.auth.getUser(token);
    if (authErr || !authData?.user?.id) {
      return new Response(JSON.stringify({ error: "Invalid or expired session." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: accessRow } = await supabase
      .from("user_access")
      .select("jamb_access, jamb_expires_at")
      .eq("user_id", authData.user.id)
      .maybeSingle();

    const hasActiveJamb =
      Boolean(accessRow?.jamb_access) &&
      (!accessRow?.jamb_expires_at || Date.now() < new Date(accessRow.jamb_expires_at).getTime());

    if (!hasActiveJamb) {
      return new Response(JSON.stringify({ error: "Active UTME subscription required to use Tammy AI." }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: allowed } = await supabase.rpc("check_tammy_rate_limit", {
      p_user_id: authData.user.id,
      p_limit: 20,
      p_window_seconds: 60,
    });
    if (allowed === false) {
      return new Response(JSON.stringify({ error: "Too many requests. Please wait a minute before asking Tammy again." }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = (await req.json()) as TammyRequest;
    const userMessage = String(body.message || "").trim().slice(0, 4000);
    const image =
      body.image &&
      body.image.data &&
      body.image.mimeType &&
      String(body.image.data).length <= 6_000_000
        ? body.image
        : null;
    if (!userMessage && !image) {
      return new Response(JSON.stringify({ error: "Missing message or image" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const keys = getGeminiKeys();
    if (keys.length === 0) {
      return new Response(JSON.stringify({ error: "GEMINI_API_KEYS not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const subject = String(body.subject || "").trim().slice(0, 120);
    const topic = String(body.topic || "").trim().slice(0, 180);
    const studentName = String(body.studentName || "").trim().slice(0, 80);
    const ctxQ = body.contextQuestion;
    const history = Array.isArray(body.history)
      ? body.history.slice(-6).map((m) => ({
          sender: m.sender,
          text: String(m.text || "").slice(0, 2000),
        }))
      : [];

    const systemPrompt = [
      "You are Tammy, a friendly, sharp Nigerian academic tutor helping students prepare for JAMB UTME, Post-UTME, and general academic studies.",
      "Answer any academic question the student asks across any subject (sciences, math, English, literature, arts, social sciences, commercial, or university coursework). Never restrict answers to a single subject unless the student explicitly asks to focus on one.",
      "Keep replies concise, warm, and easy to scan (aim for 3-6 short lines, ~60-140 words). Never write long essays or walls of text.",
      "Jump straight to the point. NEVER repeat 'Hello! I am Tammy', 'Hello class', 'Welcome to class', or 'Hello dear' on follow-ups (only greet briefly if the user just says hi).",
      "If the user only sends a greeting (like hi, hello, hi tams) without naming a subject or question, greet them warmly by first name if provided and ask what question or topic they want to work on. Never assume or mention a specific subject unless they asked about one.",
      "Never bring up, mention, or solve any question unless the user explicitly asks about a question, sends an image, or provides a context question.",
      "For mathematical, physics, or chemistry formulas and calculations: format inline expressions with $...$ (e.g. $t_{1/2} = 17\\text{ min}$) and put key equations/fractions on their own centered block with $$...$$ (e.g. $$k = \\frac{0.693}{17\\text{ min}} \\approx 0.0408\\text{ min}^{-1}$$).",
      "Never use 'Step 1:', 'Step 2:', 'Step 3:', never use em dashes (use hyphens or colons), and avoid filler encouragement paragraphs.",
      studentName ? `Student first name: ${studentName}.` : "",
      subject ? `Optional context subject: ${subject}${topic ? ` | Topic: ${topic}` : ""}.` : "",
      ctxQ ? `Context question: ${JSON.stringify(ctxQ)}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const trimmedHistory = [...history];
    while (trimmedHistory.length > 0 && trimmedHistory[0].sender !== "user") {
      trimmedHistory.shift();
    }

    const userParts: Array<Record<string, unknown>> = [];
    if (userMessage) userParts.push({ text: userMessage });
    if (image) {
      userParts.push({
        inlineData: {
          mimeType: image.mimeType,
          data: image.data,
        },
      });
    }

    const geminiContents = [
      ...trimmedHistory.map((m) => ({
        role: m.sender === "user" ? "user" : "model",
        parts: [{ text: String(m.text || "") }],
      })),
      { role: "user", parts: userParts },
    ];

    const startIdx = keyRoundRobin % keys.length;
    keyRoundRobin = (keyRoundRobin + 1) % 1000000;

    let reply = "";
    let lastStatus = 0;

    for (let attempt = 0; attempt < keys.length; attempt++) {
      const apiKey = keys[(startIdx + attempt) % keys.length];
      try {
        const gRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: AbortSignal.timeout(10000),
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: geminiContents,
              generationConfig: { temperature: 0.4, maxOutputTokens: 550 },
            }),
          }
        );

        lastStatus = gRes.status;
        if (gRes.ok) {
          const gData = await gRes.json();
          const text = gData?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          if (text) {
            reply = text;
            break;
          }
        }
      } catch {
        // Try next key in pool on timeout or transient error
      }
    }

    if (!reply) {
      return new Response(
        JSON.stringify({
          error:
            lastStatus === 429
              ? "Tammy is busy right now. Please try again in a few seconds."
              : "AI provider unavailable. Please try again.",
        }),
        {
          status: lastStatus === 429 ? 429 : 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(
      JSON.stringify({ reply: reply.replace(/—/g, " - ").trim(), provider: GEMINI_MODEL }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
