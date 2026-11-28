# PBL Program Intelligence

Local review workspace for three months of synthetic Project-Based Learning (PBL) school responses, plus a grant report built from finance, outcomes, milestones, and evidence.

The assignment asked for a path from raw school responses to a monthly review, then to a grant section a program lead can read. This app does that. Rates, risk labels, priorities, and grant facts are calculated in Express. Claude is optional and only rewrites a fact JSON that Express has already computed. With Claude off, or if the call fails, every screen still shows the same numbers.

All school codes, districts, finance units, writeups, and images in `data/` are synthetic assessment material. They are not official monitoring, donor, finance, field, or media records.

A formatted copy of this explanation is in [docs/PBL_Program_Intelligence_Technical_Documentation.pdf](docs/PBL_Program_Intelligence_Technical_Documentation.pdf).

## Does this meet the assignment?

Yes for the required product, and for one complete Tier 2 feature. It is a working local application, not a hosted production system.

| Assignment item | Status | Where it lives |
|---|---|---|
| Tier 1. Filters: month, district, block, grade, subject. Cards update. | Done | `/review` |
| Tier 1. Dashboard: schools, participation, evidence, enrollment, attendance, attendance rate, month-over-month | Done | `GET /api/review/dashboard` |
| Tier 1. High and low performing districts and blocks, with a reason | Done | `/review` geography tables |
| Tier 1. Risk bands in code, not in the model | Done | `server/src/domain/risk.ts` |
| Tier 1. Grant report: finance, outcomes, milestones, risk, evidence, narrative | Done | `/grants` |
| Tier 2. Monthly review summary: achievements, changes, risks, priorities, discussion points | Done | `/review/prepare` |
| Tier 2. Copy-ready export of that summary | Done | Copy summary button |
| Tier 3. Saved follow-up actions with owner, due date, and status | Not built | Optional |
| Narrative still works with AI disabled | Done | Template path |
| Next.js, Express on Node.js, Supabase schema and seed | Done | `web/`, `server/`, `supabase/` |
| Public demo URL and GitHub remote | Not part of this local build | Add when you publish |

September 2025, all districts, both subjects, is the check for the headline numbers: 2,300 schools, 92.1% participation (On Track), 81.8% evidence among schools that conducted PBL (On Track), 60.6% attendance (Behind). Movement versus August is about +9.6, +8.4, and +8.5 percentage points on those three rates. July has no earlier month, so movement is empty.

## Screens

1. **Review** (`/review`). Filters drive the KPI cards. The movement line compares participation, attendance, and evidence with the previous month. Districts are split into follow-up (At Risk or Critical), high performing (all three indicators On Track), and a watch list (Behind). Blocks show the weakest and strongest when no district is selected, and every block in a district once one is selected. Each row states which indicator set the band.
2. **Prepare** (`/review/prepare`). Same filters. The page is a discussion brief: achievements, month-over-month changes, risks and priority geographies, and discussion questions. Copy summary puts that brief on the clipboard.
3. **Grants** (`/grants`). Pick Learning Support Grant AA, BB, or CC and a month. The fact panel shows completion, both evidence denominators, attendance, utilization, budget lines, milestones, and linked images. Check **Use Claude** to write the section from those figures. Uncheck it to return to the template. The source list under the paragraph is the only input the model was allowed to use.

The browser does not calculate rates. It calls Express.

## Setup

Node.js 20 or newer. A Supabase project is only needed if you want the database path. Without those keys the API reads `data/` directly.

```bash
npm install
npm install --prefix server
npm install --prefix web
cp server/.env.example server/.env
npm run dev
```

Open http://localhost:3000. The API listens on http://localhost:4000.

`server/.env` can hold:

```bash
PORT=4000
DATA_DIR=../data
SUPABASE_URL=
SUPABASE_SECRET_KEY=
ANTHROPIC_API_KEY=
ANTHROPIC_MODEL=claude-haiku-4-5-20251001
```

Leave the Supabase lines empty for CSV mode. Leave the Anthropic key empty to force the template. Restart the API after changing `.env`. Do not commit `.env`.

To use Supabase, run `supabase/migrations/001_init.sql` and `supabase/migrations/002_storage.sql` in the SQL editor, set `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`), then:

```bash
npm run seed
```

`npm test` runs the Express unit tests and does not need Supabase or Claude.

## Architecture

```text
data/ CSVs and images
        |
        +-- Node seed --> Supabase Postgres + Storage bucket "evidence"
        |
        +-- Express at startup (CSV mode, or Supabase if both keys are set)
                |
                +-- risk.ts and metrics.ts   deterministic facts
                |
                +-- summary.ts               discussion brief
                |
                +-- grants.ts                fact panel, template, optional Claude
                                |
                                v
                         Next.js screens
```

