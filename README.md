# PBL Program Intelligence

Program review and grant reporting for three months of synthetic Project-Based Learning (PBL) school responses. The app turns school submissions into monthly performance, a discussion brief, and a grant section with finance, outcomes, milestones, and evidence.

Rates, risk labels, and grant facts are calculated in the API. Claude can write the grant section from those figures. With Claude off, the same numbers stay on screen.

School codes, districts, finance units, writeups, and images in `data/` are synthetic. They are sample material for this application.

## Live application

- Site: https://pbl-program-web.vercel.app
- API: https://pbl-program-api.vercel.app
- Repository: https://github.com/Shubhamtribhuvan8/pbl-program_mantra4change

The hosted API reads the seeded Supabase project. Evidence images are served from the public `evidence` storage bucket.

## Product

1. **Review** (`/review`). Filter by month, district, block, grade, and subject. Cards show schools, participation, evidence, enrollment, attendance, and attendance rate, plus movement against the previous month. Districts are grouped as follow-up, high performing, or watch list. Each row names the indicator that set the band.
2. **Prepare** (`/review/prepare`). The same filters produce a discussion brief: achievements, changes, risks, priority geographies, and discussion points. Copy summary places that brief on the clipboard.
3. **Grants** (`/grants`). Learning Support Grants AA, BB, and CC, by month. The page shows completion, evidence, attendance, utilization, budget lines, milestones, and linked images. **Use Claude** writes the section from those figures. Clearing the option returns the template text.

September 2025, all districts, both subjects: 2,300 schools, 92.1% participation (On Track), 81.8% evidence among schools that conducted PBL (On Track), 60.6% attendance (Behind). Movement versus August is about +9.6, +8.4, and +8.5 percentage points. July is the first month, so it has no movement line.

## Setup

Node.js 20 or newer.

```bash
npm install
npm install --prefix server
npm install --prefix web
cp server/.env.example server/.env
npm run dev
```

Open http://localhost:3000. The API listens on http://localhost:4000.

`npm test` runs the API unit tests. Those tests use the local CSV files and do not call Supabase or Claude.

### Environment

Create `server/.env` from `server/.env.example`:

```bash
PORT=4000
DATA_DIR=../data
SUPABASE_URL=
SUPABASE_SECRET_KEY=
ANTHROPIC_API_KEY=
ANTHROPIC_MODEL=claude-haiku-4-5-20251001
```

Leave the Supabase values empty to read `data/` directly. Leave the Anthropic key empty to use the template narrative. Restart the API after changing `.env`. Do not commit `.env`.

`SUPABASE_SERVICE_ROLE_KEY` is accepted in place of `SUPABASE_SECRET_KEY`.

### Supabase

Run these files in the Supabase SQL editor, in order:

1. `supabase/migrations/001_init.sql`
2. `supabase/migrations/002_storage.sql`

Set `SUPABASE_URL` and `SUPABASE_SECRET_KEY`, then:

```bash
npm run seed
```

The seed clears the six application tables and reloads school responses, session facts, grants, and evidence images. Run it only against the project intended for this application. Restart the API afterward. When both Supabase values are set, startup reports `source: supabase`.

## Data

`school_responses` is one row per school and reporting month: 2,300 schools across July, August, and September 2025. Each row stores district, block, whether PBL was conducted, whether evidence was submitted, class and subject text, enrollment for Classes 6, 7, and 8, and Science and Math attendance for each class.

`session_facts` is one row per school, month, grade (6, 7, or 8), and subject (Science or Math).

Grant tables:

- `grants` — id, donor, name, period, covered districts.
- `grant_finance` — budget line, approved units, monthly utilized, cumulative utilized, cumulative rate, and note.
- `grant_performance` — one row per grant per month: sampled schools, completion, evidence, enrollment, attendance, milestones, and report status.
- `evidence_assets` — photos, recognition images, and news clips. After seeding, `storage_path` is the public Storage URL.

| Grant | Districts |
|---|---|
| GRANT_AA_2025, Donor AA | T, G, AK, S |
| GRANT_BB_2025, Donor BB | K, AB, O, L |
| GRANT_CC_2025, Donor CC | J, E, I, F |

