/** July 2025 is the first month in the package, so it has no baseline. */
export function previousMonth(month: string): string | null {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1));
  date.setUTCMonth(date.getUTCMonth() - 1);
  const prev = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
  if (prev < "2025-07") return null;
  return prev;
}

export function describeScope(filters: {
  month: string;
  district?: string;
  block?: string;
  grade?: number;
  subject?: string;
}): string {
  return [
    filters.month,
    filters.district || "All districts",
    filters.block || "All blocks",
    filters.grade ? `Class ${filters.grade}` : "Classes 6–8",
    filters.subject || "Math and Science",
  ].join(" · ");
}
