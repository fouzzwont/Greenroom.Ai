import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Keyboard, Sparkles, X } from "lucide-react";
import type { UserRole } from "../types";

interface RoleTourProps {
  currentRole: UserRole;
  visible: boolean;
  onDismiss: () => void;
  onOpenCommandBar: () => void;
}

const TOUR_STEPS: Record<UserRole, Array<{ title: string; body: string }>> = {
  "Finance Manager": [
    {
      title: "1. Approve Payouts > ₹2,00,000",
      body: "Your Home Screen surfaces Verified payouts and deal-cap mismatches. Only Finance Manager can sign off above ₹2L.",
    },
    {
      title: "2. Query ERP with ⌘K",
      body: "Press Ctrl/Cmd + K anytime to filter campaigns by margin or jump straight to a payout.",
    },
    {
      title: "3. Inspect Any Record in Place",
      body: "Click any creator, deal, or payout row to stack Context Side Panels with full contract visibility.",
    },
  ],
  "Sales / Deals Lead": [
    {
      title: "1. Track Pipeline & Renewals",
      body: "Your Home Screen highlights stuck deals and upcoming Q1 brand renewals.",
    },
    {
      title: "2. Permission-Aware Contracts",
      body: "You can query Sales+Finance & Creative briefs; Finance-only policy docs show blurred previews with Request Access.",
    },
    {
      title: "3. Move Deals Without Friction",
      body: "Advance deals from Lead → Signed → Delivered and watch Auto-Reports P&L update immediately.",
    },
  ],
  "Creative Producer": [
    {
      title: "1. Shows, Briefs & Content AI",
      body: "See active show deadlines on your Home Screen and launch Content AI Studio in one click.",
    },
    {
      title: "2. Strict Permission Boundaries",
      body: "Financial payout ledgers and sensitive retainers stay locked while Creative briefs remain instantly searchable.",
    },
    {
      title: "3. Platform Release Timeline",
      body: "Check Auto-Reports to view scheduled YouTube Main, Reels, and Shorts drop dates.",
    },
  ],
  "Talent Manager": [
    {
      title: "1. Creator Roster & Payout Tracks",
      body: "Monitor each creator's base rate, active deals, and delivery-tracker payout stage from Home.",
    },
    {
      title: "2. Fix Missing Tax & Contact Data",
      body: "Use Data Health Center health rings to spot duplicate aliases like Rohan Mehta vs R. Mehta.",
    },
    {
      title: "3. Stack Creator → Deal Panels",
      body: "Click any creator to open their Context Panel and drill directly into linked brand deals.",
    },
  ],
  Admin: [
    {
      title: "1. ERP Health & Access Governance",
      body: "Approve or deny folder access requests right from your Home Screen and monitor table Health Rings.",
    },
    {
      title: "2. Clean Data Before Reporting",
      body: "Approve Greenroom AI merge suggestions in Data Health Center and undo anytime if needed.",
    },
    {
      title: "3. Full Audit Traceability",
      body: "Every merge, payout approval, deal move, and access decision writes to the Audit Log.",
    },
  ],
};

export function RoleOnboardingTour({
  currentRole,
  visible,
  onDismiss,
  onOpenCommandBar,
}: RoleTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const steps = TOUR_STEPS[currentRole];
  const step = steps[stepIndex] ?? steps[0];

  if (!visible) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      className="mb-5 rounded-xl bg-white dark:bg-[#092217] border border-[#12A150]/35 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3">
        <span className="p-2 rounded-lg bg-[#A7F3D0]/50 dark:bg-[#12A150]/25 text-[#0A5C3A] dark:text-[#A7F3D0] shrink-0">
          <Sparkles className="w-4 h-4" />
        </span>
        <div>
          <div className="text-xs font-semibold text-[#12A150]">
            {currentRole} Quick Tour · Step {stepIndex + 1} of {steps.length}
          </div>
          <div className="text-sm font-semibold text-[#06281B] dark:text-[#ECFDF5]">
            {step.title}
          </div>
          <p className="text-xs text-[#3C5F4F] dark:text-[#86BFA3] mt-0.5">
            {step.body}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {stepIndex === 1 && (
          <button
            type="button"
            onClick={onOpenCommandBar}
            className="px-3 py-1.5 rounded-lg border border-[#0A5C3A]/20 text-xs font-medium text-[#0A5C3A] dark:text-[#A7F3D0] cursor-pointer"
          >
            Try ⌘K
          </button>
        )}
        {stepIndex < steps.length - 1 ? (
          <button
            type="button"
            onClick={() => setStepIndex((i) => i + 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#12A150] text-white text-xs font-medium cursor-pointer"
          >
            Next
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onDismiss}
            className="px-3 py-1.5 rounded-lg bg-[#12A150] text-white text-xs font-medium cursor-pointer"
          >
            Got it
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          className="px-2.5 py-1.5 text-xs text-[#3C5F4F] dark:text-[#86BFA3] hover:underline cursor-pointer"
        >
          Skip tour
        </button>
      </div>
    </motion.div>
  );
}

export function ShortcutCheatSheetModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const shortcuts = [
    { keys: "⌘ K / Ctrl K", desc: "Open Global Command Bar & Greenroom AI NL search" },
    { keys: "?", desc: "Toggle Keyboard Shortcut Cheat Sheet" },
    { keys: "Esc", desc: "Close open Context Panel, Command Bar, or Modal" },
    { keys: "↑ / ↓ + Enter", desc: "Navigate Data Health rows & open Context Panel" },
    { keys: "Shift + D", desc: "Toggle Dark / Light mode" },
  ];

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[9600] flex items-center justify-center px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#06281B]/45 backdrop-blur-xs"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard Shortcuts"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="relative z-10 w-full max-w-md bg-white dark:bg-[#092217] border border-[#0A5C3A]/20 dark:border-[#34D27B]/25 rounded-2xl shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-[#12A150]" />
                <h2 className="font-display text-sm font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                  Keyboard Shortcuts
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1 rounded text-[#3C5F4F] dark:text-[#86BFA3] cursor-pointer"
                aria-label="Close shortcuts"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-[#0A5C3A]/10 dark:divide-[#34D27B]/15">
              {shortcuts.map((s) => (
                <div
                  key={s.keys}
                  className="py-2.5 flex items-center justify-between gap-4 text-xs"
                >
                  <span className="text-[#3C5F4F] dark:text-[#86BFA3]">
                    {s.desc}
                  </span>
                  <kbd className="font-mono px-2 py-1 rounded bg-[#F4FBF7] dark:bg-[#0D2D1F] border border-[#0A5C3A]/20 text-[#0A5C3A] dark:text-[#A7F3D0] whitespace-nowrap">
                    {s.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
