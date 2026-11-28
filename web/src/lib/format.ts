export function pct(rate: number | null | undefined): string {
  if (rate == null || Number.isNaN(rate)) return "—";
  return `${(rate * 100).toFixed(1)}%`;
}

export function pp(delta: number | null | undefined): string {
  if (delta == null || Number.isNaN(delta)) return "No baseline";
  const sign = delta > 0 ? "+" : "";
  return `${sign}${delta.toFixed(1)} pp`;
}

export function count(value: number): string {
  return value.toLocaleString("en-US");
}

export function bandClass(band: string): string {
  switch (band) {
    case "On Track":
      return "band on-track";
    case "Behind":
      return "band behind";
    case "At Risk":
      return "band at-risk";
    case "Critical":
      return "band critical";
    default:
      return "band empty";
  }
}
