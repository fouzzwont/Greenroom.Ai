import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Merge,
  RotateCcw,
  Search,
  Sparkles,
  Undo2,
  Wrench,
  X,
} from "lucide-react";
import { INITIAL_SAVED_VIEWS } from "../data/mockData";
import { EASE_SMOOTH, SPRING_SNAPPY } from "../motion/variants";
import { requestMergeSuggestions } from "../services/aiService";
import type {
  CampaignRecord,
  ConfidenceLevel,
  ContextEntityRef,
  CreatorRecord,
  DataTableKey,
  DealRecord,
  MergeSuggestion,
  PayoutRecord,
  SavedTableView,
} from "../types";
import {
  detectCampaignsHealth,
  detectCreatorsHealth,
  detectDealsHealth,
  detectPayoutsHealth,
  formatINR,
} from "../utils/dataHealth";
import { AITrustLayer } from "./AITrustLayer";
import { CreatorAvatar, ShowThumbnail } from "./AvatarAndThumb";
import { GreenSkeleton } from "./GreenSkeleton";
import { HealthRing } from "./HealthRing";
import { MagneticButton } from "./MagneticButton";
import { TiltCard } from "./TiltCard";

interface DataHealthCenterProps {
  creators: CreatorRecord[];
  campaigns: CampaignRecord[];
  deals: DealRecord[];
  payouts: PayoutRecord[];
  mergeSuggestions: MergeSuggestion[];
  canUndoMerge: boolean;
  onUndoLastMerge: () => void;
  onSetSuggestions: (table: DataTableKey, suggestions: MergeSuggestion[]) => void;
  onApproveMerge: (suggestion: MergeSuggestion) => void;
  onRejectMerge: (pairId: string) => void;
  onRepairMissingField: (
    table: DataTableKey,
    rowId: string,
    field: string,
    value: string | number
  ) => void;
  onOpenContext: (ref: ContextEntityRef) => void;
  onTrackAiCall: () => void;
}

type RowFilter = "all" | "duplicates" | "missing";

function confidenceToLevel(pct: number): ConfidenceLevel {
  if (pct >= 85) return "High";
  if (pct >= 65) return "Medium";
  return "Low";
}

