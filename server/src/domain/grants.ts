import { classifyRate, formatPercent, worstBand, type BandOrEmpty } from "./risk.js";
import type { Dataset, EvidenceRow, FinanceRow, PerformanceRow } from "./types.js";

export type FinanceFact = {
  budgetLine: string;
  approvedBudgetUnits: number;
  monthlyUtilizedUnits: number;
  cumulativeUtilizedUnits: number;
  cumulativeUtilizationRate: number;
  financeNote: string;
};

export type EvidenceFact = EvidenceRow & {
  url: string | null;
};

export type GrantFacts = {
  grantId: string;
  grantName: string;
  donor: string;
  reportingMonth: string;
  coveredDistricts: string;
  reportStatus: string;
  reportDueDate: string;
  periodEndDate: string;
  sampledSchoolRecords: number;
  schoolsCompletedPbl: number;
  schoolsWithEvidence: number;
  completionRate: number;
  evidenceRateOfAllSchools: number;
  evidenceRateOfParticipating: number | null;
  attendanceRate: number;
  totalEnrollment: number;
  totalAttendance: number;
  completionBand: BandOrEmpty;
  evidenceBand: BandOrEmpty;
  attendanceBand: BandOrEmpty;
  overallBand: BandOrEmpty;
  sourceRiskStatus: string;
  milestoneSummary: string;
  overallUtilization: number | null;
  utilizationBand: BandOrEmpty;
  approvedBudgetUnits: number;
  cumulativeUtilizedUnits: number;
  finance: FinanceFact[];
  evidence: EvidenceFact[];
  sourceDraftText: string;
};

export type SourceField = { field: string; value: string };

function utilization(lines: FinanceRow[]): {
  rate: number | null;
  approved: number;
  cumulative: number;
} {
  const approved = lines.reduce((sum, line) => sum + line.approvedBudgetUnits, 0);
  const cumulative = lines.reduce((sum, line) => sum + line.cumulativeUtilizedUnits, 0);
  return { rate: approved === 0 ? null : cumulative / approved, approved, cumulative };
}

export function listGrants(dataset: Dataset): Array<{
  grantId: string;
  grantName: string;
  donor: string;
  coveredDistricts: string;
  months: string[];
}> {
  return dataset.grants
    .map((grant) => ({
      grantId: grant.grantId,
      grantName: grant.grantName,
      donor: grant.donor,
      coveredDistricts: grant.coveredDistricts,
      months: dataset.performance
        .filter((row) => row.grantId === grant.grantId)
        .map((row) => row.reportingMonth)
        .sort(),
    }))
    .sort((a, b) => a.grantId.localeCompare(b.grantId));
}

export function buildGrantFacts(
  dataset: Dataset,
  grantId: string,
  month: string,
  localFileUrl: (fileName: string) => string | null,
): GrantFacts | null {
  const performance = dataset.performance.find(
    (row) => row.grantId === grantId && row.reportingMonth === month,
  );
  if (!performance) return null;
  const finance = dataset.finance.filter(
    (row) => row.grantId === grantId && row.reportingMonth === month,
  );
  const spent = utilization(finance);
  const evidence = dataset.evidence
    .filter((row) => row.grantId === grantId && row.reportingMonth === month)
    .map((row) => ({
      ...row,
      url: row.storagePath?.startsWith("http") ? row.storagePath : localFileUrl(row.fileName),
    }));
  const completionBand = classifyRate(performance.pblCompletionRate);
  const evidenceBand = classifyRate(performance.evidenceSubmissionRate);
  const attendanceBand = classifyRate(performance.attendanceRate);
  const participating = performance.schoolsCompletedPbl;
  return {
    grantId: performance.grantId,
    grantName: performance.grantName,
    donor: performance.donor,
    reportingMonth: performance.reportingMonth,
    coveredDistricts: performance.coveredDistricts,
    reportStatus: performance.reportStatus,
    reportDueDate: performance.reportDueDate,
    periodEndDate: performance.periodEndDate,
    sampledSchoolRecords: performance.sampledSchoolRecords,
    schoolsCompletedPbl: performance.schoolsCompletedPbl,
    schoolsWithEvidence: performance.schoolsWithEvidence,
    completionRate: performance.pblCompletionRate,
    evidenceRateOfAllSchools: performance.evidenceSubmissionRate,
    evidenceRateOfParticipating:
      participating === 0 ? null : performance.schoolsWithEvidence / participating,
    attendanceRate: performance.attendanceRate,
    totalEnrollment: performance.totalEnrollment,
    totalAttendance: performance.totalAttendance,
    completionBand,
    evidenceBand,
    attendanceBand,
    overallBand: worstBand([completionBand, evidenceBand, attendanceBand]),
    sourceRiskStatus: performance.riskStatus,
    milestoneSummary: performance.milestoneSummary,
    overallUtilization: spent.rate,
    utilizationBand: classifyRate(spent.rate),
    approvedBudgetUnits: spent.approved,
    cumulativeUtilizedUnits: spent.cumulative,
    finance: finance.map((line) => ({
      budgetLine: line.budgetLine,
      approvedBudgetUnits: line.approvedBudgetUnits,
      monthlyUtilizedUnits: line.monthlyUtilizedUnits,
      cumulativeUtilizedUnits: line.cumulativeUtilizedUnits,
      cumulativeUtilizationRate: line.cumulativeUtilizationRate,
      financeNote: line.financeNote,
    })),
    evidence,
    sourceDraftText: performance.draftReportText,
  };
}

