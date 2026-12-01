import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { EASE_SMOOTH, metricTileVariants } from "../motion/variants";
import type { ModuleId, OperatingMetrics } from "../types";
import { TiltCard } from "./TiltCard";

interface MetricsPageProps {
  metrics: OperatingMetrics;
}

const MODULE_LABELS: Record<ModuleId, string> = {
  home: "Role Home",
  "data-health": "Data Health Center",
  "knowledge-assistant": "Knowledge Assistant (RAG)",
  "auto-reports": "Auto-Reports",
  "workflow-automation": "Workflow Automation",
  "content-studio": "Content AI Studio",
  metrics: "Metrics",
};

function AnimatedCounter({
  target,
  decimals = 0,
  suffix = "",
}: {
  target: number;
  decimals?: number;
  suffix?: string;
}) {
  const reducedMotion = useReducedMotion();
  const [val, setVal] = useState(reducedMotion ? target : 0);

  useEffect(() => {
    if (reducedMotion) {
      setVal(target);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const duration = 680;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(target * eased);
      if (p < 1) {
        raf = window.requestAnimationFrame(tick);
      } else {
        setVal(target);
      }
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [target, reducedMotion]);

  return (
    <span>
      {val.toFixed(decimals)}
      {suffix}
    </span>
  );
}

export function MetricsPage({ metrics }: MetricsPageProps) {
  const reducedMotion = useReducedMotion();

  const hoursFromMerges = metrics.duplicatesResolved * 0.45;
  const hoursFromFieldRepairs = metrics.missingFieldsRepaired * 0.15;
  const hoursFromPayoutChecks = metrics.payoutsAutoChecked * 0.35;
  const hoursFromReports = metrics.reportsGenerated * 1.5;
  const hoursFromRag = metrics.ragAnswersWithCitations * 0.25;
  const hoursFromBriefs = metrics.contentBriefsGenerated * 2.0;

  const totalHoursSaved = Number(
    (
      hoursFromMerges +
      hoursFromFieldRepairs +
      hoursFromPayoutChecks +
      hoursFromReports +
      hoursFromRag +
      hoursFromBriefs
    ).toFixed(1)
  );

  const avgApprovalHours = Math.max(
    4.2,
    Number((18.5 - metrics.payoutsApproved * 0.8).toFixed(1))
  );

  const usageEntries = (
    Object.entries(metrics.toolUsageByModule) as Array<[ModuleId, number]>
  ).sort((a, b) => b[1] - a[1]);

  const maxUsage = Math.max(1, ...usageEntries.map(([, count]) => count));
  const totalActions = usageEntries.reduce((s, [, count]) => s + count, 0);

  return (
    <div className="space-y-6" style={{ perspective: 900 }}>
      {/* Staggered Flip/Counter Metric Tiles */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <motion.div
          custom={0}
          variants={reducedMotion ? undefined : metricTileVariants}
          initial="initial"
          animate="animate"
        >
          <TiltCard className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5">
            <div className="text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3]">
              Duplicate Records Resolved
            </div>
            <div className="mt-2 font-mono text-3xl font-semibold text-[#06281B] dark:text-[#ECFDF5] tabular-nums">
              <AnimatedCounter target={metrics.duplicatesResolved} />
            </div>
            <div className="mt-1.5 text-xs text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums">
              +{metrics.missingFieldsRepaired} missing fields repaired
            </div>
          </TiltCard>
        </motion.div>

        <motion.div
          custom={1}
          variants={reducedMotion ? undefined : metricTileVariants}
          initial="initial"
          animate="animate"
        >
          <TiltCard className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5">
            <div className="text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3]">
              Hours of Manual Work Saved (Est.)
            </div>
            <div className="mt-2 font-mono text-3xl font-semibold text-[#12A150] dark:text-[#34D27B] tabular-nums">
              <AnimatedCounter target={totalHoursSaved} decimals={1} suffix=" hrs" />
            </div>
            <div className="mt-1.5 text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
              Across deduplication, payouts & briefs
            </div>
          </TiltCard>
        </motion.div>

        <motion.div
          custom={2}
          variants={reducedMotion ? undefined : metricTileVariants}
          initial="initial"
          animate="animate"
        >
          <TiltCard className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5">
            <div className="text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3]">
              Avg. Payout Approval Time
            </div>
            <div className="mt-2 font-mono text-3xl font-semibold text-[#0A5C3A] dark:text-[#A7F3D0] tabular-nums">
              <AnimatedCounter target={avgApprovalHours} decimals={1} suffix=" hrs" />
            </div>
            <div className="mt-1.5 text-xs text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums">
              Down from 72.0 hrs pre-ERP baseline
            </div>
          </TiltCard>
        </motion.div>

        <motion.div
          custom={3}
          variants={reducedMotion ? undefined : metricTileVariants}
          initial="initial"
          animate="animate"
        >
          <TiltCard className="bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5">
            <div className="text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3]">
              RAG Answers With Citations
            </div>
            <div className="mt-2 font-mono text-3xl font-semibold text-[#06281B] dark:text-[#ECFDF5] tabular-nums">
              <AnimatedCounter target={metrics.ragAnswersWithCitations} />
            </div>
            <div className="mt-1.5 text-xs text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums">
              {metrics.ragRestrictedBlocks} unauthorized queries blocked
            </div>
          </TiltCard>
        </motion.div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Tool Usage Chart */}
        <section className="lg:col-span-7 bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
              Platform Tool Usage by Module
            </h2>
            <span className="font-mono text-xs text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums">
              {totalActions} total interactions
            </span>
          </div>

          <div className="space-y-3.5 pt-2">
            {usageEntries.map(([modId, count], idx) => {
              const pct = Math.round((count / maxUsage) * 100);
              return (
                <div key={modId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#06281B] dark:text-[#ECFDF5]">
                      {MODULE_LABELS[modId]}
                    </span>
                    <span className="font-mono text-[#3C5F4F] dark:text-[#86BFA3] tabular-nums">
                      {count} actions
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#F4FBF7] dark:bg-[#0D2D1F] rounded overflow-hidden">
                    <motion.div
                      initial={reducedMotion ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration: 0.55,
                        delay: idx * 0.06,
                        ease: EASE_SMOOTH,
                      }}
                      style={{ width: `${pct}%`, transformOrigin: "left" }}
                      className="h-full bg-gradient-to-r from-[#0A5C3A] via-[#12A150] to-[#34D27B] rounded"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Time Savings Methodology Breakdown */}
        <section className="lg:col-span-5 bg-white/95 dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 rounded-xl p-5 space-y-4">
          <h2 className="font-display text-sm font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
            Estimated Time Savings Breakdown
          </h2>
          <div className="divide-y divide-[#0A5C3A]/10 dark:divide-[#34D27B]/15 border-t border-[#0A5C3A]/12 dark:border-[#34D27B]/20 text-xs">
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[#3C5F4F] dark:text-[#86BFA3]">
                Duplicate merges ({metrics.duplicatesResolved} × 0.45h)
              </span>
              <span className="font-mono font-semibold text-[#06281B] dark:text-[#ECFDF5] tabular-nums">
                {hoursFromMerges.toFixed(1)} hrs
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[#3C5F4F] dark:text-[#86BFA3]">
                Missing field repairs ({metrics.missingFieldsRepaired} × 0.15h)
              </span>
              <span className="font-mono font-semibold text-[#06281B] dark:text-[#ECFDF5] tabular-nums">
                {hoursFromFieldRepairs.toFixed(1)} hrs
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[#3C5F4F] dark:text-[#86BFA3]">
                Automated payout rule checks ({metrics.payoutsAutoChecked} × 0.35h)
              </span>
              <span className="font-mono font-semibold text-[#06281B] dark:text-[#ECFDF5] tabular-nums">
                {hoursFromPayoutChecks.toFixed(1)} hrs
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[#3C5F4F] dark:text-[#86BFA3]">
                Auto-Reports summaries ({metrics.reportsGenerated} × 1.50h)
              </span>
              <span className="font-mono font-semibold text-[#06281B] dark:text-[#ECFDF5] tabular-nums">
                {hoursFromReports.toFixed(1)} hrs
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[#3C5F4F] dark:text-[#86BFA3]">
                Cited RAG answers ({metrics.ragAnswersWithCitations} × 0.25h)
              </span>
              <span className="font-mono font-semibold text-[#06281B] dark:text-[#ECFDF5] tabular-nums">
                {hoursFromRag.toFixed(1)} hrs
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[#3C5F4F] dark:text-[#86BFA3]">
                Content AI briefs ({metrics.contentBriefsGenerated} × 2.00h)
              </span>
              <span className="font-mono font-semibold text-[#06281B] dark:text-[#ECFDF5] tabular-nums">
                {hoursFromBriefs.toFixed(1)} hrs
              </span>
            </div>
            <div className="pt-3 flex items-center justify-between font-semibold text-sm">
              <span className="text-[#06281B] dark:text-[#ECFDF5]">
                Total Estimated Hours Saved
              </span>
              <span className="font-mono text-[#12A150] dark:text-[#34D27B] tabular-nums">
                {totalHoursSaved} hrs
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-[#0A5C3A]/10 dark:border-[#34D27B]/15 text-xs text-[#3C5F4F] dark:text-[#86BFA3]">
            Producer slate adoption: {metrics.savedIdeasCount} AI content concepts saved.
          </div>
        </section>
      </div>
    </div>
  );
}
