"use client";

import { useEffect, useRef, useState } from "react";
import { assetUrl, getJson, postJson } from "@/lib/api";
import { bandClass, count, pct } from "@/lib/format";
import type { GrantFacts, GrantListItem, Narrative } from "@/lib/types";

export default function GrantsScreen() {
  const [grants, setGrants] = useState<GrantListItem[]>([]);
  const [grantId, setGrantId] = useState("GRANT_AA_2025");
  const [month, setMonth] = useState("2025-09");
  const [facts, setFacts] = useState<GrantFacts | null>(null);
  const [narrative, setNarrative] = useState<Narrative | null>(null);
  const [useAi, setUseAi] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [writing, setWriting] = useState(false);
  const useAiRef = useRef(false);

  useEffect(() => {
    getJson<{ grants: GrantListItem[] }>("/api/grants")
      .then((body) => setGrants(body.grants))
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : "The grants API is unavailable.");
      });
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([
      getJson<GrantFacts>(`/api/grants/${grantId}?month=${month}`),
      postJson<Narrative>(`/api/grants/${grantId}/narrative`, { month, useAi: useAiRef.current }),
    ])
      .then(([nextFacts, nextNarrative]) => {
        if (cancelled) return;
        setFacts(nextFacts);
        setNarrative(nextNarrative);
        setLoading(false);
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        setError(reason instanceof Error ? reason.message : "Could not load this grant.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [grantId, month]);

  async function rebuild(nextUseAi = useAiRef.current) {
    setWriting(true);
    setError(null);
    try {
      const next = await postJson<Narrative>(`/api/grants/${grantId}/narrative`, {
        month,
        useAi: nextUseAi,
      });
      setNarrative(next);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not build the narrative.");
    } finally {
      setWriting(false);
    }
  }

  function toggleClaude(checked: boolean) {
    useAiRef.current = checked;
    setUseAi(checked);
    void rebuild(checked);
  }

  const selected = grants.find((grant) => grant.grantId === grantId);

  return (
    <>
      <form className="filters panel" onSubmit={(event) => event.preventDefault()}>
        <label>
          Grant
          <select aria-label="Grant" value={grantId} onChange={(event) => setGrantId(event.target.value)}>
            {grants.map((grant) => (
              <option key={grant.grantId} value={grant.grantId}>
                {grant.grantName}
              </option>
            ))}
          </select>
        </label>
        <label>
          Reporting month
          <select aria-label="Grant reporting month" value={month} onChange={(event) => setMonth(event.target.value)}>
            {(selected?.months ?? ["2025-07", "2025-08", "2025-09"]).map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </label>
      </form>
      {error ? <p className="error">{error}</p> : null}
      {loading ? <p className="loading">Loading grant facts…</p> : null}
      {facts && !loading ? (
        <div className="split">
          <div className="stack">
            <section className="panel">
              <p className="eyebrow">{facts.donor}</p>
              <h2>{facts.grantName}</h2>
              <p className="note">{facts.coveredDistricts}</p>
              <p>
                <span className={bandClass(facts.overallBand)}>{facts.overallBand}</span>
                {" "}File status: {facts.sourceRiskStatus}. Report: {facts.reportStatus}. Due {facts.reportDueDate}.
              </p>
              <div className="cards">
                <article className="card">
                  <span>PBL completion</span>
                  <strong>{pct(facts.completionRate)}</strong>
                  <em>{count(facts.schoolsCompletedPbl)} of {count(facts.sampledSchoolRecords)} schools</em>
                  <span className={bandClass(facts.completionBand)}>{facts.completionBand}</span>
                </article>
                <article className="card">
                  <span>Evidence, all sampled schools</span>
                  <strong>{pct(facts.evidenceRateOfAllSchools)}</strong>
                  <em>{pct(facts.evidenceRateOfParticipating)} of schools that conducted PBL</em>
                  <span className={bandClass(facts.evidenceBand)}>{facts.evidenceBand}</span>
                </article>
                <article className="card">
                  <span>Attendance</span>
                  <strong>{pct(facts.attendanceRate)}</strong>
                  <em>Enrollment {count(facts.totalEnrollment)}</em>
                  <span className={bandClass(facts.attendanceBand)}>{facts.attendanceBand}</span>
                </article>
                <article className="card">
                  <span>Cumulative utilization</span>
                  <strong>{pct(facts.overallUtilization)}</strong>
                  <em>{count(facts.cumulativeUtilizedUnits)} of {count(facts.approvedBudgetUnits)} units</em>
                  <span className={bandClass(facts.utilizationBand)}>{facts.utilizationBand}</span>
                </article>
              </div>
              <p><strong>Milestones.</strong> {facts.milestoneSummary}</p>
            </section>
            <section className="panel">
              <h2>Finance lines</h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Line</th>
                      <th>Approved</th>
                      <th>This month</th>
                      <th>Cumulative</th>
                      <th>Rate</th>
                      <th>Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {facts.finance.map((line) => (
                      <tr key={line.budgetLine}>
                        <td>{line.budgetLine}</td>
                        <td>{count(line.approvedBudgetUnits)}</td>
                        <td>{count(line.monthlyUtilizedUnits)}</td>
                        <td>{count(line.cumulativeUtilizedUnits)}</td>
                        <td>{pct(line.cumulativeUtilizationRate)}</td>
                        <td>{line.financeNote}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <section>
              <h2>Linked evidence</h2>
              {facts.evidence.length === 0 ? (
                <p className="note">No evidence asset is indexed for this grant in {facts.reportingMonth}.</p>
              ) : (
                <div className="evidence-grid">
                  {facts.evidence.map((item) => {
                    const src = assetUrl(item.url);
                    return (
                      <article className="evidence-card" key={item.recordId}>
                        {src ? <img src={src} alt={item.title} /> : null}
                        <div>
                          <h3>{item.title}</h3>
                          <p>{item.summaryOrCaption}</p>
                          <p>{item.recordId} · {item.usageNote}</p>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
          <aside className="stack">
            <section className="panel">
              <h2>Report section</h2>
              <div className="actions">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={useAi}
                    onChange={(event) => toggleClaude(event.target.checked)}
                  />
                  Use Claude
                </label>
                <button type="button" onClick={() => void rebuild()} disabled={writing}>
                  {writing ? "Writing report…" : "Build report section"}
                </button>
              </div>
              {narrative ? (
                <>
                  {narrative.narrative.split(/\n\n+/).map((paragraph) => (
                    <p className="narrative" key={paragraph}>
                      {paragraph}
                    </p>
                  ))}
                  <p className="note">{narrative.note}</p>
                  <h3>Source facts</h3>
                  <dl className="sources">
                    {narrative.sources.map((source) => (
                      <div key={source.field}>
                        <dt>{source.field}</dt>
                        <dd>{source.value}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              ) : null}
              <details>
                <summary>File draft, not used as the generated section</summary>
                <p className="narrative">{facts.sourceDraftText}</p>
              </details>
            </section>
          </aside>
        </div>
      ) : null}
    </>
  );
}
