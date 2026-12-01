import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Clock,
  Command,
  Lock,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { runCommandQuery } from "../services/aiService";
import type {
  CampaignRecord,
  CommandQueryResult,
  ContextEntityRef,
  CreatorRecord,
  DealRecord,
  ModuleId,
  PayoutRecord,
  UserRole,
} from "../types";
import { formatINR } from "../utils/dataHealth";
import { AITrustLayer } from "./AITrustLayer";

interface CommandBarProps {
  open: boolean;
  onClose: () => void;
  currentRole: UserRole;
  creators: CreatorRecord[];
  campaigns: CampaignRecord[];
  deals: DealRecord[];
  payouts: PayoutRecord[];
  recentItems: Array<{ label: string; sub: string; ref?: ContextEntityRef; mod?: ModuleId }>;
  onNavigateModule: (mod: ModuleId) => void;
  onOpenContext: (ref: ContextEntityRef) => void;
  onToggleDarkMode: () => void;
  onToggleDensity: () => void;
  onCreateSampleDeal: () => void;
  onBatchApproveEligible: () => void;
}

const NL_EXAMPLES = [
  "campaigns under 60% margin",
  "payouts above 200000 pending",
  "signed deals for Dice Media",
];

export function CommandBar({
  open,
  onClose,
  currentRole,
  creators,
  campaigns,
  deals,
  payouts,
  recentItems,
  onNavigateModule,
  onOpenContext,
  onToggleDarkMode,
  onToggleDensity,
  onCreateSampleDeal,
  onBatchApproveEligible,
}: CommandBarProps) {
  const [query, setQuery] = useState("");
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [nlResult, setNlResult] = useState<CommandQueryResult | null>(null);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setAiError(null);
      setNlResult(null);
    }
  }, [open]);

  const canSeePayouts =
    currentRole === "Finance Manager" ||
    currentRole === "Talent Manager" ||
    currentRole === "Admin";
  const canSeeDeals =
    currentRole !== "Creative Producer";

  const actions = useMemo(() => {
    const list: Array<{
      id: string;
      label: string;
      hint: string;
      permitted: boolean;
      run: () => void;
    }> = [
      {
        id: "act-home",
        label: "Go to Role Home",
        hint: "Navigation",
        permitted: true,
        run: () => {
          onNavigateModule("home");
          onClose();
        },
      },
      {
        id: "act-data",
        label: "Jump to Data Health Center",
        hint: "Module",
        permitted: true,
        run: () => {
          onNavigateModule("data-health");
          onClose();
        },
      },
      {
        id: "act-rag",
        label: "Jump to Knowledge Assistant",
        hint: "Module",
        permitted: true,
        run: () => {
          onNavigateModule("knowledge-assistant");
          onClose();
        },
      },
      {
        id: "act-reports",
        label: "Jump to Auto-Reports (Waterfall & Calendar)",
        hint: "Module",
        permitted: true,
        run: () => {
          onNavigateModule("auto-reports");
          onClose();
        },
      },
      {
        id: "act-studio",
        label: "Jump to Content AI Studio",
        hint: "Module",
        permitted: true,
        run: () => {
          onNavigateModule("content-studio");
          onClose();
        },
      },
      {
        id: "act-create-deal",
        label: "Create Deal (New Brand Pitch)",
        hint: "Action · Sales",
        permitted: currentRole === "Sales / Deals Lead" || currentRole === "Admin",
        run: () => {
          onCreateSampleDeal();
          onClose();
        },
      },
      {
        id: "act-approve-payout",
        label: "Batch Approve Verified Payouts",
        hint: "Action · Finance",
        permitted: currentRole === "Finance Manager" || currentRole === "Admin",
        run: () => {
          onBatchApproveEligible();
          onClose();
        },
      },
      {
        id: "act-dark",
        label: "Toggle Dark / Light Theme",
        hint: "Preferences",
        permitted: true,
        run: () => {
          onToggleDarkMode();
          onClose();
        },
      },
      {
        id: "act-density",
        label: "Toggle Density (Comfortable / Compact)",
        hint: "Preferences",
        permitted: true,
        run: () => {
          onToggleDensity();
          onClose();
        },
      },
    ];
    return list;
  }, [
    currentRole,
    onBatchApproveEligible,
    onClose,
    onCreateSampleDeal,
    onNavigateModule,
    onToggleDarkMode,
    onToggleDensity,
  ]);

  const q = query.trim().toLowerCase();

  const matchedActions = useMemo(() => {
    if (!q) return actions.slice(0, 6);
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q)
    );
  }, [actions, q]);

  const matchedRecords = useMemo(() => {
    if (!q) return [];
    const results: Array<{
      id: string;
      title: string;
      subtitle: string;
      ref: ContextEntityRef;
    }> = [];

    for (const c of creators) {
      if (
        c.name.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.channel.toLowerCase().includes(q)
      ) {
        results.push({
          id: c.id,
          title: c.name,
          subtitle: `Creator · ${c.channel} · ${formatINR(c.baseRate)}`,
          ref: { type: "creator", id: c.id },
        });
      }
    }
    for (const cmp of campaigns) {
      if (
        cmp.name.toLowerCase().includes(q) ||
        cmp.brand.toLowerCase().includes(q) ||
        cmp.id.toLowerCase().includes(q)
      ) {
        results.push({
          id: cmp.id,
          title: cmp.name,
          subtitle: `Campaign · ${cmp.channel} · ${cmp.status}`,
          ref: { type: "campaign", id: cmp.id },
        });
      }
    }
    if (canSeeDeals) {
      for (const d of deals) {
        if (
          d.dealTitle.toLowerCase().includes(q) ||
          d.brand.toLowerCase().includes(q) ||
          d.id.toLowerCase().includes(q)
        ) {
          results.push({
            id: d.id,
            title: d.dealTitle,
            subtitle: `Deal · ${d.stage} · ${formatINR(d.contractValue)}`,
            ref: { type: "deal", id: d.id },
          });
        }
      }
    }
    if (canSeePayouts) {
      for (const p of payouts) {
        if (
          p.creatorName.toLowerCase().includes(q) ||
          p.invoiceNo.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q)
        ) {
          results.push({
            id: p.id,
            title: `${p.creatorName} (${p.invoiceNo})`,
            subtitle: `Payout · ${p.stage} · ${formatINR(p.amount)}`,
            ref: { type: "payout", id: p.id },
          });
        }
      }
    }

    return results.slice(0, 8);
  }, [q, creators, campaigns, deals, payouts, canSeeDeals, canSeePayouts]);

  const handleNaturalLanguageQuery = async (overrideQuery?: string) => {
    const text = (overrideQuery ?? query).trim();
    if (!text || loadingAI) return;
    if (overrideQuery) setQuery(overrideQuery);

    setAiError(null);
    setLoadingAI(true);
    try {
      const datasetSummary = {
        campaigns: campaigns.slice(0, 24).map((c) => {
          const linkedDeals = deals.filter((d) => d.campaignId === c.id);
          const rev =
            linkedDeals.reduce((s, d) => s + d.contractValue, 0) ||
            c.budget ||
            0;
          const dealIds = new Set(linkedDeals.map((d) => d.id));
          const cost =
            payouts
              .filter((p) => dealIds.has(p.dealId))
              .reduce((s, p) => s + p.amount, 0) + Math.round(rev * 0.22);
          const marginPct = rev > 0 ? Math.round(((rev - cost) / rev) * 100) : 0;
          return {
            id: c.id,
            name: c.name,
            brand: c.brand,
            channel: c.channel,
            status: c.status,
            revenue: rev,
            marginPct,
          };
        }),
        deals: canSeeDeals
          ? deals.slice(0, 20).map((d) => ({
              id: d.id,
              title: d.dealTitle,
              brand: d.brand,
              stage: d.stage,
              contractValue: d.contractValue,
            }))
          : [],
        payouts: canSeePayouts
          ? payouts.slice(0, 20).map((p) => ({
              id: p.id,
              creatorName: p.creatorName,
              amount: p.amount,
              stage: p.stage,
            }))
          : [],
        creators: creators.slice(0, 20).map((cr) => ({
          id: cr.id,
          name: cr.name,
          channel: cr.channel,
          baseRate: cr.baseRate,
        })),
      };

      const res = await runCommandQuery(text, currentRole, datasetSummary);
      setNlResult(res);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : "Failed to run AI query."
      );
    } finally {
      setLoadingAI(false);
    }
  };

  const nlMatchedRows = useMemo(() => {
    if (!nlResult) return [];
    const ids = new Set(nlResult.matchedIds);
    const out: Array<{
      id: string;
      label: string;
      detail: string;
      metric: string;
      ref: ContextEntityRef;
    }> = [];

    for (const c of campaigns) {
      if (ids.has(c.id)) {
        out.push({
          id: c.id,
          label: c.name,
          detail: `${c.brand} · ${c.channel} · ${c.status}`,
          metric: c.budget ? formatINR(c.budget) : "No budget",
          ref: { type: "campaign", id: c.id },
        });
      }
    }
    if (canSeeDeals) {
      for (const d of deals) {
        if (ids.has(d.id)) {
          out.push({
            id: d.id,
            label: d.dealTitle,
            detail: `${d.brand} · ${d.stage}`,
            metric: formatINR(d.contractValue),
            ref: { type: "deal", id: d.id },
          });
        }
      }
    }
    if (canSeePayouts) {
      for (const p of payouts) {
        if (ids.has(p.id)) {
          out.push({
            id: p.id,
            label: `${p.creatorName} (${p.invoiceNo})`,
            detail: `Payout · ${p.stage}`,
            metric: formatINR(p.amount),
            ref: { type: "payout", id: p.id },
          });
        }
      }
    }
    for (const cr of creators) {
      if (ids.has(cr.id)) {
        out.push({
          id: cr.id,
          label: cr.name,
          detail: `Creator · ${cr.channel}`,
          metric: formatINR(cr.baseRate),
          ref: { type: "creator", id: cr.id },
        });
      }
    }
    return out;
  }, [nlResult, campaigns, deals, payouts, creators, canSeeDeals, canSeePayouts]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[9500] flex items-start justify-center pt-[10vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#06281B]/45 backdrop-blur-xs"
            aria-hidden="true"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Global Command Bar"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 w-full max-w-2xl bg-white dark:bg-[#092217] border border-[#0A5C3A]/20 dark:border-[#34D27B]/25 rounded-2xl shadow-2xl overflow-hidden"
          >
            {/* Search & NL Input */}
            <div className="px-4 py-3 border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15 flex items-center gap-3">
              <Search className="w-4 h-4 text-[#12A150] shrink-0" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && query.trim().split(/\s+/).length >= 2) {
                    e.preventDefault();
                    handleNaturalLanguageQuery();
                  }
                }}
                placeholder="Search records, run actions, or ask Greenroom AI (e.g. campaigns under 60% margin)..."
                className="flex-1 bg-transparent text-sm text-[#06281B] dark:text-[#ECFDF5] placeholder:text-[#3C5F4F]/60 dark:placeholder:text-[#86BFA3]/60 focus:outline-none"
              />
              {query.trim() && (
                <button
                  type="button"
                  onClick={() => handleNaturalLanguageQuery()}
                  disabled={loadingAI}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#12A150] hover:bg-[#0A5C3A] text-white text-xs font-medium whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {loadingAI ? "Interpreting..." : "Ask Greenroom AI"}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-1 rounded text-[#3C5F4F] hover:text-[#06281B] dark:text-[#86BFA3]"
                aria-label="Close command bar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-4 space-y-4">
              {/* NL Examples */}
              {!nlResult && !loadingAI && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-[#3C5F4F] dark:text-[#86BFA3]">
                    Try NL query:
                  </span>
                  {NL_EXAMPLES.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => handleNaturalLanguageQuery(ex)}
                      className="px-2.5 py-1 rounded-md bg-[#F4FBF7] dark:bg-[#0D2D1F] border border-[#0A5C3A]/15 text-[#0A5C3A] dark:text-[#A7F3D0] hover:border-[#12A150] cursor-pointer"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              )}

              {loadingAI && (
                <div className="space-y-2 py-2">
                  <div className="h-4 w-2/3 rounded skeleton-green" />
                  <div className="h-10 w-full rounded-lg skeleton-green" />
                  <div className="h-10 w-full rounded-lg skeleton-green" />
                </div>
              )}

              {aiError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {aiError}
                </div>
              )}

              {/* Greenroom AI NL Filtered Table Result */}
              {nlResult && !loadingAI && (
                <div className="rounded-xl border border-[#12A150]/30 bg-[#F4FBF7]/80 dark:bg-[#0D2D1F] p-3.5 space-y-3">
                  <div className="text-xs font-medium text-[#06281B] dark:text-[#ECFDF5]">
                    {nlResult.interpretation}
                  </div>

                  {nlMatchedRows.length > 0 ? (
                    <div className="divide-y divide-[#0A5C3A]/10 dark:divide-[#34D27B]/15 bg-white dark:bg-[#092217] rounded-lg border border-[#0A5C3A]/15 overflow-hidden">
                      {nlMatchedRows.map((row) => (
                        <button
                          key={row.id}
                          type="button"
                          onClick={() => {
                            onOpenContext(row.ref);
                            onClose();
                          }}
                          className="w-full px-3 py-2 flex items-center justify-between gap-3 text-left text-xs hover:bg-[#F4FBF7] dark:hover:bg-[#0D2D1F] cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[#06281B] dark:text-[#ECFDF5] truncate">
                              {row.label}
                            </div>
                            <div className="text-[#3C5F4F] dark:text-[#86BFA3]">
                              {row.detail}
                            </div>
                          </div>
                          <span className="font-mono font-semibold text-[#12A150] tabular-nums shrink-0">
                            {row.metric}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
                      {nlResult.fallbackSuggestion}
                    </div>
                  )}

                  <AITrustLayer
                    compact
                    confidence={nlResult.confidence}
                    sources={[`${currentRole} permitted tables`]}
                    whyText={`Filtered ${nlResult.entityType} records strictly within your ${currentRole} permission scope using Greenroom AI natural-language parsing.`}
                  />
                </div>
              )}

              {/* Matching Records */}
              {matchedRecords.length > 0 && (
                <div>
                  <div className="text-[11px] font-semibold text-[#3C5F4F] dark:text-[#86BFA3] mb-1.5">
                    Matching Records ({currentRole} Scope)
                  </div>
                  <div className="space-y-1">
                    {matchedRecords.map((rec) => (
                      <button
                        key={rec.id}
                        type="button"
                        onClick={() => {
                          onOpenContext(rec.ref);
                          onClose();
                        }}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs hover:bg-[#F4FBF7] dark:hover:bg-[#0D2D1F] cursor-pointer"
                      >
                        <div>
                          <div className="font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                            {rec.title}
                          </div>
                          <div className="text-[#3C5F4F] dark:text-[#86BFA3]">
                            {rec.subtitle}
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#12A150]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Items */}
              {!q && recentItems.length > 0 && (
                <div>
                  <div className="text-[11px] font-semibold text-[#3C5F4F] dark:text-[#86BFA3] mb-1.5">
                    Recent
                  </div>
                  <div className="space-y-1">
                    {recentItems.slice(0, 4).map((item, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          if (item.ref) onOpenContext(item.ref);
                          if (item.mod) onNavigateModule(item.mod);
                          onClose();
                        }}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs hover:bg-[#F4FBF7] dark:hover:bg-[#0D2D1F] cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-[#3C5F4F]" />
                          <span className="font-medium text-[#06281B] dark:text-[#ECFDF5]">
                            {item.label}
                          </span>
                          <span className="text-[#3C5F4F] dark:text-[#86BFA3]">
                            · {item.sub}
                          </span>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#3C5F4F]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions & Navigation */}
              <div>
                <div className="text-[11px] font-semibold text-[#3C5F4F] dark:text-[#86BFA3] mb-1.5">
                  Actions & Navigation
                </div>
                <div className="space-y-1">
                  {matchedActions.map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      disabled={!act.permitted}
                      onClick={act.run}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs transition-colors ${
                        act.permitted
                          ? "hover:bg-[#F4FBF7] dark:hover:bg-[#0D2D1F] cursor-pointer"
                          : "opacity-50 cursor-not-allowed"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {act.permitted ? (
                          <Command className="w-3.5 h-3.5 text-[#12A150]" />
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-[#3C5F4F]" />
                        )}
                        <span className="font-medium text-[#06281B] dark:text-[#ECFDF5]">
                          {act.label}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#3C5F4F] dark:text-[#86BFA3]">
                        {act.permitted ? act.hint : `Restricted for ${currentRole}`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
