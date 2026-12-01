import { ROLE_ACCESS_LEVELS, SYNTHETIC_DOCUMENTS } from "../data/mockData";
import type {
  CommandQueryResult,
  ConfidenceLevel,
  ContentStudioPackage,
  DataTableKey,
  DocumentChunk,
  EntityAISummary,
  MergeSuggestion,
  ReportSummaryResponse,
  SyntheticDocument,
  UserRole,
} from "../types";

const STOP_WORDS = new Set([
  "the", "is", "at", "which", "on", "a", "an", "and", "or", "for", "to", "in",
  "of", "what", "who", "how", "when", "where", "are", "was", "with", "can",
  "does", "do", "any", "about", "from", "by", "this", "that", "our", "we",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

export function chunkDocuments(docs: SyntheticDocument[]): DocumentChunk[] {
  const chunks: DocumentChunk[] = [];
  for (const doc of docs) {
    const sections = doc.content
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

    sections.forEach((section, idx) => {
      chunks.push({
        chunkId: `${doc.id}-C${idx + 1}`,
        docId: doc.id,
        docTitle: doc.title,
        docType: doc.docType,
        accessLevel: doc.accessLevel,
        chunkIndex: idx,
        text: section,
      });
    });
  }
  return chunks;
}

function scoreChunk(queryTokens: string[], chunk: DocumentChunk): number {
  if (queryTokens.length === 0) return 0;
  const hay = `${chunk.docTitle} ${chunk.docType} ${chunk.text}`.toLowerCase();
  let score = 0;
  for (const token of queryTokens) {
    if (hay.includes(token)) {
      score += chunk.docTitle.toLowerCase().includes(token) ? 3 : 1.5;
    }
  }
  return score / Math.sqrt(queryTokens.length + 1);
}

export interface RetrievalOutcome {
  accessibleDocs: SyntheticDocument[];
  hiddenDocs: SyntheticDocument[];
  topAccessibleChunks: DocumentChunk[];
  likelyRestrictedHit: boolean;
  restrictedMatchedTitles: string[];
}

export function retrievePermissionGatedChunks(
  question: string,
  role: UserRole
): RetrievalOutcome {
  const allowedLevels = ROLE_ACCESS_LEVELS[role];
  const accessibleDocs = SYNTHETIC_DOCUMENTS.filter((d) =>
    allowedLevels.includes(d.accessLevel)
  );
  const hiddenDocs = SYNTHETIC_DOCUMENTS.filter(
    (d) => !allowedLevels.includes(d.accessLevel)
  );

  // Filter chunks by user role BEFORE retrieval / AI call
  const accessibleChunks = chunkDocuments(accessibleDocs);
  const queryTokens = tokenize(question);

  const scoredAccessible = accessibleChunks
    .map((chunk) => ({ chunk, score: scoreChunk(queryTokens, chunk) }))
    .filter((item) => item.score > 0.6)
    .sort((a, b) => b.score - a.score);

  const topAccessibleChunks = scoredAccessible.slice(0, 5).map((s) => s.chunk);
  const bestAccessibleScore = scoredAccessible[0]?.score ?? 0;

  // Check if query targets restricted documents ONLY to return an accurate access-denied notice
  // (restricted text is NEVER forwarded to the AI provider)
  const hiddenChunks = chunkDocuments(hiddenDocs);
  const scoredHidden = hiddenChunks
    .map((chunk) => ({ chunk, score: scoreChunk(queryTokens, chunk) }))
    .filter((item) => item.score > 1.2)
    .sort((a, b) => b.score - a.score);

  const bestHiddenScore = scoredHidden[0]?.score ?? 0;
  const restrictedMatchedTitles = Array.from(
    new Set(scoredHidden.slice(0, 3).map((s) => s.chunk.docTitle))
  );

  const likelyRestrictedHit =
    hiddenDocs.length > 0 &&
    bestHiddenScore > 1.4 &&
    bestHiddenScore > bestAccessibleScore * 1.15;

  return {
    accessibleDocs,
    hiddenDocs,
    topAccessibleChunks,
    likelyRestrictedHit,
    restrictedMatchedTitles,
  };
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 35000);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const rawText = await response.text();
    let data: Record<string, unknown> = {};
    try {
      data = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
    } catch {
      if (!response.ok) {
        const cleanText = rawText.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
        throw new Error(
          `Request failed (${response.status}): ${cleanText.slice(0, 140) || response.statusText}`
        );
      }
      throw new Error("Server returned an unexpected non-JSON response.");
    }

    if (!response.ok) {
      throw new Error(
        (typeof data.error === "string" && data.error) ||
          `Request failed with status ${response.status}`
      );
    }

    return data as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("Greenroom AI request timed out after 35s. Please try again.");
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function requestMergeSuggestions(
  tableName: DataTableKey,
  candidatePairs: Array<{
    pairId: string;
    reasonHint: string;
    recordA: Record<string, unknown>;
    recordB: Record<string, unknown>;
  }>
): Promise<MergeSuggestion[]> {
  const result = await postJson<{
    suggestions: Array<{
      pairId: string;
      shouldMerge: boolean;
      confidence: number;
      keepRecord: string;
      canonicalName: string;
      rationale: string;
      mergedSummary: string;
    }>;
  }>("/api/ai/suggest-merges", { tableName, candidatePairs });

  const list = Array.isArray(result.suggestions) ? result.suggestions : [];

  return list
    .map((s) => {
      const pair = candidatePairs.find((p) => p.pairId === s.pairId);
      const recordAId = String(pair?.recordA?.id ?? s.pairId.split("__")[0] ?? "");
      const recordBId = String(pair?.recordB?.id ?? s.pairId.split("__")[1] ?? "");
      const keepRaw = String(s.keepRecord ?? "").trim();
      const keepRecord: "A" | "B" =
        keepRaw === "B" || (recordBId && keepRaw === recordBId) ? "B" : "A";

      return {
        pairId: s.pairId,
        table: tableName,
        recordAId,
        recordBId,
        shouldMerge: Boolean(s.shouldMerge),
        confidence: Number(s.confidence) || 0,
        keepRecord,
        canonicalName: String(s.canonicalName || recordAId),
        rationale: String(s.rationale || ""),
        mergedSummary: String(s.mergedSummary || ""),
        status: "pending" as const,
      };
    })
    .filter((s) => s.pairId && s.recordAId && s.recordBId);
}

export async function askKnowledgeAssistant(
  question: string,
  role: UserRole
): Promise<{
  answer: string;
  restrictedWarning: boolean;
  grounded: boolean;
  confidence: ConfidenceLevel;
  sourcesUsed: Array<{
    docId: string;
    docTitle: string;
    accessLevel: SyntheticDocument["accessLevel"];
    snippet: string;
  }>;
}> {
  const retrieval = retrievePermissionGatedChunks(question, role);

  if (retrieval.likelyRestrictedHit) {
    return {
      answer: `Access restricted for your current role (${role}). The documents matching this query require elevated permissions (${retrieval.restrictedMatchedTitles.join(", ")}). Use "Request access" on any locked document or switch roles.`,
      restrictedWarning: true,
      grounded: false,
      confidence: "High",
      sourcesUsed: [],
    };
  }

  if (retrieval.topAccessibleChunks.length === 0) {
    return {
      answer:
        "This information is not available in the documents accessible to your role. Next step: verify whether the topic belongs to a restricted folder or ask about an active campaign brief.",
      restrictedWarning: false,
      grounded: false,
      confidence: "Low",
      sourcesUsed: [],
    };
  }

  const aiResult = await postJson<{
    answer: string;
    citedDocIds: string[];
    grounded: boolean;
  }>("/api/ai/rag-chat", {
    question,
    role,
    retrievedChunks: retrieval.topAccessibleChunks.map((c) => ({
      docId: c.docId,
      docTitle: c.docTitle,
      accessLevel: c.accessLevel,
      snippet: c.text,
    })),
  });

  const citedSet = new Set(aiResult.citedDocIds ?? []);
  const usedChunks =
    citedSet.size > 0
      ? retrieval.topAccessibleChunks.filter((c) => citedSet.has(c.docId))
      : retrieval.topAccessibleChunks.slice(0, 2);

  const uniqueSources: Array<{
    docId: string;
    docTitle: string;
    accessLevel: SyntheticDocument["accessLevel"];
    snippet: string;
  }> = [];
  const seenDocs = new Set<string>();
  for (const chunk of usedChunks) {
    if (!seenDocs.has(chunk.docId)) {
      seenDocs.add(chunk.docId);
      uniqueSources.push({
        docId: chunk.docId,
        docTitle: chunk.docTitle,
        accessLevel: chunk.accessLevel,
        snippet: chunk.text,
      });
    }
  }

  const confidence: ConfidenceLevel = !aiResult.grounded
    ? "Low"
    : uniqueSources.length >= 2
      ? "High"
      : "Medium";

  return {
    answer: aiResult.answer,
    restrictedWarning: false,
    grounded: aiResult.grounded,
    confidence,
    sourcesUsed: aiResult.grounded ? uniqueSources : [],
  };
}

export async function generateReportSummary(
  pnlSummary: Record<string, unknown>,
  contentSummary: Record<string, unknown>,
  dataHealthContext: Record<string, unknown>
): Promise<ReportSummaryResponse> {
  const result = await postJson<{
    headline: string;
    insights: string[];
    recommendedActions: string[];
  }>("/api/ai/report-summary", {
    pnlSummary,
    contentSummary,
    dataHealthContext,
  });

  return {
    ...result,
    generatedAt: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

export async function generateContentStudioPackage(
  topic: string,
  channelFocus?: string
): Promise<ContentStudioPackage> {
  const result = await postJson<{
    researchBrief: ContentStudioPackage["researchBrief"];
    ideas: Array<{
      id: string;
      title: string;
      format: string;
      hook: string;
      runtime: string;
    }>;
    titleThumbnails: ContentStudioPackage["titleThumbnails"];
    distributionPlan: ContentStudioPackage["distributionPlan"];
  }>("/api/ai/content-studio", { topic, channelFocus });

  return {
    topic,
    generatedAt: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
    researchBrief: result.researchBrief,
    ideas: result.ideas.map((idea, idx) => ({
      ...idea,
      id: idea.id || `idea-${Date.now()}-${idx}`,
      topic,
    })),
    titleThumbnails: result.titleThumbnails,
    distributionPlan: result.distributionPlan,
  };
}

export async function runCommandQuery(
  query: string,
  role: UserRole,
  datasetSummary: Record<string, unknown>
): Promise<CommandQueryResult> {
  return postJson<CommandQueryResult>("/api/ai/command-query", {
    query,
    role,
    datasetSummary,
  });
}

export async function fetchEntityAISummary(
  entityType: string,
  entity: Record<string, unknown>,
  relatedSummary: Record<string, unknown>,
  role: UserRole
): Promise<EntityAISummary> {
  return postJson<EntityAISummary>("/api/ai/entity-summary", {
    entityType,
    entity,
    relatedSummary,
    role,
  });
}