export function sourceFields(facts: GrantFacts): SourceField[] {
  return [
    { field: "pbl_completion_rate", value: formatPercent(facts.completionRate) },
    {
      field: "evidence_submission_rate_all_schools",
      value: formatPercent(facts.evidenceRateOfAllSchools),
    },
    {
      field: "evidence_submission_rate_participating",
      value: formatPercent(facts.evidenceRateOfParticipating),
    },
    { field: "attendance_rate", value: formatPercent(facts.attendanceRate) },
    { field: "overall_risk_band", value: facts.overallBand },
    { field: "source_risk_status", value: facts.sourceRiskStatus },
    { field: "cumulative_utilization", value: formatPercent(facts.overallUtilization) },
    { field: "milestones", value: facts.milestoneSummary },
    {
      field: "evidence_ids",
      value: facts.evidence.map((item) => item.recordId).join(", ") || "none",
    },
    { field: "covered_districts", value: facts.coveredDistricts },
    { field: "sampled_school_records", value: String(facts.sampledSchoolRecords) },
    { field: "schools_completed_pbl", value: String(facts.schoolsCompletedPbl) },
    { field: "schools_with_evidence", value: String(facts.schoolsWithEvidence) },
  ];
}

export function renderTemplate(facts: GrantFacts): string {
  const evidenceLine =
    facts.evidence.length > 0
      ? `Evidence linked for ${facts.reportingMonth}: ${facts.evidence
          .map((item) => `${item.recordId} (${item.title})`)
          .join("; ")}.`
      : `No evidence asset is indexed for ${facts.grantName} in ${facts.reportingMonth}.`;
  return [
    `In ${facts.reportingMonth}, ${facts.grantName} (${facts.donor}) covered ${facts.coveredDistricts}.`,
    `Of ${facts.sampledSchoolRecords} sampled schools, ${facts.schoolsCompletedPbl} conducted PBL (${formatPercent(facts.completionRate)}, ${facts.completionBand}) and ${facts.schoolsWithEvidence} submitted evidence (${formatPercent(facts.evidenceRateOfAllSchools)} of sampled schools, ${formatPercent(facts.evidenceRateOfParticipating)} of participating schools, ${facts.evidenceBand} on the all-school rate).`,
    `Attendance was ${formatPercent(facts.attendanceRate)} (${facts.attendanceBand}) on enrollment of ${facts.totalEnrollment.toLocaleString("en-US")} and summed session attendance of ${facts.totalAttendance.toLocaleString("en-US")}.`,
    `The weakest indicator sets the working status to ${facts.overallBand}. The performance file recorded "${facts.sourceRiskStatus}".`,
    `Cumulative utilization is ${formatPercent(facts.overallUtilization)} (${facts.utilizationBand}): ${facts.cumulativeUtilizedUnits.toLocaleString("en-US")} of ${facts.approvedBudgetUnits.toLocaleString("en-US")} approved units across ${facts.finance.length} budget lines.`,
    `Milestones: ${facts.milestoneSummary}.`,
    evidenceLine,
    `Report status: ${facts.reportStatus}. Due ${facts.reportDueDate}.`,
  ].join(" ");
}

export type NarrativeMode = "template" | "llm" | "template_fallback";

export type NarrativeResult = {
  mode: NarrativeMode;
  narrative: string;
  sources: SourceField[];
  note: string;
};

