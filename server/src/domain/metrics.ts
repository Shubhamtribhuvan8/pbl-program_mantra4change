import { describeScope, previousMonth } from "./months.js";
import { classifyRate, percentagePointDelta, worstBand, type BandOrEmpty } from "./risk.js";
import type { Grade, ReviewFilters, SchoolResponse, Subject } from "./types.js";

const ALL_GRADES: Grade[] = [6, 7, 8];
const ALL_SUBJECTS: Subject[] = ["Science", "Math"];

export type IndicatorMetrics = {
  totalSchools: number;
  participatingSchools: number;
  participationRate: number | null;
  evidenceSubmissions: number;
  evidenceRate: number | null;
  enrollment: number;
  attendance: number;
  subjectSessions: number;
  attendanceRate: number | null;
  participationBand: BandOrEmpty;
  evidenceBand: BandOrEmpty;
  attendanceBand: BandOrEmpty;
  overallBand: BandOrEmpty;
};

export type Dashboard = IndicatorMetrics & {
  month: string;
  scope: string;
  movement: {
    previousMonth: string | null;
    participationDelta: number | null;
    attendanceDelta: number | null;
    evidenceDelta: number | null;
  };
};

export type GeographyGroup = "follow_up" | "watch" | "high" | "no_data";

export type GeographyRow = {
  level: "district" | "block";
  name: string;
  district: string;
  schoolCount: number;
  participatingSchools: number;
  participationRate: number | null;
  evidenceRate: number | null;
  attendanceRate: number | null;
  participationBand: BandOrEmpty;
  evidenceBand: BandOrEmpty;
  attendanceBand: BandOrEmpty;
  overallBand: BandOrEmpty;
  group: GeographyGroup;
  reason: string;
};

export function gradesInScope(filters: ReviewFilters): Grade[] {
  return filters.grade ? [filters.grade] : ALL_GRADES;
}

export function subjectsInScope(filters: ReviewFilters): Subject[] {
  return filters.subject ? [filters.subject] : ALL_SUBJECTS;
}

export function matchesGeography(row: SchoolResponse, filters: ReviewFilters): boolean {
  if (row.reportingMonth !== filters.month) return false;
  if (filters.district && row.district !== filters.district) return false;
  if (filters.block && row.block !== filters.block) return false;
  return true;
}

/** A school participates in the filtered slice when it conducted PBL for that grade and subject. */
export function participates(row: SchoolResponse, filters: ReviewFilters): boolean {
  if (!row.pblConducted) return false;
  if (filters.grade && !row.gradesConducted.includes(filters.grade)) return false;
  if (filters.subject && !row.subjectsTaught.includes(filters.subject)) return false;
  return true;
}

export function submittedEvidence(row: SchoolResponse, filters: ReviewFilters): boolean {
  return participates(row, filters) && row.evidenceSubmitted;
}

/**
 * Attendance rate = summed session attendance / (enrollment × subject sessions).
 * Enrollment is counted once per class, even when both subjects are included.
 */
export function computeMetrics(rows: SchoolResponse[], filters: ReviewFilters): IndicatorMetrics {
  const scoped = rows.filter((row) => matchesGeography(row, filters));
  const grades = gradesInScope(filters);
  const subjects = subjectsInScope(filters);
  let enrollment = 0;
  let attendance = 0;
  for (const row of scoped) {
    for (const grade of grades) {
      enrollment += row.enrollment[grade];
      for (const subject of subjects) {
        attendance += row.attendance[grade][subject];
      }
    }
  }
  const totalSchools = scoped.length;
  const participatingSchools = scoped.filter((row) => participates(row, filters)).length;
  const evidenceSubmissions = scoped.filter((row) => submittedEvidence(row, filters)).length;
  const participationRate = totalSchools === 0 ? null : participatingSchools / totalSchools;
  const evidenceRate = participatingSchools === 0 ? null : evidenceSubmissions / participatingSchools;
  const denominator = enrollment * subjects.length;
  const attendanceRate = denominator === 0 ? null : attendance / denominator;
  const participationBand = classifyRate(participationRate);
  const evidenceBand = classifyRate(evidenceRate);
  const attendanceBand = classifyRate(attendanceRate);
  return {
    totalSchools,
    participatingSchools,
    participationRate,
    evidenceSubmissions,
    evidenceRate,
    enrollment,
    attendance,
    subjectSessions: subjects.length,
    attendanceRate,
    participationBand,
    evidenceBand,
    attendanceBand,
    overallBand: worstBand([participationBand, evidenceBand, attendanceBand]),
  };
}

