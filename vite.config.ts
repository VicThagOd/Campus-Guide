import { defineConfig, loadEnv, Plugin } from "vite";
import path from "path";
import https from "https";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

function postJsonIpv4(hostname: string, reqPath: string, headers: Record<string, string>, payload: unknown, timeoutMs = 8000): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const req = https.request(
      {
        hostname,
        path: reqPath,
        method: "POST",
        family: 4,
        timeout: timeoutMs,
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(data),
          ...headers,
        },
      },
      (res) => {
        let raw = "";
        res.on("data", (c) => (raw += c));
        res.on("end", () => resolve({ status: res.statusCode || 500, body: raw }));
      }
    );
    req.on("timeout", () => {
      req.destroy(new Error("Request timeout"));
    });
    req.on("error", reject);
    req.write(data);
    req.end();
  });
}

function tammyDevApiPlugin(): Plugin {
  return {
    name: "tammy-dev-api",
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), "");
      server.middlewares.use("/api/tammy-chat", async (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.end("Method Not Allowed");
          return;
        }
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");

          const userMessage = String(body.message || "").trim();
          const image = body.image && body.image.data && body.image.mimeType ? body.image : null;
          const subject = String(body.subject || "").trim();
          const topic = String(body.topic || "").trim();
          const studentName = String(body.studentName || "").trim();
          const ctxQ = body.contextQuestion;
          const history: Array<{ sender: string; text: string }> = Array.isArray(body.history)
            ? body.history.slice(-6)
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
          ].filter(Boolean).join("\n");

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

          const keys = [
            ...(env.GEMINI_API_KEYS || "").split(","),
            ...(env.GEMINI_API_KEY || "").split(","),
          ]
            .map((k) => k.trim())
            .filter((k, i, arr) => k.length > 0 && arr.indexOf(k) === i);

          let reply = "";
          const provider = "gemini-2.5-flash";

          // Single-model Gemini 2.5 Flash with round-robin multi-key rotation
          if (keys.length > 0) {
            const startIdx = Math.floor(Math.random() * keys.length);
            for (let attempt = 0; attempt < keys.length; attempt++) {
              const apiKey = keys[(startIdx + attempt) % keys.length];
              try {
                const gRes = await postJsonIpv4(
                  "generativelanguage.googleapis.com",
                  `/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
                  {},
                  {
                    systemInstruction: { parts: [{ text: systemPrompt }] },
                    contents: geminiContents,
                    generationConfig: { temperature: 0.4, maxOutputTokens: 550 },
                  },
                  10000
                );
                if (gRes.status >= 200 && gRes.status < 300) {
                  const gData: any = JSON.parse(gRes.body);
                  const text = gData?.candidates?.[0]?.content?.parts?.[0]?.text || "";
                  if (text) {
                    reply = text;
                    break;
                  }
                }
              } catch {}
            }
          }

          res.setHeader("Content-Type", "application/json");
          if (reply) {
            res.end(JSON.stringify({ reply: reply.replace(/—/g, " - ").trim(), provider }));
          } else {
            res.statusCode = 502;
            res.end(JSON.stringify({ error: "Tammy AI provider unavailable. Please try again." }));
          }
        } catch (err: any) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: err?.message || "Server error" }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [
    tammyDevApiPlugin(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      devOptions: {
        enabled: false,
      },
      includeAssets: ["favicon.ico", "apple-touch-icon.png", "icon-*.png"],
      manifest: {
        name: "Campus Guide Post UTME",
        short_name: "Campus Guide",
        description: "Pass your Post UTME with confidence. Access past questions, take mock tests, and track your performance.",
        theme_color: "#2F4EA2",
        background_color: "#ffffff",
        display: "standalone",
        orientation: "portrait",
        scope: "/",
        start_url: "/",
        icons: [
          {
            src: "icon-72x72.png",
            sizes: "72x72",
            type: "image/png",
          },
          {
            src: "icon-96x96.png",
            sizes: "96x96",
            type: "image/png",
          },
          {
            src: "icon-128x128.png",
            sizes: "128x128",
            type: "image/png",
          },
          {
            src: "icon-144x144.png",
            sizes: "144x144",
            type: "image/png",
          },
          {
            src: "icon-152x152.png",
            sizes: "152x152",
            type: "image/png",
          },
          {
            src: "icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any maskable",
          },
          {
            src: "icon-384x384.png",
            sizes: "384x384",
            type: "image/png",
          },
          {
            src: "icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        navigateFallback: null,
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        importScripts: ["https://cdn.pushalert.co/sw-91191.js"],
        globPatterns: ["**/*.{ico,png,svg,woff2}"],
        globIgnores: ["**/jamb-*.js", "**/assets/jamb/**", "**/landing/**"],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/.*/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "supabase-cache",
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24,
              },
            },
          },
        ],
      },
    }),
  ],
  server: {
    host: true,
    port: 5173,
  },
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("data/jamb") || id.includes("data\\jamb")) {
            const match = id.match(/data[/\\]jamb[/\\]([^/\\]+)\.json/i);
            if (match) {
              return `jamb-${match[1]}`;
            }
            return "jamb-data";
          }
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});