import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HelpCircle, ShieldCheck, Sparkles, Undo2, X } from "lucide-react";
import type { ConfidenceLevel } from "../types";

interface AITrustLayerProps {
  confidence: ConfidenceLevel;
  sources?: string[];
  whyText: string;
  onUndo?: () => void;
  undoLabel?: string;
  compact?: boolean;
}

export function AIBadge({ label = "Greenroom AI" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-[#12A150]/12 dark:bg-[#34D27B]/15 border border-[#12A150]/25 px-2 py-0.5 text-[11px] font-semibold text-[#0A5C3A] dark:text-[#A7F3D0] whitespace-nowrap">
      <Sparkles className="w-3 h-3 text-[#12A150] dark:text-[#34D27B]" />
      {label}
    </span>
  );
}

export function ConfidenceTag({ level }: { level: ConfidenceLevel }) {
  const tone =
    level === "High"
      ? "text-[#0A5C3A] dark:text-[#A7F3D0] bg-[#A7F3D0]/45 dark:bg-[#12A150]/25 border-[#12A150]/30"
      : level === "Medium"
        ? "text-amber-800 dark:text-amber-200 bg-amber-100/70 dark:bg-amber-900/35 border-amber-300/60"
        : "text-red-800 dark:text-red-200 bg-red-100/70 dark:bg-red-900/35 border-red-300/60";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${tone}`}
    >
      <ShieldCheck className="w-3 h-3" />
      {level} confidence
    </span>
  );
}

export function VisibleToTag({ roles }: { roles: string }) {
  return (
    <span className="inline-flex items-center rounded-md border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 bg-[#F4FBF7] dark:bg-[#0D2D1F] px-2 py-0.5 text-[11px] font-medium text-[#3C5F4F] dark:text-[#86BFA3] whitespace-nowrap">
      Visible to: {roles}
    </span>
  );
}

export function AITrustLayer({
  confidence,
  sources = [],
  whyText,
  onUndo,
  undoLabel = "Undo",
  compact = false,
}: AITrustLayerProps) {
  const [showWhy, setShowWhy] = useState(false);

  return (
    <div
      className={`relative flex flex-wrap items-center justify-between gap-2 ${
        compact ? "pt-2" : "pt-2.5 mt-2.5 border-t border-[#0A5C3A]/10 dark:border-[#34D27B]/15"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <AIBadge />
        <ConfidenceTag level={confidence} />
        {sources.length > 0 && (
          <span className="text-[11px] text-[#3C5F4F] dark:text-[#86BFA3] truncate max-w-xs">
            Sources: {sources.join(" · ")}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {onUndo && (
          <button
            type="button"
            onClick={onUndo}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0A5C3A] dark:text-[#A7F3D0] hover:underline cursor-pointer"
          >
            <Undo2 className="w-3 h-3" />
            {undoLabel}
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowWhy((v) => !v)}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#3C5F4F] dark:text-[#86BFA3] hover:text-[#0A5C3A] dark:hover:text-[#A7F3D0] cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          Why am I seeing this?
        </button>
      </div>

      <AnimatePresence>
        {showWhy && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 bottom-full mb-2 z-30 w-80 max-w-[90vw] rounded-xl bg-white dark:bg-[#092217] border border-[#0A5C3A]/20 dark:border-[#34D27B]/30 shadow-xl p-3.5 text-xs space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                AI Reasoning & Rule Basis
              </span>
              <button
                type="button"
                onClick={() => setShowWhy(false)}
                className="p-0.5 rounded text-[#3C5F4F] hover:text-[#06281B] dark:text-[#86BFA3]"
                aria-label="Close explanation"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[#3C5F4F] dark:text-[#86BFA3] leading-relaxed">
              {whyText}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