| Path | Role |
|---|---|
| `web/` | Next.js App Router. Filters, cards, tables, brief, grant preview. |
| `server/src/domain/` | Parsing, risk, metrics, summary, grant facts, Claude call. |
| `server/src/httpApp.ts` | HTTP routes. |
| `server/src/seed.ts` | Loads Supabase and uploads images. |
| `server/src/loadSupabase.ts` | Reads the seeded tables back into the same in-memory model. |
| `supabase/migrations/` | Postgres schema and the public evidence bucket. |
| `data/pbl/` | July, August, and September school CSVs. The `*_1` duplicates are not loaded. |
| `data/grants/` | Finance, performance, and evidence index. |
| `data/images/` | Nine synthetic evidence images. |

Express loads about 6,900 school rows once at startup and answers from memory. That keeps the risk rules in one tested function for CSV mode and Supabase mode. `session_facts` is still written by the seed so grade and subject exist as rows in Postgres.

## Data model

`school_responses` is one row per `school_code` and `reporting_month` (2,300 schools, three months). It stores district, block, whether PBL was conducted, whether evidence was submitted, the raw class and subject text, enrollment for Classes 6, 7, and 8, and Science and Math attendance for each class. `source_risk_status` is kept for audit. The dashboard does not use it as the label.

`session_facts` is one row per school, month, grade (6, 7, or 8), and subject (Science or Math): six rows per school-month. `grade_conducted` and `subject_taught` record whether that session was actually run.

Grant tables:

- `grants` — id, donor, name, period, covered districts.
- `grant_finance` — budget line, approved units, monthly utilized, cumulative utilized, cumulative rate, note. Unique on grant, month, and line.
- `grant_performance` — one row per grant per month: sampled schools, completion, evidence, enrollment, attendance, file risk status, milestones, report status, and the file's draft paragraph.
- `evidence_assets` — photos, recognition images, and news clips. `storage_path` is the public Storage URL after seed.

Row level security is enabled on every table and no policy is granted to the anonymous or authenticated roles. The service-role key used by Express bypasses RLS. The browser never receives that key.

Covered districts on the three grants:

| Grant | Districts |
|---|---|
| GRANT_AA_2025, Donor AA | T, G, AK, S |
| GRANT_BB_2025, Donor BB | K, AB, O, L |
| GRANT_CC_2025, Donor CC | J, E, I, F |

Activity photos are indexed in August. News clips and recognition images are indexed in September. July has finance and performance rows and no image.

## How the numbers are calculated

Filters are reporting month, district, block, grade, and subject. Empty district, block, grade, or subject means "all".

A school is in the slice when the month, district, and block match.

A school participates when `pbl_conducted` is Yes and, if a grade or subject is selected, that grade or subject was actually taught. "Not conducted" and "Not applicable" parse to an empty grade or subject list.

Evidence count is schools that participate and also marked evidence Yes. The evidence rate is that count divided by participating schools. A school that did not run PBL is not in this denominator.

Enrollment is the sum of class enrollment for the grades in the filter. It is added once per class. Choosing both subjects does not double-count students.

Attendance is the sum of the session cells in the filter.

Attendance rate is:

```text
attendance / (enrollment x number of subject sessions)
```

Two subjects use enrollment times 2. One subject uses enrollment times 1. This is the rule already baked into the CSV. School AAKD in July (code `SYN-264-AAKD`) is the fixture: enrollment 94, summed attendance 133, rate `133 / (94 x 2) = 0.7074`, band Behind.

Month-over-month deltas use the same district, block, grade, and subject in the previous month and are reported in percentage points. July 2025 is the first month in the package, so its deltas are null.

KPI cards follow every filter. The district table still lists every district for that month, grade, and subject, so a selected district can be compared with the others. The block table stays inside the selected district. With no district selected, the page shows the 12 weakest follow-up blocks and 8 strongest blocks rather than all 395 blocks.

### Risk bands

`classifyRate` in `server/src/domain/risk.ts`:

| Rate | Band |
|---|---|
| 75% or higher | On Track |
| 60% up to, but not including, 75% | Behind |
| 35% up to, but not including, 60% | At Risk |
| below 35% | Critical |
| null, because the denominator was 0 | No data |

A district, block, or grant takes the weakest of participation, evidence, and attendance. No data is ignored unless every indicator is No data. The row sentence names the indicators that landed on that weakest band. Follow-up means At Risk or Critical. High performing means all three are On Track. Behind is the watch list.

The same function classifies the grant. For the grant, the evidence band uses the file's all-school evidence rate, not the participating-school rate. Attendance is usually the weakest indicator in this package, so the overall band often stays At Risk either way. Both evidence percentages are shown so the difference is visible.

### Worked grant check, Grant AA, July 2025

The performance file and a fresh sum of schools in Districts T, G, AK, and S agree on the counts:

- 661 sampled schools, 515 conducted PBL, completion 77.9% (On Track).
- 341 submitted evidence. That is 51.6% of all sampled schools (At Risk) and 66.2% of schools that conducted PBL (Behind).
- Enrollment 115,517, summed attendance 103,997, attendance `103997 / (115517 x 2) = 45.0%` (At Risk).
- Weakest band is At Risk, which matches the file's risk status.
- Cumulative utilization is 130 of 425 approved units, 30.6% (Critical).

