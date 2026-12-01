import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import { AuthPage } from "./components/AuthPage";
import { AutoReports } from "./components/AutoReports";
import { CommandBar } from "./components/CommandBar";
import { ContentAIStudio } from "./components/ContentAIStudio";
import { ContextSidePanel } from "./components/ContextSidePanel";
import { CustomCursor } from "./components/CustomCursor";
import { DataHealthCenter } from "./components/DataHealthCenter";
import { InteractiveNetworkBg } from "./components/InteractiveNetworkBg";
import { KnowledgeAssistant } from "./components/KnowledgeAssistant";
import { MetricsPage } from "./components/MetricsPage";
import {
  RoleOnboardingTour,
  ShortcutCheatSheetModal,
} from "./components/OnboardingAndShortcuts";
import { RoleHomeScreen } from "./components/RoleHomeScreen";
import { Sidebar } from "./components/Sidebar";
import { SplashScreen } from "./components/SplashScreen";
import { ToastContainer, type ToastItem } from "./components/ToastContainer";
import { TopBar } from "./components/TopBar";
import { WorkflowAutomation } from "./components/WorkflowAutomation";
import {
  INITIAL_ACCESS_REQUESTS,
  INITIAL_AUDIT_LOG,
  INITIAL_CAMPAIGNS,
  INITIAL_CREATORS,
  INITIAL_DEALS,
  INITIAL_PAYOUTS,
  ROLE_USERS,
} from "./data/mockData";
import { getModulePageVariants } from "./motion/variants";
import type {
  AccessRequestItem,
  AuditLogEntry,
  CampaignRecord,
  ContentIdea,
  ContentStudioPackage,
  ContextEntityRef,
  CreatorRecord,
  DataTableKey,
  DealRecord,
  DealStage,
  MergeSuggestion,
  ModuleId,
  OperatingMetrics,
  PayoutRecord,
  PayoutStage,
  ReportSummaryResponse,
  UiDensity,
  UserRole,
} from "./types";
import {
  detectCampaignsHealth,
  detectCreatorsHealth,
  detectDealsHealth,
  detectPayoutsHealth,
  evaluatePayoutRules,
  FINANCE_THRESHOLD,
  formatINR,
} from "./utils/dataHealth";

function nowTimestamp() {
  const d = new Date();
  return `${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 5)}`;
}

