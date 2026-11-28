import assert from "node:assert/strict";
import test from "node:test";
import { generateNarrative, renderTemplate, toPlainProse, type GrantFacts } from "./grants.js";

const facts: GrantFacts = {
  grantId: "GRANT_AA_2025",
  grantName: "Learning Support Grant AA",
  donor: "Donor AA",
  reportingMonth: "2025-07",
  coveredDistricts: "District T; District G",
  reportStatus: "Submitted with risks",
  reportDueDate: "2025-08-12",
  periodEndDate: "2025-07-31",
  sampledSchoolRecords: 661,
  schoolsCompletedPbl: 515,
  schoolsWithEvidence: 341,
  completionRate: 0.7791,
  evidenceRateOfAllSchools: 0.5159,
  evidenceRateOfParticipating: 341 / 515,
  attendanceRate: 0.4501,
  totalEnrollment: 115517,
  totalAttendance: 103997,
  completionBand: "On Track",
  evidenceBand: "At Risk",
  attendanceBand: "At Risk",
  overallBand: "At Risk",
  sourceRiskStatus: "At Risk",
  milestoneSummary: "Monthly review completed: Completed (Program Manager)",
  overallUtilization: 0.31,
  utilizationBand: "Critical",
  approvedBudgetUnits: 425,
  cumulativeUtilizedUnits: 130,
  finance: [],
  evidence: [],
  sourceDraftText: "This draft must not be copied into the template.",
};

test("markdown from Claude is reduced to plain prose", () => {
  const prose = toPlainProse("# Grant report\n\n**Attendance** was 59.5%.\n\n- Follow up on attendance.");
  assert.equal(prose.includes("#"), false);
  assert.equal(prose.includes("**"), false);
  assert.match(prose, /Attendance was 59.5%/);
  assert.match(prose, /Follow up on attendance/);
});

test("template cites computed rates and does not copy the source draft", () => {
  const text = renderTemplate(facts);
  assert.match(text, /77\.9%/);
  assert.match(text, /51\.6%/);
  assert.match(text, /45\.0%/);
  assert.match(text, /At Risk/);
  assert.doesNotMatch(text, /This draft must not be copied/);
  assert.match(text, /No evidence asset is indexed/);
});

test("disabling AI returns the template", async () => {
  const previous = process.env.ANTHROPIC_API_KEY;
  process.env.ANTHROPIC_API_KEY = "should-not-be-used";
  const result = await generateNarrative(facts, false);
  if (previous === undefined) delete process.env.ANTHROPIC_API_KEY;
  else process.env.ANTHROPIC_API_KEY = previous;
  assert.equal(result.mode, "template");
  assert.equal(result.narrative, renderTemplate(facts));
  assert.ok(result.sources.some((source) => source.field === "attendance_rate"));
});

test("a missing API key falls back to the template", async () => {
  const previous = process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  const result = await generateNarrative(facts, true);
  if (previous === undefined) delete process.env.ANTHROPIC_API_KEY;
  else process.env.ANTHROPIC_API_KEY = previous;
  assert.equal(result.mode, "template_fallback");
  assert.match(result.note, /ANTHROPIC_API_KEY/);
});