The review dashboard and the grant file use different evidence denominators on purpose. The dashboard answers "of the schools that ran PBL, how many sent evidence?" The grant file answers "of every sampled school, how many sent evidence?"

## Grant narrative and Claude

`POST /api/grants/:grantId/narrative` with `{ "month": "2025-09", "useAi": false }` fills a fixed template from the fact object. The file's own draft paragraph is not copied into that template. It stays behind "File draft, not used as the generated section" so a reviewer can see it was not treated as generated text.

`useAi: true` sends Claude only a JSON object of names, counts, formatted rates, milestones, finance notes, and evidence ids. The draft paragraph is not in that payload. The system prompt forbids titles, markdown, and any figure that is not in the JSON, and asks for two plain paragraphs. If Claude still returns markdown, `toPlainProse` strips headings and bullets before the page renders.

If `ANTHROPIC_API_KEY` is missing, or Anthropic returns an error, the response mode is `template_fallback` and the note says why. The fact panel does not depend on this call.

Default model is `claude-haiku-4-5-20251001`, overridable with `ANTHROPIC_MODEL`.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Row counts and whether the source is `csv` or `supabase` |
| GET | `/api/meta/filters?month&district` | Months, districts, blocks for the current selection, grades, subjects |
| GET | `/api/review/dashboard` | KPI object and movement |
| GET | `/api/review/geographies` | District rows and block rows, each with bands and a reason |
| GET | `/api/review/summary` | Discussion brief and `copyText` |
| GET | `/api/grants` | AA, BB, CC and their months |
| GET | `/api/grants/:grantId?month` | Fact panel |
| POST | `/api/grants/:grantId/narrative` | Template or Claude section, plus source fields |
| GET | `/api/evidence/files/:fileName` | Image from `data/images`, basename only |

Query values are `month=2025-07|2025-08|2025-09`, optional `district`, `block`, `grade=6|7|8`, and `subject=Math|Science`.

## Tests

`npm test` covers:

- Band edges at 75%, 60%, 35%, and null.
- AAKD attendance, including the real July CSV row.
- Evidence denominator: a non-participating school with evidence Yes does not count.
- A grade filter dropping a school that did not teach that grade.
- July movement is null. August versus July is computed.
- The July discussion brief says there is no prior month.
- The template cites 77.9%, 51.6%, and 45.0% and does not copy the source draft.
- `useAi: false` does not call Claude even if a key is set.
- A missing key falls back to the template.
- Markdown headings from a model reply are stripped to plain prose.

## Assumptions

- Evidence on the review dashboard uses participating schools as the denominator. The grant rollup uses all sampled schools. Both are labeled.
- Enrollment cells are included for every school in the geography, including zeros entered when a subject was not taught. That matches the derived attendance rate in the CSV.
- Class text such as "Classes 6, 7 and 8" and subject text such as "Math and Science" are parsed by the presence of 6, 7, 8, Math, and Science. "Not conducted" and "Not applicable" mean the school did not run that slice.
- July is the first month, so movement is empty rather than compared with June.
- Grant outcome counts are the performance-file rollup. They match a fresh sum of the covered districts for completion, enrollment, and attendance.
- Timestamps are stored as UTC. They are synthetic submission times.
- Finance figures are the synthetic units in the file, not a named currency.
- Overall utilization for a month is the sum of cumulative utilized units divided by the sum of approved units on that month's lines.

## Production notes

- Keep the service-role key and the Anthropic key on the API host.
- RLS is on and no browser role can read or write the tables.
- The `evidence` bucket is public because these images are synthetic. Real student photos would be private, served with signed URLs, and covered by a retention policy.
- Six thousand nine hundred rows fit in memory. A larger extract should aggregate in SQL or a nightly rollup instead of holding every response in the API process.
- This app does not store generated narratives. A production version should save the fact JSON, the model name, the prompt version, and the user who requested the section.
- Add authentication before exposing the API. CORS is open so the local Next.js app can call Express.
- The seed is idempotent in the sense that it clears the six tables and reinserts. Run it only against the assessment project.

## What is not built

- Login and roles.
- A saved action tracker with owner, priority, due date, and status. That was optional Tier 3.
- Export of the grant section to PDF or DOCX. The product export is the copy-ready brief. This repository's PDF is the technical document, not a donor export.
- A hosted demo URL.
- A second narrative for an arbitrary district, separate from the discussion brief. The brief is the Tier 2 feature that was completed.

## How to explain it in a live review

1. Show the data grain: one school response per month, six session rows behind grade and subject filters.
2. Open September, then switch on Class 6 and Science. The enrollment and attendance cards change because the denominator changed, not because the browser hid rows.
3. Point at a follow-up row and read the reason sentence. The band came from `classifyRate`, and the sentence names the weak indicator.
4. Open Grants, leave Claude off, and show that completion, evidence, attendance, utilization, milestones, and images are already on the page.
5. Turn Claude on. The paragraph uses those figures. Turn it off again, or clear the API key, and the same facts remain.
6. If asked to change a threshold, change the comparisons in `classifyRate` and rerun `npm test`.