function nowTimeLabel() {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

type AppStage = "splash" | "auth" | "app";

interface MergeUndoSnapshot {
  creators: CreatorRecord[];
  campaigns: CampaignRecord[];
  deals: DealRecord[];
  payouts: PayoutRecord[];
  mergeSuggestions: MergeSuggestion[];
  canonicalName: string;
}

interface PayoutUndoSnapshot {
  payoutId: string;
  prevStage: PayoutStage;
  prevApprovedBy: string;
  creatorName: string;
}

export default function App() {
  const reducedMotion = useReducedMotion() ?? false;

  const [stage, setStage] = useState<AppStage>("splash");
  const [reorganizeKey, setReorganizeKey] = useState(0);
  const [roleWaveKey, setRoleWaveKey] = useState(0);
  const [userDisplayName, setUserDisplayName] = useState("");
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [activeModule, setActiveModule] = useState<ModuleId>("home");
  const [currentRole, setCurrentRole] = useState<UserRole>("Finance Manager");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [darkMode, setDarkMode] = useState(false);
  const [density, setDensity] = useState<UiDensity>("comfortable");
  const [commandBarOpen, setCommandBarOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [contextStack, setContextStack] = useState<ContextEntityRef[]>([]);
  const [recentItems, setRecentItems] = useState<
    Array<{ label: string; sub: string; ref?: ContextEntityRef; mod?: ModuleId }>
  >([]);
  const [tourDismissedByRole, setTourDismissedByRole] = useState<
    Partial<Record<UserRole, boolean>>
  >({});

  const [creators, setCreators] = useState<CreatorRecord[]>(INITIAL_CREATORS);
  const [campaigns, setCampaigns] =
    useState<CampaignRecord[]>(INITIAL_CAMPAIGNS);
  const [deals, setDeals] = useState<DealRecord[]>(INITIAL_DEALS);
  const [payouts, setPayouts] = useState<PayoutRecord[]>(INITIAL_PAYOUTS);
  const [accessRequests, setAccessRequests] = useState<AccessRequestItem[]>(
    INITIAL_ACCESS_REQUESTS
  );

  const [mergeSuggestions, setMergeSuggestions] = useState<MergeSuggestion[]>(
    []
  );
  const [lastMergeUndo, setLastMergeUndo] = useState<MergeUndoSnapshot | null>(
    null
  );
  const [lastPayoutUndo, setLastPayoutUndo] =
    useState<PayoutUndoSnapshot | null>(null);

  const [auditLog, setAuditLog] =
    useState<AuditLogEntry[]>(INITIAL_AUDIT_LOG);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>(nowTimeLabel());
  const [reportSummary, setReportSummary] =
    useState<ReportSummaryResponse | null>(null);

  const [contentPackage, setContentPackage] =
    useState<ContentStudioPackage | null>(null);
  const [savedIdeas, setSavedIdeas] = useState<ContentIdea[]>([]);
  const [discardedIdeaIds, setDiscardedIdeaIds] = useState<string[]>([]);

  const [metrics, setMetrics] = useState<OperatingMetrics>({
    duplicatesResolved: 14,
    missingFieldsRepaired: 9,
    payoutsAutoChecked: INITIAL_PAYOUTS.length,
    payoutsApproved: 6,
    reportsGenerated: 3,
    ragAnswersWithCitations: 18,
    ragRestrictedBlocks: 4,
    contentBriefsGenerated: 5,
    savedIdeasCount: 0,
    toolUsageByModule: {
      home: 12,
      "data-health": 24,
      "knowledge-assistant": 22,
      "auto-reports": 15,
      "workflow-automation": 29,
      "content-studio": 14,
      metrics: 8,
    },
  });

  // Sync .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [darkMode]);

  // Global keyboard shortcuts: Cmd/Ctrl+K, ?, Shift+D
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (stage !== "app") return;
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandBarOpen((prev) => !prev);
        return;
      }

      if (inInput) return;

      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      } else if (e.shiftKey && e.key.toLowerCase() === "d") {
        e.preventDefault();
        setDarkMode((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stage]);

  const pushToast = useCallback(
    (title: string, description?: string, tone: ToastItem["tone"] = "success") => {
      const id = `toast-${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3800);
    },
    []
  );

  const triggerBackgroundRegroup = useCallback(() => {
    setReorganizeKey((k) => k + 1);
  }, []);

  const bumpUsage = useCallback((mod: ModuleId) => {
    setMetrics((prev) => ({
      ...prev,
      toolUsageByModule: {
        ...prev.toolUsageByModule,
        [mod]: (prev.toolUsageByModule[mod] ?? 0) + 1,
      },
    }));
  }, []);

  const handleSelectModule = useCallback(
    (id: ModuleId) => {
      setActiveModule(id);
      bumpUsage(id);
      triggerBackgroundRegroup();
    },
    [bumpUsage, triggerBackgroundRegroup]
  );

  const handleOpenContext = useCallback(
    (ref: ContextEntityRef) => {
      setContextStack([ref]);
      let label = ref.id;
      let sub: string = ref.type;
      if (ref.type === "creator") {
        const c = creators.find((x) => x.id === ref.id);
        if (c) {
          label = c.name;
          sub = `Creator · ${c.channel}`;
        }
      } else if (ref.type === "campaign") {
        const c = campaigns.find((x) => x.id === ref.id);
        if (c) {
          label = c.name;
          sub = `Campaign · ${c.channel}`;
        }
      } else if (ref.type === "deal") {
        const d = deals.find((x) => x.id === ref.id);
        if (d) {
          label = d.dealTitle;
          sub = `Deal · ${d.stage}`;
        }
      } else if (ref.type === "payout") {
        const p = payouts.find((x) => x.id === ref.id);
        if (p) {
          label = `${p.creatorName} (${p.invoiceNo})`;
          sub = `Payout · ${p.stage}`;
        }
      }
      setRecentItems((prev) => [
        { label, sub, ref },
        ...prev.filter((item) => item.ref?.id !== ref.id).slice(0, 5),
      ]);
    },
    [creators, campaigns, deals, payouts]
  );

  const handlePushContext = useCallback((ref: ContextEntityRef) => {
    setContextStack((prev) => {
      if (prev.length === 0) return [ref];
      if (prev[prev.length - 1].id === ref.id) return prev;
      if (prev.length >= 2) return [prev[0], ref];
      return [...prev, ref];
    });
  }, []);

  const handleRoleSwitch = (nextRole: UserRole) => {
    setCurrentRole(nextRole);
    setRoleWaveKey((k) => k + 1);
    triggerBackgroundRegroup();
    pushToast(
      `Switched to ${nextRole}`,
      ROLE_USERS[nextRole].summary,
      "info"
    );
  };

  const openIssuesCount = useMemo(() => {
    return (
      detectCreatorsHealth(creators).duplicateCount +
      detectCampaignsHealth(campaigns).duplicateCount +
      detectDealsHealth(deals).duplicateCount +
      detectPayoutsHealth(payouts).duplicateCount
    );
  }, [creators, campaigns, deals, payouts]);

  const pendingPayoutsCount = useMemo(
    () => payouts.filter((p) => p.stage !== "Paid").length,
    [payouts]
  );

  const handleSetSuggestions = (
    table: DataTableKey,
    newSuggestions: MergeSuggestion[]
  ) => {
    setMergeSuggestions((prev) => [
      ...prev.filter((s) => s.table !== table || s.status !== "pending"),
      ...newSuggestions,
    ]);
    pushToast(
      `Greenroom AI found ${newSuggestions.length} merge suggestion(s)`,
      `Review confidence scores in ${table}.`
    );
  };

  const handleApproveMerge = (sug: MergeSuggestion) => {
    setLastMergeUndo({
      creators,
      campaigns,
      deals,
      payouts,
      mergeSuggestions,
      canonicalName: sug.canonicalName,
    });

    const keepId = sug.keepRecord === "B" ? sug.recordBId : sug.recordAId;
    const dropId = sug.keepRecord === "B" ? sug.recordAId : sug.recordBId;

    if (sug.table === "creators") {
      setCreators((prev) => {
        const keep = prev.find((c) => c.id === keepId);
        const drop = prev.find((c) => c.id === dropId);
        if (!keep || !drop) return prev;
        const merged: CreatorRecord = {
          ...keep,
          name: sug.canonicalName || keep.name,
          handle: keep.handle || drop.handle,
          email: keep.email || drop.email,
          panTaxId: keep.panTaxId || drop.panTaxId,
        };
        return prev
          .map((c) => (c.id === keepId ? merged : c))
          .filter((c) => c.id !== dropId);
      });
      setDeals((prev) =>
        prev.map((d) =>
          d.creatorId === dropId ? { ...d, creatorId: keepId } : d
        )
      );
      setPayouts((prev) =>
        prev.map((p) =>
          p.creatorId === dropId
            ? {
                ...p,
                creatorId: keepId,
                creatorName: sug.canonicalName || p.creatorName,
              }
            : p
        )
      );
    } else if (sug.table === "campaigns") {
      setCampaigns((prev) => {
        const keep = prev.find((c) => c.id === keepId);
        const drop = prev.find((c) => c.id === dropId);
        if (!keep || !drop) return prev;
        const merged: CampaignRecord = {
          ...keep,
          name: sug.canonicalName || keep.name,
          budget: keep.budget ?? drop.budget,
          producer: keep.producer || drop.producer,
        };
        return prev
          .map((c) => (c.id === keepId ? merged : c))
          .filter((c) => c.id !== dropId);
      });
      setDeals((prev) =>
        prev.map((d) =>
          d.campaignId === dropId ? { ...d, campaignId: keepId } : d
        )
      );
    } else if (sug.table === "deals") {
      setDeals((prev) => {
        const keep = prev.find((d) => d.id === keepId);
        const drop = prev.find((d) => d.id === dropId);
        if (!keep || !drop) return prev;
        const merged: DealRecord = {
          ...keep,
          dealTitle: sug.canonicalName || keep.dealTitle,
          brandContact: keep.brandContact || drop.brandContact,
        };
        return prev
          .map((d) => (d.id === keepId ? merged : d))
          .filter((d) => d.id !== dropId);
      });
      setPayouts((prev) =>
        prev.map((p) => (p.dealId === dropId ? { ...p, dealId: keepId } : p))
      );
    } else if (sug.table === "payouts") {
      setPayouts((prev) => {
        const keep = prev.find((p) => p.id === keepId);
        const drop = prev.find((p) => p.id === dropId);
        if (!keep || !drop) return prev;
        const merged: PayoutRecord = {
          ...keep,
          panOnFile: keep.panOnFile || drop.panOnFile,
          deliverableLink: keep.deliverableLink || drop.deliverableLink,
        };
        return prev
          .map((p) => (p.id === keepId ? merged : p))
          .filter((p) => p.id !== dropId);
      });
    }

    setMergeSuggestions((prev) =>
      prev.map((s) =>
        s.pairId === sug.pairId ? { ...s, status: "approved" } : s
      )
    );

    const actor = ROLE_USERS[currentRole];
    setAuditLog((prev) => [
      {
        id: `AUD-${Date.now()}`,
        timestamp: nowTimestamp(),
        actorName: actor.personName,
        actorRole: currentRole,
        entityType: "DataMerge",
        entityId: `${keepId}+${dropId}`,
        action: `Merged ${sug.table} record`,
        notes: `Consolidated ${dropId} into ${keepId} (${sug.confidence}% Greenroom AI confidence).`,
      },
      ...prev,
    ]);

    setMetrics((prev) => ({
      ...prev,
      duplicatesResolved: prev.duplicatesResolved + 1,
      toolUsageByModule: {
        ...prev.toolUsageByModule,
        "data-health": prev.toolUsageByModule["data-health"] + 1,
      },
    }));
    setLastRefreshedAt(nowTimeLabel());
    pushToast(
      `Merged ${sug.canonicalName}`,
      `${dropId} consolidated into ${keepId}. Undo available in Data Health.`
    );
  };

  const handleUndoLastMerge = () => {
    if (!lastMergeUndo) return;
    setCreators(lastMergeUndo.creators);
    setCampaigns(lastMergeUndo.campaigns);
    setDeals(lastMergeUndo.deals);
    setPayouts(lastMergeUndo.payouts);
    setMergeSuggestions(lastMergeUndo.mergeSuggestions);

    const actor = ROLE_USERS[currentRole];
    setAuditLog((prev) => [
      {
        id: `AUD-${Date.now()}`,
        timestamp: nowTimestamp(),
        actorName: actor.personName,
        actorRole: currentRole,
        entityType: "DataMerge",
        entityId: lastMergeUndo.canonicalName,
        action: "Undid merge",
        notes: `Restored pre-merge records for ${lastMergeUndo.canonicalName}.`,
      },
      ...prev,
    ]);

    setLastMergeUndo(null);
    setLastRefreshedAt(nowTimeLabel());
    pushToast("Merge undone", "Restored duplicate candidate records.", "info");
  };

  const handleRejectMerge = (pairId: string) => {
    setMergeSuggestions((prev) =>
      prev.map((s) => (s.pairId === pairId ? { ...s, status: "rejected" } : s))
    );
    pushToast("Merge suggestion dismissed", undefined, "info");
  };

  const handleRepairMissingField = (
    table: DataTableKey,
    rowId: string,
    field: string,
    value: string | number
  ) => {
    if (table === "creators") {
      setCreators((prev) =>
        prev.map((c) => (c.id === rowId ? { ...c, [field]: value } : c))
      );
    } else if (table === "campaigns") {
      setCampaigns((prev) =>
        prev.map((c) => (c.id === rowId ? { ...c, [field]: value } : c))
      );
    } else if (table === "deals") {
      setDeals((prev) =>
        prev.map((d) => (d.id === rowId ? { ...d, [field]: value } : d))
      );
    } else if (table === "payouts") {
      setPayouts((prev) =>
        prev.map((p) => (p.id === rowId ? { ...p, [field]: value } : p))
      );
    }

    setMetrics((prev) => ({
      ...prev,
      missingFieldsRepaired: prev.missingFieldsRepaired + 1,
    }));
    setLastRefreshedAt(nowTimeLabel());
    pushToast("Record repaired", `Updated ${field} on ${rowId}.`);
  };

  const handleAdvancePayout = (payoutId: string, nextStage: PayoutStage) => {
    const actor = ROLE_USERS[currentRole];
    const target = payouts.find((p) => p.id === payoutId);
    if (!target) return;

    setLastPayoutUndo({
      payoutId,
      prevStage: target.stage,
      prevApprovedBy: target.approvedBy,
      creatorName: target.creatorName,
    });

    setPayouts((prev) =>
      prev.map((p) =>
        p.id === payoutId
          ? {
              ...p,
              stage: nextStage,
              approvedBy:
                nextStage === "Approved"
                  ? `${actor.personName} (${currentRole})`
                  : p.approvedBy,
            }
          : p
      )
    );

    setAuditLog((prev) => [
      {
        id: `AUD-${Date.now()}`,
        timestamp: nowTimestamp(),
        actorName: actor.personName,
        actorRole: currentRole,
        entityType: "Payout",
        entityId: payoutId,
        action: `Moved to ${nextStage}`,
        notes: `${target.creatorName} (${formatINR(target.amount)}) transitioned from ${target.stage} to ${nextStage}.`,
      },
      ...prev,
    ]);

    setMetrics((prev) => ({
      ...prev,
      payoutsApproved:
        nextStage === "Approved"
          ? prev.payoutsApproved + 1
          : prev.payoutsApproved,
      toolUsageByModule: {
        ...prev.toolUsageByModule,
        "workflow-automation":
          prev.toolUsageByModule["workflow-automation"] + 1,
      },
    }));
    setLastRefreshedAt(nowTimeLabel());
    pushToast(
      `Payout moved to ${nextStage}`,
      `${target.creatorName} · ${formatINR(target.amount)}`
    );
  };

  const handleRejectPayout = (payoutId: string) => {
    const actor = ROLE_USERS[currentRole];
    const target = payouts.find((p) => p.id === payoutId);
    if (!target) return;

    setLastPayoutUndo({
      payoutId,
      prevStage: target.stage,
      prevApprovedBy: target.approvedBy,
      creatorName: target.creatorName,
    });

    setPayouts((prev) =>
      prev.map((p) =>
        p.id === payoutId ? { ...p, stage: "Submitted", approvedBy: "" } : p
      )
    );

    setAuditLog((prev) => [
      {
        id: `AUD-${Date.now()}`,
        timestamp: nowTimestamp(),
        actorName: actor.personName,
        actorRole: currentRole,
        entityType: "Payout",
        entityId: payoutId,
        action: "Returned to Submitted",
        notes: `${target.creatorName} (${formatINR(target.amount)}) returned for verification.`,
      },
      ...prev,
    ]);

    setLastRefreshedAt(nowTimeLabel());
    pushToast(
      "Payout returned to Submitted",
      `${target.creatorName} · ${target.invoiceNo}`,
      "warning"
    );
  };

  const handleUndoPayout = () => {
    if (!lastPayoutUndo) return;
    const actor = ROLE_USERS[currentRole];

    setPayouts((prev) =>
      prev.map((p) =>
        p.id === lastPayoutUndo.payoutId
          ? {
              ...p,
              stage: lastPayoutUndo.prevStage,
              approvedBy: lastPayoutUndo.prevApprovedBy,
            }
          : p
      )
    );

    setAuditLog((prev) => [
      {
        id: `AUD-${Date.now()}`,
        timestamp: nowTimestamp(),
        actorName: actor.personName,
        actorRole: currentRole,
        entityType: "Payout",
        entityId: lastPayoutUndo.payoutId,
        action: `Undid stage move`,
        notes: `Restored ${lastPayoutUndo.creatorName} back to ${lastPayoutUndo.prevStage}.`,
      },
      ...prev,
    ]);

    setLastPayoutUndo(null);
    setLastRefreshedAt(nowTimeLabel());
    pushToast("Payout transition undone", undefined, "info");
  };

  const handleBatchApprovePayouts = useCallback(
    (payoutIds: string[]) => {
      if (payoutIds.length === 0) return;
      const actor = ROLE_USERS[currentRole];
      const idSet = new Set(payoutIds);

      setPayouts((prev) =>
        prev.map((p) =>
          idSet.has(p.id)
            ? {
                ...p,
                stage: "Approved",
                approvedBy: `${actor.personName} (${currentRole})`,
              }
            : p
        )
      );

      setAuditLog((prev) => [
        {
          id: `AUD-${Date.now()}`,
          timestamp: nowTimestamp(),
          actorName: actor.personName,
          actorRole: currentRole,
          entityType: "Payout",
          entityId: payoutIds.join(","),
          action: `Batch approved (${payoutIds.length})`,
          notes: `Approved ${payoutIds.length} verified payouts in one batch.`,
        },
        ...prev,
      ]);

      setMetrics((prev) => ({
        ...prev,
        payoutsApproved: prev.payoutsApproved + payoutIds.length,
      }));
      setLastRefreshedAt(nowTimeLabel());
      pushToast(
        `Batch approved ${payoutIds.length} payouts`,
        "All selected Verified payouts moved to Approved."
      );
    },
    [currentRole, pushToast]
  );

  const handleBatchApproveFromCommand = useCallback(() => {
    const eligible = payouts
      .filter((p) => {
        if (p.stage !== "Verified") return false;
        const rule = evaluatePayoutRules(p, payouts, deals);
        if (!rule.passed) return false;
        if (p.amount > FINANCE_THRESHOLD) {
          return currentRole === "Finance Manager";
        }
        return (
          currentRole === "Finance Manager" ||
          currentRole === "Sales / Deals Lead" ||
          currentRole === "Admin"
        );
      })
      .map((p) => p.id);

    if (eligible.length === 0) {
      pushToast("No eligible payouts to batch approve", undefined, "info");
      return;
    }
    handleBatchApprovePayouts(eligible);
  }, [payouts, deals, currentRole, handleBatchApprovePayouts, pushToast]);

  const handleCreateSampleDeal = useCallback(() => {
    const actor = ROLE_USERS[currentRole];
    const nextId = `DEAL-${340 + deals.length}`;
    const newDeal: DealRecord = {
      id: nextId,
      dealTitle: "CRED IPL Matchday Sketch Pack",
      brand: "CRED",
      campaignId: campaigns[0]?.id ?? "CMP-201",
      creatorId: creators[0]?.id ?? "CR-101",
      contractValue: 1850000,
      maxCreatorPayout: 320000,
      stage: "Lead",
      owner: actor.personName,
      brandContact: "partnerships@cred.club",
      deliverablesVerified: false,
      daysInStage: 1,
    };
    setDeals((prev) => [newDeal, ...prev]);
    setAuditLog((prev) => [
      {
        id: `AUD-${Date.now()}`,
        timestamp: nowTimestamp(),
        actorName: actor.personName,
        actorRole: currentRole,
        entityType: "Deal",
        entityId: nextId,
        action: "Created new Lead deal",
        notes: `${newDeal.dealTitle} (${formatINR(newDeal.contractValue)}) created via Command Bar.`,
      },
      ...prev,
    ]);
    setActiveModule("workflow-automation");
    pushToast("New deal created", `${newDeal.dealTitle} added to Lead column.`);
  }, [currentRole, deals.length, campaigns, creators, pushToast]);

  const handleAdvanceDeal = (dealId: string, nextStage: DealStage) => {
    const actor = ROLE_USERS[currentRole];
    const target = deals.find((d) => d.id === dealId);
    if (!target) return;

    setDeals((prev) =>
      prev.map((d) =>
        d.id === dealId
          ? {
              ...d,
              stage: nextStage,
              deliverablesVerified:
                nextStage === "Delivered" ? true : d.deliverablesVerified,
            }
          : d
      )
    );

    setAuditLog((prev) => [
      {
        id: `AUD-${Date.now()}`,
        timestamp: nowTimestamp(),
        actorName: actor.personName,
        actorRole: currentRole,
        entityType: "Deal",
        entityId: dealId,
        action: `Moved Deal to ${nextStage}`,
        notes: `${target.dealTitle} (${formatINR(target.contractValue)}) moved from ${target.stage} to ${nextStage}.`,
      },
      ...prev,
    ]);
    bumpUsage("workflow-automation");
    setLastRefreshedAt(nowTimeLabel());
    pushToast(`Deal advanced to ${nextStage}`, target.dealTitle);
  };

  const handleRequestAccess = useCallback(
    (resourceTitle: string, accessLevel: string) => {
      const actor = ROLE_USERS[currentRole];
      const existing = accessRequests.find(
        (r) =>
          r.resourceTitle === resourceTitle &&
          r.requesterRole === currentRole &&
          r.status === "pending"
      );
      if (existing) {
        pushToast(
          "Access request already pending",
          `Admin review requested for ${resourceTitle}.`,
          "info"
        );
        return;
      }

      const newReq: AccessRequestItem = {
        id: `REQ-${500 + accessRequests.length + 1}`,
        requesterName: actor.personName,
        requesterRole: currentRole,
        resourceTitle,
        accessLevel,
        requestedAt: "Just now",
        status: "pending",
      };
      setAccessRequests((prev) => [newReq, ...prev]);
      setAuditLog((prev) => [
        {
          id: `AUD-${Date.now()}`,
          timestamp: nowTimestamp(),
          actorName: actor.personName,
          actorRole: currentRole,
          entityType: "AccessRequest",
          entityId: newReq.id,
          action: "Requested document access",
          notes: `${currentRole} requested ${accessLevel} access for "${resourceTitle}".`,
        },
        ...prev,
      ]);
      pushToast(
        "Access request sent to Admin",
        `Admin can approve "${resourceTitle}" from Admin Home.`
      );
    },
    [currentRole, accessRequests, pushToast]
  );

  const handleResolveAccessRequest = useCallback(
    (reqId: string, decision: "approved" | "denied") => {
      const actor = ROLE_USERS[currentRole];
      const target = accessRequests.find((r) => r.id === reqId);
      setAccessRequests((prev) =>
        prev.map((r) => (r.id === reqId ? { ...r, status: decision } : r))
      );
      if (target) {
        setAuditLog((prev) => [
          {
            id: `AUD-${Date.now()}`,
            timestamp: nowTimestamp(),
            actorName: actor.personName,
            actorRole: currentRole,
            entityType: "AccessRequest",
            entityId: reqId,
            action: `Access ${decision}`,
            notes: `${decision} ${target.requesterRole}'s request for ${target.resourceTitle}.`,
          },
          ...prev,
        ]);
      }
      pushToast(
        `Access request ${decision}`,
        target?.resourceTitle,
        decision === "approved" ? "success" : "warning"
      );
    },
    [currentRole, accessRequests, pushToast]
  );

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`min-h-screen bg-[#F4FBF7] dark:bg-[#061810] text-[#06281B] dark:text-[#ECFDF5] relative overflow-x-hidden transition-colors ${
          density === "compact" ? "density-compact" : ""
        }`}
      >
        <InteractiveNetworkBg
          reorganizeKey={reorganizeKey}
          intensity={stage === "app" ? "subtle" : "normal"}
        />
        <CustomCursor />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) =>
            setToasts((prev) => prev.filter((t) => t.id !== id))
          }
        />

        {/* Role-Switch Re-render Wave Overlay */}
        {roleWaveKey > 0 && !reducedMotion && (
          <div
            key={roleWaveKey}
            aria-hidden="true"
            className="pointer-events-none fixed inset-y-0 left-0 w-1/2 z-[9000] bg-gradient-to-r from-transparent via-[#A7F3D0]/45 to-transparent role-wave-overlay"
          />
        )}

        <AnimatePresence mode="wait">
          {stage === "splash" && (
            <SplashScreen
              key="splash-view"
              onComplete={() => {
                triggerBackgroundRegroup();
                setStage("auth");
              }}
            />
          )}

          {stage === "auth" && (
            <motion.div
              key="auth-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }}
            >
              <AuthPage
                onBackgroundPulse={triggerBackgroundRegroup}
                onAuthenticated={(role, name) => {
                  setCurrentRole(role);
                  setUserDisplayName(name);
                  setActiveModule("home");
                  triggerBackgroundRegroup();
                  setStage("app");
                  pushToast(
                    `Welcome to Greenroom AI`,
                    `Signed in as ${role}`
                  );
                }}
              />
            </motion.div>
          )}

          {stage === "app" && (
            <motion.div
              key="app-shell"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.38 }}
              className="relative z-10 min-h-screen flex"
            >
              <Sidebar
                activeModule={activeModule}
                onSelectModule={handleSelectModule}
                mobileOpen={mobileNavOpen}
                onCloseMobile={() => setMobileNavOpen(false)}
                openIssuesCount={openIssuesCount}
                pendingPayoutsCount={pendingPayoutsCount}
              />

              <div className="flex-1 flex flex-col min-w-0">
                <TopBar
                  activeModule={activeModule}
                  currentRole={currentRole}
                  userDisplayName={userDisplayName}
                  darkMode={darkMode}
                  density={density}
                  onChangeRole={handleRoleSwitch}
                  onOpenMobileNav={() => setMobileNavOpen(true)}
                  onOpenCommandBar={() => setCommandBarOpen(true)}
                  onToggleDarkMode={() => setDarkMode((d) => !d)}
                  onToggleDensity={() =>
                    setDensity((d) =>
                      d === "comfortable" ? "compact" : "comfortable"
                    )
                  }
                  onOpenShortcuts={() => setShortcutsOpen(true)}
                  onSignOut={() => {
                    triggerBackgroundRegroup();
                    setStage("auth");
                  }}
                />

                <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
                  <RoleOnboardingTour
                    currentRole={currentRole}
                    visible={!tourDismissedByRole[currentRole]}
                    onDismiss={() =>
                      setTourDismissedByRole((prev) => ({
                        ...prev,
                        [currentRole]: true,
                      }))
                    }
                    onOpenCommandBar={() => setCommandBarOpen(true)}
                  />

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${activeModule}-${roleWaveKey}`}
                      variants={getModulePageVariants(
                        activeModule,
                        reducedMotion
                      )}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                    >
                      {activeModule === "home" && (
                        <RoleHomeScreen
                          currentRole={currentRole}
                          creators={creators}
                          campaigns={campaigns}
                          deals={deals}
                          payouts={payouts}
                          auditLog={auditLog}
                          savedIdeas={savedIdeas}
                          accessRequests={accessRequests}
                          onNavigateModule={handleSelectModule}
                          onOpenContext={handleOpenContext}
                          onAdvancePayout={handleAdvancePayout}
                          onRequestAccess={handleRequestAccess}
                          onResolveAccessRequest={handleResolveAccessRequest}
                          onOpenCommandBar={() => setCommandBarOpen(true)}
                        />
                      )}

                      {activeModule === "data-health" && (
                        <DataHealthCenter
                          creators={creators}
                          campaigns={campaigns}
                          deals={deals}
                          payouts={payouts}
                          mergeSuggestions={mergeSuggestions}
                          canUndoMerge={Boolean(lastMergeUndo)}
                          onUndoLastMerge={handleUndoLastMerge}
                          onSetSuggestions={handleSetSuggestions}
                          onApproveMerge={handleApproveMerge}
                          onRejectMerge={handleRejectMerge}
                          onRepairMissingField={handleRepairMissingField}
                          onOpenContext={handleOpenContext}
                          onTrackAiCall={() => bumpUsage("data-health")}
                        />
                      )}

                      {activeModule === "knowledge-assistant" && (
                        <KnowledgeAssistant
                          currentRole={currentRole}
                          onRequestAccess={handleRequestAccess}
                          onTrackRagResponse={(
                            hasCitations,
                            restrictedBlocked
                          ) => {
                            setMetrics((prev) => ({
                              ...prev,
                              ragAnswersWithCitations: hasCitations
                                ? prev.ragAnswersWithCitations + 1
                                : prev.ragAnswersWithCitations,
                              ragRestrictedBlocks: restrictedBlocked
                                ? prev.ragRestrictedBlocks + 1
                                : prev.ragRestrictedBlocks,
                              toolUsageByModule: {
                                ...prev.toolUsageByModule,
                                "knowledge-assistant":
                                  prev.toolUsageByModule["knowledge-assistant"] +
                                  1,
                              },
                            }));
                          }}
                        />
                      )}

                      {activeModule === "auto-reports" && (
                        <AutoReports
                          campaigns={campaigns}
                          deals={deals}
                          payouts={payouts}
                          lastRefreshedAt={lastRefreshedAt}
                          reportSummary={reportSummary}
                          onSetReportSummary={(sum) => {
                            setReportSummary(sum);
                            pushToast(
                              "Executive summary generated",
                              "Insights synced from clean P&L numbers."
                            );
                          }}
                          onManualRefresh={() => {
                            setLastRefreshedAt(nowTimeLabel());
                            pushToast("Reports refreshed", undefined, "info");
                          }}
                          onOpenContext={handleOpenContext}
                          onTrackReportGenerated={() => {
                            setMetrics((prev) => ({
                              ...prev,
                              reportsGenerated: prev.reportsGenerated + 1,
                              toolUsageByModule: {
                                ...prev.toolUsageByModule,
                                "auto-reports":
                                  prev.toolUsageByModule["auto-reports"] + 1,
                              },
                            }));
                          }}
                        />
                      )}

                      {activeModule === "workflow-automation" && (
                        <WorkflowAutomation
                          currentRole={currentRole}
                          payouts={payouts}
                          deals={deals}
                          auditLog={auditLog}
                          canUndoPayout={Boolean(lastPayoutUndo)}
                          onUndoPayout={handleUndoPayout}
                          onAdvancePayout={handleAdvancePayout}
                          onRejectPayout={handleRejectPayout}
                          onBatchApprovePayouts={handleBatchApprovePayouts}
                          onAdvanceDeal={handleAdvanceDeal}
                          onOpenContext={handleOpenContext}
                        />
                      )}

                      {activeModule === "content-studio" && (
                        <ContentAIStudio
                          currentPackage={contentPackage}
                          savedIdeas={savedIdeas}
                          discardedIdeaIds={discardedIdeaIds}
                          onSetPackage={(pkg) => {
                            setContentPackage(pkg);
                            setDiscardedIdeaIds([]);
                            setMetrics((prev) => ({
                              ...prev,
                              contentBriefsGenerated:
                                prev.contentBriefsGenerated + 1,
                              toolUsageByModule: {
                                ...prev.toolUsageByModule,
                                "content-studio":
                                  prev.toolUsageByModule["content-studio"] + 1,
                              },
                            }));
                            pushToast(
                              "Content package ready",
                              `5 concepts dealt for "${pkg.topic}".`
                            );
                          }}
                          onSaveIdea={(idea) => {
                            setSavedIdeas((prev) => {
                              if (prev.some((i) => i.id === idea.id))
                                return prev;
                              const next = [
                                { ...idea, savedAt: nowTimestamp() },
                                ...prev,
                              ];
                              setMetrics((m) => ({
                                ...m,
                                savedIdeasCount: next.length,
                              }));
                              pushToast("Idea saved to slate", idea.title);
                              return next;
                            });
                          }}
                          onDiscardIdea={(id) => {
                            setDiscardedIdeaIds((prev) => [...prev, id]);
                            pushToast("Idea discarded", undefined, "info");
                          }}
                          onRemoveSavedIdea={(id) => {
                            setSavedIdeas((prev) => {
                              const next = prev.filter((i) => i.id !== id);
                              setMetrics((m) => ({
                                ...m,
                                savedIdeasCount: next.length,
                              }));
                              return next;
                            });
                          }}
                        />
                      )}

                      {activeModule === "metrics" && (
                        <MetricsPage metrics={metrics} />
                      )}
                    </motion.div>
                  </AnimatePresence>
                </main>
              </div>

              <CommandBar
                open={commandBarOpen}
                onClose={() => setCommandBarOpen(false)}
                currentRole={currentRole}
                creators={creators}
                campaigns={campaigns}
                deals={deals}
                payouts={payouts}
                recentItems={recentItems}
                onNavigateModule={handleSelectModule}
                onOpenContext={handleOpenContext}
                onToggleDarkMode={() => setDarkMode((d) => !d)}
                onToggleDensity={() =>
                  setDensity((d) =>
                    d === "comfortable" ? "compact" : "comfortable"
                  )
                }
                onCreateSampleDeal={handleCreateSampleDeal}
                onBatchApproveEligible={handleBatchApproveFromCommand}
              />

              <ContextSidePanel
                stack={contextStack}
                currentRole={currentRole}
                creators={creators}
                campaigns={campaigns}
                deals={deals}
                payouts={payouts}
                auditLog={auditLog}
                onPushContext={handlePushContext}
                onPopToIndex={(idx) =>
                  setContextStack((prev) => prev.slice(0, idx + 1))
                }
                onCloseAll={() => setContextStack([])}
                onRequestAccess={handleRequestAccess}
              />

              <ShortcutCheatSheetModal
                open={shortcutsOpen}
                onClose={() => setShortcutsOpen(false)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
