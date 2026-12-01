import { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  X,
} from "lucide-react";
import {
  DOC_ACCESS_LABELS,
  ROLE_ACCESS_LEVELS,
  ROLE_DELTA_SUMMARY,
  SYNTHETIC_DOCUMENTS,
} from "../data/mockData";
import { EASE_SMOOTH } from "../motion/variants";
import type {
  AccessRequestItem,
  AuditLogEntry,
  CampaignRecord,
  ContentIdea,
  ContextEntityRef,
  CreatorRecord,
  DealRecord,
  ModuleId,
  PayoutRecord,
  PayoutStage,
  UserRole,
} from "../types";
import {
  detectCampaignsHealth,
  detectCreatorsHealth,
  detectDealsHealth,
  detectPayoutsHealth,
  evaluatePayoutRules,
  FINANCE_THRESHOLD,
  formatINR,
} from "../utils/dataHealth";
import { CreatorAvatar, ShowThumbnail } from "./AvatarAndThumb";
import { VisibleToTag } from "./AITrustLayer";
import { HealthRing } from "./HealthRing";
import { MagneticButton } from "./MagneticButton";
import { TiltCard } from "./TiltCard";

interface RoleHomeScreenProps {
  currentRole: UserRole;
  creators: CreatorRecord[];
  campaigns: CampaignRecord[];
  deals: DealRecord[];
  payouts: PayoutRecord[];
  auditLog: AuditLogEntry[];
  savedIdeas: ContentIdea[];
  accessRequests: AccessRequestItem[];
  onNavigateModule: (mod: ModuleId) => void;
  onOpenContext: (ref: ContextEntityRef) => void;
  onAdvancePayout: (payoutId: string, nextStage: PayoutStage) => void;
  onRequestAccess: (resourceTitle: string, accessLevel: string) => void;
  onResolveAccessRequest: (reqId: string, decision: "approved" | "denied") => void;
  onOpenCommandBar: () => void;
}

