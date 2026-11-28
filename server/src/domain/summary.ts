import { describeScope } from "./months.js";
import { buildDashboard, rankGeographies, type Dashboard, type GeographyRow } from "./metrics.js";
import { formatPercent, formatPp, type BandOrEmpty } from "./risk.js";
import type { ReviewFilters, SchoolResponse } from "./types.js";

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

function indicatorLines(dashboard: Dashboard): Array<[string, number | null, BandOrEmpty]> {
  return [
    ["Participation", dashboard.participationRate, dashboard.participationBand],
    ["Evidence submission", dashboard.evidenceRate, dashboard.evidenceBand],
    ["Attendance", dashboard.attendanceRate, dashboard.attendanceBand],
  ];
}

export function buildSummary(rows: SchoolResponse[], filters: ReviewFilters): ReviewSummary {
  const dashboard = buildDashboard(rows, filters);
  const districts = rankGeographies(rows, filters, "district");
  const blocks = rankGeographies(rows, filters, "block");
  const priorityGeographies = [
    ...districts.filter((row) => row.group === "follow_up"),
    ...blocks.filter((row) => row.group === "follow_up"),
  ].slice(0, 5);

  const achievements: string[] = [];
  for (const [label, rate, band] of indicatorLines(dashboard)) {
    if (band === "On Track") {
      achievements.push(`${label} is ${formatPercent(rate)}, which meets the On Track threshold of 75%.`);
    }
  }
  const gains: Array<[string, number | null]> = [
    ["Participation", dashboard.movement.participationDelta],
    ["Attendance", dashboard.movement.attendanceDelta],
    ["Evidence submission", dashboard.movement.evidenceDelta],
  ];
  for (const [label, delta] of gains) {
    if (delta != null && delta >= 1) {
      achievements.push(
        `${label} improved by ${formatPp(delta)} since ${dashboard.movement.previousMonth}.`,
      );
    }
  }
  if (achievements.length === 0) {
    achievements.push(
      "No indicator is On Track for this filter, and none improved by at least 1 percentage point.",
    );
  }

  const changes: string[] = [];
  if (dashboard.movement.previousMonth == null) {
    changes.push("July 2025 is the first month in this package, so there is no prior month to compare.");
  } else {
    changes.push(
      `Participation ${formatPp(dashboard.movement.participationDelta)} versus ${dashboard.movement.previousMonth} (${formatPercent(dashboard.participationRate)} now).`,
    );
    changes.push(
      `Attendance ${formatPp(dashboard.movement.attendanceDelta)} versus ${dashboard.movement.previousMonth} (${formatPercent(dashboard.attendanceRate)} now).`,
    );
    changes.push(
      `Evidence submission ${formatPp(dashboard.movement.evidenceDelta)} versus ${dashboard.movement.previousMonth} (${formatPercent(dashboard.evidenceRate)} of participating schools now).`,
    );
  }

  const risks = indicatorLines(dashboard)
    .filter((entry) => entry[2] === "Behind" || entry[2] === "At Risk" || entry[2] === "Critical")
    .map(([label, rate, band]) => `${label} is ${formatPercent(rate)} (${band}).`);
  if (risks.length === 0) {
    risks.push("No indicator is Behind, At Risk, or Critical for this filter.");
  }
  for (const geography of priorityGeographies) {
    risks.push(geography.reason);
  }

  const discussionPoints: string[] = [];
  for (const geography of priorityGeographies.slice(0, 3)) {
    discussionPoints.push(
      `What follow-up will move ${geography.name} off ${geography.overallBand} before the next review?`,
    );
  }
  if (dashboard.evidenceBand !== "On Track" && dashboard.evidenceBand !== "No data") {
    discussionPoints.push(
      "Which participating schools still owe project evidence, and who will collect it this month?",
    );
  }
  if (dashboard.attendanceBand !== "On Track" && dashboard.attendanceBand !== "No data") {
    discussionPoints.push(
      "Is low attendance concentrated in one grade or subject under the current filter?",
    );
  }
  discussionPoints.push("Which of these points should have a named owner before the next review closes?");
  if (dashboard.movement.participationDelta != null && dashboard.movement.participationDelta >= 1) {
    discussionPoints.push("What should continue in the schools that lifted participation since last month?");
  }

  const scope = describeScope(filters);
  const copyText = [
    `Program review summary — ${scope}`,
    "Computed from school responses. This text is a deterministic summary, not a model draft.",
    "",
    "Achievements",
    ...achievements.map((line) => `- ${line}`),
    "",
    "Month-over-month changes",
    ...changes.map((line) => `- ${line}`),
    "",
    "Risks and priority geographies",
    ...risks.map((line) => `- ${line}`),
    "",
    "Discussion points",
    ...discussionPoints.map((line) => `- ${line}`),
  ].join("\n");

  return {
    month: filters.month,
    scope,
    dashboard,
    achievements,
    changes,
    risks,
    priorityGeographies,
    discussionPoints,
    copyText,
  };
}
