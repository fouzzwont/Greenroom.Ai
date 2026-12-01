import dotenv from "dotenv";
dotenv.config();

import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const PRIMARY_MODEL = "gemini-4-hydrogen";
const FALLBACK_MODEL = "gemini-3.1-flash-lite";

function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in environment secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "pocket-aces-ai-operating-layer",
      },
    },
  });
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand") ||
    msg.includes("ECONNRESET") ||
    msg.includes("ETIMEDOUT") ||
    msg.includes("UPSTREAM_TIMEOUT")
  );
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`UPSTREAM_TIMEOUT: ${label} exceeded ${ms}ms`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function extractJson<T>(rawText: string | undefined, fallback: T): T {
  const trimmed = (rawText ?? "").trim();
  if (!trimmed) return fallback;

  const fenceStripped = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(fenceStripped) as T;
  } catch {
    const firstBracket = fenceStripped.search(/[\[{]/);
    const lastSquare = fenceStripped.lastIndexOf("]");
    const lastCurly = fenceStripped.lastIndexOf("}");
    const lastBracket = Math.max(lastSquare, lastCurly);
    if (firstBracket !== -1 && lastBracket > firstBracket) {
      return JSON.parse(fenceStripped.slice(firstBracket, lastBracket + 1)) as T;
    }
    throw new SyntaxError("Model returned invalid JSON output.");
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithRetry(
  ai: GoogleGenAI,
  params: {
    contents: string;
    config: Record<string, unknown>;
    preferFastLite?: boolean;
    timeoutMs?: number;
  }
) {
  const liteConfig = { ...params.config };
  delete liteConfig.thinkingConfig;

  const attemptSequence: Array<{
    model: string;
    config: Record<string, unknown>;
    timeoutMs: number;
  }> = params.preferFastLite
    ? [
        { model: FALLBACK_MODEL, config: liteConfig, timeoutMs: 9000 },
        { model: FALLBACK_MODEL, config: liteConfig, timeoutMs: 10000 },
        { model: PRIMARY_MODEL, config: params.config, timeoutMs: 12000 },
      ]
    : [
        { model: PRIMARY_MODEL, config: params.config, timeoutMs: params.timeoutMs ?? 14000 },
        { model: FALLBACK_MODEL, config: liteConfig, timeoutMs: 10000 },
        { model: FALLBACK_MODEL, config: liteConfig, timeoutMs: 10000 },
      ];

  let lastError: unknown;

  for (let i = 0; i < attemptSequence.length; i++) {
    const { model, config, timeoutMs } = attemptSequence[i];
    try {
      return await withTimeout(
        ai.models.generateContent({
          model,
          contents: params.contents,
          config,
        }),
        timeoutMs,
        model
      );
    } catch (err) {
      lastError = err;
      if (!isTransientError(err) || i === attemptSequence.length - 1) {
        throw err;
      }
      await sleep(350 * (i + 1));
    }
  }

  throw lastError;
}

function parseAiError(err: unknown): { status: number; message: string } {
  const rawMsg = err instanceof Error ? err.message : String(err);

  if (rawMsg.includes("GEMINI_API_KEY")) {
    return {
      status: 500,
      message: "GEMINI_API_KEY is not configured. Add it to your .env file to enable Greenroom AI.",
    };
  }
  if (rawMsg.includes("403") || rawMsg.includes("PERMISSION_DENIED") || rawMsg.includes("API_KEY_INVALID")) {
    return {
      status: 403,
      message: "The AI provider rejected the API key (403/400). Check GEMINI_API_KEY in your .env file.",
    };
  }
  if (rawMsg.includes("429") || rawMsg.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message: "Greenroom AI hit the provider rate limit (429). Please retry in a moment.",
    };
  }
  if (rawMsg.includes("UPSTREAM_TIMEOUT")) {
    return {
      status: 504,
      message: "Greenroom AI took too long to respond and timed out. Please retry in a moment.",
    };
  }
  if (rawMsg.includes("503") || rawMsg.includes("UNAVAILABLE") || rawMsg.includes("high demand")) {
    return {
      status: 503,
      message: "Greenroom AI is temporarily experiencing high demand (503). Please click again in a few seconds.",
    };
  }

  // Unwrap JSON error payload if present
  try {
    const parsed = JSON.parse(rawMsg) as { error?: { code?: number; message?: string } };
    if (parsed?.error?.message) {
      return {
        status: parsed.error.code || 500,
        message: parsed.error.message,
      };
    }
  } catch {
    // plain string error
  }

  return {
    status: 500,
    message: rawMsg || "Failed to process AI request.",
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // 1. Data Health Center: Suggest Merges
  app.post("/api/ai/suggest-merges", async (req, res) => {
    try {
      const { tableName, candidatePairs } = req.body as {
        tableName: string;
        candidatePairs: Array<{
          pairId: string;
          reasonHint: string;
          recordA: Record<string, unknown>;
          recordB: Record<string, unknown>;
        }>;
      };

      if (!tableName || !Array.isArray(candidatePairs) || candidatePairs.length === 0) {
        res.status(400).json({ error: "tableName and candidatePairs are required." });
        return;
      }

      const validPairs = candidatePairs
        .filter((p) => p && p.pairId && p.recordA && p.recordB)
        .slice(0, 12);

      if (validPairs.length === 0) {
        res.status(400).json({ error: "No valid candidate pairs with complete records were provided." });
        return;
      }

      const ai = getAIClient();
      const prompt = `You are an ERP data stewardship analyst for Pocket Aces.
Analyze these duplicate candidate pairs from the "${tableName}" table.
For each pair: set pairId exactly as given, shouldMerge (boolean), confidence (0-100 integer), keepRecord ("A" or "B" strictly), canonicalName, rationale (1 short sentence under 16 words), and mergedSummary (1 short phrase under 14 words).

Pairs:
${JSON.stringify(validPairs)}`;

      const response = await generateWithRetry(ai, {
        contents: prompt,
        preferFastLite: true,
        timeoutMs: 12000,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                pairId: { type: Type.STRING },
                shouldMerge: { type: Type.BOOLEAN },
                confidence: { type: Type.INTEGER },
                keepRecord: { type: Type.STRING, enum: ["A", "B"] },
                canonicalName: { type: Type.STRING },
                rationale: { type: Type.STRING },
                mergedSummary: { type: Type.STRING },
              },
              required: [
                "pairId",
                "shouldMerge",
                "confidence",
                "keepRecord",
                "canonicalName",
                "rationale",
                "mergedSummary",
              ],
            },
          },
        },
      });

      const suggestions = extractJson(response.text, []);
      res.json({ suggestions });
    } catch (err) {
      console.error("[/api/ai/suggest-merges error]", err);
      const parsed = parseAiError(err);
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  // 2. Knowledge Assistant: Permission-Gated RAG Answer
  app.post("/api/ai/rag-chat", async (req, res) => {
    try {
      const { question, role, retrievedChunks } = req.body as {
        question: string;
        role: string;
        retrievedChunks: Array<{
          docId: string;
          docTitle: string;
          accessLevel: string;
          snippet: string;
        }>;
      };

      if (!question || !role) {
        res.status(400).json({ error: "question and role are required." });
        return;
      }

      if (!Array.isArray(retrievedChunks) || retrievedChunks.length === 0) {
        res.json({
          answer:
            "I could not find relevant information in the documents accessible to your current role. Please check if the topic belongs to a restricted folder or rephrase your question.",
          citedDocIds: [],
          grounded: false,
        });
        return;
      }

      const ai = getAIClient();
      const contextBlock = retrievedChunks
        .map(
          (c, i) =>
            `[Source ${i + 1}] Document ID: ${c.docId} | Title: "${c.docTitle}" | Access: ${c.accessLevel}\n${c.snippet}`
        )
        .join("\n\n---\n\n");

      const response = await generateWithRetry(ai, {
        contents: `User Role: ${role}
User Question: ${question}

Accessible Document Excerpts:
${contextBlock}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: `You are the Pocket Aces Knowledge Assistant.
Answer the user's question STRICTLY using ONLY the "Accessible Document Excerpts" provided in the prompt.
Rules:
1. Never use external knowledge or guess.
2. If the exact answer is not explicitly present in the provided excerpts, set "grounded" to false and state clearly: "This information is not available in the documents accessible to your role."
3. Cite exact document titles inline where facts come from, and return the matching docId values in "citedDocIds".
4. Keep the answer concise, structured, and factual (under 180 words).`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: { type: Type.STRING },
              citedDocIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              grounded: { type: Type.BOOLEAN },
            },
            required: ["answer", "citedDocIds", "grounded"],
          },
        },
      });

      const parsed = extractJson(response.text, {});
      res.json(parsed);
    } catch (err) {
      console.error("[/api/ai/rag-chat error]", err);
      const parsed = parseAiError(err);
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  // 3. Auto-Reports: Plain-English Executive Summary
  app.post("/api/ai/report-summary", async (req, res) => {
    try {
      const { pnlSummary, contentSummary, dataHealthContext } = req.body as {
        pnlSummary: Record<string, unknown>;
        contentSummary: Record<string, unknown>;
        dataHealthContext: Record<string, unknown>;
      };

      const ai = getAIClient();
      const response = await generateWithRetry(ai, {
        contents: `Generate a concise executive summary for Pocket Aces leadership based on these live cleaned metrics:

Campaign P&L Metrics:
${JSON.stringify(pnlSummary, null, 2)}

Content Performance Metrics:
${JSON.stringify(contentSummary, null, 2)}

Underlying Data Health:
${JSON.stringify(dataHealthContext, null, 2)}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            "You are a financial and content operations analyst at Pocket Aces. Write a crisp plain-English executive summary grounded strictly in the provided JSON numbers. Output structured JSON with a 2-sentence headline takeaway, 3 bullet insights (covering margin/revenue, content format ROI, and data/payout risk), and 2 concrete recommended actions. Use INR (₹) exactly as formatted.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              insights: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              recommendedActions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ["headline", "insights", "recommendedActions"],
          },
        },
      });

      res.json(extractJson(response.text, {}));
    } catch (err) {
      console.error("[/api/ai/report-summary error]", err);
      const parsed = parseAiError(err);
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  // 4. Content AI Studio: Research Brief, 5 Ideas, 3 Title/Thumbnails, Distribution Plan
  app.post("/api/ai/content-studio", async (req, res) => {
    try {
      const { topic, channelFocus } = req.body as {
        topic: string;
        channelFocus?: string;
      };

      if (!topic || !topic.trim()) {
        res.status(400).json({ error: "topic is required." });
        return;
      }

      const ai = getAIClient();
      const response = await generateWithRetry(ai, {
        contents: `Topic / Trend: ${topic.trim()}
Studio Brand / Channel Focus: ${channelFocus || "FilterCopy & Dice Media (Indian urban Gen-Z & millennial digital entertainment)"}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            "You are a Creative Development Lead at Pocket Aces (FilterCopy, Dice Media, Gobble). Generate a complete production-ready package for the given topic or trend: 1) a concise research brief (audience insight, cultural hook, brand sponsor fit), 2) exactly 5 distinct content ideas (title, format, logline/hook, estimated runtime), 3) exactly 3 YouTube/Reels title + thumbnail visual concept options with CTR angle, and 4) a platform distribution plan covering 4 platforms with optimal posting day/time and cross-promotion cadence.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              researchBrief: {
                type: Type.OBJECT,
                properties: {
                  audienceInsight: { type: Type.STRING },
                  culturalHook: { type: Type.STRING },
                  brandIntegrationFit: { type: Type.STRING },
                },
                required: ["audienceInsight", "culturalHook", "brandIntegrationFit"],
              },
              ideas: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    format: { type: Type.STRING },
                    hook: { type: Type.STRING },
                    runtime: { type: Type.STRING },
                  },
                  required: ["id", "title", "format", "hook", "runtime"],
                },
              },
              titleThumbnails: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    thumbnailConcept: { type: Type.STRING },
                    ctrAngle: { type: Type.STRING },
                  },
                  required: ["title", "thumbnailConcept", "ctrAngle"],
                },
              },
              distributionPlan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    platform: { type: Type.STRING },
                    timing: { type: Type.STRING },
                    cadenceNote: { type: Type.STRING },
                  },
                  required: ["platform", "timing", "cadenceNote"],
                },
              },
            },
            required: ["researchBrief", "ideas", "titleThumbnails", "distributionPlan"],
          },
        },
      });

      res.json(extractJson(response.text, {}));
    } catch (err) {
      console.error("[/api/ai/content-studio error]", err);
      const parsed = parseAiError(err);
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  // 5. Global Command Bar: Natural-language ERP query interpreter
  app.post("/api/ai/command-query", async (req, res) => {
    try {
      const { query, role, datasetSummary } = req.body as {
        query: string;
        role: string;
        datasetSummary: Record<string, unknown>;
      };

      if (!query || !query.trim()) {
        res.status(400).json({ error: "query is required." });
        return;
      }

      const ai = getAIClient();
      const response = await generateWithRetry(ai, {
        preferFastLite: true,
        timeoutMs: 12000,
        contents: `Active User Role: ${role}
Natural-language query: "${query.trim()}"

Accessible studio records (use ONLY these IDs):
${JSON.stringify(datasetSummary)}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            "You are the Greenroom AI Command Bar interpreter for a digital media studio ERP. Interpret the user's natural-language query against the provided accessible records ONLY. Return JSON containing: 1) entityType ('campaigns' | 'deals' | 'payouts' | 'creators' | 'mixed'), 2) matchedIds (array of exact record IDs from the provided dataset matching the query, up to 12), 3) interpretation (one clear sentence explaining how the query was filtered), 4) confidence ('High' | 'Medium' | 'Low'), and 5) fallbackSuggestion (if no records match or the request is outside available data, explain clearly and suggest a concrete next query).",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              entityType: { type: Type.STRING },
              matchedIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              interpretation: { type: Type.STRING },
              confidence: { type: Type.STRING },
              fallbackSuggestion: { type: Type.STRING },
            },
            required: [
              "entityType",
              "matchedIds",
              "interpretation",
              "confidence",
              "fallbackSuggestion",
            ],
          },
        },
      });

      res.json(extractJson(response.text, {}));
    } catch (err) {
      console.error("[/api/ai/command-query error]", err);
      const parsed = parseAiError(err);
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  // 6. Context Side Panel: Entity AI Summary
  app.post("/api/ai/entity-summary", async (req, res) => {
    try {
      const { entityType, entity, relatedSummary, role } = req.body as {
        entityType: string;
        entity: Record<string, unknown>;
        relatedSummary: Record<string, unknown>;
        role: string;
      };

      const ai = getAIClient();
      const response = await generateWithRetry(ai, {
        contents: `User Role: ${role}
Entity Type: ${entityType}
Record:
${JSON.stringify(entity, null, 2)}

Related Context:
${JSON.stringify(relatedSummary, null, 2)}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            "You are Greenroom AI's context panel analyst. Write a concise 2-sentence status & risk brief strictly grounded in the provided record and related context. Return JSON with summary (string), confidence ('High' | 'Medium' | 'Low'), ruleBasis (short string naming the rule or records used), and nextAction (one concrete next step).",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              confidence: { type: Type.STRING },
              ruleBasis: { type: Type.STRING },
              nextAction: { type: Type.STRING },
            },
            required: ["summary", "confidence", "ruleBasis", "nextAction"],
          },
        },
      });

      res.json(extractJson(response.text, {}));
    } catch (err) {
      console.error("[/api/ai/entity-summary error]", err);
      const parsed = parseAiError(err);
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Pocket Aces AI Operating Layer running at http://localhost:${PORT}`);
  });
}

startServer();
