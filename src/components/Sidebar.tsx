import { motion, useReducedMotion } from "motion/react";
import {
  BarChart3,
  DatabaseZap,
  FileBarChart2,
  GitPullRequest,
  Home,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { SPRING_SNAPPY } from "../motion/variants";
import { GREENROOM_COPY } from "../theme/greenroomTheme";
import type { ModuleId } from "../types";
import { GreenroomLogo } from "./GreenroomLogo";

interface SidebarProps {
  activeModule: ModuleId;
  onSelectModule: (id: ModuleId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  openIssuesCount: number;
  pendingPayoutsCount: number;
}

const NAV_ITEMS: Array<{
  id: ModuleId;
  label: string;
  subtitle: string;
  icon: typeof DatabaseZap;
  hoverAnim: { scale?: number; rotate?: number; y?: number };
}> = [
  {
    id: "home",
    label: "Home",
    subtitle: "Role overview & alerts",
    icon: Home,
    hoverAnim: { scale: 1.15, y: -1 },
  },
  {
    id: "data-health",
    label: "Data Health Center",
    subtitle: "ERP deduplication & cleanup",
    icon: DatabaseZap,
    hoverAnim: { scale: 1.18, y: -1 },
  },
  {
    id: "knowledge-assistant",
    label: "Knowledge Assistant",
    subtitle: "Permission-gated RAG",
    icon: ShieldCheck,
    hoverAnim: { scale: 1.15, rotate: -6 },
  },
  {
    id: "auto-reports",
    label: "Auto-Reports",
    subtitle: "Campaign P&L & content",
    icon: FileBarChart2,
    hoverAnim: { y: -3, scale: 1.12 },
  },
  {
    id: "workflow-automation",
    label: "Workflow Automation",
    subtitle: "Payouts, rules & deals",
    icon: GitPullRequest,
    hoverAnim: { rotate: 12, scale: 1.12 },
  },
  {
    id: "content-studio",
    label: "Content AI Studio",
    subtitle: "Briefs, hooks & distribution",
    icon: Sparkles,
    hoverAnim: { scale: 1.2, rotate: 10 },
  },
  {
    id: "metrics",
    label: "Metrics",
    subtitle: "Impact & adoption",
    icon: BarChart3,
    hoverAnim: { y: -2.5, scale: 1.15 },
  },
];

export function Sidebar({
  activeModule,
  onSelectModule,
  mobileOpen,
  onCloseMobile,
  openIssuesCount,
  pendingPayoutsCount,
}: SidebarProps) {
  const reducedMotion = useReducedMotion();

  const navContent = (
    <div className="flex h-full flex-col bg-white/95 dark:bg-[#092217]/95 backdrop-blur-sm border-r border-[#0A5C3A]/12 dark:border-[#34D27B]/20 w-64 shrink-0">
      <div className="flex items-center justify-between px-4 h-16 border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/20">
        <GreenroomLogo mode="settled" size="sm" showWordmark />
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-[#3C5F4F] dark:text-[#86BFA3] hover:text-[#06281B] dark:hover:text-[#ECFDF5] hover:bg-[#F4FBF7] dark:hover:bg-[#0D2D1F]"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav
        className="flex-1 px-3 py-4 space-y-1 overflow-y-auto"
        aria-label="Primary modules"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          const countHint =
            item.id === "data-health" && openIssuesCount > 0
              ? openIssuesCount
              : item.id === "workflow-automation" && pendingPayoutsCount > 0
                ? pendingPayoutsCount
                : null;

          return (
            <motion.button
              key={item.id}
              type="button"
              whileHover={reducedMotion ? undefined : "hovered"}
              onClick={() => {
                onSelectModule(item.id);
                onCloseMobile();
              }}
              className={`relative w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                isActive
                  ? "text-[#06281B] dark:text-[#ECFDF5]"
                  : "text-[#3C5F4F] dark:text-[#86BFA3] hover:text-[#06281B] dark:hover:text-[#ECFDF5] hover:bg-[#F4FBF7] dark:hover:bg-[#0D2D1F]"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="sidebar-active-indicator"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-xl bg-[#A7F3D0]/45 dark:bg-[#12A150]/25 border border-[#12A150]/25 dark:border-[#34D27B]/35 -z-10"
                />
              )}

              <div className="flex items-center gap-3 min-w-0">
                <motion.span
                  variants={
                    reducedMotion
                      ? undefined
                      : {
                          hovered: {
                            ...item.hoverAnim,
                            transition: SPRING_SNAPPY,
                          },
                        }
                  }
                  className="shrink-0 flex items-center justify-center"
                >
                  <Icon
                    className={`w-4 h-4 ${
                      isActive
                        ? "text-[#12A150] dark:text-[#34D27B]"
                        : "text-[#3C5F4F] dark:text-[#86BFA3]"
                    }`}
                  />
                </motion.span>
                <div className="min-w-0">
                  <div
                    className={`text-sm truncate ${
                      isActive
                        ? "text-[#06281B] dark:text-[#ECFDF5] font-semibold"
                        : "text-[#06281B] dark:text-[#ECFDF5] font-medium"
                    }`}
                  >
                    {item.label}
                  </div>
                  <div className="text-xs text-[#3C5F4F] dark:text-[#86BFA3] truncate">
                    {item.subtitle}
                  </div>
                </div>
              </div>

              {countHint !== null && (
                <span
                  className={`text-xs font-mono tabular-nums shrink-0 ${
                    isActive
                      ? "text-[#0A5C3A] dark:text-[#A7F3D0] font-semibold"
                      : "text-[#3C5F4F] dark:text-[#86BFA3]"
                  }`}
                >
                  {countHint}
                </span>
              )}
            </motion.button>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-[#0A5C3A]/12 dark:border-[#34D27B]/20 text-xs text-[#3C5F4F] dark:text-[#86BFA3] space-y-1">
        <div className="font-semibold text-[#0A5C3A] dark:text-[#A7F3D0]">
          Greenroom Staging
        </div>
        <div>{GREENROOM_COPY.studioContext}</div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 z-20">{navContent}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#06281B]/35 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
}
