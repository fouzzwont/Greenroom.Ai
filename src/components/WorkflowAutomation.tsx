import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  CheckSquare,
  ListChecks,
  Lock,
  RotateCcw,
  ShieldCheck,
  Undo2,
  X,
} from "lucide-react";
import { SPRING_SNAPPY } from "../motion/variants";
import type {
  AuditLogEntry,
  ContextEntityRef,
  DealRecord,
  DealStage,
  PayoutRecord,
  PayoutStage,
  UserRole,
} from "../types";
import {
  evaluatePayoutRules,
  FINANCE_THRESHOLD,
  formatINR,
} from "../utils/dataHealth";
import { CreatorAvatar } from "./AvatarAndThumb";

interface WorkflowAutomationProps {
  currentRole: UserRole;
  payouts: PayoutRecord[];
  deals: DealRecord[];
  auditLog: AuditLogEntry[];
  canUndoPayout: boolean;
  onUndoPayout: () => void;
  onAdvancePayout: (payoutId: string, nextStage: PayoutStage) => void;
  onRejectPayout: (payoutId: string) => void;
  onBatchApprovePayouts: (payoutIds: string[]) => void;
  onAdvanceDeal: (dealId: string, nextStage: DealStage) => void;
  onOpenContext: (ref: ContextEntityRef) => void;
}

type WorkflowTab = "payouts" | "deals" | "digest";

const PAYOUT_STAGES: PayoutStage[] = [
  "Submitted",
  "Verified",
  "Approved",
  "Paid",
];
const DEAL_STAGES: DealStage[] = ["Lead", "Signed", "Delivered"];