export function RoleHomeScreen({
  currentRole,
  creators,
  campaigns,
  deals,
  payouts,
  auditLog,
  savedIdeas,
  accessRequests,
  onNavigateModule,
  onOpenContext,
  onAdvancePayout,
  onRequestAccess,
  onResolveAccessRequest,
  onOpenCommandBar,
}: RoleHomeScreenProps) {
  const reducedMotion = useReducedMotion();
  const deltaItems = ROLE_DELTA_SUMMARY[currentRole];
  const allowedLevels = ROLE_ACCESS_LEVELS[currentRole];

  const payoutsWithRules = useMemo(
    () =>
      payouts.map((p) => ({
        payout: p,
        rule: evaluatePayoutRules(p, payouts, deals),
      })),
    [payouts, deals]
  );

  const awaitingApproval = useMemo(
    () =>
      payoutsWithRules.filter(
        ({ payout }) =>
          payout.stage === "Verified" || payout.stage === "Submitted"
      ),
    [payoutsWithRules]
  );

  const cashTotals = useMemo(() => {
    const paidOut = payouts
      .filter((p) => p.stage === "Paid")
      .reduce((s, p) => s + p.amount, 0);
    const pendingCash = payouts
      .filter((p) => p.stage !== "Paid")
      .reduce((s, p) => s + p.amount, 0);
    const contractedRev = deals
      .filter((d) => d.stage !== "Lead")
      .reduce((s, d) => s + d.contractValue, 0);
    return { paidOut, pendingCash, contractedRev };
  }, [payouts, deals]);

  const marginAlerts = useMemo(() => {
    return campaigns
      .map((cmp) => {
        const linkedDeals = deals.filter((d) => d.campaignId === cmp.id);
        const rev =
          linkedDeals.reduce((s, d) => s + d.contractValue, 0) ||
          cmp.budget ||
          0;
        const dealIds = new Set(linkedDeals.map((d) => d.id));
        const cost =
          payouts
            .filter((p) => dealIds.has(p.dealId))
            .reduce((s, p) => s + p.amount, 0) + Math.round(rev * 0.22);
        const marginPct = rev > 0 ? Math.round(((rev - cost) / rev) * 100) : 0;
        return { campaign: cmp, rev, cost, marginPct };
      })
      .filter((x) => x.rev === 0 || x.marginPct < 60)
      .slice(0, 4);
  }, [campaigns, deals, payouts]);

  const healthStats = useMemo(
    () => [
      detectCreatorsHealth(creators),
      detectCampaignsHealth(campaigns),
      detectDealsHealth(deals),
      detectPayoutsHealth(payouts),
    ],
    [creators, campaigns, deals, payouts]
  );

  const primaryAction = (() => {
    switch (currentRole) {
      case "Finance Manager":
        return {
          label: "Review Payout Approvals",
          onClick: () => onNavigateModule("workflow-automation"),
        };
      case "Sales / Deals Lead":
        return {
          label: "Open Deal Pipeline",
          onClick: () => onNavigateModule("workflow-automation"),
        };
      case "Creative Producer":
        return {
          label: "Generate New Concept Brief",
          onClick: () => onNavigateModule("content-studio"),
        };
      case "Talent Manager":
        return {
          label: "Verify Creator Payouts",
          onClick: () => onNavigateModule("workflow-automation"),
        };
      case "Admin":
        return {
          label: "Resolve ERP Duplicates",
          onClick: () => onNavigateModule("data-health"),
        };
    }
  })();

  const lockedFinanceDoc = SYNTHETIC_DOCUMENTS.find(
    (d) => !allowedLevels.includes(d.accessLevel)
  );

  return (
    <div className="space-y-6">
      {/* Role Header + Single Primary Action */}
      <section className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#12A150] dark:text-[#34D27B]">
            {currentRole} Workspace
          </div>
          <h2 className="font-display text-lg font-semibold text-[#06281B] dark:text-[#ECFDF5] mt-0.5">
            Ready before it goes live
          </h2>
          <p className="text-xs text-[#3C5F4F] dark:text-[#86BFA3] mt-0.5">
            Click any record to inspect its Context Panel, or press{" "}
            <button
              type="button"
              onClick={onOpenCommandBar}
              className="font-mono px-1.5 py-0.5 rounded bg-[#F4FBF7] dark:bg-[#0D2D1F] border border-[#0A5C3A]/20 text-[#0A5C3A] dark:text-[#A7F3D0] cursor-pointer"
            >
              ⌘K
            </button>{" "}
            to query with Greenroom AI.
          </p>
        </div>

        <MagneticButton onClick={primaryAction.onClick}>
          {primaryAction.label}
          <ArrowRight className="w-4 h-4" />
        </MagneticButton>
      </section>

      {/* What Changed Since You Last Looked Strip */}
      <section className="bg-[#EFF9F3] dark:bg-[#0D2D1F] border border-[#12A150]/20 rounded-xl px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
        <span className="font-semibold text-[#0A5C3A] dark:text-[#A7F3D0] shrink-0">
          What changed since you last looked:
        </span>
        {deltaItems.map((item, i) => (
          <motion.span
            key={item}
            initial={reducedMotion ? false : { opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.25, delay: i * 0.06, ease: EASE_SMOOTH }}
            className="text-[#06281B] dark:text-[#ECFDF5] flex items-center gap-1.5"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#12A150] inline-block" />
            {item}
          </motion.span>
        ))}
      </section>

      {/* FINANCE MANAGER HOME */}
      {currentRole === "Finance Manager" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <TiltCard className="lg:col-span-7 bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                  Payouts Awaiting Approval ({awaitingApproval.length})
                </h3>
                <VisibleToTag roles="Finance, Admin" />
              </div>
              <button
                type="button"
                onClick={() => onNavigateModule("workflow-automation")}
                className="text-xs font-medium text-[#12A150] hover:underline cursor-pointer"
              >
                Open pipeline
              </button>
            </div>

            <div className="divide-y divide-[#0A5C3A]/10 dark:divide-[#34D27B]/15">
              {awaitingApproval.slice(0, 5).map(({ payout, rule }) => {
                const canOneTap =
                  payout.stage === "Verified" && rule.passed;
                return (
                  <div
                    key={payout.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onOpenContext({ type: "payout", id: payout.id })
                      }
                      className="flex items-center gap-3 text-left min-w-0 cursor-pointer group"
                    >
                      <CreatorAvatar name={payout.creatorName} size="md" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#06281B] dark:text-[#ECFDF5] group-hover:text-[#12A150] truncate">
                          {payout.creatorName} · {payout.invoiceNo}
                        </div>
                        <div className="text-xs text-[#3C5F4F] dark:text-[#86BFA3] flex flex-wrap items-center gap-1.5">
                          <span className="font-mono">{payout.stage}</span>
                          {!rule.passed ? (
                            <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-medium">
                              <AlertTriangle className="w-3 h-3" />
                              {rule.flags[0]}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#12A150]">
                              <CheckCircle2 className="w-3 h-3" />
                              Matches deal cap
                              {payout.amount > FINANCE_THRESHOLD
                                ? " · > ₹2L Gate"
                                : ""}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-mono text-sm font-semibold text-[#06281B] dark:text-[#ECFDF5] tabular-nums">
                        {formatINR(payout.amount)}
                      </span>
                      {canOneTap && (
                        <button
                          type="button"
                          onClick={() => onAdvancePayout(payout.id, "Approved")}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#12A150] hover:bg-[#0A5C3A] text-white text-xs font-medium cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Approve
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </TiltCard>

          <div className="lg:col-span-5 space-y-6">
            <TiltCard className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-3">
              <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                Studio Cash Summary
              </h3>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <div className="text-[#3C5F4F] dark:text-[#86BFA3]">
                    Contracted Rev
                  </div>
                  <div className="font-mono text-base font-semibold text-[#06281B] dark:text-[#ECFDF5] tabular-nums mt-0.5">
                    {formatINR(cashTotals.contractedRev)}
                  </div>
                </div>
                <div>
                  <div className="text-[#3C5F4F] dark:text-[#86BFA3]">
                    Disbursed
                  </div>
                  <div className="font-mono text-base font-semibold text-[#12A150] tabular-nums mt-0.5">
                    {formatINR(cashTotals.paidOut)}
                  </div>
                </div>
                <div>
                  <div className="text-[#3C5F4F] dark:text-[#86BFA3]">
                    Pending Outflow
                  </div>
                  <div className="font-mono text-base font-semibold text-amber-600 tabular-nums mt-0.5">
                    {formatINR(cashTotals.pendingCash)}
                  </div>
                </div>
              </div>
            </TiltCard>

            <TiltCard className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-3">
              <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                Campaign Margin Alerts
              </h3>
              <div className="space-y-2.5">
                {marginAlerts.map((item) => (
                  <button
                    key={item.campaign.id}
                    type="button"
                    onClick={() =>
                      onOpenContext({ type: "campaign", id: item.campaign.id })
                    }
                    className="w-full flex items-center justify-between gap-3 text-left p-2.5 rounded-lg bg-[#F4FBF7] dark:bg-[#0D2D1F] hover:border-[#12A150] border border-transparent transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <TrendingDown className="w-4 h-4 text-amber-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#06281B] dark:text-[#ECFDF5] truncate">
                          {item.campaign.name}
                        </div>
                        <div className="text-[11px] text-[#3C5F4F] dark:text-[#86BFA3]">
                          {item.rev === 0
                            ? "Missing budget / deal link"
                            : `Margin ${item.marginPct}% (target 58%)`}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-[#0A5C3A] dark:text-[#A7F3D0] tabular-nums shrink-0">
                      {formatINR(item.rev)}
                    </span>
                  </button>
                ))}
              </div>
            </TiltCard>
          </div>
        </div>
      )}

      {/* SALES / DEALS LEAD HOME */}
      {currentRole === "Sales / Deals Lead" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <TiltCard className="lg:col-span-4 bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              Deal Pipeline Summary
            </h3>
            <div className="space-y-3 pt-1">
              {(["Lead", "Signed", "Delivered"] as const).map((st) => {
                const list = deals.filter((d) => d.stage === st);
                const val = list.reduce((s, d) => s + d.contractValue, 0);
                return (
                  <div
                    key={st}
                    className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-[#F4FBF7] dark:bg-[#0D2D1F]"
                  >
                    <span className="font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                      {st} ({list.length})
                    </span>
                    <span className="font-mono font-semibold text-[#12A150] tabular-nums">
                      {formatINR(val)}
                    </span>
                  </div>
                );
              })}
            </div>
          </TiltCard>

          <TiltCard className="lg:col-span-4 bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              Deals Needing Attention
            </h3>
            <div className="space-y-2.5">
              {deals
                .filter((d) => d.stage !== "Delivered" || !d.brandContact)
                .slice(0, 4)
                .map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onOpenContext({ type: "deal", id: d.id })}
                    className="w-full text-left p-2.5 rounded-lg bg-[#F4FBF7] dark:bg-[#0D2D1F] hover:border-[#12A150] border border-transparent cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                      <span className="truncate">{d.dealTitle}</span>
                      <span className="font-mono text-[#12A150] shrink-0">
                        {formatINR(d.contractValue)}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#3C5F4F] dark:text-[#86BFA3] mt-0.5">
                      Stage: {d.stage} · {!d.brandContact ? "Missing brand contact" : "Awaiting deliverable sign-off"}
                    </div>
                  </button>
                ))}
            </div>
          </TiltCard>

          <TiltCard className="lg:col-span-4 bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              Upcoming Brand Renewals
            </h3>
            <div className="space-y-2.5 text-xs">
              {deals.slice(0, 3).map((d, idx) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onOpenContext({ type: "deal", id: d.id })}
                  className="w-full flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#F4FBF7] dark:bg-[#0D2D1F] text-left cursor-pointer"
                >
                  <div>
                    <div className="font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                      {d.brand} Q1 Retainer
                    </div>
                    <div className="text-[#3C5F4F] dark:text-[#86BFA3]">
                      Prior: {formatINR(d.contractValue)}
                    </div>
                  </div>
                  <span className="font-mono text-[#0A5C3A] dark:text-[#A7F3D0]">
                    In {(idx + 1) * 9}d
                  </span>
                </button>
              ))}
            </div>
          </TiltCard>
        </div>
      )}

      {/* CREATIVE PRODUCER HOME */}
      {currentRole === "Creative Producer" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <TiltCard className="lg:col-span-6 bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              My Active Shows & Deadlines
            </h3>
            <div className="divide-y divide-[#0A5C3A]/10 dark:divide-[#34D27B]/15">
              {campaigns
                .filter((c) => c.status !== "Completed")
                .slice(0, 5)
                .map((c, idx) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onOpenContext({ type: "campaign", id: c.id })}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ShowThumbnail channel={c.channel} title={c.name} />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#06281B] dark:text-[#ECFDF5] group-hover:text-[#12A150] truncate">
                          {c.name}
                        </div>
                        <div className="text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
                          {c.channel} · {c.format}
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-mono text-[#0A5C3A] dark:text-[#A7F3D0] shrink-0">
                      <CalendarClock className="w-3.5 h-3.5" />
                      Dec {4 + idx * 2}
                    </span>
                  </button>
                ))}
            </div>
          </TiltCard>

          <TiltCard className="lg:col-span-3 bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              New Creative Briefs
            </h3>
            <div className="space-y-2.5 text-xs">
              {SYNTHETIC_DOCUMENTS.filter(
                (d) => d.accessLevel === "Creative-all"
              ).map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => onNavigateModule("knowledge-assistant")}
                  className="w-full text-left p-2.5 rounded-lg bg-[#F4FBF7] dark:bg-[#0D2D1F] hover:border-[#12A150] border border-transparent cursor-pointer"
                >
                  <div className="flex items-center gap-1.5 font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                    <FileText className="w-3.5 h-3.5 text-[#12A150] shrink-0" />
                    <span className="truncate">{doc.title}</span>
                  </div>
                  <div className="text-[#3C5F4F] dark:text-[#86BFA3] mt-0.5">
                    {doc.docType} · Updated {doc.updatedAt}
                  </div>
                </button>
              ))}
            </div>
          </TiltCard>

          <TiltCard className="lg:col-span-3 bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              Ideas in Progress ({savedIdeas.length})
            </h3>
            {savedIdeas.length > 0 ? (
              <div className="space-y-2 text-xs">
                {savedIdeas.slice(0, 3).map((idea) => (
                  <div
                    key={idea.id}
                    className="p-2.5 rounded-lg bg-[#F4FBF7] dark:bg-[#0D2D1F]"
                  >
                    <div className="font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                      {idea.title}
                    </div>
                    <div className="text-[#3C5F4F] dark:text-[#86BFA3]">
                      {idea.format} · {idea.runtime}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-[#3C5F4F] dark:text-[#86BFA3] space-y-2">
                <p>No saved concepts yet.</p>
                <button
                  type="button"
                  onClick={() => onNavigateModule("content-studio")}
                  className="inline-flex items-center gap-1 text-[#12A150] font-semibold cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Deal 5 ideas in Content AI Studio
                </button>
              </div>
            )}
          </TiltCard>
        </div>
      )}

      {/* TALENT MANAGER HOME */}
      {currentRole === "Talent Manager" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <TiltCard className="lg:col-span-6 bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              My Priority Creators
            </h3>
            <div className="divide-y divide-[#0A5C3A]/10 dark:divide-[#34D27B]/15">
              {creators.slice(0, 5).map((cr) => {
                const crDeals = deals.filter((d) => d.creatorId === cr.id);
                return (
                  <button
                    key={cr.id}
                    type="button"
                    onClick={() => onOpenContext({ type: "creator", id: cr.id })}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CreatorAvatar name={cr.name} size="md" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#06281B] dark:text-[#ECFDF5] group-hover:text-[#12A150] truncate">
                          {cr.name}
                        </div>
                        <div className="text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
                          {cr.channel} · {crDeals.length} active deal(s)
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#0A5C3A] dark:text-[#A7F3D0] tabular-nums">
                      {formatINR(cr.baseRate)}/ep
                    </span>
                  </button>
                );
              })}
            </div>
          </TiltCard>

          <TiltCard className="lg:col-span-6 bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              Payout Status by Creator
            </h3>
            <div className="space-y-2.5">
              {payouts.slice(0, 5).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onOpenContext({ type: "payout", id: p.id })}
                  className="w-full flex items-center justify-between gap-3 p-2.5 rounded-lg bg-[#F4FBF7] dark:bg-[#0D2D1F] text-left cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                      {p.creatorName} · {p.invoiceNo}
                    </div>
                    <div className="text-[11px] text-[#3C5F4F] dark:text-[#86BFA3]">
                      Stage: {p.stage}
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#12A150] tabular-nums">
                    {formatINR(p.amount)}
                  </span>
                </button>
              ))}
            </div>
          </TiltCard>
        </div>
      )}

      {/* ADMIN HOME */}
      {currentRole === "Admin" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <TiltCard className="lg:col-span-4 bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-4">
            <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              ERP Health Rings
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {healthStats.map((h) => (
                <div
                  key={h.table}
                  className="p-2.5 rounded-lg bg-[#F4FBF7] dark:bg-[#0D2D1F] flex items-center gap-2.5"
                >
                  <HealthRing score={h.qualityScore} size={40} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                      {h.label}
                    </div>
                    <div className="text-[11px] text-[#3C5F4F] dark:text-[#86BFA3]">
                      {h.duplicateCount} dupes
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </TiltCard>

          <TiltCard className="lg:col-span-4 bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              Permission Requests ({accessRequests.filter((r) => r.status === "pending").length} pending)
            </h3>
            <div className="space-y-2.5">
              {accessRequests.slice(0, 4).map((req) => (
                <div
                  key={req.id}
                  className="p-2.5 rounded-lg bg-[#F4FBF7] dark:bg-[#0D2D1F] text-xs space-y-1.5"
                >
                  <div className="font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                    {req.requesterName} ({req.requesterRole})
                  </div>
                  <div className="text-[#3C5F4F] dark:text-[#86BFA3]">
                    Requested: {req.resourceTitle}
                  </div>
                  {req.status === "pending" ? (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onResolveAccessRequest(req.id, "approved")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#12A150] text-white font-medium cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => onResolveAccessRequest(req.id, "denied")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#0A5C3A]/20 text-[#3C5F4F] dark:text-[#86BFA3] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        Deny
                      </button>
                    </div>
                  ) : (
                    <div className="font-medium text-[#12A150]">
                      Status: {req.status}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </TiltCard>

          <TiltCard className="lg:col-span-4 bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              Recent Audit Highlights
            </h3>
            <div className="space-y-2.5 text-xs">
              {auditLog.slice(0, 4).map((entry) => (
                <div
                  key={entry.id}
                  className="p-2.5 rounded-lg bg-[#F4FBF7] dark:bg-[#0D2D1F]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#12A150]">
                      {entry.action}
                    </span>
                    <span className="font-mono text-[11px] text-[#3C5F4F] dark:text-[#86BFA3]">
                      {entry.entityId}
                    </span>
                  </div>
                  <div className="text-[#06281B] dark:text-[#ECFDF5] mt-0.5">
                    {entry.actorName} · {entry.actorRole}
                  </div>
                </div>
              ))}
            </div>
          </TiltCard>
        </div>
      )}

      {/* Permission-Aware Restricted Preview Card (blurred + Request access) for non-Admin roles */}
      {lockedFinanceDoc && (
        <section className="relative overflow-hidden bg-white/90 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#0A5C3A] dark:text-[#A7F3D0]" />
                <span className="text-xs font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                  Restricted Studio Resource
                </span>
                <VisibleToTag
                  roles={DOC_ACCESS_LABELS[lockedFinanceDoc.accessLevel]}
                />
              </div>
              <div className="text-sm font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                {lockedFinanceDoc.title}
              </div>
              <p className="text-xs text-[#3C5F4F] dark:text-[#86BFA3] blur-[3px] select-none max-w-2xl">
                {lockedFinanceDoc.content.slice(0, 140)}
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                onRequestAccess(
                  lockedFinanceDoc.title,
                  lockedFinanceDoc.accessLevel
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#12A150]/35 bg-[#F4FBF7] dark:bg-[#0D2D1F] hover:bg-[#A7F3D0]/40 text-xs font-semibold text-[#0A5C3A] dark:text-[#A7F3D0] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Request access
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
