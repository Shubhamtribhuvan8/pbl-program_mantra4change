import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { buildDashboard, computeMetrics } from "./metrics.js";
import { loadDatasetFromCsv, toSessionFacts } from "./parse.js";
import type { SchoolResponse } from "./types.js";

const dataDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../data");

function school(overrides: Partial<SchoolResponse> = {}): SchoolResponse {
  return {
    reportingMonth: "2025-07",
    submittedAt: "2025-07-08 09:17:00",
    schoolName: "School AAKD",
    schoolCode: "SYN-264-AAKD",
    district: "District A",
    block: "District A - Block 001",
    pblConducted: true,
    evidenceSubmitted: true,
    classesRaw: "Classes 6, 7 and 8",
    subjectsRaw: "Math and Science",
    gradesConducted: [6, 7, 8],
    subjectsTaught: ["Science", "Math"],
    enrollment: { 6: 27, 7: 35, 8: 32 },
    attendance: {
      6: { Science: 17, Math: 18 },
      7: { Science: 24, Math: 22 },
      8: { Science: 26, Math: 26 },
    },
    totalEnrollment: 94,
    totalAttendance: 133,
    attendanceRate: 0.7074,
    sourceRiskStatus: "Behind",
    ...overrides,
  };
}

test("School AAKD attendance uses enrollment times two subject sessions", () => {
  const metrics = computeMetrics([school()], { month: "2025-07" });
  assert.equal(metrics.enrollment, 94);
  assert.equal(metrics.attendance, 133);
  assert.ok(metrics.attendanceRate != null);
  assert.ok(Math.abs(metrics.attendanceRate - 133 / (94 * 2)) < 1e-12);
  assert.ok(Math.abs(metrics.attendanceRate - 0.7074) < 0.00005);
  assert.equal(metrics.attendanceBand, "Behind");
});

test("a single subject does not double-count enrollment", () => {
  const metrics = computeMetrics([school()], { month: "2025-07", grade: 6, subject: "Science" });
  assert.equal(metrics.enrollment, 27);
  assert.equal(metrics.attendance, 17);
  assert.equal(metrics.subjectSessions, 1);
  assert.ok(Math.abs((metrics.attendanceRate ?? 0) - 17 / 27) < 1e-12);
});

test("evidence rate uses participating schools as the denominator", () => {
  const rows = [
    school({ schoolCode: "A", evidenceSubmitted: true }),
    school({ schoolCode: "B", evidenceSubmitted: false }),
    school({
      schoolCode: "C",
      pblConducted: false,
      evidenceSubmitted: true,
      gradesConducted: [],
      subjectsTaught: [],
    }),
  ];
  const metrics = computeMetrics(rows, { month: "2025-07" });
  assert.equal(metrics.totalSchools, 3);
  assert.equal(metrics.participatingSchools, 2);
  assert.equal(metrics.evidenceSubmissions, 1);
  assert.equal(metrics.evidenceRate, 0.5);
});

test("grade filter drops a school that did not conduct that grade", () => {
  const rows = [
    school({ schoolCode: "A", gradesConducted: [6], classesRaw: "Class 6" }),
    school({ schoolCode: "B" }),
  ];
  const metrics = computeMetrics(rows, { month: "2025-07", grade: 8 });
  assert.equal(metrics.totalSchools, 2);
  assert.equal(metrics.participatingSchools, 1);
});

test("July has no month-over-month baseline", () => {
  const dashboard = buildDashboard(
    [school(), school({ reportingMonth: "2025-08", schoolCode: "SYN-264-AAKD" })],
    { month: "2025-07" },
  );
  assert.equal(dashboard.movement.previousMonth, null);
  assert.equal(dashboard.movement.participationDelta, null);
  assert.equal(dashboard.movement.attendanceDelta, null);
});

test("August movement is measured against July for the same slice", () => {
  const july = school({ pblConducted: false, gradesConducted: [], subjectsTaught: [] });
  const august = school({ reportingMonth: "2025-08" });
  const dashboard = buildDashboard([july, august], { month: "2025-08" });
  assert.equal(dashboard.movement.previousMonth, "2025-07");
  assert.equal(dashboard.participationRate, 1);
  assert.equal(dashboard.movement.participationDelta, 100);
});

test("the July file reproduces the AAKD derived attendance rate", () => {
  const dataset = loadDatasetFromCsv(dataDir);
  const row = dataset.responses.find(
    (item) => item.schoolCode === "SYN-264-AAKD" && item.reportingMonth === "2025-07",
  );
  assert.ok(row);
  assert.equal(row.totalEnrollment, 94);
  assert.equal(row.totalAttendance, 133);
  const metrics = computeMetrics([row], { month: "2025-07" });
  assert.ok(Math.abs((metrics.attendanceRate ?? 0) - row.attendanceRate) < 0.00005);
  assert.equal(toSessionFacts(row).length, 6);
});
