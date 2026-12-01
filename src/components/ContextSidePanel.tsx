import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronRight,
  FileText,
  Lock,
  Sparkles,
  X,
} from "lucide-react";
import {
  DOC_ACCESS_LABELS,
  ROLE_ACCESS_LEVELS,
  SYNTHETIC_DOCUMENTS,
} from "../data/mockData";
import { fetchEntityAISummary } from "../services/aiService";
import type {
  AuditLogEntry,
  CampaignRecord,
  ContextEntityRef,
  CreatorRecord,
  DealRecord,
  EntityAISummary,
  PayoutRecord,
  UserRole,
} from "../types";
import {
  detectCampaignsHealth,
  detectCreatorsHealth,
  detectDealsHealth,
  detectPayoutsHealth,
  evaluatePayoutRules,
  formatINR,
} from "../utils/dataHealth";
import { AITrustLayer, VisibleToTag } from "./AITrustLayer";
import { CreatorAvatar, ShowThumbnail } from "./AvatarAndThumb";
import { HealthRing } from "./HealthRing";

interface ContextSidePanelProps {
  stack: ContextEntityRef[];
  currentRole: UserRole;
  creators: CreatorRecord[];
  campaigns: CampaignRecord[];
  deals: DealRecord[];
  payouts: PayoutRecord[];
  auditLog: AuditLogEntry[];
  onPushContext: (ref: ContextEntityRef) => void;
  onPopToIndex: (index: number) => void;
  onCloseAll: () => void;
  onRequestAccess: (resourceTitle: string, accessLevel: string) => void;
}

