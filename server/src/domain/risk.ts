export const RISK_BANDS = ["Critical", "At Risk", "Behind", "On Track"] as const;
export type RiskBand = (typeof RISK_BANDS)[number];
export type BandOrEmpty = RiskBand | "No data";

const RANK: Record<RiskBand, number> = {
  Critical: 0,
  "At Risk": 1,
  Behind: 2,
  "On Track": 3,
};

/** Classify a 0–1 rate. Null means the denominator was zero. */
export function classifyRate(rate: number | null | undefined): BandOrEmpty {
  if (rate == null || Number.isNaN(rate)) return "No data";
  if (rate >= 0.75) return "On Track";
  if (rate >= 0.6) return "Behind";
  if (rate >= 0.35) return "At Risk";
  return "Critical";
}

export function worstBand(bands: BandOrEmpty[]): BandOrEmpty {
  const ranked = bands.filter((band): band is RiskBand => band !== "No data");
  if (ranked.length === 0) return "No data";
  return ranked.reduce((worst, band) => (RANK[band] < RANK[worst] ? band : worst));
}

export function formatPercent(rate: number | null | undefined, digits = 1): string {
  if (rate == null || Number.isNaN(rate)) return "n/a";
  return `${(rate * 100).toFixed(digits)}%`;
}

/** Difference in percentage points. */
export function percentagePointDelta(
  current: number | null | undefined,
  previous: number | null | undefined,
): number | null {
  if (current == null || previous == null || Number.isNaN(current) || Number.isNaN(previous)) {
    return null;
  }
  return (current - previous) * 100;
}

export function formatPp(delta: number | null): string {
  if (delta == null) return "no baseline";
  const sign = delta > 0 ? "+" : "";
  return `${sign}${delta.toFixed(1)} pp`;
}
