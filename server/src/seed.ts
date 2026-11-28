import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadDatasetFromCsv, sessionFactsForDataset } from "./domain/parse.js";
import { supabaseCredentials } from "./supabaseEnv.js";
import type { SchoolResponse } from "./domain/types.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(root, "data");
const credentials = supabaseCredentials();

if (!credentials) {
  console.error("Set SUPABASE_URL and SUPABASE_SECRET_KEY in server/.env before seeding.");
  process.exit(1);
}

const { url: supabaseUrl, key: serviceRoleKey } = credentials;

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function clear(table: string, column: string) {
  const { error } = await supabase.from(table).delete().not(column, "is", null);
  if (error) throw new Error(`clear ${table}: ${error.message}`);
}

async function insertBatches(table: string, rows: readonly object[], size = 500) {
  for (let index = 0; index < rows.length; index += size) {
    const chunk = rows.slice(index, index + size);
    const { error } = await supabase.from(table).insert(chunk as Record<string, unknown>[]);
    if (error) throw new Error(`${table} at row ${index}: ${error.message}`);
  }
}

function asInt(value: number): number {
  return Math.round(value);
}

function schoolRow(row: SchoolResponse) {
  return {
    reporting_month: row.reportingMonth,
    submitted_at: row.submittedAt.replace(" ", "T") + "Z",
    school_name: row.schoolName,
    school_code: row.schoolCode,
    district: row.district,
    block: row.block,
    pbl_conducted: row.pblConducted,
    evidence_submitted: row.evidenceSubmitted,
    classes_raw: row.classesRaw,
    subjects_raw: row.subjectsRaw,
    enrollment_c6: asInt(row.enrollment[6]),
    enrollment_c7: asInt(row.enrollment[7]),
    enrollment_c8: asInt(row.enrollment[8]),
    att_c6_science: asInt(row.attendance[6].Science),
    att_c6_math: asInt(row.attendance[6].Math),
    att_c7_science: asInt(row.attendance[7].Science),
    att_c7_math: asInt(row.attendance[7].Math),
    att_c8_science: asInt(row.attendance[8].Science),
    att_c8_math: asInt(row.attendance[8].Math),
    total_enrollment: asInt(row.totalEnrollment),
    total_attendance: asInt(row.totalAttendance),
    attendance_rate: row.attendanceRate,
    source_risk_status: row.sourceRiskStatus,
  };
}

const dataset = loadDatasetFromCsv(dataDir);
const sessions = sessionFactsForDataset(dataset.responses);

await clear("evidence_assets", "record_id");
await clear("grant_finance", "grant_id");
await clear("grant_performance", "grant_id");
await clear("session_facts", "school_code");
await clear("school_responses", "school_code");
await clear("grants", "grant_id");

await insertBatches(
  "grants",
  dataset.grants.map((grant) => ({
    grant_id: grant.grantId,
    donor: grant.donor,
    grant_name: grant.grantName,
    period_start: grant.periodStart,
    period_end: grant.periodEnd,
    covered_districts: grant.coveredDistricts,
  })),
);
await insertBatches("school_responses", dataset.responses.map(schoolRow));
await insertBatches(
  "session_facts",
  sessions.map((fact) => ({
    school_code: fact.schoolCode,
    reporting_month: fact.reportingMonth,
    district: fact.district,
    block: fact.block,
    grade: fact.grade,
    subject: fact.subject,
    enrollment: asInt(fact.enrollment),
    attendance: asInt(fact.attendance),
    pbl_conducted: fact.pblConducted,
    evidence_submitted: fact.evidenceSubmitted,
    grade_conducted: fact.gradeConducted,
    subject_taught: fact.subjectTaught,
  })),
);
await insertBatches(
  "grant_finance",
  dataset.finance.map((row) => ({
    grant_id: row.grantId,
    reporting_month: row.reportingMonth,
    budget_line: row.budgetLine,
    approved_budget_units: row.approvedBudgetUnits,
    monthly_utilized_units: row.monthlyUtilizedUnits,
    cumulative_utilized_units: row.cumulativeUtilizedUnits,
    cumulative_utilization_rate: row.cumulativeUtilizationRate,
    finance_note: row.financeNote,
  })),
);
await insertBatches(
  "grant_performance",
  dataset.performance.map((row) => ({
    grant_id: row.grantId,
    reporting_month: row.reportingMonth,
    period_end_date: row.periodEndDate,
    report_due_date: row.reportDueDate,
    report_status: row.reportStatus,
    covered_districts: row.coveredDistricts,
    sampled_school_records: row.sampledSchoolRecords,
    schools_completed_pbl: row.schoolsCompletedPbl,
    pbl_completion_rate: row.pblCompletionRate,
    schools_with_evidence: row.schoolsWithEvidence,
    evidence_submission_rate: row.evidenceSubmissionRate,
    total_enrollment: row.totalEnrollment,
    total_attendance: row.totalAttendance,
    attendance_rate: row.attendanceRate,
    risk_status: row.riskStatus,
    milestone_summary: row.milestoneSummary,
    draft_report_text: row.draftReportText,
  })),
);

const bucket = await supabase.storage.createBucket("evidence", { public: true });
if (bucket.error && !/already exists/i.test(bucket.error.message)) {
  throw new Error(`storage bucket: ${bucket.error.message}`);
}

const evidenceRows = [];
for (const item of dataset.evidence) {
  const filePath = path.join(dataDir, "images", item.fileName);
  let storagePath: string | null = null;
  if (fs.existsSync(filePath)) {
    const bytes = fs.readFileSync(filePath);
    const uploaded = await supabase.storage.from("evidence").upload(item.fileName, bytes, {
      upsert: true,
      contentType: "image/png",
    });
    if (uploaded.error) throw new Error(`upload ${item.fileName}: ${uploaded.error.message}`);
    const publicUrl = supabase.storage.from("evidence").getPublicUrl(item.fileName);
    storagePath = publicUrl.data.publicUrl;
  } else {
    console.warn(`Missing image for ${item.recordId}: ${item.fileName}`);
  }
  evidenceRows.push({
    record_id: item.recordId,
    record_type: item.recordType,
    grant_id: item.grantId,
    donor: item.donor,
    reporting_month: item.reportingMonth,
    district: item.district,
    title: item.title,
    summary_or_caption: item.summaryOrCaption,
    file_name: item.fileName,
    relative_path: item.relativePath,
    storage_path: storagePath,
    usage_note: item.usageNote,
  });
}
await insertBatches("evidence_assets", evidenceRows);

console.log(
  `Seeded ${dataset.responses.length} school responses, ${sessions.length} session facts, ${dataset.grants.length} grants, ${evidenceRows.length} evidence records.`,
);
