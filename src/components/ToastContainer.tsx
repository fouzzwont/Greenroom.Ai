import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { toastVariants } from "../motion/variants";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone?: "success" | "warning" | "info";
  durationMs?: number;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  return (
    <div
      className="fixed bottom-4 right-4 z-[9990] flex flex-col gap-2.5 w-full max-w-sm pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const durationSec = (toast.durationMs ?? 3800) / 1000;
          const tone = toast.tone ?? "success";
          const Icon =
            tone === "warning"
              ? AlertTriangle
              : tone === "info"
                ? Info
                : CheckCircle2;
          const iconColor =
            tone === "warning"
              ? "text-amber-600"
              : tone === "info"
                ? "text-[#0A5C3A]"
                : "text-[#12A150]";
          const barColor =
            tone === "warning"
              ? "bg-amber-500"
              : tone === "info"
                ? "bg-[#0A5C3A]"
                : "bg-[#12A150]";

          return (
            <motion.div
              key={toast.id}
              layout
              variants={toastVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="pointer-events-auto relative overflow-hidden rounded-xl bg-white dark:bg-[#092217] border border-[#0A5C3A]/15 dark:border-[#34D27B]/25 shadow-lg shadow-[#0A5C3A]/10 p-3.5 pr-9"
            >
              <div className="flex items-start gap-2.5">
                <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#06281B] dark:text-[#ECFDF5]">
                    {toast.title}
                  </div>
                  {toast.description && (
                    <div className="text-xs text-[#3C5F4F] dark:text-[#86BFA3] mt-0.5 leading-snug">
                      {toast.description}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="absolute top-2.5 right-2.5 p-1 rounded text-[#3C5F4F] dark:text-[#86BFA3] hover:text-[#06281B] dark:hover:text-[#ECFDF5] hover:bg-[#F4FBF7] dark:hover:bg-[#0D2D1F]"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>

              {/* Progress bar */}
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: durationSec, ease: "linear" }}
                style={{ transformOrigin: "left center" }}
                className={`absolute bottom-0 left-0 right-0 h-0.5 ${barColor}`}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
