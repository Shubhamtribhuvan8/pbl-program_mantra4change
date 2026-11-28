import { createClient } from "@supabase/supabase-js";
import { parseGrades, parseSubjects } from "./domain/parse.js";
import type {
  Dataset,
  EvidenceRow,
  FinanceRow,
  Grade,
  GrantRecord,
  PerformanceRow,
  SchoolResponse,
  Subject,
} from "./domain/types.js";

type Row = Record<string, unknown>;

type PageQuery = {
  from: (table: string) => {
    select: (columns: string) => {
      range: (
        from: number,
        to: number,
      ) => PromiseLike<{ data: Row[] | null; error: { message: string } | null }>;
    };
  };
};

async function fetchAll(supabase: PageQuery, table: string): Promise<Row[]> {
  const pageSize = 1000;
  const rows: Row[] = [];
  let from = 0;
  for (;;) {
    const { data, error } = await supabase.from(table).select("*").range(from, from + pageSize - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    const batch = (data ?? []) as Row[];
    rows.push(...batch);
    if (batch.length < pageSize) break;
    from += pageSize;
  }
  return rows;
}

function num(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function str(value: unknown): string {
  return value == null ? "" : String(value);
}

export async function loadDatasetFromSupabase(url: string, serviceRoleKey: string): Promise<Dataset> {
  const supabase = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const [responses, grants, finance, performance, evidence] = await Promise.all([
    fetchAll(supabase, "school_responses"),
    fetchAll(supabase, "grants"),
    fetchAll(supabase, "grant_finance"),
    fetchAll(supabase, "grant_performance"),
    fetchAll(supabase, "evidence_assets"),
  ]);

  const schoolResponses: SchoolResponse[] = responses.map((row) => {
    const classesRaw = str(row.classes_raw);
    const subjectsRaw = str(row.subjects_raw);
    return {
      reportingMonth: str(row.reporting_month),
      submittedAt: str(row.submitted_at),
      schoolName: str(row.school_name),
      schoolCode: str(row.school_code),
      district: str(row.district),
      block: str(row.block),
      pblConducted: Boolean(row.pbl_conducted),
      evidenceSubmitted: Boolean(row.evidence_submitted),
      classesRaw,
      subjectsRaw,
      gradesConducted: parseGrades(classesRaw),
      subjectsTaught: parseSubjects(subjectsRaw),
      enrollment: {
        6: num(row.enrollment_c6),
        7: num(row.enrollment_c7),
        8: num(row.enrollment_c8),
      },
      attendance: {
        6: { Science: num(row.att_c6_science), Math: num(row.att_c6_math) },
        7: { Science: num(row.att_c7_science), Math: num(row.att_c7_math) },
        8: { Science: num(row.att_c8_science), Math: num(row.att_c8_math) },
      },
      totalEnrollment: num(row.total_enrollment),
      totalAttendance: num(row.total_attendance),
      attendanceRate: num(row.attendance_rate),
      sourceRiskStatus: str(row.source_risk_status),
    };
  });

  return {
    source: "supabase",
    responses: schoolResponses,
    grants: grants.map(
      (row): GrantRecord => ({
        grantId: str(row.grant_id),
        donor: str(row.donor),
        grantName: str(row.grant_name),
        periodStart: str(row.period_start),
        periodEnd: str(row.period_end),
        coveredDistricts: str(row.covered_districts),
      }),
    ),
    finance: finance.map(
      (row): FinanceRow => ({
        grantId: str(row.grant_id),
        reportingMonth: str(row.reporting_month),
        budgetLine: str(row.budget_line),
        approvedBudgetUnits: num(row.approved_budget_units),
        monthlyUtilizedUnits: num(row.monthly_utilized_units),
        cumulativeUtilizedUnits: num(row.cumulative_utilized_units),
        cumulativeUtilizationRate: num(row.cumulative_utilization_rate),
        financeNote: str(row.finance_note),
      }),
    ),
    performance: performance.map((row): PerformanceRow => {
      const grant = grants.find((item) => str(item.grant_id) === str(row.grant_id));
      return {
        grantId: str(row.grant_id),
        donor: str(grant?.donor),
        grantName: str(grant?.grant_name),
        reportingMonth: str(row.reporting_month),
        periodEndDate: str(row.period_end_date),
        reportDueDate: str(row.report_due_date),
        reportStatus: str(row.report_status),
        coveredDistricts: str(row.covered_districts),
        sampledSchoolRecords: num(row.sampled_school_records),
        schoolsCompletedPbl: num(row.schools_completed_pbl),
        pblCompletionRate: num(row.pbl_completion_rate),
        schoolsWithEvidence: num(row.schools_with_evidence),
        evidenceSubmissionRate: num(row.evidence_submission_rate),
        totalEnrollment: num(row.total_enrollment),
        totalAttendance: num(row.total_attendance),
        attendanceRate: num(row.attendance_rate),
        riskStatus: str(row.risk_status),
        milestoneSummary: str(row.milestone_summary),
        draftReportText: str(row.draft_report_text),
      };
    }),
    evidence: evidence.map(
      (row): EvidenceRow => ({
        recordId: str(row.record_id),
        recordType: str(row.record_type),
        grantId: str(row.grant_id),
        donor: str(row.donor),
        reportingMonth: str(row.reporting_month),
        district: str(row.district),
        title: str(row.title),
        summaryOrCaption: str(row.summary_or_caption),
        fileName: str(row.file_name),
        relativePath: str(row.relative_path),
        storagePath: row.storage_path ? str(row.storage_path) : null,
        usageNote: str(row.usage_note),
      }),
    ),
  };
}

export type { Grade, Subject };
