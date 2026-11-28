"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import FilterBar from "@/components/FilterBar";
import { getJson } from "@/lib/api";
import type { FilterOptions, ReviewSummary } from "@/lib/types";

function queryString(values: Record<string, string>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value) params.set(key, value);
  }
  return params.toString();
}

export default function PrepareScreen() {
  const params = useSearchParams();
  const values = {
    month: params.get("month") || "2025-09",
    district: params.get("district") || "",
    block: params.get("block") || "",
    grade: params.get("grade") || "",
    subject: params.get("subject") || "",
  };
  const qs = queryString(values);
  const [options, setOptions] = useState<FilterOptions | null>(null);
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setCopied(false);
    const filterQuery = queryString({ month: values.month, district: values.district });
    Promise.all([
      getJson<FilterOptions>(`/api/meta/filters?${filterQuery}`),
      getJson<ReviewSummary>(`/api/review/summary?${qs}`),
    ])
      .then(([nextOptions, nextSummary]) => {
        if (cancelled) return;
        setOptions(nextOptions);
        setSummary(nextSummary);
        setError(null);
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        setError(reason instanceof Error ? reason.message : "The summary API is unavailable.");
      });
    return () => {
      cancelled = true;
    };
  }, [qs, values.month, values.district]);

  async function copySummary() {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary.copyText);
      setCopied(true);
      return;
    } catch {
      const area = document.createElement("textarea");
      area.value = summary.copyText;
      document.body.appendChild(area);
      area.select();
      const copiedWithFallback = document.execCommand("copy");
      area.remove();
      setCopied(copiedWithFallback);
    }
  }

  return (
    <>
      <FilterBar path="/review/prepare" values={values} options={options} />
      {error ? <p className="error">{error}</p> : null}
      {!summary && !error ? <p className="loading">Preparing the discussion brief…</p> : null}
      {summary ? (
        <div className="stack">
          <p className="scope">{summary.scope}</p>
          <div className="actions">
            <button type="button" onClick={() => void copySummary()}>
              {copied ? "Copied" : "Copy summary"}
            </button>
          </div>
          <section className="panel">
            <h2>Achievements</h2>
            <ul className="list">{summary.achievements.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
          <section className="panel">
            <h2>Month-over-month changes</h2>
            <ul className="list">{summary.changes.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
          <section className="panel">
            <h2>Risks and priority geographies</h2>
            <ul className="list">{summary.risks.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
          <section className="panel">
            <h2>Discussion points</h2>
            <ul className="list">{summary.discussionPoints.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
        </div>
      ) : null}
    </>
  );
}