Activity photos are indexed in August. News clips and recognition images are indexed in September. July has finance and performance rows and no images.

Source files:

| Path | Contents |
|---|---|
| `data/pbl/` | July, August, and September school CSVs |
| `data/grants/` | Finance, performance, and the evidence index |
| `data/images/` | Nine synthetic evidence images |
| `web/` | Next.js App Router |
| `server/` | Express API |
| `supabase/migrations/` | Postgres schema and the evidence bucket |

Duplicate CSVs named `*_1` are ignored.

## Calculations

Filters are reporting month, district, block, grade, and subject. An empty district, block, grade, or subject means all values.

A school participates when PBL was conducted and, if a grade or subject is selected, that grade or subject was taught. "Not conducted" and "Not applicable" mean that slice was not run.

The review evidence rate is evidence submitted among schools that conducted PBL. The grant evidence rate is evidence submitted among all sampled schools. Both rates are labeled.

Enrollment is summed once per class in the filter. Selecting both subjects does not double-count students. Attendance is the sum of the session cells in the filter.

```text
attendance rate = attendance / (enrollment × subject sessions)
```

Both subjects use enrollment × 2. One subject uses enrollment × 1. Example: School AAKD, July 2025, code `SYN-264-AAKD`, enrollment 94, attendance 133, rate `133 / (94 × 2) = 70.7%`, band Behind.

Month-over-month change uses the same district, block, grade, and subject in the previous month and is shown in percentage points.

KPI cards follow every filter. The district table lists every district for that month, grade, and subject. The block table stays inside the selected district. With no district selected, the page shows the 12 weakest follow-up blocks and the 8 strongest blocks.

### Risk bands

| Rate | Band |
|---|---|
| 75% or higher | On Track |
| 60% up to 75% | Behind |
| 35% up to 60% | At Risk |
| below 35% | Critical |
| denominator is 0 | No data |

A district, block, or grant takes the weakest of participation, evidence, and attendance. The row states which indicators landed on that band. Follow-up means At Risk or Critical. High performing means all three are On Track. Behind is the watch list.

For grants, the evidence band uses evidence among all sampled schools. Grant AA in July 2025: 661 sampled schools, 515 conducted PBL (77.9%, On Track), 341 with evidence (51.6% of sampled schools, At Risk; 66.2% of participating schools, Behind), attendance 45.0% (At Risk), utilization 130 / 425 = 30.6% (Critical). Overall outcome is At Risk.

## Grant narrative

The template is built from the calculated facts. The draft paragraph stored in the source file is shown separately and is not reused as the generated section.

With **Use Claude** on, the API sends Claude a JSON object of names, counts, rates, milestones, finance notes, and evidence ids. The reply is two plain paragraphs. If the key is missing or the call fails, the page keeps the template and shows why.

The default model is `claude-haiku-4-5-20251001`. Set `ANTHROPIC_MODEL` to change it.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Row counts and data source (`csv` or `supabase`) |
| GET | `/api/meta/filters?month&district` | Months, districts, blocks, grades, and subjects |
| GET | `/api/review/dashboard` | KPI cards and month-over-month movement |
| GET | `/api/review/geographies` | District and block rows, with bands and a reason |
| GET | `/api/review/summary` | Discussion brief and copy-ready text |
| GET | `/api/grants` | Grants AA, BB, and CC, with their months |
| GET | `/api/grants/:grantId?month` | Grant fact panel |
| POST | `/api/grants/:grantId/narrative` | Template or Claude section |
| GET | `/api/evidence/files/:fileName` | Local image from `data/images` when Storage is not used |

Query values: `month=2025-07`, `2025-08`, or `2025-09`, plus optional `district`, `block`, `grade=6|7|8`, and `subject=Math|Science`.

## Hosting

The site and API are deployed on Vercel. Supabase holds the tables and images. The Supabase secret and the Anthropic key stay on the API project. The site only receives the public API address.

Row level security is enabled on every table. The API key bypasses those policies. The browser does not receive it. The `evidence` bucket is public because the images are synthetic.

Current scope is review, the monthly brief, and the grant section. The application does not include login, a saved action tracker, or a donor PDF export.
