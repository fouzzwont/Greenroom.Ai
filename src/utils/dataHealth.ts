import type {
  CampaignRecord,
  CreatorRecord,
  DataTableKey,
  DealRecord,
  DuplicateCandidate,
  PayoutRecord,
} from "../types";

export interface TableHealthSummary {
  table: DataTableKey;
  label: string;
  totalRows: number;
  duplicateCount: number;
  missingFieldsCount: number;
  qualityScore: number;
  candidates: DuplicateCandidate[];
  missingRowIds: string[];
}

export interface PayoutRuleCheck {
  payoutId: string;
  passed: boolean;
  flags: string[];
  linkedDeal?: DealRecord;
  requiresFinanceManager: boolean;
}

export const FINANCE_THRESHOLD = 200000;

export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return "—";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function normalizeNameTokens(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function namesLookLikeAlias(a: string, b: string): boolean {
  const na = normalizeNameTokens(a);
  const nb = normalizeNameTokens(b);
  if (!na || !nb) return false;
  if (na === nb) return true;

  const ta = na.split(" ");
  const tb = nb.split(" ");
  if (ta.length >= 2 && tb.length >= 2) {
    // e.g. "rohan mehta" vs "r mehta" OR "meera nair" vs "meera n"
    const firstMatch =
      ta[0] === tb[0] ||
      (ta[0].length === 1 && tb[0].startsWith(ta[0])) ||
      (tb[0].length === 1 && ta[0].startsWith(tb[0]));
    const lastMatch =
      ta[ta.length - 1] === tb[tb.length - 1] ||
      (ta[ta.length - 1].length === 1 && tb[tb.length - 1].startsWith(ta[ta.length - 1])) ||
      (tb[tb.length - 1].length === 1 && ta[ta.length - 1].startsWith(tb[tb.length - 1]));
    if (firstMatch && lastMatch) return true;
  }

  // Substring match for campaigns/deals like "Nykaa Festive Glow" vs "Nykaa Festive Glow Q4"
  const shorter = na.length <= nb.length ? na : nb;
  const longer = na.length <= nb.length ? nb : na;
  if (shorter.length >= 12 && longer.includes(shorter)) return true;

  // Compact whitespace match e.g. "matchday" vs "match day"
  if (na.replace(/\s+/g, "") === nb.replace(/\s+/g, "")) return true;

  return false;
}

export function detectCreatorsHealth(creators: CreatorRecord[]): TableHealthSummary {
  const candidates: DuplicateCandidate[] = [];
  const seenPairs = new Set<string>();

  for (let i = 0; i < creators.length; i++) {
    for (let j = i + 1; j < creators.length; j++) {
      const a = creators[i];
      const b = creators[j];
      const reasons: string[] = [];

      if (a.handle && b.handle && a.handle.toLowerCase() === b.handle.toLowerCase()) {
        reasons.push("Same social handle");
      }
      if (a.panTaxId && b.panTaxId && a.panTaxId === b.panTaxId) {
        reasons.push("Identical PAN ID");
      }
      if (a.email && b.email && a.email.toLowerCase() === b.email.toLowerCase()) {
        reasons.push("Same email");
      }
      if (namesLookLikeAlias(a.name, b.name)) {
        reasons.push("Abbreviated / fuzzy name match");
      }

      if (reasons.length > 0) {
        const pairId = `${a.id}__${b.id}`;
        if (!seenPairs.has(pairId)) {
          seenPairs.add(pairId);
          candidates.push({
            pairId,
            table: "creators",
            recordAId: a.id,
            recordBId: b.id,
            labelA: `${a.id}: ${a.name} (${a.handle || "no handle"})`,
            labelB: `${b.id}: ${b.name} (${b.handle || "no handle"})`,
            reasonHint: reasons.join(" · "),
          });
        }
      }
    }
  }

  const missingRowIds: string[] = [];
  let missingFieldsCount = 0;
  for (const c of creators) {
    let rowMissing = 0;
    if (!c.email.trim()) rowMissing++;
    if (!c.panTaxId.trim()) rowMissing++;
    if (!c.handle.trim()) rowMissing++;
    if (rowMissing > 0) {
      missingRowIds.push(c.id);
      missingFieldsCount += rowMissing;
    }
  }

  const penalty = candidates.length * 4.5 + missingFieldsCount * 1.8;
  const qualityScore = Math.max(40, Math.min(100, Math.round(100 - penalty)));

  return {
    table: "creators",
    label: "Creators",
    totalRows: creators.length,
    duplicateCount: candidates.length,
    missingFieldsCount,
    qualityScore,
    candidates,
    missingRowIds,
  };
}

export function detectCampaignsHealth(campaigns: CampaignRecord[]): TableHealthSummary {
  const candidates: DuplicateCandidate[] = [];
  for (let i = 0; i < campaigns.length; i++) {
    for (let j = i + 1; j < campaigns.length; j++) {
      const a = campaigns[i];
      const b = campaigns[j];
      if (a.brand.toLowerCase() === b.brand.toLowerCase() && namesLookLikeAlias(a.name, b.name)) {
        candidates.push({
          pairId: `${a.id}__${b.id}`,
          table: "campaigns",
          recordAId: a.id,
          recordBId: b.id,
          labelA: `${a.id}: ${a.name}`,
          labelB: `${b.id}: ${b.name}`,
          reasonHint: `Same brand (${a.brand}) & overlapping campaign title`,
        });
      }
    }
  }

  const missingRowIds: string[] = [];
  let missingFieldsCount = 0;
  for (const c of campaigns) {
    let rowMissing = 0;
    if (c.budget === null || c.budget <= 0) rowMissing++;
    if (!c.producer.trim()) rowMissing++;
    if (rowMissing > 0) {
      missingRowIds.push(c.id);
      missingFieldsCount += rowMissing;
    }
  }

  const penalty = candidates.length * 5.5 + missingFieldsCount * 2.2;
  const qualityScore = Math.max(40, Math.min(100, Math.round(100 - penalty)));

  return {
    table: "campaigns",
    label: "Campaigns",
    totalRows: campaigns.length,
    duplicateCount: candidates.length,
    missingFieldsCount,
    qualityScore,
    candidates,
    missingRowIds,
  };
}

export function detectDealsHealth(deals: DealRecord[]): TableHealthSummary {
  const candidates: DuplicateCandidate[] = [];
  for (let i = 0; i < deals.length; i++) {
    for (let j = i + 1; j < deals.length; j++) {
      const a = deals[i];
      const b = deals[j];
      if (
        a.brand.toLowerCase() === b.brand.toLowerCase() &&
        a.contractValue === b.contractValue &&
        namesLookLikeAlias(a.dealTitle, b.dealTitle)
      ) {
        candidates.push({
          pairId: `${a.id}__${b.id}`,
          table: "deals",
          recordAId: a.id,
          recordBId: b.id,
          labelA: `${a.id}: ${a.dealTitle}`,
          labelB: `${b.id}: ${b.dealTitle}`,
          reasonHint: `Same brand (${a.brand}) & identical contract value`,
        });
      }
    }
  }

  const missingRowIds: string[] = [];
  let missingFieldsCount = 0;
  for (const d of deals) {
    if (!d.brandContact.trim()) {
      missingRowIds.push(d.id);
      missingFieldsCount++;
    }
  }

  const penalty = candidates.length * 5.5 + missingFieldsCount * 2.2;
  const qualityScore = Math.max(40, Math.min(100, Math.round(100 - penalty)));

  return {
    table: "deals",
    label: "Deals",
    totalRows: deals.length,
    duplicateCount: candidates.length,
    missingFieldsCount,
    qualityScore,
    candidates,
    missingRowIds,
  };
}

export function detectPayoutsHealth(payouts: PayoutRecord[]): TableHealthSummary {
  const candidates: DuplicateCandidate[] = [];
  for (let i = 0; i < payouts.length; i++) {
    for (let j = i + 1; j < payouts.length; j++) {
      const a = payouts[i];
      const b = payouts[j];
      if (a.invoiceNo && b.invoiceNo && a.invoiceNo === b.invoiceNo) {
        candidates.push({
          pairId: `${a.id}__${b.id}`,
          table: "payouts",
          recordAId: a.id,
          recordBId: b.id,
          labelA: `${a.id}: ${a.creatorName} (${a.invoiceNo})`,
          labelB: `${b.id}: ${b.creatorName} (${b.invoiceNo})`,
          reasonHint: `Duplicate invoice number ${a.invoiceNo} & matching amount`,
        });
      }
    }
  }

  const missingRowIds: string[] = [];
  let missingFieldsCount = 0;
  for (const p of payouts) {
    let rowMissing = 0;
    if (!p.panOnFile.trim()) rowMissing++;
    if (!p.deliverableLink.trim()) rowMissing++;
    if (rowMissing > 0) {
      missingRowIds.push(p.id);
      missingFieldsCount += rowMissing;
    }
  }

  const penalty = candidates.length * 6 + missingFieldsCount * 2.2;
  const qualityScore = Math.max(40, Math.min(100, Math.round(100 - penalty)));

  return {
    table: "payouts",
    label: "Payouts",
    totalRows: payouts.length,
    duplicateCount: candidates.length,
    missingFieldsCount,
    qualityScore,
    candidates,
    missingRowIds,
  };
}

export function evaluatePayoutRules(
  payout: PayoutRecord,
  allPayouts: PayoutRecord[],
  deals: DealRecord[]
): PayoutRuleCheck {
  const flags: string[] = [];
  const linkedDeal = deals.find((d) => d.id === payout.dealId);

  if (!linkedDeal) {
    flags.push(`Deal ID ${payout.dealId} not found`);
  } else {
    if (payout.amount > linkedDeal.maxCreatorPayout) {
      flags.push(
        `Exceeds deal cap by ${formatINR(payout.amount - linkedDeal.maxCreatorPayout)} (max ${formatINR(linkedDeal.maxCreatorPayout)})`
      );
    }
    if (!linkedDeal.deliverablesVerified) {
      flags.push("Deal deliverables unverified");
    }
    if (linkedDeal.stage === "Lead") {
      flags.push("Linked deal still in Lead stage");
    }
  }

  if (!payout.panOnFile.trim()) {
    flags.push("Missing PAN tax ID");
  }
  if (!payout.deliverableLink.trim()) {
    flags.push("Missing deliverable proof link");
  }

  const dupCount = allPayouts.filter((p) => p.invoiceNo === payout.invoiceNo).length;
  if (dupCount > 1) {
    flags.push(`Duplicate invoice (${payout.invoiceNo})`);
  }

  return {
    payoutId: payout.id,
    passed: flags.length === 0,
    flags,
    linkedDeal,
    requiresFinanceManager: payout.amount > FINANCE_THRESHOLD,
  };
}