export function buildDashboard(rows: SchoolResponse[], filters: ReviewFilters): Dashboard {
  const current = computeMetrics(rows, filters);
  const prior = previousMonth(filters.month);
  const previous = prior ? computeMetrics(rows, { ...filters, month: prior }) : null;
  return {
    ...current,
    month: filters.month,
    scope: describeScope(filters),
    movement: {
      previousMonth: prior,
      participationDelta: percentagePointDelta(
        current.participationRate,
        previous?.participationRate ?? null,
      ),
      attendanceDelta: percentagePointDelta(current.attendanceRate, previous?.attendanceRate ?? null),
      evidenceDelta: percentagePointDelta(current.evidenceRate, previous?.evidenceRate ?? null),
    },
  };
}

export function explainGeography(name: string, metrics: IndicatorMetrics): string {
  if (metrics.overallBand === "No data") {
    return `${name} has no rate to classify for this filter.`;
  }
  const drivers = [
    ["participation", metrics.participationRate, metrics.participationBand],
    ["evidence submission", metrics.evidenceRate, metrics.evidenceBand],
    ["attendance", metrics.attendanceRate, metrics.attendanceBand],
  ].filter((entry) => entry[2] === metrics.overallBand);
  const detail = drivers
    .map(([label, rate]) => `${label} is ${((rate as number) * 100).toFixed(1)}%`)
    .join(" and ");
  return `${name} is ${metrics.overallBand} because ${detail}.`;
}

function groupFor(metrics: IndicatorMetrics): GeographyGroup {
  if (metrics.overallBand === "No data") return "no_data";
  if (metrics.overallBand === "Critical" || metrics.overallBand === "At Risk") return "follow_up";
  const bands = [metrics.participationBand, metrics.evidenceBand, metrics.attendanceBand];
  if (bands.every((band) => band === "On Track")) return "high";
  return "watch";
}

const GROUP_ORDER: Record<GeographyGroup, number> = {
  follow_up: 0,
  watch: 1,
  high: 2,
  no_data: 3,
};

const BAND_ORDER: Record<BandOrEmpty, number> = {
  Critical: 0,
  "At Risk": 1,
  Behind: 2,
  "On Track": 3,
  "No data": 4,
};

function minRate(row: GeographyRow): number {
  const rates = [row.participationRate, row.evidenceRate, row.attendanceRate].filter(
    (rate): rate is number => rate != null,
  );
  return rates.length === 0 ? 1 : Math.min(...rates);
}

export function compareGeographies(a: GeographyRow, b: GeographyRow): number {
  return (
    GROUP_ORDER[a.group] - GROUP_ORDER[b.group] ||
    BAND_ORDER[a.overallBand] - BAND_ORDER[b.overallBand] ||
    minRate(a) - minRate(b) ||
    b.schoolCount - a.schoolCount ||
    a.name.localeCompare(b.name)
  );
}

export function rankGeographies(
  rows: SchoolResponse[],
  filters: ReviewFilters,
  level: "district" | "block",
): GeographyRow[] {
  const monthRows = rows.filter((row) => row.reportingMonth === filters.month);
  const pool =
    level === "block" && filters.district
      ? monthRows.filter((row) => row.district === filters.district)
      : monthRows;
  const names = new Map<string, SchoolResponse[]>();
  for (const row of pool) {
    const key = level === "district" ? row.district : `${row.district}||${row.block}`;
    const list = names.get(key) ?? [];
    list.push(row);
    names.set(key, list);
  }
  const ranked: GeographyRow[] = [];
  for (const [key, groupRows] of names) {
    const sample = groupRows[0];
    const sliceFilters: ReviewFilters = {
      month: filters.month,
      district: sample.district,
      block: level === "block" ? sample.block : undefined,
      grade: filters.grade,
      subject: filters.subject,
    };
    const metrics = computeMetrics(groupRows.map((row) => ({ ...row })), {
      ...sliceFilters,
      district: undefined,
      block: undefined,
    });
    // groupRows are already one geography, so geography filters would be redundant
    // and are cleared above. Grade and subject still apply.
    const name = level === "district" ? sample.district : sample.block;
    ranked.push({
      level,
      name,
      district: sample.district,
      schoolCount: metrics.totalSchools,
      participatingSchools: metrics.participatingSchools,
      participationRate: metrics.participationRate,
      evidenceRate: metrics.evidenceRate,
      attendanceRate: metrics.attendanceRate,
      participationBand: metrics.participationBand,
      evidenceBand: metrics.evidenceBand,
      attendanceBand: metrics.attendanceBand,
      overallBand: metrics.overallBand,
      group: groupFor(metrics),
      reason: explainGeography(name, metrics),
    });
  }
  ranked.sort(compareGeographies);
  return ranked;
}
