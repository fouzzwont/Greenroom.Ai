import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { AlertCircle, CalendarDays, RefreshCw, Sparkles } from "lucide-react";
import { EASE_SMOOTH } from "../motion/variants";
import { generateReportSummary } from "../services/aiService";
import type {
  CampaignRecord,
  ContextEntityRef,
  DealRecord,
  PayoutRecord,
  ReportSummaryResponse,
} from "../types";
import {
  detectCampaignsHealth,
  detectPayoutsHealth,
  formatINR,
} from "../utils/dataHealth";
import { AITrustLayer } from "./AITrustLayer";
import { ShowThumbnail } from "./AvatarAndThumb";
import { GreenSkeleton } from "./GreenSkeleton";
import { MagneticButton } from "./MagneticButton";
import { TiltCard } from "./TiltCard";

interface AutoReportsProps {
  campaigns: CampaignRecord[];
  deals: DealRecord[];
  payouts: PayoutRecord[];
  lastRefreshedAt: string;
  reportSummary: ReportSummaryResponse | null;
  onSetReportSummary: (summary: ReportSummaryResponse) => void;
  onManualRefresh: () => void;
  onOpenContext: (ref: ContextEntityRef) => void;
  onTrackReportGenerated: () => void;
}

type ReportTab = "pnl" | "content";

const PLATFORMS = ["YouTube Main", "Instagram Reels", "YouTube Shorts"] as const;