export function ContextSidePanel({
  stack,
  currentRole,
  creators,
  campaigns,
  deals,
  payouts,
  auditLog,
  onPushContext,
  onPopToIndex,
  onCloseAll,
  onRequestAccess,
}: ContextSidePanelProps) {
  const activeRef = stack[stack.length - 1] ?? null;
  const [aiSummary, setAiSummary] = useState<EntityAISummary | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && stack.length > 0) {
        onCloseAll();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stack.length, onCloseAll]);

  useEffect(() => {
    setAiSummary(null);
    setAiError(null);
  }, [activeRef?.type, activeRef?.id]);

  const allowedLevels = ROLE_ACCESS_LEVELS[currentRole];

  const resolved = useMemo(() => {
    if (!activeRef) return null;

    if (activeRef.type === "creator") {
      const creator = creators.find((c) => c.id === activeRef.id);
      if (!creator) return null;
      const health = detectCreatorsHealth(creators);
      const isDup = health.candidates.some(
        (c) => c.recordAId === creator.id || c.recordBId === creator.id
      );
      const missingCount =
        (!creator.email ? 1 : 0) +
        (!creator.panTaxId ? 1 : 0) +
        (!creator.handle ? 1 : 0);
      const score = Math.max(45, 100 - (isDup ? 25 : 0) - missingCount * 15);
      const relatedDeals = deals.filter((d) => d.creatorId === creator.id);
      const relatedPayouts = payouts.filter((p) => p.creatorId === creator.id);
      const docs = SYNTHETIC_DOCUMENTS.filter(
        (doc) =>
          doc.content.toLowerCase().includes(creator.name.toLowerCase()) ||
          doc.accessLevel === "Talent+Finance"
      );

      return {
        title: creator.name,
        subtitle: `${creator.id} · ${creator.handle || "No handle"} · ${creator.channel}`,
        healthScore: score,
        avatarName: creator.name,
        record: creator as unknown as Record<string, unknown>,
        facts: [
          { label: "Base Rate", value: formatINR(creator.baseRate) },
          { label: "PAN Tax ID", value: creator.panTaxId || "Missing" },
          { label: "Email", value: creator.email || "Missing" },
          { label: "Category", value: creator.category },
        ],
        related: [
          ...relatedDeals.map((d) => ({
            label: d.dealTitle,
            sub: `Deal · ${d.stage} · ${formatINR(d.contractValue)}`,
            ref: { type: "deal", id: d.id } as ContextEntityRef,
          })),
          ...relatedPayouts.map((p) => ({
            label: `${p.invoiceNo} (${p.stage})`,
            sub: `Payout · ${formatINR(p.amount)}`,
            ref: { type: "payout", id: p.id } as ContextEntityRef,
          })),
        ],
        docs,
      };
    }

    if (activeRef.type === "campaign") {
      const campaign = campaigns.find((c) => c.id === activeRef.id);
      if (!campaign) return null;
      const health = detectCampaignsHealth(campaigns);
      const isDup = health.candidates.some(
        (c) => c.recordAId === campaign.id || c.recordBId === campaign.id
      );
      const missingCount =
        (campaign.budget === null ? 1 : 0) + (!campaign.producer ? 1 : 0);
      const score = Math.max(45, 100 - (isDup ? 25 : 0) - missingCount * 20);
      const relatedDeals = deals.filter((d) => d.campaignId === campaign.id);
      const docs = SYNTHETIC_DOCUMENTS.filter(
        (doc) =>
          doc.content.toLowerCase().includes(campaign.brand.toLowerCase()) ||
          doc.accessLevel === "Creative-all"
      );

      return {
        title: campaign.name,
        subtitle: `${campaign.id} · ${campaign.brand} · ${campaign.channel}`,
        healthScore: score,
        thumbChannel: campaign.channel,
        record: campaign as unknown as Record<string, unknown>,
        facts: [
          {
            label: "Budget",
            value: campaign.budget ? formatINR(campaign.budget) : "Missing",
          },
          {
            label: "Views",
            value: `${(campaign.views / 1000000).toFixed(2)}M`,
          },
          {
            label: "Engagement",
            value: `${campaign.engagementRate.toFixed(1)}%`,
          },
          { label: "Producer", value: campaign.producer || "Unassigned" },
        ],
        related: relatedDeals.map((d) => ({
          label: d.dealTitle,
          sub: `Deal · ${d.stage} · ${formatINR(d.contractValue)}`,
          ref: { type: "deal", id: d.id } as ContextEntityRef,
        })),
        docs,
      };
    }

    if (activeRef.type === "deal") {
      const deal = deals.find((d) => d.id === activeRef.id);
      if (!deal) return null;
      const health = detectDealsHealth(deals);
      const isDup = health.candidates.some(
        (c) => c.recordAId === deal.id || c.recordBId === deal.id
      );
      const score = Math.max(50, 100 - (isDup ? 25 : 0) - (!deal.brandContact ? 20 : 0));
      const creator = creators.find((c) => c.id === deal.creatorId);
      const campaign = campaigns.find((c) => c.id === deal.campaignId);
      const relatedPayouts = payouts.filter((p) => p.dealId === deal.id);
      const docs = SYNTHETIC_DOCUMENTS.filter(
        (doc) =>
          doc.content.toLowerCase().includes(deal.brand.toLowerCase()) ||
          doc.accessLevel === "Sales+Finance"
      );

      return {
        title: deal.dealTitle,
        subtitle: `${deal.id} · ${deal.brand} · Stage: ${deal.stage}`,
        healthScore: score,
        record: deal as unknown as Record<string, unknown>,
        facts: [
          { label: "Contract Value", value: formatINR(deal.contractValue) },
          { label: "Payout Cap", value: formatINR(deal.maxCreatorPayout) },
          { label: "Owner", value: deal.owner },
          { label: "Brand Contact", value: deal.brandContact || "Missing" },
        ],
        related: [
          ...(creator
            ? [
                {
                  label: creator.name,
                  sub: `Lead Creator · ${creator.channel}`,
                  ref: { type: "creator", id: creator.id } as ContextEntityRef,
                },
              ]
            : []),
          ...(campaign
            ? [
                {
                  label: campaign.name,
                  sub: `Campaign · ${campaign.status}`,
                  ref: { type: "campaign", id: campaign.id } as ContextEntityRef,
                },
              ]
            : []),
          ...relatedPayouts.map((p) => ({
            label: `${p.invoiceNo} (${p.stage})`,
            sub: `Payout · ${formatINR(p.amount)}`,
            ref: { type: "payout", id: p.id } as ContextEntityRef,
          })),
        ],
        docs,
      };
    }

    const payout = payouts.find((p) => p.id === activeRef.id);
    if (!payout) return null;
    const rule = evaluatePayoutRules(payout, payouts, deals);
    const health = detectPayoutsHealth(payouts);
    const isDup = health.candidates.some(
      (c) => c.recordAId === payout.id || c.recordBId === payout.id
    );
    const score = Math.max(45, 100 - (isDup ? 30 : 0) - rule.flags.length * 15);
    const creator = creators.find((c) => c.id === payout.creatorId);
    const deal = deals.find((d) => d.id === payout.dealId);
    const docs = SYNTHETIC_DOCUMENTS.filter(
      (doc) =>
        doc.accessLevel === "Finance-only" ||
        doc.accessLevel === "Talent+Finance"
    );

    return {
      title: `${payout.creatorName} · ${payout.invoiceNo}`,
      subtitle: `${payout.id} · Stage: ${payout.stage} · ${payout.submittedDate}`,
      healthScore: score,
      avatarName: payout.creatorName,
      record: payout as unknown as Record<string, unknown>,
      facts: [
        { label: "Amount", value: formatINR(payout.amount) },
        { label: "PAN", value: payout.panOnFile || "Missing" },
        {
          label: "Rule Check",
          value: rule.passed ? "Matches Deal" : rule.flags.join("; "),
        },
        {
          label: "Approver",
          value: payout.approvedBy || "Pending Sign-Off",
        },
      ],
      related: [
        ...(deal
          ? [
              {
                label: deal.dealTitle,
                sub: `Deal · Cap ${formatINR(deal.maxCreatorPayout)}`,
                ref: { type: "deal", id: deal.id } as ContextEntityRef,
              },
            ]
          : []),
        ...(creator
          ? [
              {
                label: creator.name,
                sub: `Creator · ${creator.channel}`,
                ref: { type: "creator", id: creator.id } as ContextEntityRef,
              },
            ]
          : []),
      ],
      docs,
    };
  }, [activeRef, creators, campaigns, deals, payouts]);

  const timeline = useMemo(() => {
    if (!activeRef) return [];
    return auditLog.filter((a) => a.entityId.includes(activeRef.id));
  }, [activeRef, auditLog]);

  const handleGenerateAISummary = async () => {
    if (!activeRef || !resolved) return;
    setLoadingAI(true);
    setAiError(null);
    try {
      const res = await fetchEntityAISummary(
        activeRef.type,
        resolved.record,
        {
          relatedCount: resolved.related.length,
          relatedLabels: resolved.related.map((r) => r.label),
          facts: resolved.facts,
        },
        currentRole
      );
      setAiSummary(res);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : "Unable to generate AI brief."
      );
    } finally {
      setLoadingAI(false);
    }
  };

  return (
    <AnimatePresence>
      {activeRef && resolved && (
        <div className="fixed inset-0 z-[9200] flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCloseAll}
            className="fixed inset-0 bg-[#06281B]/35 backdrop-blur-[1px]"
            aria-hidden="true"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Context Detail Panel"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className="relative z-10 w-full max-w-lg bg-white dark:bg-[#092217] border-l border-[#0A5C3A]/15 dark:border-[#34D27B]/20 shadow-2xl h-full flex flex-col"
          >
            {/* Stacked Breadcrumb Header */}
            <div className="px-5 py-3.5 border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15 flex items-center justify-between gap-3 bg-[#F4FBF7] dark:bg-[#0D2D1F]">
              <div className="flex items-center gap-1.5 text-xs overflow-x-auto">
                {stack.map((item, idx) => {
                  const isLast = idx === stack.length - 1;
                  return (
                    <div key={`${item.type}-${item.id}`} className="flex items-center gap-1.5 shrink-0">
                      {idx > 0 && (
                        <ChevronRight className="w-3.5 h-3.5 text-[#3C5F4F]" />
                      )}
                      <button
                        type="button"
                        onClick={() => onPopToIndex(idx)}
                        className={`font-mono px-1.5 py-0.5 rounded cursor-pointer ${
                          isLast
                            ? "font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]"
                            : "text-[#3C5F4F] dark:text-[#86BFA3] hover:underline"
                        }`}
                      >
                        {item.id}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] font-mono text-[#3C5F4F] dark:text-[#86BFA3]">
                  Esc
                </span>
                <button
                  type="button"
                  onClick={onCloseAll}
                  className="p-1.5 rounded-lg text-[#3C5F4F] hover:text-[#06281B] dark:text-[#86BFA3] hover:bg-white/70 cursor-pointer"
                  aria-label="Close context panel"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* Entity Title + Health Ring */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {resolved.avatarName && (
                    <CreatorAvatar name={resolved.avatarName} size="lg" />
                  )}
                  {resolved.thumbChannel && (
                    <ShowThumbnail
                      channel={resolved.thumbChannel}
                      title={resolved.title}
                      size="md"
                    />
                  )}
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-semibold text-[#06281B] dark:text-[#ECFDF5] truncate">
                      {resolved.title}
                    </h2>
                    <p className="text-xs text-[#3C5F4F] dark:text-[#86BFA3] mt-0.5">
                      {resolved.subtitle}
                    </p>
                  </div>
                </div>
                <HealthRing score={resolved.healthScore} size={46} />
              </div>

              {/* Key Facts */}
              <div className="grid grid-cols-2 gap-3">
                {resolved.facts.map((f) => (
                  <div
                    key={f.label}
                    className="p-3 rounded-lg bg-[#F4FBF7] dark:bg-[#0D2D1F] border border-[#0A5C3A]/10"
                  >
                    <div className="text-[11px] text-[#3C5F4F] dark:text-[#86BFA3]">
                      {f.label}
                    </div>
                    <div className="text-xs font-semibold text-[#06281B] dark:text-[#ECFDF5] mt-0.5 break-words">
                      {f.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Greenroom AI Summary with Trust Layer */}
              <section className="rounded-xl border border-[#12A150]/25 bg-[#F4FBF7]/80 dark:bg-[#0D2D1F] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                    AI Context Brief
                  </span>
                  {!aiSummary && (
                    <button
                      type="button"
                      onClick={handleGenerateAISummary}
                      disabled={loadingAI}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#12A150] hover:bg-[#0A5C3A] text-white text-xs font-medium cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {loadingAI ? "Summarizing..." : "Generate Brief"}
                    </button>
                  )}
                </div>

                {loadingAI && (
                  <div className="space-y-2">
                    <div className="h-3 w-full rounded skeleton-green" />
                    <div className="h-3 w-4/5 rounded skeleton-green" />
                  </div>
                )}

                {aiError && (
                  <div className="text-xs text-red-700 dark:text-red-300">
                    {aiError}
                  </div>
                )}

                {aiSummary && (
                  <>
                    <p className="text-xs text-[#06281B] dark:text-[#ECFDF5] leading-relaxed">
                      {aiSummary.summary}
                    </p>
                    <div className="text-xs font-medium text-[#12A150]">
                      Next step: {aiSummary.nextAction}
                    </div>
                    <AITrustLayer
                      confidence={aiSummary.confidence}
                      sources={[aiSummary.ruleBasis]}
                      whyText={`Generated from ${activeRef.id} record attributes and ${resolved.related.length} linked ERP records.`}
                    />
                  </>
                )}
              </section>

              {/* Related Records (Stack level 2 on click) */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                    Related Records ({resolved.related.length})
                  </h3>
                  {stack.length < 2 && resolved.related.length > 0 && (
                    <span className="text-[11px] text-[#3C5F4F] dark:text-[#86BFA3]">
                      Click to stack panel
                    </span>
                  )}
                </div>

                {resolved.related.length > 0 ? (
                  <div className="space-y-2">
                    {resolved.related.map((rel) => (
                      <button
                        key={`${rel.ref.type}-${rel.ref.id}`}
                        type="button"
                        onClick={() => onPushContext(rel.ref)}
                        className="w-full flex items-center justify-between gap-3 p-3 rounded-lg border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 hover:border-[#12A150] text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#06281B] dark:text-[#ECFDF5] truncate">
                            {rel.label}
                          </div>
                          <div className="text-[11px] text-[#3C5F4F] dark:text-[#86BFA3]">
                            {rel.sub}
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#12A150] shrink-0" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
                    No linked records found.
                  </p>
                )}
              </section>

              {/* Permission-Aware Linked Documents */}
              <section className="space-y-2">
                <h3 className="text-xs font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                  Linked Documents ({resolved.docs.length})
                </h3>
                <div className="space-y-2">
                  {resolved.docs.slice(0, 4).map((doc) => {
                    const allowed = allowedLevels.includes(doc.accessLevel);
                    return (
                      <div
                        key={doc.id}
                        className="p-3 rounded-lg border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#06281B] dark:text-[#ECFDF5] min-w-0">
                            {allowed ? (
                              <FileText className="w-3.5 h-3.5 text-[#12A150] shrink-0" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-[#3C5F4F] shrink-0" />
                            )}
                            <span className="truncate">{doc.title}</span>
                          </div>
                          <VisibleToTag
                            roles={DOC_ACCESS_LABELS[doc.accessLevel]}
                          />
                        </div>

                        {allowed ? (
                          <p className="text-[11px] text-[#3C5F4F] dark:text-[#86BFA3] line-clamp-2">
                            {doc.content}
                          </p>
                        ) : (
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <span className="text-[11px] text-[#3C5F4F] blur-[2.5px] select-none">
                              Restricted contractual clause preview
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onRequestAccess(doc.title, doc.accessLevel)
                              }
                              className="text-[11px] font-semibold text-[#12A150] hover:underline whitespace-nowrap cursor-pointer"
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

              {/* Change Timeline */}
              <section className="space-y-2">
                <h3 className="text-xs font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                  Timeline of Changes
                </h3>
                {timeline.length > 0 ? (
                  <div className="space-y-2">
                    {timeline.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-2.5 rounded-lg bg-[#F4FBF7] dark:bg-[#0D2D1F] text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#12A150]">
                            {ev.action}
                          </span>
                          <span className="font-mono text-[11px] text-[#3C5F4F] dark:text-[#86BFA3]">
                            {ev.timestamp}
                          </span>
                        </div>
                        <div className="text-[#06281B] dark:text-[#ECFDF5] mt-0.5">
                          {ev.actorName} ({ev.actorRole})
                        </div>
                        <div className="text-[#3C5F4F] dark:text-[#86BFA3]">
                          {ev.notes}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
                    No audit transitions recorded for this record yet.
                  </p>
                )}
              </section>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
