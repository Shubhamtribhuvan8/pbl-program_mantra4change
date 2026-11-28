import assert from "node:assert/strict";
import test from "node:test";
import { buildSummary } from "./summary.js";
import type { SchoolResponse } from "./types.js";

function school(month: string, conducted: boolean): SchoolResponse {
  return {
    reportingMonth: month,
    submittedAt: `${month}-08 09:00:00`,
    schoolName: "School A",
    schoolCode: "SYN-1",
    district: "District A",
    block: "District A - Block 001",
    pblConducted: conducted,
    evidenceSubmitted: conducted,
    classesRaw: conducted ? "Classes 6, 7 and 8" : "Not conducted",
    subjectsRaw: conducted ? "Math and Science" : "Not applicable",
    gradesConducted: conducted ? [6, 7, 8] : [],
    subjectsTaught: conducted ? ["Science", "Math"] : [],
    enrollment: { 6: 10, 7: 10, 8: 10 },
    attendance: {
      6: { Science: conducted ? 9 : 0, Math: conducted ? 9 : 0 },
      7: { Science: conducted ? 9 : 0, Math: conducted ? 9 : 0 },
      8: { Science: conducted ? 9 : 0, Math: conducted ? 9 : 0 },
    },
    totalEnrollment: 30,
    totalAttendance: conducted ? 54 : 0,
    attendanceRate: conducted ? 0.9 : 0,
    sourceRiskStatus: conducted ? "On Track" : "Critical",
  };
}

test("July summary states that there is no baseline", () => {
  const summary = buildSummary([school("2025-07", true)], { month: "2025-07" });
  assert.match(summary.changes.join(" "), /no prior month/i);
  assert.match(summary.copyText, /Program review summary/);
  assert.ok(summary.discussionPoints.length >= 1);
});