export function DataHealthCenter({
  creators,
  campaigns,
  deals,
  payouts,
  mergeSuggestions,
  canUndoMerge,
  onUndoLastMerge,
  onSetSuggestions,
  onApproveMerge,
  onRejectMerge,
  onRepairMissingField,
  onOpenContext,
  onTrackAiCall,
}: DataHealthCenterProps) {
  const reducedMotion = useReducedMotion();
  const [activeTable, setActiveTable] = useState<DataTableKey>("creators");
  const [filter, setFilter] = useState<RowFilter>("all");
  const [search, setSearch] = useState("");
  const [savedViews, setSavedViews] = useState<SavedTableView[]>(
    INITIAL_SAVED_VIEWS
  );
  const [activeViewId, setActiveViewId] = useState<string>("view-all");
  const [focusedRowIndex, setFocusedRowIndex] = useState<number>(-1);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [mergingPairId, setMergingPairId] = useState<string | null>(null);
  const [editingCell, setEditingCell] = useState<{
    rowId: string;
    field: string;
    value: string;
  } | null>(null);

  const healthByTable = useMemo(
    () => ({
      creators: detectCreatorsHealth(creators),
      campaigns: detectCampaignsHealth(campaigns),
      deals: detectDealsHealth(deals),
      payouts: detectPayoutsHealth(payouts),
    }),
    [creators, campaigns, deals, payouts]
  );

  const currentHealth = healthByTable[activeTable];

  const duplicateRowIds = useMemo(() => {
    const ids = new Set<string>();
    for (const c of currentHealth.candidates) {
      ids.add(c.recordAId);
      ids.add(c.recordBId);
    }
    return ids;
  }, [currentHealth]);

  const missingRowIdSet = useMemo(
    () => new Set(currentHealth.missingRowIds),
    [currentHealth]
  );

  const activeSuggestions = useMemo(
    () =>
      mergeSuggestions.filter(
        (s) => s.table === activeTable && s.status === "pending"
      ),
    [mergeSuggestions, activeTable]
  );

  const handleAnalyzeWithAI = async () => {
    setAiError(null);
    if (currentHealth.candidates.length === 0) return;

    setLoadingAi(true);
    try {
      const tableRecords: Record<string, Record<string, unknown>> = {};
      const list =
        activeTable === "creators"
          ? creators
          : activeTable === "campaigns"
            ? campaigns
            : activeTable === "deals"
              ? deals
              : payouts;
      for (const item of list) {
        tableRecords[item.id] = item as unknown as Record<string, unknown>;
      }

      const payloadPairs = currentHealth.candidates
        .map((cand) => ({
          pairId: cand.pairId,
          reasonHint: cand.reasonHint,
          recordA: tableRecords[cand.recordAId],
          recordB: tableRecords[cand.recordBId],
        }))
        .filter((pair) => pair.recordA && pair.recordB);

      if (payloadPairs.length === 0) {
        setLoadingAi(false);
        return;
      }

      const suggestions = await requestMergeSuggestions(activeTable, payloadPairs);
      onSetSuggestions(activeTable, suggestions);
      onTrackAiCall();
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : "Unable to generate merge suggestions."
      );
    } finally {
      setLoadingAi(false);
    }
  };

  const triggerApproveMerge = (sug: MergeSuggestion) => {
    if (reducedMotion) {
      onApproveMerge(sug);
      return;
    }
    setMergingPairId(sug.pairId);
    window.setTimeout(() => {
      onApproveMerge(sug);
      setMergingPairId(null);
    }, 340);
  };

  const renderIssueStatus = (rowId: string) => {
    const isDup = duplicateRowIds.has(rowId);
    const isMissing = missingRowIdSet.has(rowId);
    if (!isDup && !isMissing) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0A5C3A] dark:text-[#A7F3D0] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#12A150] dark:text-[#34D27B] shrink-0" />
          Clean
        </span>
      );
    }
    const parts: string[] = [];
    if (isDup) parts.push("Duplicate");
    if (isMissing) parts.push("Missing field");
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${
          isDup
            ? "text-amber-700 dark:text-amber-300"
            : "text-red-700 dark:text-red-300"
        }`}
      >
        <AlertTriangle
          className={`w-3.5 h-3.5 shrink-0 ${
            isDup
              ? "text-amber-600 dark:text-amber-400"
              : "text-red-600 dark:text-red-400"
          }`}
        />
        {parts.join(" · ")}
      </span>
    );
  };

  const renderMissingCell = (
    rowId: string,
    field: string,
    displayValue: string,
    placeholder: string
  ) => {
    const isEditing =
      editingCell?.rowId === rowId && editingCell?.field === field;

    if (isEditing) {
      return (
        <div
          className="flex items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <input
            type="text"
            value={editingCell.value}
            onChange={(e) =>
              setEditingCell({ ...editingCell, value: e.target.value })
            }
            onKeyDown={(e) => {
              if (e.key === "Enter" && editingCell.value.trim()) {
                const parsed =
                  field === "budget"
                    ? Number(editingCell.value.replace(/[^0-9]/g, ""))
                    : editingCell.value.trim();
                onRepairMissingField(activeTable, rowId, field, parsed);
                setEditingCell(null);
              } else if (e.key === "Escape") {
                setEditingCell(null);
              }
            }}
            placeholder={placeholder}
            className="w-32 px-2 py-1 text-xs border border-[#12A150] rounded bg-white dark:bg-[#061810] text-[#06281B] dark:text-[#ECFDF5] focus:outline-none focus:ring-2 focus:ring-[#34D27B]/40"
            autoFocus
          />
          <button
            type="button"
            onClick={() => {
              if (editingCell.value.trim()) {
                const parsed =
                  field === "budget"
                    ? Number(editingCell.value.replace(/[^0-9]/g, ""))
                    : editingCell.value.trim();
                onRepairMissingField(activeTable, rowId, field, parsed);
              }
              setEditingCell(null);
            }}
            className="p-1 text-[#12A150] hover:bg-[#A7F3D0]/40 rounded"
            title="Save value"
          >
            <Check className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setEditingCell(null)}
            className="p-1 text-[#3C5F4F] dark:text-[#86BFA3] hover:bg-[#F4FBF7] dark:hover:bg-[#0D2D1F] rounded"
            title="Cancel"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      );
    }

    if (!displayValue || displayValue === "—") {
      return (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setEditingCell({ rowId, field, value: "" });
          }}
          className="inline-flex items-center gap-1 text-xs font-medium text-red-700 dark:text-red-300 hover:text-[#0A5C3A] dark:hover:text-[#A7F3D0] underline decoration-dotted underline-offset-4 whitespace-nowrap cursor-pointer"
        >
          <Wrench className="w-3 h-3" />
          Fill missing
        </button>
      );
    }

    return (
      <span
        onDoubleClick={(e) => {
          e.stopPropagation();
          setEditingCell({ rowId, field, value: displayValue });
        }}
        title="Double-click to inline edit"
        className="text-[#06281B]/85 dark:text-[#ECFDF5]/85"
      >
        {displayValue}
      </span>
    );
  };

  const q = search.trim().toLowerCase();

  const filteredCreators = useMemo(() => {
    return creators.filter((c) => {
      if (filter === "duplicates" && !duplicateRowIds.has(c.id)) return false;
      if (filter === "missing" && !missingRowIdSet.has(c.id)) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.handle.toLowerCase().includes(q) ||
        c.channel.toLowerCase().includes(q)
      );
    });
  }, [creators, filter, duplicateRowIds, missingRowIdSet, q]);

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      if (filter === "duplicates" && !duplicateRowIds.has(c.id)) return false;
      if (filter === "missing" && !missingRowIdSet.has(c.id)) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.brand.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.channel.toLowerCase().includes(q)
      );
    });
  }, [campaigns, filter, duplicateRowIds, missingRowIdSet, q]);

  const filteredDeals = useMemo(() => {
    return deals.filter((d) => {
      if (filter === "duplicates" && !duplicateRowIds.has(d.id)) return false;
      if (filter === "missing" && !missingRowIdSet.has(d.id)) return false;
      if (!q) return true;
      return (
        d.dealTitle.toLowerCase().includes(q) ||
        d.brand.toLowerCase().includes(q) ||
        d.id.toLowerCase().includes(q)
      );
    });
  }, [deals, filter, duplicateRowIds, missingRowIdSet, q]);

  const filteredPayouts = useMemo(() => {
    return payouts.filter((p) => {
      if (filter === "duplicates" && !duplicateRowIds.has(p.id)) return false;
      if (filter === "missing" && !missingRowIdSet.has(p.id)) return false;
      if (!q) return true;
      return (
        p.creatorName.toLowerCase().includes(q) ||
        p.invoiceNo.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
      );
    });
  }, [payouts, filter, duplicateRowIds, missingRowIdSet, q]);

  const currentFilteredRefs = useMemo((): ContextEntityRef[] => {
    if (activeTable === "creators") {
      return filteredCreators.map((c) => ({ type: "creator", id: c.id }));
    }
    if (activeTable === "campaigns") {
      return filteredCampaigns.map((c) => ({ type: "campaign", id: c.id }));
    }
    if (activeTable === "deals") {
      return filteredDeals.map((d) => ({ type: "deal", id: d.id }));
    }
    return filteredPayouts.map((p) => ({ type: "payout", id: p.id }));
  }, [
    activeTable,
    filteredCreators,
    filteredCampaigns,
    filteredDeals,
    filteredPayouts,
  ]);

  useEffect(() => {
    setFocusedRowIndex(-1);
  }, [activeTable, filter, search]);

  const handleApplySavedView = (view: SavedTableView) => {
    setActiveViewId(view.id);
    setActiveTable(view.table);
    setFilter(view.filter);
    setSearch(view.search);
    setEditingCell(null);
  };

  const handleSaveCurrentView = () => {
    const label = `${currentHealth.label.split(" ")[0]} · ${
      filter === "all" ? "All" : filter === "duplicates" ? "Dupes" : "Missing"
    }${search.trim() ? ` (${search.trim()})` : ""}`;
    const next: SavedTableView = {
      id: `view-${Date.now()}`,
      name: label,
      table: activeTable,
      filter,
      search,
    };
    setSavedViews((prev) => [...prev, next]);
    setActiveViewId(next.id);
  };

  const overallQuality = Math.round(
    (healthByTable.creators.qualityScore +
      healthByTable.campaigns.qualityScore +
      healthByTable.deals.qualityScore +
      healthByTable.payouts.qualityScore) /
      4
  );

  const rowMotionProps = (idx: number, isDup: boolean, isMergingOut: boolean) =>
    reducedMotion
      ? {}
      : {
          initial: { opacity: 0, x: -16 },
          animate: isMergingOut
            ? {
                opacity: 0.3,
                scaleY: 0.72,
                backgroundColor: "rgba(167, 243, 208, 0.45)",
              }
            : {
                opacity: 1,
                x: 0,
                backgroundColor: isDup
                  ? ["rgba(254, 243, 199, 0.35)", "rgba(255, 255, 255, 0)"]
                  : "rgba(255, 255, 255, 0)",
              },
          exit: { opacity: 0, x: 24, transition: { duration: 0.2 } },
          transition: {
            duration: 0.28,
            delay: Math.min(idx * 0.015, 0.3),
            ease: EASE_SMOOTH,
          },
        };

  const mergingIds = useMemo(() => {
    if (!mergingPairId) return new Set<string>();
    const [a, b] = mergingPairId.split("__");
    return new Set([a, b]);
  }, [mergingPairId]);

  return (
    <div className="space-y-6">
      {/* Top Health Overview Strip with Animated Health Rings */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <TiltCard className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3]">
              Overall ERP Readiness
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-semibold text-[#0A5C3A] dark:text-[#A7F3D0] tabular-nums">
                {overallQuality}%
              </span>
            </div>
            <div className="text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
              across 4 ERP tables
            </div>
          </div>
          <HealthRing score={overallQuality} size={52} strokeWidth={5} />
        </TiltCard>

        {(["creators", "campaigns", "deals", "payouts"] as DataTableKey[]).map(
          (key) => {
            const summary = healthByTable[key];
            const isSelected = activeTable === key;

            return (
              <TiltCard key={key}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTable(key);
                    setFilter("all");
                    setEditingCell(null);
                  }}
                  className={`w-full text-left rounded-xl p-4 border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                    isSelected
                      ? "bg-[#A7F3D0]/30 dark:bg-[#12A150]/20 border-[#12A150]"
                      : "bg-white/95 dark:bg-[#092217] border-[#0A5C3A]/15 dark:border-[#34D27B]/20 hover:border-[#34D27B]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                      {summary.label}
                    </div>
                    <div className="mt-1.5 text-xs text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums">
                      {summary.totalRows} rows · {summary.duplicateCount} dupes
                    </div>
                    <div className="text-[11px] text-[#3C5F4F]/85 dark:text-[#86BFA3]/85 tabular-nums">
                      {summary.missingFieldsCount} missing fields
                    </div>
                  </div>
                  <HealthRing score={summary.qualityScore} size={46} />
                </button>
              </TiltCard>
            );
          }
        )}
      </section>

      {/* Greenroom AI Merge Suggestion Engine Panel */}
      <section className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              AI Deduplication & Merge Queue · {currentHealth.label}
            </h2>
            <p className="text-sm text-[#3C5F4F] dark:text-[#86BFA3] mt-0.5">
              {currentHealth.duplicateCount > 0
                ? `${currentHealth.duplicateCount} duplicate candidate pair(s) detected via fuzzy name, handle, and tax ID matching.`
                : "Zero duplicate candidates remaining in this table."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canUndoMerge && (
              <button
                type="button"
                onClick={onUndoLastMerge}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#0A5C3A]/20 dark:border-[#34D27B]/25 bg-[#F4FBF7] dark:bg-[#0D2D1F] text-xs font-medium text-[#0A5C3A] dark:text-[#A7F3D0] hover:bg-[#A7F3D0]/30 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
                Undo Last Merge
              </button>
            )}

            <MagneticButton
              onClick={handleAnalyzeWithAI}
              loading={loadingAi}
              disabled={currentHealth.candidates.length === 0}
            >
              <Sparkles className="w-4 h-4" />
              Suggest Merges with Greenroom AI
            </MagneticButton>
          </div>
        </div>

        {aiError && (
          <div className="p-3 rounded-lg border border-red-200 dark:border-red-800/60 bg-red-50 dark:bg-red-950/40 text-sm text-red-800 dark:text-red-200 flex items-center justify-between gap-3">
            <span>{aiError}</span>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleAnalyzeWithAI}
                disabled={loadingAi}
                className="text-red-800 dark:text-red-200 underline text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => setAiError(null)}
                className="text-red-700 dark:text-red-300 hover:underline text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {loadingAi ? (
          <div className="border-t border-[#0A5C3A]/10 dark:border-[#34D27B]/15 pt-3">
            <GreenSkeleton variant="table" rows={3} />
          </div>
        ) : activeSuggestions.length > 0 ? (
          <div className="divide-y divide-[#0A5C3A]/10 dark:divide-[#34D27B]/15 border-t border-[#0A5C3A]/10 dark:border-[#34D27B]/15">
            <AnimatePresence>
              {activeSuggestions.map((sug) => (
                <motion.div
                  key={sug.pairId}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0, marginBottom: 0 }}
                  transition={SPRING_SNAPPY}
                  className="py-4 space-y-2"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <Merge className="w-4 h-4 text-[#12A150] dark:text-[#34D27B] shrink-0" />
                        <span className="font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                          {sug.canonicalName}
                        </span>
                        <span className="text-[#3C5F4F] dark:text-[#86BFA3]" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-xs text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums">
                          {sug.recordAId} + {sug.recordBId}
                        </span>
                        <span className="text-[#3C5F4F] dark:text-[#86BFA3]" aria-hidden="true">
                          ·
                        </span>
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums ${
                            sug.confidence >= 85
                              ? "text-[#12A150] dark:text-[#34D27B]"
                              : "text-amber-700 dark:text-amber-300"
                          }`}
                        >
                          {sug.confidence}% match score
                        </span>
                      </div>
                      <p className="text-sm text-[#3C5F4F] dark:text-[#86BFA3]">
                        {sug.rationale}
                      </p>
                      <p className="text-xs text-[#3C5F4F]/85 dark:text-[#86BFA3]/85">
                        Preview plan: {sug.mergedSummary}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <MagneticButton
                        onClick={() => triggerApproveMerge(sug)}
                        className="px-3.5 py-2 text-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve Merge
                      </MagneticButton>
                      <button
                        type="button"
                        onClick={() => onRejectMerge(sug.pairId)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#06281B] dark:text-[#ECFDF5] bg-white dark:bg-[#0D2D1F] border border-[#0A5C3A]/20 dark:border-[#34D27B]/25 hover:bg-[#F4FBF7] dark:hover:bg-[#123A28] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>

                  <AITrustLayer
                    compact
                    confidence={confidenceToLevel(sug.confidence)}
                    sources={[`${sug.table} fuzzy match rule`, `${sug.recordAId} / ${sug.recordBId}`]}
                    whyText={`Greenroom AI compared fields across ${sug.recordAId} and ${sug.recordBId}, found overlapping identifiers (${sug.rationale}), and recommends keeping record ${sug.keepRecord}.`}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : currentHealth.candidates.length > 0 ? (
          <div className="border-t border-[#0A5C3A]/10 dark:border-[#34D27B]/15 pt-3">
            <div className="text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3] mb-2">
              Detected candidate pairs awaiting Greenroom AI merge review:
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {currentHealth.candidates.map((cand) => (
                <div
                  key={cand.pairId}
                  className="p-3 rounded-lg bg-[#F4FBF7] dark:bg-[#0D2D1F] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 text-xs space-y-1"
                >
                  <div className="font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                    {cand.labelA} ↔ {cand.labelB}
                  </div>
                  <div className="text-[#3C5F4F] dark:text-[#86BFA3]">
                    {cand.reasonHint}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* Main Data Table with Saved Views & Keyboard Nav */}
      <section className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15 flex flex-wrap items-center justify-between gap-3">
          {/* Saved Views Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3]">
              Saved views:
            </span>
            {savedViews.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => handleApplySavedView(v)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                  activeViewId === v.id
                    ? "bg-[#A7F3D0]/45 dark:bg-[#12A150]/25 border-[#12A150] text-[#0A5C3A] dark:text-[#A7F3D0]"
                    : "bg-[#F4FBF7] dark:bg-[#0D2D1F] border-[#0A5C3A]/12 dark:border-[#34D27B]/20 text-[#3C5F4F] dark:text-[#86BFA3] hover:text-[#06281B] dark:hover:text-[#ECFDF5]"
                }`}
              >
                {v.name}
              </button>
            ))}
            <button
              type="button"
              onClick={handleSaveCurrentView}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-[#12A150] dark:text-[#34D27B] hover:bg-[#F4FBF7] dark:hover:bg-[#0D2D1F] cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              Save view
            </button>
          </div>

          <span className="text-[11px] font-mono text-[#3C5F4F] dark:text-[#86BFA3]">
            Click row or ↑/↓ + Enter for Context Panel · Double-click cells to edit
          </span>
        </div>

        <div className="px-5 py-3.5 border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F4FBF7] dark:bg-[#0D2D1F] border border-[#0A5C3A]/10 dark:border-[#34D27B]/20 rounded-lg w-fit">
            {(
              [
                { id: "all", label: `All (${currentHealth.totalRows})` },
                {
                  id: "duplicates",
                  label: `Duplicates (${duplicateRowIds.size})`,
                },
                {
                  id: "missing",
                  label: `Missing Fields (${missingRowIdSet.size})`,
                },
              ] as Array<{ id: RowFilter; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filter === tab.id
                    ? "bg-[#12A150] text-white shadow-sm"
                    : "text-[#0A5C3A] dark:text-[#A7F3D0] hover:text-[#06281B] dark:hover:text-[#ECFDF5]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#3C5F4F] dark:text-[#86BFA3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${currentHealth.label.toLowerCase()}...`}
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-[#0A5C3A]/20 dark:border-[#34D27B]/25 rounded-lg bg-white dark:bg-[#061810] text-[#06281B] dark:text-[#ECFDF5] placeholder:text-[#3C5F4F]/60 dark:placeholder:text-[#86BFA3]/60 focus:outline-none focus:ring-2 focus:ring-[#34D27B]"
            />
          </div>
        </div>

        <div
          tabIndex={0}
          onKeyDown={(e) => {
            if (currentFilteredRefs.length === 0) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setFocusedRowIndex((i) =>
                Math.min(currentFilteredRefs.length - 1, i + 1)
              );
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setFocusedRowIndex((i) => Math.max(0, i - 1));
            } else if (e.key === "Enter" && focusedRowIndex >= 0) {
              const ref = currentFilteredRefs[focusedRowIndex];
              if (ref) onOpenContext(ref);
            }
          }}
          className="overflow-x-auto focus:outline-none"
        >
          {activeTable === "creators" && (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15 bg-[#F4FBF7] dark:bg-[#0D2D1F] text-xs font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                  <th className="py-2.5 px-4">ID</th>
                  <th className="py-2.5 px-4">Name</th>
                  <th className="py-2.5 px-4">Handle</th>
                  <th className="py-2.5 px-4">Email</th>
                  <th className="py-2.5 px-4">PAN Tax ID</th>
                  <th className="py-2.5 px-4">Channel</th>
                  <th className="py-2.5 px-4 text-right">Base Rate</th>
                  <th className="py-2.5 px-4">Health Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0A5C3A]/8 dark:divide-[#34D27B]/12">
                <AnimatePresence initial={false}>
                  {filteredCreators.map((c, idx) => (
                    <motion.tr
                      key={c.id}
                      {...rowMotionProps(
                        idx,
                        duplicateRowIds.has(c.id),
                        mergingIds.has(c.id)
                      )}
                      onClick={() => onOpenContext({ type: "creator", id: c.id })}
                      className={`cursor-pointer hover:bg-[#F4FBF7]/80 dark:hover:bg-[#0D2D1F]/80 ${
                        focusedRowIndex === idx
                          ? "ring-1 ring-inset ring-[#12A150] bg-[#F4FBF7] dark:bg-[#0D2D1F]"
                          : ""
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono text-xs text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums whitespace-nowrap">
                        {c.id}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-[#06281B] dark:text-[#ECFDF5] whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <CreatorAvatar name={c.name} size="sm" />
                          <span>{c.name}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-xs font-mono whitespace-nowrap">
                        {renderMissingCell(c.id, "handle", c.handle, "@handle")}
                      </td>
                      <td className="py-2.5 px-4 text-xs whitespace-nowrap">
                        {renderMissingCell(c.id, "email", c.email, "name@studio.in")}
                      </td>
                      <td className="py-2.5 px-4 text-xs font-mono whitespace-nowrap">
                        {renderMissingCell(c.id, "panTaxId", c.panTaxId, "ABCDE1234F")}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#3C5F4F] dark:text-[#86BFA3] whitespace-nowrap">
                        {c.channel}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs text-[#06281B] dark:text-[#ECFDF5] tabular-nums whitespace-nowrap">
                        {formatINR(c.baseRate)}
                      </td>
                      <td className="py-2.5 px-4">{renderIssueStatus(c.id)}</td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          )}

          {activeTable === "campaigns" && (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15 bg-[#F4FBF7] dark:bg-[#0D2D1F] text-xs font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                  <th className="py-2.5 px-4">ID</th>
                  <th className="py-2.5 px-4">Campaign</th>
                  <th className="py-2.5 px-4">Brand</th>
                  <th className="py-2.5 px-4">Channel · Format</th>
                  <th className="py-2.5 px-4">Producer</th>
                  <th className="py-2.5 px-4 text-right">Budget</th>
                  <th className="py-2.5 px-4 text-right">Views</th>
                  <th className="py-2.5 px-4">Health Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0A5C3A]/8 dark:divide-[#34D27B]/12">
                <AnimatePresence initial={false}>
                  {filteredCampaigns.map((c, idx) => (
                    <motion.tr
                      key={c.id}
                      {...rowMotionProps(
                        idx,
                        duplicateRowIds.has(c.id),
                        mergingIds.has(c.id)
                      )}
                      onClick={() => onOpenContext({ type: "campaign", id: c.id })}
                      className={`cursor-pointer hover:bg-[#F4FBF7]/80 dark:hover:bg-[#0D2D1F]/80 ${
                        focusedRowIndex === idx
                          ? "ring-1 ring-inset ring-[#12A150] bg-[#F4FBF7] dark:bg-[#0D2D1F]"
                          : ""
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono text-xs text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums whitespace-nowrap">
                        {c.id}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-[#06281B] dark:text-[#ECFDF5] whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <ShowThumbnail channel={c.channel} title={c.name} />
                          <span>{c.name}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-[#06281B]/85 dark:text-[#ECFDF5]/85 whitespace-nowrap">
                        {c.brand}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#3C5F4F] dark:text-[#86BFA3] whitespace-nowrap">
                        {c.channel} · {c.format}
                      </td>
                      <td className="py-2.5 px-4 text-xs whitespace-nowrap">
                        {renderMissingCell(c.id, "producer", c.producer, "Producer name")}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {c.budget === null
                          ? renderMissingCell(c.id, "budget", "", "e.g. 1420000")
                          : formatINR(c.budget)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs text-[#06281B] dark:text-[#ECFDF5] tabular-nums whitespace-nowrap">
                        {(c.views / 1000000).toFixed(2)}M
                      </td>
                      <td className="py-2.5 px-4">{renderIssueStatus(c.id)}</td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          )}

          {activeTable === "deals" && (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15 bg-[#F4FBF7] dark:bg-[#0D2D1F] text-xs font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                  <th className="py-2.5 px-4">ID</th>
                  <th className="py-2.5 px-4">Deal Title</th>
                  <th className="py-2.5 px-4">Brand</th>
                  <th className="py-2.5 px-4">Brand Contact</th>
                  <th className="py-2.5 px-4">Stage</th>
                  <th className="py-2.5 px-4 text-right">Deal Value</th>
                  <th className="py-2.5 px-4 text-right">Payout Cap</th>
                  <th className="py-2.5 px-4">Health Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0A5C3A]/8 dark:divide-[#34D27B]/12">
                <AnimatePresence initial={false}>
                  {filteredDeals.map((d, idx) => (
                    <motion.tr
                      key={d.id}
                      {...rowMotionProps(
                        idx,
                        duplicateRowIds.has(d.id),
                        mergingIds.has(d.id)
                      )}
                      onClick={() => onOpenContext({ type: "deal", id: d.id })}
                      className={`cursor-pointer hover:bg-[#F4FBF7]/80 dark:hover:bg-[#0D2D1F]/80 ${
                        focusedRowIndex === idx
                          ? "ring-1 ring-inset ring-[#12A150] bg-[#F4FBF7] dark:bg-[#0D2D1F]"
                          : ""
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono text-xs text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums whitespace-nowrap">
                        {d.id}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-[#06281B] dark:text-[#ECFDF5] whitespace-nowrap">
                        {d.dealTitle}
                      </td>
                      <td className="py-2.5 px-4 text-[#06281B]/85 dark:text-[#ECFDF5]/85 whitespace-nowrap">
                        {d.brand}
                      </td>
                      <td className="py-2.5 px-4 text-xs whitespace-nowrap">
                        {renderMissingCell(
                          d.id,
                          "brandContact",
                          d.brandContact,
                          "contact@brand.com"
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#3C5F4F] dark:text-[#86BFA3] whitespace-nowrap">
                        {d.stage}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs text-[#06281B] dark:text-[#ECFDF5] tabular-nums whitespace-nowrap">
                        {formatINR(d.contractValue)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums whitespace-nowrap">
                        {formatINR(d.maxCreatorPayout)}
                      </td>
                      <td className="py-2.5 px-4">{renderIssueStatus(d.id)}</td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          )}

          {activeTable === "payouts" && (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15 bg-[#F4FBF7] dark:bg-[#0D2D1F] text-xs font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                  <th className="py-2.5 px-4">ID</th>
                  <th className="py-2.5 px-4">Invoice No</th>
                  <th className="py-2.5 px-4">Creator</th>
                  <th className="py-2.5 px-4">Deal ID</th>
                  <th className="py-2.5 px-4">PAN</th>
                  <th className="py-2.5 px-4">Deliverable Proof</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                  <th className="py-2.5 px-4">Health Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0A5C3A]/8 dark:divide-[#34D27B]/12">
                <AnimatePresence initial={false}>
                  {filteredPayouts.map((p, idx) => (
                    <motion.tr
                      key={p.id}
                      {...rowMotionProps(
                        idx,
                        duplicateRowIds.has(p.id),
                        mergingIds.has(p.id)
                      )}
                      onClick={() => onOpenContext({ type: "payout", id: p.id })}
                      className={`cursor-pointer hover:bg-[#F4FBF7]/80 dark:hover:bg-[#0D2D1F]/80 ${
                        focusedRowIndex === idx
                          ? "ring-1 ring-inset ring-[#12A150] bg-[#F4FBF7] dark:bg-[#0D2D1F]"
                          : ""
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono text-xs text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums whitespace-nowrap">
                        {p.id}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs text-[#06281B]/85 dark:text-[#ECFDF5]/85 whitespace-nowrap">
                        {p.invoiceNo}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-[#06281B] dark:text-[#ECFDF5] whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <CreatorAvatar name={p.creatorName} size="sm" />
                          <span>{p.creatorName}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs text-[#3C5F4F] dark:text-[#86BFA3] whitespace-nowrap">
                        {p.dealId}
                      </td>
                      <td className="py-2.5 px-4 text-xs font-mono whitespace-nowrap">
                        {renderMissingCell(p.id, "panOnFile", p.panOnFile, "ABCDE1234F")}
                      </td>
                      <td className="py-2.5 px-4 text-xs whitespace-nowrap">
                        {renderMissingCell(
                          p.id,
                          "deliverableLink",
                          p.deliverableLink,
                          "drive.pa/deliverable"
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs text-[#06281B] dark:text-[#ECFDF5] tabular-nums whitespace-nowrap">
                        {formatINR(p.amount)}
                      </td>
                      <td className="py-2.5 px-4">{renderIssueStatus(p.id)}</td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          )}

          {((activeTable === "creators" && filteredCreators.length === 0) ||
            (activeTable === "campaigns" && filteredCampaigns.length === 0) ||
            (activeTable === "deals" && filteredDeals.length === 0) ||
            (activeTable === "payouts" && filteredPayouts.length === 0)) && (
            <div className="py-12 text-center space-y-3">
              <div className="text-sm text-[#3C5F4F] dark:text-[#86BFA3]">
                No records match the current filter or search query.
              </div>
              <button
                type="button"
                onClick={() => {
                  setFilter("all");
                  setSearch("");
                  setActiveViewId("view-all");
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#12A150] hover:bg-[#0A5C3A] text-white text-xs font-medium cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset filters & show all rows
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
