export type UserRole =
  | "Finance Manager"
  | "Sales / Deals Lead"
  | "Creative Producer"
  | "Talent Manager"
  | "Admin";

export type ModuleId =
  | "home"
  | "data-health"
  | "knowledge-assistant"
  | "auto-reports"
  | "workflow-automation"
  | "content-studio"
  | "metrics";

export type DataTableKey = "creators" | "campaigns" | "deals" | "payouts";

export type ConfidenceLevel = "High" | "Medium" | "Low";

export type UiDensity = "comfortable" | "compact";

export interface CreatorRecord {
  id: string;
  name: string;
  handle: string;
  email: string;
  category: string;
  panTaxId: string;
  baseRate: number;
  channel: string;
  avatarColor?: string;
}

export interface CampaignRecord {
  id: string;
  name: string;
  brand: string;
  channel: string;
  format: string;
  budget: number | null;
  views: number;
  engagementRate: number;
  producer: string;
  status: "Active" | "Completed" | "Planning";
  releaseDate?: string;
  platform?: "YouTube Main" | "Instagram Reels" | "YouTube Shorts";
}

export type DealStage = "Lead" | "Signed" | "Delivered";

export interface DealRecord {
  id: string;
  dealTitle: string;
  brand: string;
  campaignId: string;
  creatorId: string;
  contractValue: number;
  maxCreatorPayout: number;
  stage: DealStage;
  owner: string;
  brandContact: string;
  deliverablesVerified: boolean;
  renewalDate?: string;
  daysInStage?: number;
}

export type PayoutStage = "Submitted" | "Verified" | "Approved" | "Paid";

export interface PayoutRecord {
  id: string;
  invoiceNo: string;
  creatorId: string;
  creatorName: string;
  dealId: string;
  amount: number;
  stage: PayoutStage;
  submittedDate: string;
  approvedBy: string;
  panOnFile: string;
  deliverableLink: string;
}

export interface DuplicateCandidate {
  pairId: string;
  table: DataTableKey;
  recordAId: string;
  recordBId: string;
  labelA: string;
  labelB: string;
  reasonHint: string;
}

export interface MergeSuggestion {
  pairId: string;
  table: DataTableKey;
  recordAId: string;
  recordBId: string;
  shouldMerge: boolean;
  confidence: number;
  keepRecord: "A" | "B";
  canonicalName: string;
  rationale: string;
  mergedSummary: string;
  status: "pending" | "approved" | "rejected";
}

export type DocAccessLevel =
  | "Finance-only"
  | "Sales+Finance"
  | "Creative-all"
  | "Talent+Finance";

export interface SyntheticDocument {
  id: string;
  title: string;
  docType: "Contract" | "Brand Brief" | "Pitch Deck" | "Policy";
  accessLevel: DocAccessLevel;
  updatedAt: string;
  owner: string;
  content: string;
}

export interface DocumentChunk {
  chunkId: string;
  docId: string;
  docTitle: string;
  docType: SyntheticDocument["docType"];
  accessLevel: DocAccessLevel;
  chunkIndex: number;
  text: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  timestamp: string;
  roleAtTime: UserRole;
  restrictedWarning?: boolean;
  grounded?: boolean;
  confidence?: ConfidenceLevel;
  sourcesUsed?: Array<{
    docId: string;
    docTitle: string;
    accessLevel: DocAccessLevel;
    snippet: string;
  }>;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  entityType: "Payout" | "Deal" | "DataMerge" | "AccessRequest";
  entityId: string;
  action: string;
  notes: string;
}

export interface ContentIdea {
  id: string;
  title: string;
  format: string;
  hook: string;
  runtime: string;
  topic: string;
  savedAt?: string;
}

export interface ContentStudioPackage {
  topic: string;
  generatedAt: string;
  researchBrief: {
    audienceInsight: string;
    culturalHook: string;
    brandIntegrationFit: string;
  };
  ideas: ContentIdea[];
  titleThumbnails: Array<{
    title: string;
    thumbnailConcept: string;
    ctrAngle: string;
  }>;
  distributionPlan: Array<{
    platform: string;
    timing: string;
    cadenceNote: string;
  }>;
}

export interface ReportSummaryResponse {
  headline: string;
  insights: string[];
  recommendedActions: string[];
  generatedAt: string;
}

export interface OperatingMetrics {
  duplicatesResolved: number;
  missingFieldsRepaired: number;
  payoutsAutoChecked: number;
  payoutsApproved: number;
  reportsGenerated: number;
  ragAnswersWithCitations: number;
  ragRestrictedBlocks: number;
  contentBriefsGenerated: number;
  savedIdeasCount: number;
  toolUsageByModule: Record<ModuleId, number>;
}

export interface AccessRequestItem {
  id: string;
  requesterName: string;
  requesterRole: UserRole;
  resourceTitle: string;
  accessLevel: DocAccessLevel | string;
  requestedAt: string;
  status: "pending" | "approved" | "denied";
}

export type ContextEntityRef =
  | { type: "creator"; id: string }
  | { type: "campaign"; id: string }
  | { type: "deal"; id: string }
  | { type: "payout"; id: string };

export interface CommandQueryResult {
  entityType: "campaigns" | "deals" | "payouts" | "creators" | "mixed";
  matchedIds: string[];
  interpretation: string;
  confidence: ConfidenceLevel;
  fallbackSuggestion: string;
}

export interface EntityAISummary {
  summary: string;
  confidence: ConfidenceLevel;
  ruleBasis: string;
  nextAction: string;
}

export interface SavedTableView {
  id: string;
  name: string;
  table: DataTableKey;
  filter: "all" | "duplicates" | "missing";
  search: string;
}