function useCountUp(target: number, durationMs = 700): number {
  const reducedMotion = useReducedMotion();
  const [value, setValue] = useState(reducedMotion ? target : 0);

  useEffect(() => {
    if (reducedMotion) {
      setValue(target);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(target * eased);
      if (progress < 1) {
        raf = window.requestAnimationFrame(tick);
      } else {
        setValue(target);
      }
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [target, durationMs, reducedMotion]);

  return value;
}

export function AutoReports({
  campaigns,
  deals,
  payouts,
  lastRefreshedAt,
  reportSummary,
  onSetReportSummary,
  onManualRefresh,
  onOpenContext,
  onTrackReportGenerated,
}: AutoReportsProps) {
  const reducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<ReportTab>("pnl");
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const campaignHealth = useMemo(() => detectCampaignsHealth(campaigns), [campaigns]);
  const payoutHealth = useMemo(() => detectPayoutsHealth(payouts), [payouts]);

  const pnlRows = useMemo(() => {
    return campaigns.map((cmp) => {
      const linkedDeals = deals.filter((d) => d.campaignId === cmp.id);
      const dealIds = new Set(linkedDeals.map((d) => d.id));
      const revenue =
        linkedDeals.length > 0
          ? linkedDeals.reduce((sum, d) => sum + d.contractValue, 0)
          : cmp.budget ?? 0;

      const linkedPayouts = payouts.filter((p) => dealIds.has(p.dealId));
      const creatorCost = linkedPayouts.reduce((sum, p) => sum + p.amount, 0);
      const productionCost = Math.round(revenue * 0.22);
      const totalCost = creatorCost + productionCost;
      const margin = revenue - totalCost;
      const marginPct = revenue > 0 ? Math.round((margin / revenue) * 100) : 0;

      return {
        id: cmp.id,
        name: cmp.name,
        brand: cmp.brand,
        channel: cmp.channel,
        revenue,
        creatorCost,
        productionCost,
        margin,
        marginPct,
      };
    });
  }, [campaigns, deals, payouts]);

  const pnlTotals = useMemo(() => {
    const totalRevenue = pnlRows.reduce((s, r) => s + r.revenue, 0);
    const totalCreatorCost = pnlRows.reduce((s, r) => s + r.creatorCost, 0);
    const totalProdCost = pnlRows.reduce((s, r) => s + r.productionCost, 0);
    const totalMargin = pnlRows.reduce((s, r) => s + r.margin, 0);
    const avgMarginPct =
      totalRevenue > 0 ? (totalMargin / totalRevenue) * 100 : 0;
    return {
      totalRevenue,
      totalCreatorCost,
      totalProdCost,
      totalMargin,
      avgMarginPct,
    };
  }, [pnlRows]);

  const formatBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { format: string; campaigns: number; views: number; engSum: number }
    >();
    for (const c of campaigns) {
      const curr = map.get(c.format) ?? {
        format: c.format,
        campaigns: 0,
        views: 0,
        engSum: 0,
      };
      curr.campaigns += 1;
      curr.views += c.views;
      curr.engSum += c.engagementRate;
      map.set(c.format, curr);
    }
    return Array.from(map.values())
      .map((item) => ({
        format: item.format,
        campaigns: item.campaigns,
        views: item.views,
        avgEngagement: Number((item.engSum / item.campaigns).toFixed(2)),
      }))
      .sort((a, b) => b.views - a.views);
  }, [campaigns]);

  const contentTotals = useMemo(() => {
    const totalViews = campaigns.reduce((s, c) => s + c.views, 0);
    const avgEngagement =
      campaigns.length > 0
        ? campaigns.reduce((s, c) => s + c.engagementRate, 0) / campaigns.length
        : 0;
    const topFormat = formatBreakdown[0]?.format ?? "—";
    return { totalViews, avgEngagement, topFormat };
  }, [campaigns, formatBreakdown]);

  const animatedRevenue = useCountUp(pnlTotals.totalRevenue);
  const animatedCreatorCost = useCountUp(pnlTotals.totalCreatorCost);
  const animatedMargin = useCountUp(pnlTotals.totalMargin);
  const animatedMarginPct = useCountUp(pnlTotals.avgMarginPct);
  const animatedViews = useCountUp(contentTotals.totalViews);
  const animatedEng = useCountUp(contentTotals.avgEngagement);

  const topPnlChartRows = useMemo(
    () => [...pnlRows].sort((a, b) => b.revenue - a.revenue).slice(0, 7),
    [pnlRows]
  );

  // Waterfall steps: Revenue -> -Creator Cost -> -Prod. Overhead -> Net Margin
  const waterfallSteps = useMemo(() => {
    const rev = Math.max(1, pnlTotals.totalRevenue);
    const creatorPct = (pnlTotals.totalCreatorCost / rev) * 100;
    const prodPct = (pnlTotals.totalProdCost / rev) * 100;
    const marginPct = Math.max(0, 100 - creatorPct - prodPct);
    return [
      {
        label: "Total Revenue",
        amount: pnlTotals.totalRevenue,
        bottomPct: 0,
        heightPct: 100,
        color: "bg-[#0A5C3A]",
        sign: "",
      },
      {
        label: "Creator Payouts",
        amount: pnlTotals.totalCreatorCost,
        bottomPct: Math.max(0, 100 - creatorPct),
        heightPct: Math.max(4, creatorPct),
        color: "bg-amber-500",
        sign: "−",
      },
      {
        label: "Prod. Overhead (22%)",
        amount: pnlTotals.totalProdCost,
        bottomPct: marginPct,
        heightPct: Math.max(4, prodPct),
        color: "bg-amber-700",
        sign: "−",
      },
      {
        label: "Net Studio Margin",
        amount: pnlTotals.totalMargin,
        bottomPct: 0,
        heightPct: Math.max(6, marginPct),
        color: "bg-[#12A150]",
        sign: "=",
      },
    ];
  }, [pnlTotals]);

  // Content release calendar grouped by platform
  const releaseTimeline = useMemo(() => {
    return PLATFORMS.map((platform, pIdx) => {
      const items = campaigns
        .filter((c, cIdx) => {
          if (c.platform) return c.platform === platform;
          if (c.format.includes("Long-form")) return platform === "YouTube Main";
          if (c.format.includes("Reel")) return platform === "Instagram Reels";
          return (cIdx + pIdx) % 3 === 0;
        })
        .slice(0, 5)
        .map((c, idx) => ({
          campaign: c,
          dateLabel: c.releaseDate ?? `Dec ${3 + idx * 4 + pIdx}`,
        }));
      return { platform, items };
    });
  }, [campaigns]);

  const maxFormatViews = Math.max(1, ...formatBreakdown.map((f) => f.views));

  const marginLinePoints = useMemo(() => {
    if (topPnlChartRows.length === 0) return "";
    const w = 420;
    const h = 84;
    return topPnlChartRows
      .map((r, i) => {
        const x =
          topPnlChartRows.length === 1
            ? w / 2
            : (i / (topPnlChartRows.length - 1)) * (w - 24) + 12;
        const clampedPct = Math.max(30, Math.min(85, r.marginPct));
        const y = h - ((clampedPct - 30) / 55) * (h - 20) - 10;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [topPnlChartRows]);

  const handleGenerateSummary = async () => {
    setError(null);
    setLoadingSummary(true);
    try {
      const summary = await generateReportSummary(
        {
          totalRevenueINR: pnlTotals.totalRevenue,
          totalCreatorCostINR: pnlTotals.totalCreatorCost,
          totalGrossMarginINR: pnlTotals.totalMargin,
          averageMarginPercent: pnlTotals.avgMarginPct.toFixed(1),
          topCampaigns: topPnlChartRows.slice(0, 5).map((r) => ({
            name: r.name,
            revenue: formatINR(r.revenue),
            creatorCost: formatINR(r.creatorCost),
            marginPct: `${r.marginPct}%`,
          })),
        },
        {
          totalViews: contentTotals.totalViews,
          averageEngagementRate: `${contentTotals.avgEngagement.toFixed(2)}%`,
          topFormatByViews: contentTotals.topFormat,
          formatPerformance: formatBreakdown,
        },
        {
          remainingCampaignDuplicates: campaignHealth.duplicateCount,
          remainingPayoutDuplicates: payoutHealth.duplicateCount,
          missingCampaignFields: campaignHealth.missingFieldsCount,
        }
      );
      onSetReportSummary(summary);
      onTrackReportGenerated();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate report summary."
      );
    } finally {
      setLoadingSummary(false);
    }
  };

  const pendingCleanupCount =
    campaignHealth.duplicateCount + payoutHealth.duplicateCount;

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <section className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-base font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              Automated Studio Performance & P&L
            </h2>
            <span className="text-xs font-mono text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums">
              Last refreshed: {lastRefreshedAt}
            </span>
          </div>
          <p className="text-sm text-[#3C5F4F] dark:text-[#86BFA3]">
            Live metrics computed directly from Campaigns, Deals, and Payouts tables.
            {pendingCleanupCount > 0 && (
              <span className="text-amber-700 dark:text-amber-300 font-medium">
                {" "}
                Note: {pendingCleanupCount} unmerged duplicate(s) remain in Data Health Center.
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <MagneticButton variant="secondary" onClick={onManualRefresh} className="text-xs py-2 px-3.5">
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh Data
          </MagneticButton>

          <MagneticButton onClick={handleGenerateSummary} loading={loadingSummary}>
            <Sparkles className="w-4 h-4" />
            Generate Summary
          </MagneticButton>
        </div>
      </section>

      {error && (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-800/60 bg-red-50 dark:bg-red-950/40 text-sm text-red-800 dark:text-red-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loadingSummary && <GreenSkeleton variant="cards" rows={3} />}

      {reportSummary && !loadingSummary && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE_SMOOTH }}
          className="bg-white dark:bg-[#092217] border border-[#12A150]/35 rounded-xl p-5 space-y-4 shadow-sm shadow-[#12A150]/10"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#12A150] dark:text-[#34D27B]" />
              <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                Greenroom AI Executive Insight Summary
              </h3>
            </div>
            <span className="text-xs font-mono text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums">
              Generated {reportSummary.generatedAt}
            </span>
          </div>
          <p className="text-sm text-[#06281B] dark:text-[#ECFDF5] leading-relaxed font-medium">
            {reportSummary.headline}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-[#0A5C3A]/10 dark:border-[#34D27B]/15">
            <div>
              <div className="text-xs font-semibold text-[#3C5F4F] dark:text-[#86BFA3] mb-2">
                Key Takeaways
              </div>
              <ul className="space-y-1.5 text-sm text-[#06281B]/85 dark:text-[#ECFDF5]/85 list-disc pl-4">
                {reportSummary.insights.map((ins, i) => (
                  <li key={i}>{ins}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="text-xs font-semibold text-[#3C5F4F] dark:text-[#86BFA3] mb-2">
                Recommended Actions
              </div>
              <ul className="space-y-1.5 text-sm text-[#06281B]/85 dark:text-[#ECFDF5]/85 list-disc pl-4">
                {reportSummary.recommendedActions.map((act, i) => (
                  <li key={i}>{act}</li>
                ))}
              </ul>
            </div>
          </div>

          <AITrustLayer
            confidence={pendingCleanupCount > 0 ? "Medium" : "High"}
            sources={["Campaigns P&L", "Deals", "Payouts"]}
            whyText={
              pendingCleanupCount > 0
                ? `Computed across ${campaigns.length} campaigns. Confidence is Medium because ${pendingCleanupCount} duplicate rows remain unmerged in Data Health Center.`
                : `Computed across ${campaigns.length} verified campaigns, ${deals.length} deals, and ${payouts.length} payouts.`
            }
          />
        </motion.section>
      )}

      {/* Sub-dashboard Switcher */}
      <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setActiveTab("pnl")}
          className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "pnl"
              ? "bg-[#12A150] text-white shadow-sm"
              : "text-[#0A5C3A] dark:text-[#A7F3D0] hover:text-[#06281B] dark:hover:text-[#ECFDF5]"
          }`}
        >
          Campaign P&L Waterfall
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("content")}
          className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "content"
              ? "bg-[#12A150] text-white shadow-sm"
              : "text-[#0A5C3A] dark:text-[#A7F3D0] hover:text-[#06281B] dark:hover:text-[#ECFDF5]"
          }`}
        >
          Content Performance & Release Calendar
        </button>
      </div>

      {activeTab === "pnl" ? (
        <div className="space-y-6">
          {/* P&L KPIs with Count-up */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <TiltCard className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-4">
              <div className="text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3]">
                Total Branded Revenue
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold text-[#06281B] dark:text-[#ECFDF5] tabular-nums">
                {formatINR(Math.round(animatedRevenue))}
              </div>
              <div className="mt-1 text-xs text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums">
                Across {campaigns.length} campaigns
              </div>
            </TiltCard>

            <TiltCard className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-4">
              <div className="text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3]">
                Total Creator Payouts
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold text-[#06281B] dark:text-[#ECFDF5] tabular-nums">
                {formatINR(Math.round(animatedCreatorCost))}
              </div>
              <div className="mt-1 text-xs text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums">
                Linked to {payouts.length} payout records
              </div>
            </TiltCard>

            <TiltCard className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-4">
              <div className="text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3]">
                Gross Studio Margin
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold text-[#12A150] dark:text-[#34D27B] tabular-nums">
                {formatINR(Math.round(animatedMargin))}
              </div>
              <div className="mt-1 text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
                After creator fees & 22% prod. cost
              </div>
            </TiltCard>

            <TiltCard className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-4">
              <div className="text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3]">
                Blended Margin Rate
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold text-[#0A5C3A] dark:text-[#A7F3D0] tabular-nums">
                {animatedMarginPct.toFixed(1)}%
              </div>
              <div className="mt-1 text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
                Target threshold: 58.0%
              </div>
            </TiltCard>
          </div>

          {/* Waterfall Chart + Margin Curve */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-8 bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                    Studio P&L Waterfall (Revenue → Costs → Net Margin)
                  </h3>
                  <p className="text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
                    Visualizing how contracted revenue steps down through creator payouts and production overhead.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-4 h-56 pt-4 px-2 border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15">
                {waterfallSteps.map((step, idx) => (
                  <div
                    key={step.label}
                    className="flex flex-col items-center justify-end h-full"
                  >
                    <div className="relative w-full max-w-[84px] flex-1 bg-[#F4FBF7]/70 dark:bg-[#0D2D1F]/70 rounded-lg overflow-hidden">
                      <motion.div
                        initial={reducedMotion ? false : { scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{
                          duration: 0.55,
                          delay: idx * 0.08,
                          ease: EASE_SMOOTH,
                        }}
                        style={{
                          bottom: `${step.bottomPct}%`,
                          height: `${step.heightPct}%`,
                          transformOrigin: "bottom",
                        }}
                        className={`absolute inset-x-1 rounded-md ${step.color}`}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-4 gap-4 px-2 text-center">
                {waterfallSteps.map((step) => (
                  <div key={step.label} className="space-y-0.5">
                    <div className="font-mono text-xs font-semibold text-[#06281B] dark:text-[#ECFDF5] tabular-nums">
                      {step.sign}
                      {formatINR(step.amount)}
                    </div>
                    <div className="text-[11px] text-[#3C5F4F] dark:text-[#86BFA3]">
                      {step.label}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Margin Trace SVG */}
            <section className="lg:col-span-4 bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                  Top-Slate Margin Curve
                </h3>
                <p className="text-xs text-[#3C5F4F] dark:text-[#86BFA3] mt-1">
                  Gross margin percentage across the 7 highest-revenue brand campaigns.
                </p>
              </div>

              <div className="my-4">
                <svg viewBox="0 0 420 90" className="w-full h-28 overflow-visible">
                  <line
                    x1="12"
                    y1="45"
                    x2="408"
                    y2="45"
                    stroke="#A7F3D0"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                  <motion.polyline
                    fill="none"
                    stroke="#12A150"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={marginLinePoints}
                    initial={reducedMotion ? false : { pathLength: 0, opacity: 0.4 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 0.9, ease: EASE_SMOOTH }}
                  />
                </svg>
              </div>

              <div className="text-xs font-mono text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums border-t border-[#0A5C3A]/10 dark:border-[#34D27B]/15 pt-3">
                Dashed baseline: 58.0% studio margin target
              </div>
            </section>
          </div>

          {/* P&L Ledger Table */}
          <section className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                Campaign P&L Breakdown ({pnlRows.length} rows)
              </h3>
              <span className="text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
                Click row to inspect Context Panel
              </span>
            </div>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="sticky top-0 bg-[#F4FBF7] dark:bg-[#0D2D1F] border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15 text-xs font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                  <tr>
                    <th className="py-2.5 px-4">Campaign</th>
                    <th className="py-2.5 px-4">Channel</th>
                    <th className="py-2.5 px-4 text-right">Revenue</th>
                    <th className="py-2.5 px-4 text-right">Creator Cost</th>
                    <th className="py-2.5 px-4 text-right">Prod. Overhead</th>
                    <th className="py-2.5 px-4 text-right">Net Margin</th>
                    <th className="py-2.5 px-4 text-right">Margin %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0A5C3A]/8 dark:divide-[#34D27B]/12">
                  {pnlRows.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => onOpenContext({ type: "campaign", id: row.id })}
                      className="cursor-pointer hover:bg-[#F4FBF7]/80 dark:hover:bg-[#0D2D1F]/80"
                    >
                      <td className="py-2.5 px-4 font-medium text-[#06281B] dark:text-[#ECFDF5] whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <ShowThumbnail channel={row.channel} title={row.name} />
                          <span>{row.name}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#3C5F4F] dark:text-[#86BFA3] whitespace-nowrap">
                        {row.channel}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs text-[#06281B] dark:text-[#ECFDF5] tabular-nums whitespace-nowrap">
                        {formatINR(row.revenue)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums whitespace-nowrap">
                        {formatINR(row.creatorCost)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs text-[#3C5F4F]/80 dark:text-[#86BFA3]/80 tabular-nums whitespace-nowrap">
                        {formatINR(row.productionCost)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-[#12A150] dark:text-[#34D27B] tabular-nums whitespace-nowrap">
                        {formatINR(row.margin)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs text-[#06281B] dark:text-[#ECFDF5] tabular-nums whitespace-nowrap">
                        {row.marginPct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Content Performance KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <TiltCard className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-4">
              <div className="text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3]">
                Total Views Across Slate
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold text-[#06281B] dark:text-[#ECFDF5] tabular-nums">
                {(animatedViews / 1000000).toFixed(2)}M
              </div>
              <div className="mt-1 text-xs text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums">
                Across {campaigns.length} tracked campaigns
              </div>
            </TiltCard>

            <TiltCard className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-4">
              <div className="text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3]">
                Average Engagement Rate
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold text-[#12A150] dark:text-[#34D27B] tabular-nums">
                {animatedEng.toFixed(2)}%
              </div>
              <div className="mt-1 text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
                Likes + comments + shares / views
              </div>
            </TiltCard>

            <TiltCard className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-4">
              <div className="text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3]">
                Top Performing Format
              </div>
              <div className="mt-1 font-display text-xl font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                {contentTotals.topFormat}
              </div>
              <div className="mt-1 text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
                Highest cumulative reach
              </div>
            </TiltCard>
          </div>

          {/* Content Release Calendar / Timeline by Platform */}
          <section className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-[#12A150] dark:text-[#34D27B]" />
                <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                  Release Calendar & Platform Timeline (Dec Slate)
                </h3>
              </div>
              <span className="text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
                Click any drop to inspect campaign brief
              </span>
            </div>

            <div className="space-y-3">
              {releaseTimeline.map((lane) => (
                <div
                  key={lane.platform}
                  className="p-3.5 rounded-xl bg-[#F4FBF7] dark:bg-[#0D2D1F] border border-[#0A5C3A]/12 dark:border-[#34D27B]/20 space-y-2.5"
                >
                  <div className="text-xs font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                    {lane.platform}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                    {lane.items.map(({ campaign, dateLabel }) => (
                      <button
                        key={campaign.id}
                        type="button"
                        onClick={() =>
                          onOpenContext({ type: "campaign", id: campaign.id })
                        }
                        className="p-2.5 rounded-lg bg-white dark:bg-[#092217] border border-[#0A5C3A]/12 dark:border-[#34D27B]/20 hover:border-[#12A150] text-left space-y-1 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono text-[#12A150] dark:text-[#34D27B]">
                          <span>{dateLabel}</span>
                          <span>{campaign.status}</span>
                        </div>
                        <div className="text-xs font-semibold text-[#06281B] dark:text-[#ECFDF5] truncate">
                          {campaign.name}
                        </div>
                        <div className="text-[11px] text-[#3C5F4F] dark:text-[#86BFA3] truncate">
                          {campaign.channel} · {(campaign.views / 1000000).toFixed(1)}M
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Format Performance Vertical Baseline-Growing Chart */}
          <section className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-4">
            <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              Views & Engagement Rate by Content Format
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 items-end h-52 pt-4 px-2 border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15">
              {formatBreakdown.map((item, idx) => {
                const heightPct = Math.max(
                  14,
                  Math.round((item.views / maxFormatViews) * 100)
                );
                return (
                  <div
                    key={item.format}
                    className="flex flex-col items-center h-full justify-end gap-2"
                  >
                    <span className="font-mono text-xs font-semibold text-[#0A5C3A] dark:text-[#A7F3D0] tabular-nums">
                      {(item.views / 1000000).toFixed(1)}M
                    </span>
                    <div className="w-full max-w-[64px] flex-1 flex items-end bg-[#F4FBF7] dark:bg-[#0D2D1F] rounded-t-lg overflow-hidden">
                      <motion.div
                        initial={reducedMotion ? false : { scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{
                          duration: 0.6,
                          delay: idx * 0.08,
                          ease: EASE_SMOOTH,
                        }}
                        style={{
                          height: `${heightPct}%`,
                          transformOrigin: "bottom",
                        }}
                        className="w-full bg-gradient-to-t from-[#0A5C3A] via-[#12A150] to-[#34D27B] rounded-t-lg"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 px-2 text-center">
              {formatBreakdown.map((item) => (
                <div key={item.format} className="space-y-0.5">
                  <div className="text-xs font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                    {item.format}
                  </div>
                  <div className="text-[11px] font-mono text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums">
                    {item.campaigns} campaigns · {item.avgEngagement}% eng.
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Top Content Table */}
          <section className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15">
              <h3 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                Top Performing Campaigns by Views
              </h3>
            </div>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="sticky top-0 bg-[#F4FBF7] dark:bg-[#0D2D1F] border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/15 text-xs font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
                  <tr>
                    <th className="py-2.5 px-4">Campaign</th>
                    <th className="py-2.5 px-4">Channel</th>
                    <th className="py-2.5 px-4">Format</th>
                    <th className="py-2.5 px-4 text-right">Views</th>
                    <th className="py-2.5 px-4 text-right">Engagement</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0A5C3A]/8 dark:divide-[#34D27B]/12">
                  {[...campaigns]
                    .sort((a, b) => b.views - a.views)
                    .map((c) => (
                      <tr
                        key={c.id}
                        onClick={() => onOpenContext({ type: "campaign", id: c.id })}
                        className="cursor-pointer hover:bg-[#F4FBF7]/80 dark:hover:bg-[#0D2D1F]/80"
                      >
                        <td className="py-2.5 px-4 font-medium text-[#06281B] dark:text-[#ECFDF5] whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <ShowThumbnail channel={c.channel} title={c.name} />
                            <span>{c.name}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-xs text-[#3C5F4F] dark:text-[#86BFA3] whitespace-nowrap">
                          {c.channel}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-[#3C5F4F] dark:text-[#86BFA3] whitespace-nowrap">
                          {c.format}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs text-[#06281B] dark:text-[#ECFDF5] tabular-nums whitespace-nowrap">
                          {(c.views / 1000000).toFixed(2)}M
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-[#12A150] dark:text-[#34D27B] tabular-nums whitespace-nowrap">
                          {c.engagementRate.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-4 text-xs text-[#3C5F4F] dark:text-[#86BFA3] whitespace-nowrap">
                          {c.status}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
