import {
  ChevronDown,
  HelpCircle,
  LogOut,
  Menu,
  Moon,
  Rows3,
  Search,
  Sun,
  UserCheck,
} from "lucide-react";
import { ROLE_USERS } from "../data/mockData";
import type { ModuleId, UiDensity, UserRole } from "../types";

interface TopBarProps {
  activeModule: ModuleId;
  currentRole: UserRole;
  userDisplayName: string;
  darkMode: boolean;
  density: UiDensity;
  onChangeRole: (role: UserRole) => void;
  onOpenMobileNav: () => void;
  onOpenCommandBar: () => void;
  onToggleDarkMode: () => void;
  onToggleDensity: () => void;
  onOpenShortcuts: () => void;
  onSignOut: () => void;
}

const MODULE_TITLES: Record<ModuleId, string> = {
  home: "Home",
  "data-health": "Data Health Center",
  "knowledge-assistant": "Knowledge Assistant",
  "auto-reports": "Auto-Reports",
  "workflow-automation": "Workflow Automation",
  "content-studio": "Content AI Studio",
  metrics: "Metrics",
};

const ALL_ROLES: UserRole[] = [
  "Finance Manager",
  "Sales / Deals Lead",
  "Creative Producer",
  "Talent Manager",
  "Admin",
];

export function TopBar({
  activeModule,
  currentRole,
  userDisplayName,
  darkMode,
  density,
  onChangeRole,
  onOpenMobileNav,
  onOpenCommandBar,
  onToggleDarkMode,
  onToggleDensity,
  onOpenShortcuts,
  onSignOut,
}: TopBarProps) {
  const userInfo = ROLE_USERS[currentRole];

  return (
    <header className="relative z-20 h-16 bg-white/90 dark:bg-[#092217]/90 backdrop-blur-sm border-b border-[#0A5C3A]/12 dark:border-[#34D27B]/20 px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="lg:hidden p-2 -ml-1 rounded-lg text-[#0A5C3A] dark:text-[#A7F3D0] hover:bg-[#F4FBF7] dark:hover:bg-[#0D2D1F]"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-[#3C5F4F] dark:text-[#86BFA3] hidden sm:inline whitespace-nowrap">
            Greenroom AI
          </span>
          <span
            className="text-[#0A5C3A]/30 dark:text-[#34D27B]/30 hidden sm:inline"
            aria-hidden="true"
          >
            /
          </span>
          <h1 className="font-display text-base sm:text-lg font-semibold text-[#06281B] dark:text-[#ECFDF5] truncate">
            {MODULE_TITLES[activeModule]}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Command Bar Trigger */}
        <button
          type="button"
          onClick={onOpenCommandBar}
          className="inline-flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg border border-[#0A5C3A]/18 dark:border-[#34D27B]/25 bg-[#F4FBF7] dark:bg-[#0D2D1F] hover:border-[#12A150] text-xs text-[#3C5F4F] dark:text-[#A7F3D0] transition-colors cursor-pointer"
          title="Open Command Bar (Ctrl/Cmd + K)"
        >
          <Search className="w-3.5 h-3.5 text-[#12A150] dark:text-[#34D27B]" />
          <span className="hidden md:inline">Search or ask AI...</span>
          <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white dark:bg-[#061810] border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 text-[#0A5C3A] dark:text-[#A7F3D0]">
            ⌘K
          </kbd>
        </button>

        {/* Density Toggle */}
        <button
          type="button"
          onClick={onToggleDensity}
          title={`Density: ${density} (click to toggle)`}
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 text-xs font-medium text-[#3C5F4F] dark:text-[#86BFA3] hover:text-[#0A5C3A] dark:hover:text-[#A7F3D0] hover:bg-[#F4FBF7] dark:hover:bg-[#0D2D1F] transition-colors cursor-pointer"
          aria-label="Toggle UI density"
        >
          <Rows3 className="w-3.5 h-3.5" />
          <span className="hidden xl:inline capitalize">{density}</span>
        </button>

        {/* Dark Mode Toggle */}
        <button
          type="button"
          onClick={onToggleDarkMode}
          title="Toggle Dark Mode (Shift + D)"
          className="p-2 rounded-lg border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 text-[#3C5F4F] dark:text-[#86BFA3] hover:text-[#0A5C3A] dark:hover:text-[#A7F3D0] hover:bg-[#F4FBF7] dark:hover:bg-[#0D2D1F] transition-colors cursor-pointer"
          aria-label="Toggle dark mode"
        >
          {darkMode ? (
            <Sun className="w-4 h-4 text-[#34D27B]" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>

        {/* Keyboard Shortcuts Cheat Sheet */}
        <button
          type="button"
          onClick={onOpenShortcuts}
          title="Keyboard shortcuts (?)"
          className="hidden sm:inline-flex p-2 rounded-lg border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 text-[#3C5F4F] dark:text-[#86BFA3] hover:text-[#0A5C3A] dark:hover:text-[#A7F3D0] hover:bg-[#F4FBF7] dark:hover:bg-[#0D2D1F] transition-colors cursor-pointer"
          aria-label="Keyboard shortcuts"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        <div className="hidden xl:flex flex-col items-end text-right pl-1">
          <span className="text-xs font-semibold text-[#06281B] dark:text-[#ECFDF5] whitespace-nowrap">
            {userDisplayName || userInfo.personName} · {userInfo.department}
          </span>
          <span className="text-xs text-[#3C5F4F] dark:text-[#86BFA3] whitespace-nowrap max-w-[220px] truncate">
            {userInfo.summary}
          </span>
        </div>

        <div className="relative flex items-center">
          <UserCheck className="w-4 h-4 text-[#12A150] dark:text-[#34D27B] absolute left-3 pointer-events-none" />
          <select
            aria-label="Active User Role"
            value={currentRole}
            onChange={(e) => onChangeRole(e.target.value as UserRole)}
            className="appearance-none bg-[#F4FBF7] dark:bg-[#0D2D1F] hover:bg-[#A7F3D0]/35 dark:hover:bg-[#12A150]/25 border border-[#0A5C3A]/20 dark:border-[#34D27B]/25 text-[#06281B] dark:text-[#ECFDF5] text-xs sm:text-sm font-medium rounded-lg pl-9 pr-8 py-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#34D27B] whitespace-nowrap transition-colors"
          >
            {ALL_ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#0A5C3A] dark:text-[#A7F3D0] absolute right-2.5 pointer-events-none" />
        </div>

        <button
          type="button"
          onClick={onSignOut}
          title="Return to Auth screen"
          className="p-2 rounded-lg border border-[#0A5C3A]/15 dark:border-[#34D27B]/20 text-[#3C5F4F] dark:text-[#86BFA3] hover:text-[#0A5C3A] dark:hover:text-[#A7F3D0] hover:bg-[#F4FBF7] dark:hover:bg-[#0D2D1F] transition-colors cursor-pointer"
          aria-label="Switch account"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