function DeliveryTracker({ stage }: { stage: PayoutStage }) {
  const activeIdx = PAYOUT_STAGES.indexOf(stage);
  return (
    <div className="pt-1 pb-0.5">
      <div className="flex items-center justify-between gap-1">
        {PAYOUT_STAGES.map((st, idx) => {
          const done = idx <= activeIdx;
          return (
            <div key={st} className="flex-1 flex items-center">
              <div className="flex flex-col items-center w-full">
                <div className="flex items-center w-full">
                  <div
                    className={`h-0.5 flex-1 ${
                      idx === 0
                        ? "bg-transparent"
                        : idx <= activeIdx
                          ? "bg-[#12A150]"
                          : "bg-[#0A5C3A]/15 dark:bg-[#34D27B]/20"
                    }`}
                  />
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 border ${
                      done
                        ? "bg-[#12A150] border-[#12A150]"
                        : "bg-white dark:bg-[#092217] border-[#0A5C3A]/25 dark:border-[#34D27B]/30"
                    }`}
                  />
                  <div
                    className={`h-0.5 flex-1 ${
                      idx === PAYOUT_STAGES.length - 1
                        ? "bg-transparent"
                        : idx < activeIdx
                          ? "bg-[#12A150]"
                          : "bg-[#0A5C3A]/15 dark:bg-[#34D27B]/20"
                    }`}
                  />
                </div>
                <span
                  className={`text-[9px] mt-0.5 font-mono ${
                    done
                      ? "text-[#0A5C3A] dark:text-[#A7F3D0] font-semibold"
                      : "text-[#3C5F4F]/60 dark:text-[#86BFA3]/60"
                  }`}
                >
                  {st.slice(0, 4)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function WorkflowAutomation({
  currentRole,
  payouts,
  deals,
  auditLog,
  canUndoPayout,
  onUndoPayout,
  onAdvancePayout,
  onRejectPayout,
  onBatchApprovePayouts,
  onAdvanceDeal,
  onOpenContext,
}: WorkflowAutomationProps) {
  const reducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<WorkflowTab>("payouts");
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const [justMovedId, setJustMovedId] = useState<string | null>(null);
  const [selectedPayoutIds, setSelectedPayoutIds] = useState<string[]>([]);

  const ruleChecks = useMemo(() => {
    const map = new Map<string, ReturnType<typeof evaluatePayoutRules>>();
    for (const p of payouts) {
      map.set(p.id, evaluatePayoutRules(p, payouts, deals));
    }
    return map;
  }, [payouts, deals]);

  const flaggedCount = useMemo(
    () => Array.from(ruleChecks.values()).filter((r) => !r.passed).length,
    [ruleChecks]
  );

  const getNextStage = (stage: PayoutStage): PayoutStage | null => {
    const idx = PAYOUT_STAGES.indexOf(stage);
    return idx >= 0 && idx < PAYOUT_STAGES.length - 1
      ? PAYOUT_STAGES[idx + 1]
      : null;
  };

  const canActOnTransition = (
    payout: PayoutRecord,
    nextStage: PayoutStage,
    rulePassed: boolean
  ): { allowed: boolean; reason?: string } => {
    if (nextStage === "Verified") {
      if (
        currentRole === "Talent Manager" ||
        currentRole === "Creative Producer" ||
        currentRole === "Admin"
      ) {
        return { allowed: true };
      }
      return {
        allowed: false,
        reason: "Requires Talent Manager, Creative Producer, or Admin",
      };
    }

    if (nextStage === "Approved") {
      if (!rulePassed) {
        return {
          allowed: false,
          reason: "Resolve rule mismatch before approval",
        };
      }
      if (payout.amount > FINANCE_THRESHOLD) {
        if (currentRole === "Finance Manager") {
          return { allowed: true };
        }
        return {
          allowed: false,
          reason: `> ${formatINR(FINANCE_THRESHOLD)}: Finance Manager only`,
        };
      }
      if (
        currentRole === "Finance Manager" ||
        currentRole === "Sales / Deals Lead" ||
        currentRole === "Admin"
      ) {
        return { allowed: true };
      }
      return {
        allowed: false,
        reason: "Requires Finance Manager, Sales Lead, or Admin",
      };
    }

    if (nextStage === "Paid") {
      if (currentRole === "Finance Manager" || currentRole === "Admin") {
        return { allowed: true };
      }
      return { allowed: false, reason: "Requires Finance Manager or Admin" };
    }

    return { allowed: false };
  };

  const eligibleBatchIds = useMemo(() => {
    return payouts
      .filter((p) => {
        if (p.stage !== "Verified") return false;
        const check = ruleChecks.get(p.id);
        if (!check?.passed) return false;
        return canActOnTransition(p, "Approved", true).allowed;
      })
      .map((p) => p.id);
  }, [payouts, ruleChecks, currentRole]);

  const toggleSelectPayout = (id: string) => {
    setSelectedPayoutIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBatchApprove = () => {
    const validSelected = selectedPayoutIds.filter((id) =>
      eligibleBatchIds.includes(id)
    );
    const targetIds = validSelected.length > 0 ? validSelected : eligibleBatchIds;
    if (targetIds.length === 0) return;
    onBatchApprovePayouts(targetIds);
    setSelectedPayoutIds([]);
  };

  const handleMovePayout = (id: string, nextStage: PayoutStage) => {
    setJustMovedId(id);
    onAdvancePayout(id, nextStage);
    window.setTimeout(() => setJustMovedId((cur) => (cur === id ? null : cur)), 850);
  };

  const handleMoveDeal = (id: string, nextStage: DealStage) => {
    setJustMovedId(id);
    onAdvanceDeal(id, nextStage);
    window.setTimeout(() => setJustMovedId((cur) => (cur === id ? null : cur)), 850);
  };

  const digestGroups = useMemo(() => {
    const readyToApprove = payouts.filter((p) => {
      const check = ruleChecks.get(p.id);
      return p.stage === "Verified" && Boolean(check?.passed);
    });
    const flaggedItems = payouts.filter((p) => !ruleChecks.get(p.id)?.passed);
    const readyToDisburse = payouts.filter((p) => p.stage === "Approved");
    return { readyToApprove, flaggedItems, readyToDisburse };
  }, [payouts, ruleChecks]);

  return (
    <div className="space-y-6">
      {/* Top Sub-nav & Batch Controls */}
      <section className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F4FBF7] dark:bg-[#0D2D1F] border border-[#0A5C3A]/10 dark:border-[#34D27B]/20 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setActiveTab("payouts")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === "payouts"
                ? "bg-[#12A150] text-white shadow-sm"
                : "text-[#0A5C3A] dark:text-[#A7F3D0] hover:text-[#06281B] dark:hover:text-[#ECFDF5]"
            }`}
          >
            Creator Payouts ({payouts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("digest")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === "digest"
                ? "bg-[#12A150] text-white shadow-sm"
                : "text-[#0A5C3A] dark:text-[#A7F3D0] hover:text-[#06281B] dark:hover:text-[#ECFDF5]"
            }`}
          >
            <ListChecks className="w-3.5 h-3.5" />
            Daily Digest
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("deals")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === "deals"
                ? "bg-[#12A150] text-white shadow-sm"
                : "text-[#0A5C3A] dark:text-[#A7F3D0] hover:text-[#06281B] dark:hover:text-[#ECFDF5]"
            }`}
          >
            Deal Tracker Kanban ({deals.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
          <span className="tabular-nums">
            Threshold: &gt;{" "}
            <span className="font-mono font-semibold text-[#06281B] dark:text-[#ECFDF5]">
              {formatINR(FINANCE_THRESHOLD)}
            </span>{" "}
            = Finance Manager
          </span>

          {canUndoPayout && (
            <button
              type="button"
              onClick={onUndoPayout}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#0A5C3A]/20 dark:border-[#34D27B]/25 bg-[#F4FBF7] dark:bg-[#0D2D1F] text-[#0A5C3A] dark:text-[#A7F3D0] font-medium cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Undo
            </button>
          )}

          {activeTab === "payouts" && (
            <>
              {eligibleBatchIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleBatchApprove}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#12A150] hover:bg-[#0A5C3A] text-white text-xs font-medium cursor-pointer"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  {selectedPayoutIds.length > 0
                    ? `Approve Selected (${selectedPayoutIds.length})`
                    : `Batch Approve Eligible (${eligibleBatchIds.length})`}
                </button>
              )}

              <button
                type="button"
                onClick={() => setOnlyFlagged((v) => !v)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  onlyFlagged
                    ? "bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200"
                    : "bg-white dark:bg-[#0D2D1F] border-[#0A5C3A]/20 dark:border-[#34D27B]/25 text-[#06281B] dark:text-[#ECFDF5] hover:bg-[#F4FBF7] dark:hover:bg-[#123A28]"
                }`}
              >
                {onlyFlagged
                  ? `Showing Mismatches (${flaggedCount})`
                  : `Filter Mismatches (${flaggedCount})`}
              </button>
            </>
          )}
        </div>
      </section>

      {activeTab === "digest" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                1. Ready for One-Tap Approval ({digestGroups.readyToApprove.length})
              </h3>
              {eligibleBatchIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleBatchApprove}
                  className="text-xs font-semibold text-[#12A150] hover:underline cursor-pointer"
                >
                  Approve all ({eligibleBatchIds.length})
                </button>
              )}
            </div>
            <div className="space-y-2.5 text-xs">
              {digestGroups.readyToApprove.map((p) => {
                const perm = canActOnTransition(p, "Approved", true);
                return (
                  <div
                    key={p.id}
                    className="p-3 rounded-lg bg-[#F4FBF7] dark:bg-[#0D2D1F] border border-[#0A5C3A]/12 dark:border-[#34D27B]/20 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenContext({ type: "payout", id: p.id })}
                        className="font-semibold text-[#06281B] dark:text-[#ECFDF5] hover:text-[#12A150] text-left cursor-pointer"
                      >
                        {p.creatorName} · {p.invoiceNo}
                      </button>
                      <span className="font-mono font-semibold text-[#12A150] tabular-nums">
                        {formatINR(p.amount)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {perm.allowed ? (
                        <button
                          type="button"
                          onClick={() => handleMovePayout(p.id, "Approved")}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#12A150] text-white font-medium cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          Approve
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#3C5F4F] dark:text-[#86BFA3]">
                          {perm.reason}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onRejectPayout(p.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#0A5C3A]/20 text-[#3C5F4F] dark:text-[#86BFA3] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        Return
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-amber-700 dark:text-amber-300">
              2. Rule Mismatches Blocking Payout ({digestGroups.flaggedItems.length})
            </h3>
            <div className="space-y-2.5 text-xs">
              {digestGroups.flaggedItems.slice(0, 6).map((p) => {
                const check = ruleChecks.get(p.id)!;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onOpenContext({ type: "payout", id: p.id })}
                    className="w-full text-left p-3 rounded-lg bg-amber-50/60 dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-700/50 space-y-1 cursor-pointer"
                  >
                    <div className="flex items-center justify-between font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                      <span>
                        {p.creatorName} · {p.invoiceNo}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatINR(p.amount)}
                      </span>
                    </div>
                    <div className="text-amber-800 dark:text-amber-300">
                      {check.flags.join(" · ")}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              3. Approved & Ready to Disburse ({digestGroups.readyToDisburse.length})
            </h3>
            <div className="space-y-2.5 text-xs">
              {digestGroups.readyToDisburse.map((p) => {
                const perm = canActOnTransition(p, "Paid", true);
                return (
                  <div
                    key={p.id}
                    className="p-3 rounded-lg bg-[#F4FBF7] dark:bg-[#0D2D1F] border border-[#0A5C3A]/12 dark:border-[#34D27B]/20 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenContext({ type: "payout", id: p.id })}
                      className="text-left cursor-pointer"
                    >
                      <div className="font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                        {p.creatorName}
                      </div>
                      <div className="text-[#3C5F4F] dark:text-[#86BFA3] font-mono">
                        {formatINR(p.amount)}
                      </div>
                    </button>
                    {perm.allowed && (
                      <button
                        type="button"
                        onClick={() => handleMovePayout(p.id, "Paid")}
                        className="px-2.5 py-1.5 rounded bg-[#0A5C3A] text-white font-medium cursor-pointer"
                      >
                        Mark Paid
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : activeTab === "payouts" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {PAYOUT_STAGES.map((stage, colIdx) => {
            const items = payouts.filter((p) => {
              if (p.stage !== stage) return false;
              if (onlyFlagged && ruleChecks.get(p.id)?.passed) return false;
              return true;
            });

            const stageTotal = items.reduce((s, p) => s + p.amount, 0);

            return (
              <section
                key={stage}
                className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl flex flex-col max-h-[640px]"
              >
                <div className="px-4 py-3 border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15 bg-[#F4FBF7] dark:bg-[#0D2D1F] rounded-t-xl">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                      {stage}
                    </h3>
                    <span className="font-mono text-xs text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums">
                      {items.length}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums mt-0.5">
                    {formatINR(stageTotal)}
                  </div>
                </div>

                <div className="p-3 space-y-2.5 overflow-y-auto">
                  <AnimatePresence initial={false}>
                    {items.map((p, idx) => {
                      const check = ruleChecks.get(p.id)!;
                      const nextStage = getNextStage(p.stage);
                      const permission = nextStage
                        ? canActOnTransition(p, nextStage, check.passed)
                        : null;
                      const isTrailActive = justMovedId === p.id;
                      const isBatchEligible = eligibleBatchIds.includes(p.id);
                      const isSelected = selectedPayoutIds.includes(p.id);

                      return (
                        <motion.div
                          key={p.id}
                          layoutId={reducedMotion ? undefined : `payout-${p.id}`}
                          initial={
                            reducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, x: -18 - colIdx * 6, y: 6 }
                          }
                          animate={{ opacity: 1, x: 0, y: 0 }}
                          exit={{ opacity: 0, scale: 0.94 }}
                          transition={{
                            ...SPRING_SNAPPY,
                            delay: Math.min(idx * 0.02, 0.2),
                          }}
                          whileHover={reducedMotion ? undefined : { y: -2 }}
                          onClick={() => onOpenContext({ type: "payout", id: p.id })}
                          className={`p-3 rounded-lg border text-xs space-y-2 transition-shadow cursor-pointer ${
                            isTrailActive ? "card-trail-pulse border-[#34D27B]" : ""
                          } ${
                            check.passed
                              ? "border-[#0A5C3A]/15 dark:border-[#34D27B]/20 bg-white dark:bg-[#0D2D1F]/70 hover:shadow-sm"
                              : "border-amber-300 dark:border-amber-700/60 bg-amber-50/45 dark:bg-amber-950/30"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2 min-w-0">
                              {isBatchEligible && (
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={() => toggleSelectPayout(p.id)}
                                  aria-label={`Select ${p.invoiceNo} for batch approval`}
                                  className="mt-1 accent-[#12A150] cursor-pointer"
                                />
                              )}
                              <CreatorAvatar name={p.creatorName} size="sm" />
                              <div className="min-w-0">
                                <div className="font-semibold text-[#06281B] dark:text-[#ECFDF5] truncate">
                                  {p.creatorName}
                                </div>
                                <div className="text-[#3C5F4F] dark:text-[#86BFA3] font-mono tabular-nums">
                                  {p.id} · {p.invoiceNo}
                                </div>
                              </div>
                            </div>
                            <div className="font-mono font-semibold text-[#06281B] dark:text-[#ECFDF5] tabular-nums shrink-0">
                              {formatINR(p.amount)}
                            </div>
                          </div>

                          {/* Delivery-tracker style status track */}
                          <DeliveryTracker stage={p.stage} />

                          {check.passed ? (
                            <div className="flex items-center gap-1.5 text-[#0A5C3A] dark:text-[#A7F3D0] font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#12A150] shrink-0" />
                              <span>Matches deal terms</span>
                              {check.requiresFinanceManager && (
                                <span className="text-[#3C5F4F] dark:text-[#86BFA3] font-normal">
                                  · &gt; ₹2L Gate
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="space-y-1 text-amber-800 dark:text-amber-300">
                              {check.flags.map((flag, i) => (
                                <div key={i} className="flex items-start gap-1.5">
                                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                                  <span>{flag}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {p.approvedBy && (
                            <div className="text-[#3C5F4F] dark:text-[#86BFA3] flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5 text-[#12A150] shrink-0" />
                              <span className="truncate">{p.approvedBy}</span>
                            </div>
                          )}

                          {nextStage && permission && (
                            <div
                              className="pt-1.5 border-t border-[#0A5C3A]/10 dark:border-[#34D27B]/15"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <AnimatePresence mode="wait" initial={false}>
                                {permission.allowed ? (
                                  <div className="flex items-center gap-1.5">
                                    <motion.button
                                      key="allowed"
                                      type="button"
                                      whileTap={
                                        reducedMotion ? undefined : { scale: 0.96 }
                                      }
                                      onClick={() =>
                                        handleMovePayout(p.id, nextStage)
                                      }
                                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-white bg-[#12A150] hover:bg-[#0A5C3A] rounded-md transition-colors cursor-pointer"
                                    >
                                      <span>
                                        {nextStage === "Approved"
                                          ? "Approve"
                                          : `Move to ${nextStage}`}
                                      </span>
                                      <ArrowRight className="w-3.5 h-3.5" />
                                    </motion.button>
                                    {p.stage === "Verified" && (
                                      <button
                                        type="button"
                                        onClick={() => onRejectPayout(p.id)}
                                        title="Return to Submitted"
                                        className="px-2 py-1.5 rounded-md border border-[#0A5C3A]/20 dark:border-[#34D27B]/25 text-[#3C5F4F] dark:text-[#86BFA3] hover:bg-[#F4FBF7] dark:hover:bg-[#092217] cursor-pointer"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                ) : (
                                  <motion.div
                                    key="locked"
                                    initial={
                                      reducedMotion ? undefined : { opacity: 0.5 }
                                    }
                                    animate={{ opacity: 1 }}
                                    className="flex items-center gap-1.5 text-[#3C5F4F] dark:text-[#86BFA3] py-1"
                                  >
                                    <Lock className="w-3.5 h-3.5 shrink-0 opacity-75" />
                                    <span>{permission.reason}</span>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>

                  {items.length === 0 && (
                    <div className="py-8 text-center space-y-2 text-xs text-[#3C5F4F]/75 dark:text-[#86BFA3]/75">
                      <div>No payouts in {stage}.</div>
                      {onlyFlagged && (
                        <button
                          type="button"
                          onClick={() => setOnlyFlagged(false)}
                          className="inline-flex items-center gap-1 text-[#12A150] font-semibold hover:underline cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Show all payouts
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          {DEAL_STAGES.map((stage, colIdx) => {
            const stageDeals = deals.filter((d) => d.stage === stage);
            const stageValue = stageDeals.reduce(
              (s, d) => s + d.contractValue,
              0
            );
            const nextStage: DealStage | null =
              stage === "Lead"
                ? "Signed"
                : stage === "Signed"
                  ? "Delivered"
                  : null;
            const canMoveDeal =
              currentRole === "Sales / Deals Lead" ||
              currentRole === "Admin" ||
              (stage === "Signed" && currentRole === "Creative Producer");

            return (
              <section
                key={stage}
                className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl flex flex-col max-h-[620px]"
              >
                <div className="px-4 py-3 border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15 bg-[#F4FBF7] dark:bg-[#0D2D1F] rounded-t-xl">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                      {stage}
                    </h3>
                    <span className="font-mono text-xs text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums">
                      {stageDeals.length}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums mt-0.5">
                    {formatINR(stageValue)}
                  </div>
                </div>

                <div className="p-3 space-y-2.5 overflow-y-auto">
                  <AnimatePresence initial={false}>
                    {stageDeals.map((d, idx) => {
                      const isTrailActive = justMovedId === d.id;
                      return (
                        <motion.div
                          key={d.id}
                          layoutId={reducedMotion ? undefined : `deal-${d.id}`}
                          initial={
                            reducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, x: -20 - colIdx * 6 }
                          }
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, scale: 0.94 }}
                          transition={{
                            ...SPRING_SNAPPY,
                            delay: Math.min(idx * 0.02, 0.2),
                          }}
                          whileHover={reducedMotion ? undefined : { y: -2 }}
                          onClick={() => onOpenContext({ type: "deal", id: d.id })}
                          className={`p-3.5 rounded-lg border bg-white dark:bg-[#0D2D1F]/70 space-y-2 text-xs transition-shadow cursor-pointer ${
                            isTrailActive
                              ? "card-trail-pulse border-[#34D27B]"
                              : "border-[#0A5C3A]/15 dark:border-[#34D27B]/20 hover:shadow-sm"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                              {d.dealTitle}
                            </div>
                            <span className="font-mono font-semibold text-[#12A150] dark:text-[#34D27B] tabular-nums shrink-0">
                              {formatINR(d.contractValue)}
                            </span>
                          </div>
                          <div className="text-[#3C5F4F] dark:text-[#86BFA3]">
                            {d.brand} · Owner: {d.owner}
                          </div>
                          <div className="font-mono text-[#3C5F4F]/85 dark:text-[#86BFA3]/85 tabular-nums">
                            {d.id} · Max payout cap: {formatINR(d.maxCreatorPayout)}
                          </div>
                          {nextStage && (
                            <div
                              className="pt-1.5 border-t border-[#0A5C3A]/10 dark:border-[#34D27B]/15"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {canMoveDeal ? (
                                <button
                                  type="button"
                                  onClick={() => handleMoveDeal(d.id, nextStage)}
                                  className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#0A5C3A] dark:text-[#A7F3D0] bg-[#A7F3D0]/45 dark:bg-[#12A150]/25 hover:bg-[#A7F3D0]/75 rounded-md transition-colors cursor-pointer"
                                >
                                  <span>Advance to {nextStage}</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <div className="flex items-center gap-1.5 text-[#3C5F4F]/75 dark:text-[#86BFA3]/75 py-1">
                                  <Lock className="w-3.5 h-3.5 shrink-0" />
                                  <span>Sales Lead or Admin to advance</span>
                                </div>
                              )}
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Audit Log */}
      <section className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15 flex items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
            Workflow Audit Log
          </h3>
          <span className="text-xs font-mono text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums">
            {auditLog.length} recorded actions
          </span>
        </div>
        <div className="overflow-x-auto max-h-72">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-[#F4FBF7] dark:bg-[#0D2D1F] border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15 text-[#0A5C3A] dark:text-[#A7F3D0]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Timestamp</th>
                <th className="py-2.5 px-4 font-semibold">Actor · Role</th>
                <th className="py-2.5 px-4 font-semibold">Record</th>
                <th className="py-2.5 px-4 font-semibold">Action</th>
                <th className="py-2.5 px-4 font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0A5C3A]/8 dark:divide-[#34D27B]/12">
              {auditLog.map((entry) => (
                <tr key={entry.id} className="hover:bg-[#F4FBF7]/80 dark:hover:bg-[#0D2D1F]/80">
                  <td className="py-2.5 px-4 font-mono text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums whitespace-nowrap">
                    {entry.timestamp}
                  </td>
                  <td className="py-2.5 px-4 text-[#06281B] dark:text-[#ECFDF5] whitespace-nowrap">
                    {entry.actorName} · {entry.actorRole}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[#3C5F4F] dark:text-[#86BFA3] whitespace-nowrap">
                    {entry.entityType} {entry.entityId}
                  </td>
                  <td className="py-2.5 px-4 font-semibold text-[#12A150] dark:text-[#34D27B] whitespace-nowrap">
                    {entry.action}
                  </td>
                  <td className="py-2.5 px-4 text-[#3C5F4F] dark:text-[#86BFA3]">
                    {entry.notes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
