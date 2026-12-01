import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  FileText,
  Lock,
  Send,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  DOC_ACCESS_LABELS,
  ROLE_ACCESS_LEVELS,
  SYNTHETIC_DOCUMENTS,
} from "../data/mockData";
import { EASE_SMOOTH, SPRING_SNAPPY } from "../motion/variants";
import { askKnowledgeAssistant } from "../services/aiService";
import type { ChatMessage, UserRole } from "../types";
import { AITrustLayer, VisibleToTag } from "./AITrustLayer";
import { MagneticButton } from "./MagneticButton";
import { TiltCard } from "./TiltCard";

interface KnowledgeAssistantProps {
  currentRole: UserRole;
  onTrackRagResponse: (hasCitations: boolean, restrictedBlocked: boolean) => void;
  onRequestAccess: (resourceTitle: string, accessLevel: string) => void;
}

const SAMPLE_PROMPTS = [
  "What is the approval threshold for creator payouts above ₹2,00,000?",
  "What is Rohan Mehta's base per-sketch retainer fee and agency commission?",
  "What are the guaranteed views SLA and creator fee ceiling for Zomato Match Day?",
  "What hook formulas and posting times perform best for FilterCopy dating sketches?",
  "What is Pocket Aces' quarterly net revenue forecast for 2028?",
];

