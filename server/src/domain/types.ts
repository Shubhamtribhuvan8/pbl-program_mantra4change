export type Grade = 6 | 7 | 8;
export type Subject = "Math" | "Science";

export type SchoolResponse = {
  reportingMonth: string;
  submittedAt: string;
  schoolName: string;
  schoolCode: string;
  district: string;
  block: string;
  pblConducted: boolean;
  evidenceSubmitted: boolean;
  classesRaw: string;
  subjectsRaw: string;
  gradesConducted: Grade[];
  subjectsTaught: Subject[];
  enrollment: Record<Grade, number>;
  attendance: Record<Grade, Record<Subject, number>>;
  totalEnrollment: number;
  totalAttendance: number;
  attendanceRate: number;
  sourceRiskStatus: string;
};

export type SessionFact = {
  schoolCode: string;
  reportingMonth: string;
  district: string;
  block: string;
  grade: Grade;
  subject: Subject;
  enrollment: number;
  attendance: number;
  pblConducted: boolean;
  evidenceSubmitted: boolean;
  gradeConducted: boolean;
  subjectTaught: boolean;
};

export type ReviewFilters = {
  month: string;
  district?: string;
  block?: string;
  grade?: Grade;
  subject?: Subject;
};

export type GrantRecord = {
  grantId: string;
  donor: string;
  grantName: string;
  periodStart: string;
  periodEnd: string;
  coveredDistricts: string;
};

export type FinanceRow = {
  grantId: string;
  reportingMonth: string;
  budgetLine: string;
  approvedBudgetUnits: number;
  monthlyUtilizedUnits: number;
  cumulativeUtilizedUnits: number;
  cumulativeUtilizationRate: number;
  financeNote: string;
};

export type PerformanceRow = {
  grantId: string;
  donor: string;
  grantName: string;
  reportingMonth: string;
  periodEndDate: string;
  reportDueDate: string;
  reportStatus: string;
  coveredDistricts: string;
  sampledSchoolRecords: number;
  schoolsCompletedPbl: number;
  pblCompletionRate: number;
  schoolsWithEvidence: number;
  evidenceSubmissionRate: number;
  totalEnrollment: number;
  totalAttendance: number;
  attendanceRate: number;
  riskStatus: string;
  milestoneSummary: string;
  draftReportText: string;
};

export type EvidenceRow = {
  recordId: string;
  recordType: string;
  grantId: string;
  donor: string;
  reportingMonth: string;
  district: string;
  title: string;
  summaryOrCaption: string;
  fileName: string;
  relativePath: string;
  storagePath: string | null;
  usageNote: string;
};

export type Dataset = {
  responses: SchoolResponse[];
  grants: GrantRecord[];
  finance: FinanceRow[];
  performance: PerformanceRow[];
  evidence: EvidenceRow[];
  source: "csv" | "supabase";
};
