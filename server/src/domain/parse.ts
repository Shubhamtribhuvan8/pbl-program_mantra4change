import { parse } from "csv-parse/sync";
import fs from "node:fs";
import path from "node:path";
import type {
  Dataset,
  EvidenceRow,
  FinanceRow,
  Grade,
  GrantRecord,
  PerformanceRow,
  SchoolResponse,
  SessionFact,
  Subject,
} from "./types.js";

const GRADES: Grade[] = [6, 7, 8];
const SUBJECTS: Subject[] = ["Science", "Math"];

function num(value: string | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function parseGrades(raw: string): Grade[] {
  if (!raw || raw === "Not conducted") return [];
  return GRADES.filter((grade) => raw.includes(String(grade)));
}

export function parseSubjects(raw: string): Subject[] {
  if (!raw || raw === "Not applicable") return [];
  return SUBJECTS.filter((subject) => raw.includes(subject));
}

export function parseSchoolCsv(csvText: string): SchoolResponse[] {
  const table = parse(csvText, {
    columns: false,
    skip_empty_lines: true,
    relax_quotes: true,
  }) as string[][];
  return table.slice(1).map((cell) => {
    const classesRaw = cell[8] ?? "";
    const subjectsRaw = cell[9] ?? "";
    return {
      reportingMonth: cell[0] ?? "",
      submittedAt: cell[1] ?? "",
      schoolName: cell[2] ?? "",
      schoolCode: cell[3] ?? "",
      district: cell[4] ?? "",
      block: cell[5] ?? "",
      pblConducted: cell[6] === "Yes",
      evidenceSubmitted: cell[7] === "Yes",
      classesRaw,
      subjectsRaw,
      gradesConducted: parseGrades(classesRaw),
      subjectsTaught: parseSubjects(subjectsRaw),
      enrollment: { 6: num(cell[10]), 7: num(cell[13]), 8: num(cell[16]) },
      attendance: {
        6: { Science: num(cell[11]), Math: num(cell[12]) },
        7: { Science: num(cell[14]), Math: num(cell[15]) },
        8: { Science: num(cell[17]), Math: num(cell[18]) },
      },
      totalEnrollment: num(cell[19]),
      totalAttendance: num(cell[20]),
      attendanceRate: num(cell[21]),
      sourceRiskStatus: cell[22] ?? "",
    };
  });
}

export function toSessionFacts(row: SchoolResponse): SessionFact[] {
  return GRADES.flatMap((grade) =>
    SUBJECTS.map((subject) => ({
      schoolCode: row.schoolCode,
      reportingMonth: row.reportingMonth,
      district: row.district,
      block: row.block,
      grade,
      subject,
      enrollment: row.enrollment[grade],
      attendance: row.attendance[grade][subject],
      pblConducted: row.pblConducted,
      evidenceSubmitted: row.evidenceSubmitted,
      gradeConducted: row.gradesConducted.includes(grade),
      subjectTaught: row.subjectsTaught.includes(subject),
    })),
  );
}

function readCsv(filePath: string): string {
  return fs.readFileSync(filePath, "utf8");
}

export function loadDatasetFromCsv(dataDir: string): Dataset {
  const schoolFiles = [
    "PBL_School_Response_Data_July_2025.csv",
    "PBL_School_Response_Data_August_2025.csv",
    "PBL_School_Response_Data_September_2025.csv",
  ];
  const responses = schoolFiles.flatMap((fileName) =>
    parseSchoolCsv(readCsv(path.join(dataDir, "pbl", fileName))),
  );

  const grantRows = parse(readCsv(path.join(dataDir, "grants", "01_Grant_Profile_and_Finance.csv")), {
    columns: true,
    skip_empty_lines: true,
  }) as Record<string, string>[];
  const performanceRows = parse(
    readCsv(path.join(dataDir, "grants", "02_Grant_Performance_and_Report_Material.csv")),
    { columns: true, skip_empty_lines: true },
  ) as Record<string, string>[];
  const evidenceRows = parse(readCsv(path.join(dataDir, "grants", "03_Evidence_and_Media_Index.csv")), {
    columns: true,
    skip_empty_lines: true,
  }) as Record<string, string>[];

  const grants = new Map<string, GrantRecord>();
  const finance: FinanceRow[] = grantRows.map((row) => {
    grants.set(row.grant_id, {
      grantId: row.grant_id,
      donor: row.donor,
      grantName: row.grant_name,
      periodStart: row.period_start,
      periodEnd: row.period_end,
      coveredDistricts: row.covered_districts,
    });
    return {
      grantId: row.grant_id,
      reportingMonth: row.reporting_month,
      budgetLine: row.budget_line,
      approvedBudgetUnits: num(row.approved_budget_units),
      monthlyUtilizedUnits: num(row.monthly_utilized_units),
      cumulativeUtilizedUnits: num(row.cumulative_utilized_units),
      cumulativeUtilizationRate: num(row.cumulative_utilization_rate),
      financeNote: row.finance_note,
    };
  });

  const performance: PerformanceRow[] = performanceRows.map((row) => ({
    grantId: row.grant_id,
    donor: row.donor,
    grantName: row.grant_name,
    reportingMonth: row.reporting_month,
    periodEndDate: row.period_end_date,
    reportDueDate: row.report_due_date,
    reportStatus: row.report_status,
    coveredDistricts: row.covered_districts,
    sampledSchoolRecords: num(row.sampled_school_records),
    schoolsCompletedPbl: num(row.schools_completed_pbl),
    pblCompletionRate: num(row.pbl_completion_rate),
    schoolsWithEvidence: num(row.schools_with_evidence),
    evidenceSubmissionRate: num(row.evidence_submission_rate),
    totalEnrollment: num(row.total_enrollment),
    totalAttendance: num(row.total_attendance),
    attendanceRate: num(row.attendance_rate),
    riskStatus: row.risk_status,
    milestoneSummary: row.milestone_summary,
    draftReportText: row.draft_report_text,
  }));

  const evidence: EvidenceRow[] = evidenceRows.map((row) => ({
    recordId: row.record_id,
    recordType: row.record_type,
    grantId: row.grant_id,
    donor: row.donor,
    reportingMonth: row.reporting_month,
    district: row.district,
    title: row.title,
    summaryOrCaption: row.summary_or_caption,
    fileName: row.file_name,
    relativePath: row.relative_path,
    storagePath: null,
    usageNote: row.usage_note,
  }));

  return {
    responses,
    grants: [...grants.values()],
    finance,
    performance,
    evidence,
    source: "csv",
  };
}

export function sessionFactsForDataset(responses: SchoolResponse[]): SessionFact[] {
  return responses.flatMap(toSessionFacts);
}