function TypewriterText({
  text,
  animateTyping,
}: {
  text: string;
  animateTyping: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const [visibleChars, setVisibleChars] = useState(
    animateTyping && !reducedMotion ? 0 : text.length
  );

  useEffect(() => {
    if (!animateTyping || reducedMotion) {
      setVisibleChars(text.length);
      return;
    }
    setVisibleChars(0);
    const step = Math.max(2, Math.ceil(text.length / 45));
    const timer = window.setInterval(() => {
      setVisibleChars((prev) => {
        const next = prev + step;
        if (next >= text.length) {
          window.clearInterval(timer);
          return text.length;
        }
        return next;
      });
    }, 18);
    return () => window.clearInterval(timer);
  }, [text, animateTyping, reducedMotion]);

  return <span className="whitespace-pre-wrap">{text.slice(0, visibleChars)}</span>;
}

export function KnowledgeAssistant({
  currentRole,
  onTrackRagResponse,
  onRequestAccess,
}: KnowledgeAssistantProps) {
  const reducedMotion = useReducedMotion();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "assistant",
      text: "Ask a question about contracts, brand briefs, pitch decks, or payout policies. Retrieval is filtered by your active role before calling Greenroom AI.",
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      roleAtTime: currentRole,
      confidence: "High",
      grounded: true,
    },
  ]);
  const [latestTypedId, setLatestTypedId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allowedLevels = ROLE_ACCESS_LEVELS[currentRole];
  const accessibleDocs = useMemo(
    () =>
      SYNTHETIC_DOCUMENTS.filter((d) => allowedLevels.includes(d.accessLevel)),
    [allowedLevels]
  );
  const hiddenDocs = useMemo(
    () =>
      SYNTHETIC_DOCUMENTS.filter((d) => !allowedLevels.includes(d.accessLevel)),
    [allowedLevels]
  );

  const lastAssistantWithSources = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].sender === "assistant" && messages[i].sourcesUsed?.length) {
        return messages[i];
      }
    }
    return null;
  }, [messages]);

  const handleSend = async (promptText?: string) => {
    const query = (promptText ?? input).trim();
    if (!query || loading) return;

    setError(null);
    if (!promptText) setInput("");

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      roleAtTime: currentRole,
    };

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const result = await askKnowledgeAssistant(query, currentRole);
      const id = `a-${Date.now()}`;
      const assistantMsg: ChatMessage = {
        id,
        sender: "assistant",
        text: result.answer,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        roleAtTime: currentRole,
        restrictedWarning: result.restrictedWarning,
        grounded: result.grounded,
        confidence: result.confidence,
        sourcesUsed: result.sourcesUsed,
      };
      setLatestTypedId(id);
      setMessages((prev) => [...prev, assistantMsg]);
      onTrackRagResponse(
        result.sourcesUsed.length > 0,
        result.restrictedWarning
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to query Knowledge Assistant."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Main Chat Column */}
      <div className="xl:col-span-8 bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl flex flex-col min-h-[600px]">
        <div className="px-5 py-4 border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              Permission-Gated Studio Knowledge Chat
            </h2>
            <p className="text-xs text-[#3C5F4F] dark:text-[#86BFA3] mt-0.5">
              Active Role:{" "}
              <span className="font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                {currentRole}
              </span>{" "}
              · Access scopes: {allowedLevels.join(", ")}
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-[#0A5C3A] dark:text-[#A7F3D0] font-medium">
            {accessibleDocs.length} accessible · {hiddenDocs.length} hidden
          </div>
        </div>

        {/* Sample Prompts */}
        <div className="px-5 py-3 border-b border-[#0A5C3A]/10 dark:border-[#34D27B]/15 bg-[#F4FBF7]/80 dark:bg-[#0D2D1F]">
          <div className="text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3] mb-2">
            Test role permissions & citations:
          </div>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_PROMPTS.map((q) => (
              <motion.button
                key={q}
                type="button"
                whileHover={reducedMotion ? undefined : { y: -1 }}
                whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                onClick={() => handleSend(q)}
                disabled={loading}
                className="text-left text-xs px-3 py-1.5 rounded-lg bg-white dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 text-[#06281B] dark:text-[#ECFDF5] hover:border-[#12A150] hover:text-[#0A5C3A] dark:hover:text-[#A7F3D0] transition-colors cursor-pointer disabled:opacity-50"
              >
                {q}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[480px]">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 12, scale: 0.98 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.24, ease: EASE_SMOOTH }}
                className={`flex flex-col ${
                  msg.sender === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-2xl rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    msg.sender === "user"
                      ? "bg-[#0A5C3A] text-white shadow-sm shadow-[#0A5C3A]/15"
                      : msg.restrictedWarning
                        ? "bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/50 text-amber-950 dark:text-amber-100"
                        : "bg-[#F4FBF7] dark:bg-[#0D2D1F] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 text-[#06281B] dark:text-[#ECFDF5]"
                  }`}
                >
                  {msg.restrictedWarning && (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 mb-1.5">
                      <ShieldAlert className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                      Restricted Document Access Blocked
                    </div>
                  )}

                  {msg.sender === "assistant" && msg.id === latestTypedId ? (
                    <TypewriterText text={msg.text} animateTyping />
                  ) : (
                    <div className="whitespace-pre-wrap">{msg.text}</div>
                  )}

                  {msg.sourcesUsed && msg.sourcesUsed.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-[#0A5C3A]/12 dark:border-[#34D27B]/20 space-y-1">
                      <div className="text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3]">
                        Cited Documents:
                      </div>
                      {msg.sourcesUsed.map((s) => (
                        <div
                          key={s.docId}
                          className="text-xs text-[#0A5C3A] dark:text-[#A7F3D0] font-semibold"
                        >
                          {s.docTitle} · {s.accessLevel}
                        </div>
                      ))}
                    </div>
                  )}

                  {msg.sender === "assistant" && msg.id !== "welcome" && (
                    <AITrustLayer
                      confidence={
                        msg.confidence ??
                        (msg.restrictedWarning || !msg.grounded ? "Low" : "High")
                      }
                      sources={
                        msg.sourcesUsed?.map((s) => s.docTitle) ?? [
                          `${msg.roleAtTime} permission gate`,
                        ]
                      }
                      whyText={
                        msg.restrictedWarning
                          ? `Requested facts belong to a document scope outside ${msg.roleAtTime}. You can request temporary access from Admin.`
                          : msg.grounded
                            ? `Retrieved from ${msg.sourcesUsed?.length ?? 0} verified studio document chunk(s) permitted for ${msg.roleAtTime}.`
                            : "No permitted studio document matched this query with sufficient evidence; AI refused to guess."
                      }
                    />
                  )}
                </div>
                <span className="mt-1 text-xs text-[#3C5F4F]/75 dark:text-[#86BFA3]/75 tabular-nums">
                  {msg.roleAtTime} · {msg.timestamp}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>

          {loading && (
            <div className="space-y-2 max-w-md">
              <div className="h-3 w-40 rounded skeleton-green" />
              <div className="h-14 w-full rounded-xl skeleton-green" />
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg border border-red-200 dark:border-red-800/60 bg-red-50 dark:bg-red-950/40 text-sm text-red-800 dark:text-red-200">
              {error}
            </div>
          )}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-4 border-t border-[#0A5C3A]/12 dark:border-[#34D27B]/15 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask as ${currentRole}...`}
            className="flex-1 px-3.5 py-2 text-sm border border-[#0A5C3A]/20 dark:border-[#34D27B]/25 rounded-lg bg-white dark:bg-[#061810] text-[#06281B] dark:text-[#ECFDF5] placeholder:text-[#3C5F4F]/60 dark:placeholder:text-[#86BFA3]/60 focus:outline-none focus:ring-2 focus:ring-[#34D27B]"
          />
          <MagneticButton
            type="submit"
            loading={loading}
            disabled={!input.trim()}
          >
            <Send className="w-4 h-4" />
            Ask
          </MagneticButton>
        </form>
      </div>

      {/* Right Column: Permission-Aware Cards & Sources Used */}
      <div className="xl:col-span-4 space-y-6">
        <section className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              Permission Gate Summary
            </h3>
            <span className="font-mono text-xs font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
              {hiddenDocs.length} hidden
            </span>
          </div>
          <p className="text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
            Out of {SYNTHETIC_DOCUMENTS.length} studio documents,{" "}
            <span className="font-semibold text-[#06281B] dark:text-[#ECFDF5] tabular-nums">
              {hiddenDocs.length} document(s)
            </span>{" "}
            are locked for{" "}
            <span className="font-semibold text-[#06281B] dark:text-[#ECFDF5]">
              {currentRole}
            </span>
            .
          </p>

          <div className="space-y-2 border-t border-[#0A5C3A]/12 dark:border-[#34D27B]/15 pt-3">
            {SYNTHETIC_DOCUMENTS.map((doc) => {
              const isAllowed = allowedLevels.includes(doc.accessLevel);
              return (
                <div
                  key={doc.id}
                  className={`p-2.5 rounded-lg border text-xs transition-all ${
                    isAllowed
                      ? "bg-[#F4FBF7]/60 dark:bg-[#0D2D1F]/70 border-[#0A5C3A]/12 dark:border-[#34D27B]/20"
                      : "bg-[#F4FBF7]/30 dark:bg-[#061810]/60 border-dashed border-[#0A5C3A]/20 dark:border-[#34D27B]/20"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <AnimatePresence mode="wait" initial={false}>
                        {isAllowed ? (
                          <motion.span
                            key="unlocked"
                            initial={
                              reducedMotion
                                ? undefined
                                : { scale: 0.6, rotate: -15 }
                            }
                            animate={{ scale: 1, rotate: 0 }}
                            exit={reducedMotion ? undefined : { scale: 0.6 }}
                            transition={SPRING_SNAPPY}
                            className="mt-0.5 shrink-0"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-[#12A150] dark:text-[#34D27B]" />
                          </motion.span>
                        ) : (
                          <motion.span
                            key="locked"
                            initial={
                              reducedMotion
                                ? undefined
                                : { scale: 0.6, rotate: 15 }
                            }
                            animate={{ scale: 1, rotate: 0 }}
                            exit={reducedMotion ? undefined : { scale: 0.6 }}
                            transition={SPRING_SNAPPY}
                            className="mt-0.5 shrink-0"
                          >
                            <Lock className="w-3.5 h-3.5 text-[#3C5F4F] dark:text-[#86BFA3]" />
                          </motion.span>
                        )}
                      </AnimatePresence>

                      <div className="min-w-0">
                        <div className="font-medium text-[#06281B] dark:text-[#ECFDF5] truncate">
                          {doc.title}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <VisibleToTag
                            roles={DOC_ACCESS_LABELS[doc.accessLevel]}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {!isAllowed && (
                    <div className="mt-2 pt-2 border-t border-[#0A5C3A]/10 dark:border-[#34D27B]/15 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#3C5F4F] dark:text-[#86BFA3] blur-[2.5px] select-none truncate">
                        {doc.content.slice(0, 52)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onRequestAccess(doc.title, doc.accessLevel)
                        }
                        className="text-[11px] font-semibold text-[#12A150] dark:text-[#34D27B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Request access
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Sources Used Panel */}
        <section className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-3 overflow-hidden">
          <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
            Sources Used in Latest Answer
          </h3>
          {lastAssistantWithSources?.sourcesUsed?.length ? (
            <AnimatePresence mode="popLayout">
              <div className="space-y-3">
                {lastAssistantWithSources.sourcesUsed.map((src, idx) => (
                  <motion.div
                    key={`${lastAssistantWithSources.id}-${src.docId}`}
                    initial={
                      reducedMotion ? { opacity: 0 } : { opacity: 0, x: 32 }
                    }
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 24 }}
                    transition={{
                      ...SPRING_SNAPPY,
                      delay: idx * 0.08,
                    }}
                  >
                    <TiltCard className="p-3 rounded-lg bg-[#F4FBF7] dark:bg-[#0D2D1F] border border-[#12A150]/25 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                        <FileText className="w-3.5 h-3.5 text-[#12A150] dark:text-[#34D27B] shrink-0" />
                        <span>{src.docTitle}</span>
                      </div>
                      <VisibleToTag
                        roles={DOC_ACCESS_LABELS[src.accessLevel]}
                      />
                      <p className="text-xs text-[#3C5F4F] dark:text-[#86BFA3] leading-relaxed">
                        "{src.snippet}"
                      </p>
                    </TiltCard>
                  </motion.div>
                ))}
              </div>
            </AnimatePresence>
          ) : (
            <p className="text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
              Ask a question covered by your accessible documents to inspect retrieved source snippets here.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