const SYSTEM_PROMPT = [
  "You write the donor-report section itself, not a note about how you wrote it.",
  "Use only the JSON facts in the user message.",
  "Do not add districts, schools, milestones, photos, utilization figures, or achievements that are not in the JSON.",
  "If a value is missing, omit it.",
  "Write exactly two paragraphs of plain sentences.",
  "Do not use a title, markdown, headings, bullets, or asterisks.",
  "Paragraph one states the computed figures. Paragraph two says what needs follow-up, using only those figures.",
  "Call the material synthetic only if the JSON usage notes say so. Do not invent quotations.",
].join(" ");

/** Claude sometimes adds a title or markdown. The report preview is plain prose. */
export function toPlainProse(text: string): string {
  return text
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/^\s*[-*]\s+/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function generateNarrative(facts: GrantFacts, useAi: boolean): Promise<NarrativeResult> {
  const sources = sourceFields(facts);
  const template = renderTemplate(facts);
  if (!useAi) {
    return {
      mode: "template",
      narrative: template,
      sources,
      note: "AI is off. This section is a template filled from the fact panel.",
    };
  }
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return {
      mode: "template_fallback",
      narrative: template,
      sources,
      note: "Claude was requested, but ANTHROPIC_API_KEY is not set. The template is shown instead.",
    };
  }
  const payload = {
    grantName: facts.grantName,
    donor: facts.donor,
    reportingMonth: facts.reportingMonth,
    coveredDistricts: facts.coveredDistricts,
    reportStatus: facts.reportStatus,
    reportDueDate: facts.reportDueDate,
    sampledSchoolRecords: facts.sampledSchoolRecords,
    schoolsCompletedPbl: facts.schoolsCompletedPbl,
    schoolsWithEvidence: facts.schoolsWithEvidence,
    completionRate: formatPercent(facts.completionRate),
    evidenceRateOfAllSchools: formatPercent(facts.evidenceRateOfAllSchools),
    evidenceRateOfParticipating: formatPercent(facts.evidenceRateOfParticipating),
    attendanceRate: formatPercent(facts.attendanceRate),
    overallBand: facts.overallBand,
    sourceRiskStatus: facts.sourceRiskStatus,
    utilization: formatPercent(facts.overallUtilization),
    utilizationBand: facts.utilizationBand,
    milestones: facts.milestoneSummary,
    evidence: facts.evidence.map((item) => ({
      id: item.recordId,
      title: item.title,
      type: item.recordType,
      usageNote: item.usageNote,
    })),
    financeNotes: facts.finance.map((line) => ({
      line: line.budgetLine,
      cumulativeRate: formatPercent(line.cumulativeUtilizationRate),
      note: line.financeNote,
    })),
  };
  const model = process.env.ANTHROPIC_MODEL || "claude-haiku-4-5-20251001";
  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: 700,
        temperature: 0.2,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: JSON.stringify(payload) }],
      }),
    });
    if (!response.ok) {
      const detail = await response.text();
      let reason = detail.replace(/\s+/g, " ").slice(0, 180);
      try {
        const parsed = JSON.parse(detail) as { error?: { message?: string } };
        if (parsed.error?.message) reason = parsed.error.message;
      } catch {
        // Keep the raw response snippet when it is not JSON.
      }
      return {
        mode: "template_fallback",
        narrative: template,
        sources,
        note: `Claude call failed (${response.status}: ${reason}). The template is shown instead.`,
      };
    }
    const body = (await response.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    const text = toPlainProse(
      body.content
        ?.filter((block) => block.type === "text" && block.text)
        .map((block) => block.text?.trim())
        .filter((block): block is string => Boolean(block))
        .join("\n\n") ?? "",
    );
    if (!text) {
      return {
        mode: "template_fallback",
        narrative: template,
        sources,
        note: "Claude returned an empty section. The template is shown instead.",
      };
    }
    return {
      mode: "llm",
      narrative: text,
      sources,
      note: `Report written by Claude (${model}) from the figures below.`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    return {
      mode: "template_fallback",
      narrative: template,
      sources,
      note: `AI call failed (${message}). The template is shown instead.`,
    };
  }
}

export function performanceFor(dataset: Dataset, grantId: string, month: string): PerformanceRow | undefined {
  return dataset.performance.find((row) => row.grantId === grantId && row.reportingMonth === month);
}
