"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import FilterBar from "@/components/FilterBar";
import GeoTable from "@/components/GeoTable";
import { getJson } from "@/lib/api";
import { bandClass, count, pct, pp } from "@/lib/format";
import type { Dashboard, FilterOptions, GeographyResponse, GeographyRow } from "@/lib/types";

function queryString(values: Record<string, string>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value) params.set(key, value);
  }
  return params.toString();
}

function Grouped({ title, rows }: { title: string; rows: GeographyRow[] }) {
  if (rows.length === 0) return null;
  return (
    <section>
      <h3>{title}</h3>
      <GeoTable rows={rows} />
    </section>
  );
}

export default function ReviewScreen() {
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
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [geographies, setGeographies] = useState<GeographyResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    const filterQuery = queryString({ month: values.month, district: values.district });
    Promise.all([
      getJson<FilterOptions>(`/api/meta/filters?${filterQuery}`),
      getJson<Dashboard>(`/api/review/dashboard?${qs}`),
      getJson<GeographyResponse>(`/api/review/geographies?${qs}`),
    ])
      .then(([nextOptions, nextDashboard, nextGeographies]) => {
        if (cancelled) return;
        setOptions(nextOptions);
        setDashboard(nextDashboard);
        setGeographies(nextGeographies);
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        setError(reason instanceof Error ? reason.message : "The review API is unavailable.");
      });
    return () => {
      cancelled = true;
    };
  }, [qs, values.month, values.district]);

  const prepareHref = qs ? `/review/prepare?${qs}` : "/review/prepare";

  return (
    <>
      <FilterBar path="/review" values={values} options={options} />
      {error ? <p className="error">Could not load the review. Start the API with npm run dev in server/. {error}</p> : null}
      {!dashboard ? <p className="loading">Loading review metrics…</p> : null}
      {dashboard ? (
        <>
          <p className="scope">{dashboard.scope}</p>
          <div className="cards">
            <article className="card">
              <span>Schools in filter</span>
              <strong>{count(dashboard.totalSchools)}</strong>
              <em>{count(dashboard.participatingSchools)} conducted PBL</em>
            </article>
            <article className="card">
              <span>Participation</span>
              <strong>{pct(dashboard.participationRate)}</strong>
              <span className={bandClass(dashboard.participationBand)}>{dashboard.participationBand}</span>
            </article>
            <article className="card">
              <span>Evidence submission</span>
              <strong>{pct(dashboard.evidenceRate)}</strong>
              <em>{count(dashboard.evidenceSubmissions)} of participating schools</em>
              <span className={bandClass(dashboard.evidenceBand)}>{dashboard.evidenceBand}</span>
            </article>
            <article className="card">
              <span>Enrollment</span>
              <strong>{count(dashboard.enrollment)}</strong>
              <em>{dashboard.subjectSessions === 1 ? "One subject session" : "Science and Math sessions"}</em>
            </article>
            <article className="card">
              <span>Attendance</span>
              <strong>{count(dashboard.attendance)}</strong>
              <em>Summed session attendance</em>
            </article>
            <article className="card">
              <span>Attendance rate</span>
              <strong>{pct(dashboard.attendanceRate)}</strong>
              <span className={bandClass(dashboard.attendanceBand)}>{dashboard.attendanceBand}</span>
            </article>
          </div>
          <p className="movement">
            {dashboard.movement.previousMonth ? (
              <>
                Since {dashboard.movement.previousMonth}: participation {pp(dashboard.movement.participationDelta)}
                {" · "}attendance {pp(dashboard.movement.attendanceDelta)}
                {" · "}evidence {pp(dashboard.movement.evidenceDelta)}
              </>
            ) : (
              "July 2025 is the first month in this package, so movement has no baseline."
            )}
          </p>
          <p>
            <Link href={prepareHref}>Open the discussion brief for this filter</Link>
          </p>
        </>
      ) : null}
      {geographies ? (
        <>
          <div className="section-head">
            <h2>Districts</h2>
          </div>
          <p className="note">{geographies.note}</p>
          <Grouped title="Needs follow-up" rows={geographies.districts.filter((row) => row.group === "follow_up")} />
          <Grouped title="High performing" rows={geographies.districts.filter((row) => row.group === "high")} />
          <details>
            <summary>Districts that are behind, but not yet critical or at risk ({geographies.districts.filter((row) => row.group === "watch").length})</summary>
            <GeoTable rows={geographies.districts.filter((row) => row.group === "watch")} />
          </details>
          <div className="section-head">
            <h2>Blocks</h2>
          </div>
          <p className="note">
            {values.district
              ? `Blocks inside ${values.district}.`
              : "Showing the lowest follow-up blocks and the strongest blocks. Choose a district to list every block in it."}
          </p>
          <Grouped
            title="Needs follow-up"
            rows={(values.district
              ? geographies.blocks.filter((row) => row.group === "follow_up")
              : geographies.blocks.filter((row) => row.group === "follow_up").slice(0, 12))}
          />
          <Grouped
            title="High performing"
            rows={(values.district
              ? geographies.blocks.filter((row) => row.group === "high")
              : geographies.blocks.filter((row) => row.group === "high").slice(0, 8))}
          />
          {values.district ? (
            <details>
              <summary>Blocks on the watch list ({geographies.blocks.filter((row) => row.group === "watch").length})</summary>
              <GeoTable rows={geographies.blocks.filter((row) => row.group === "watch")} />
            </details>
          ) : null}
        </>
      ) : null}
    </>
  );
}
