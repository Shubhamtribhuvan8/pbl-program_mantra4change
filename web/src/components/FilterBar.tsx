"use client";

import { useRouter } from "next/navigation";
import type { FilterOptions } from "@/lib/types";

type Values = {
  month: string;
  district: string;
  block: string;
  grade: string;
  subject: string;
};

export default function FilterBar({
  path,
  values,
  options,
}: {
  path: string;
  values: Values;
  options: FilterOptions | null;
}) {
  const router = useRouter();

  function update(key: keyof Values, value: string) {
    const next = new URLSearchParams();
    const merged = { ...values, [key]: value };
    if (key === "district") merged.block = "";
    for (const [name, current] of Object.entries(merged)) {
      if (current) next.set(name, current);
    }
    const query = next.toString();
    router.replace(query ? `${path}?${query}` : path);
  }

  return (
    <form className="filters panel" onSubmit={(event) => event.preventDefault()}>
      <label>
        Month
        <select aria-label="Reporting month" value={values.month} onChange={(event) => update("month", event.target.value)}>
          {(options?.months ?? ["2025-07", "2025-08", "2025-09"]).map((month) => (
            <option key={month} value={month}>{month}</option>
          ))}
        </select>
      </label>
      <label>
        District
        <select aria-label="District" value={values.district} onChange={(event) => update("district", event.target.value)}>
          <option value="">All districts</option>
          {(options?.districts ?? []).map((district) => (
            <option key={district} value={district}>{district}</option>
          ))}
        </select>
      </label>
      <label>
        Block
        <select aria-label="Block" value={values.block} onChange={(event) => update("block", event.target.value)}>
          <option value="">All blocks</option>
          {(options?.blocks ?? []).map((block) => (
            <option key={block} value={block}>{block}</option>
          ))}
        </select>
      </label>
      <label>
        Grade
        <select aria-label="Grade" value={values.grade} onChange={(event) => update("grade", event.target.value)}>
          <option value="">Classes 6–8</option>
          <option value="6">Class 6</option>
          <option value="7">Class 7</option>
          <option value="8">Class 8</option>
        </select>
      </label>
      <label>
        Subject
        <select aria-label="Subject" value={values.subject} onChange={(event) => update("subject", event.target.value)}>
          <option value="">Math and Science</option>
          <option value="Math">Math</option>
          <option value="Science">Science</option>
        </select>
      </label>
    </form>
  );
}
