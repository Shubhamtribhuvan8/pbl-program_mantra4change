export type Band = "On Track" | "Behind" | "At Risk" | "Critical" | "No data";

export type FilterOptions = {
  months: string[];
  districts: string[];
  blocks: string[];
  grades: number[];
  subjects: string[];
};

export type Dashboard = {
  month: string;
  scope: string;
  totalSchools: number;
  participatingSchools: number;
  participationRate: number | null;
  evidenceSubmissions: number;
  evidenceRate: number | null;
  enrollment: number;
  attendance: number;
  subjectSessions: number;
  attendanceRate: number | null;
  participationBand: Band;
  evidenceBand: Band;
  attendanceBand: Band;
  overallBand: Band;
  movement: {
    previousMonth: string | null;
    participationDelta: number | null;
    attendanceDelta: number | null;
    evidenceDelta: number | null;
  };
};

export type GeographyRow = {
  level: "district" | "block";
  name: string;
  district: string;
  schoolCount: number;
  participatingSchools: number;
  participationRate: number | null;
  evidenceRate: number | null;
  attendanceRate: number | null;
  participationBand: Band;
  evidenceBand: Band;
  attendanceBand: Band;
  overallBand: Band;
  group: "follow_up" | "watch" | "high" | "no_data";
  reason: string;
};

export type GeographyResponse = {
  districts: GeographyRow[];
  blocks: GeographyRow[];
  note: string;
};

export type ReviewSummary = {
  month: string;
  scope: string;
  dashboard: Dashboard;
  achievements: string[];
  changes: string[];
  risks: string[];
  priorityGeographies: GeographyRow[];
  discussionPoints: string[];
  copyText: string;
};

export type GrantListItem = {
  grantId: string;
  grantName: string;
  donor: string;
  coveredDistricts: string;
  months: string[];
};

export type GrantFacts = {
  grantId: string;
  grantName: string;
  donor: string;
  reportingMonth: string;
  coveredDistricts: string;
  reportStatus: string;
  reportDueDate: string;
  sampledSchoolRecords: number;
  schoolsCompletedPbl: number;
  schoolsWithEvidence: number;
  completionRate: number;
  evidenceRateOfAllSchools: number;
  evidenceRateOfParticipating: number | null;
  attendanceRate: number;
  totalEnrollment: number;
  totalAttendance: number;
  completionBand: Band;
  evidenceBand: Band;
  attendanceBand: Band;
  overallBand: Band;
  sourceRiskStatus: string;
  milestoneSummary: string;
  overallUtilization: number | null;
  utilizationBand: Band;
  approvedBudgetUnits: number;
  cumulativeUtilizedUnits: number;
  finance: Array<{
    budgetLine: string;
    approvedBudgetUnits: number;
    monthlyUtilizedUnits: number;
    cumulativeUtilizedUnits: number;
    cumulativeUtilizationRate: number;
    financeNote: string;
  }>;
  evidence: Array<{
    recordId: string;
    recordType: string;
    title: string;
    summaryOrCaption: string;
    fileName: string;
    url: string | null;
    usageNote: string;
    reportingMonth: string;
  }>;
  sourceDraftText: string;
};

export type Narrative = {
  mode: "template" | "llm" | "template_fallback";
  narrative: string;
  sources: Array<{ field: string; value: string }>;
  note: string;
};
