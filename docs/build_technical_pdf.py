"""Build the technical documentation PDF. Requires reportlab.

    pip install reportlab
    python3 docs/build_technical_pdf.py
"""

from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_JUSTIFY, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    HRFlowable,
    ListFlowable,
    ListItem,
    Paragraph,
    Preformatted,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

OUT = Path(__file__).resolve().parent / "PBL_Program_Intelligence_Technical_Documentation.pdf"
GREEN = colors.HexColor("#1d4336")
INK = colors.HexColor("#1c1914")
MUTED = colors.HexColor("#5e574c")
PAPER = colors.HexColor("#f7f3ea")
LINE = colors.HexColor("#d9cdb8")
ROW = colors.HexColor("#f3ecdf")


def styles():
    base = getSampleStyleSheet()
    base.add(ParagraphStyle(
        name="CoverKicker", fontName="Times-Bold", fontSize=9, textColor=colors.white,
        tracking=1.2, spaceAfter=8,
    ))
    base.add(ParagraphStyle(
        name="CoverTitle", fontName="Times-Bold", fontSize=26, leading=30,
        textColor=colors.white, spaceAfter=10,
    ))
    base.add(ParagraphStyle(
        name="CoverSub", fontName="Times-Roman", fontSize=12, leading=16,
        textColor=colors.HexColor("#e7f0ea"), spaceAfter=6,
    ))
    base.add(ParagraphStyle(
        name="H1", fontName="Times-Bold", fontSize=16, leading=20,
        textColor=GREEN, spaceBefore=14, spaceAfter=6,
    ))
    base.add(ParagraphStyle(
        name="H2", fontName="Times-Bold", fontSize=13, leading=16,
        textColor=INK, spaceBefore=10, spaceAfter=4,
    ))
    base.add(ParagraphStyle(
        name="Body", fontName="Times-Roman", fontSize=10.5, leading=14,
        textColor=INK, alignment=TA_JUSTIFY, spaceAfter=6,
    ))
    base.add(ParagraphStyle(
        name="BulletBody", fontName="Times-Roman", fontSize=10.5, leading=14,
        textColor=INK, alignment=TA_LEFT,
    ))
    base.add(ParagraphStyle(
        name="Small", fontName="Times-Italic", fontSize=9, leading=12,
        textColor=MUTED, spaceAfter=8,
    ))
    base.add(ParagraphStyle(
        name="Cell", fontName="Times-Roman", fontSize=8.5, leading=11, textColor=INK,
    ))
    base.add(ParagraphStyle(
        name="CellHead", fontName="Times-Bold", fontSize=8.5, leading=11, textColor=colors.white,
    ))
    base.add(ParagraphStyle(
        name="CodeBlock", fontName="Courier", fontSize=8, leading=10.5,
        textColor=INK, backColor=PAPER, borderPadding=4, spaceAfter=8,
    ))
    return base


S = styles()


def p(text, style="Body"):
    return Paragraph(text, S[style])


def bullets(items):
    flow = []
    for item in items:
        flow.append(ListItem(Paragraph(item, S["BulletBody"]), leftIndent=8))
    return ListFlowable(flow, bulletType="bullet", start="•", leftIndent=14, spaceAfter=6)


def table(headers, rows, widths):
    head = [Paragraph(h, S["CellHead"]) for h in headers]
    body = [[Paragraph(str(cell), S["Cell"]) for cell in row] for row in rows]
    data = [head, *body]
    tbl = Table(data, colWidths=widths, repeatRows=1)
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), GREEN),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("BACKGROUND", (0, 1), (-1, -1), colors.white),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, ROW]),
        ("GRID", (0, 0), (-1, -1), 0.3, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]))
    return tbl


def header_footer(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(GREEN)
    canvas.rect(0, A4[1] - 12 * mm, A4[0], 12 * mm, fill=1, stroke=0)
    canvas.setFillColor(colors.white)
    canvas.setFont("Times-Roman", 8)
    canvas.drawString(18 * mm, A4[1] - 7.5 * mm, "PBL Program Intelligence  ·  Technical documentation")
    canvas.drawRightString(A4[0] - 18 * mm, A4[1] - 7.5 * mm, "Synthetic assessment data")
    canvas.setFillColor(MUTED)
    canvas.setFont("Times-Roman", 8)
    canvas.drawString(18 * mm, 10 * mm, "Mantra4Change prework  ·  not an official monitoring record")
    canvas.drawRightString(A4[0] - 18 * mm, 10 * mm, f"Page {doc.page}")
    canvas.restoreState()


def build():
    doc = SimpleDocTemplate(
        str(OUT),
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=20 * mm,
        bottomMargin=16 * mm,
        title="PBL Program Intelligence — Technical Documentation",
        author="PBL Program Intelligence",
    )
    story = []
    story.append(p("MANTRA4CHANGE PREWORK", "H2"))
    story.append(Paragraph("PBL Program Intelligence", ParagraphStyle(
        "DocTitle", parent=S["H1"], fontSize=22, leading=26, spaceBefore=0, textColor=GREEN,
    )))
    story.append(p(
        "Technical documentation for the program review workspace and the grant reporting assistant. "
        "Next.js, Express on Node.js, Supabase Postgres, and an optional Claude narrative."
    ))
    story.append(p(
        "All school codes, districts, finance units, writeups, and images are synthetic assessment material. "
        "They are not official monitoring, donor, finance, or media records.",
        "Small",
    ))
    story.append(p("1. Verdict", "H1"))
    story.append(p(
        "The application meets the required assignment. A program user can filter three months of school responses, "
        "see participation, evidence, and attendance with a code-based risk label, compare districts and blocks, "
        "prepare a discussion brief, and assemble a grant section from finance, outcomes, milestones, and evidence. "
        "Claude may rewrite that section. The numbers do not depend on Claude."
    ))
    story.append(p(
        "It is a local product. There is no public demo URL in this build, no login, and no saved action tracker. "
        "Supabase is implemented and seeded by script. If the service-role key is absent, Express reads the same CSVs directly."
    ))

    story.append(p("2. Assignment coverage", "H1"))
    story.append(table(
        ["Item", "Status", "Where"],
        [
            ["Filters: month, district, block, grade, subject", "Done", "/review"],
            ["Dashboard KPIs and month-over-month movement", "Done", "GET /api/review/dashboard"],
            ["High and low performing districts and blocks", "Done", "Geography tables"],
            ["Risk bands in code, not in the model", "Done", "server/src/domain/risk.ts"],
            ["Grant facts, evidence, and narrative", "Done", "/grants"],
            ["Tier 2 discussion brief and copy export", "Done", "/review/prepare"],
            ["Narrative still works with AI off", "Done", "Template path"],
            ["Next.js, Express, Supabase schema and seed", "Done", "web/, server/, supabase/"],
            ["Tier 3 action tracker", "Not built", "Optional"],
            ["Hosted demo URL", "Not in this build", "Publish separately"],
        ],
        [78 * mm, 28 * mm, 68 * mm],
    ))
    story.append(Spacer(1, 4 * mm))
    story.append(p(
        "September 2025, all districts, both subjects: 2,300 schools, 92.1% participation (On Track), "
        "81.8% evidence among schools that conducted PBL (On Track), 60.6% attendance (Behind). "
        "Versus August those rates moved about +9.6, +8.4, and +8.5 percentage points. July has no baseline."
    ))

    story.append(p("3. What the product does", "H1"))
    story.append(p("Review", "H2"))
    story.append(p(
        "The Review screen is the monthly meeting view. Filters change the request to Express. "
        "Cards show schools in the slice, how many conducted PBL, participation, evidence submissions, "
        "enrollment, summed session attendance, and the attendance rate. A line under the cards states "
        "the percentage-point move since the previous month for participation, attendance, and evidence."
    ))
    story.append(p("Prepare", "H2"))
    story.append(p(
        "Prepare uses the same filters and returns a brief: achievements that are On Track or that improved "
        "by at least one percentage point, the three month-over-month lines, risks, up to five priority "
        "geographies, and discussion questions. Copy summary writes that brief as plain text."
    ))
    story.append(p("Grants", "H2"))
    story.append(p(
        "Grants is the donor section. The user picks Grant AA, BB, or CC and a month. The page shows "
        "completion, evidence of all sampled schools, evidence of participating schools, attendance, "
        "cumulative utilization, budget lines, milestones, and the images indexed for that grant and month. "
        "Use Claude writes two paragraphs from those figures. Turning it off restores the template. "
        "The file's original draft stays collapsed and is not treated as generated text."
    ))

    story.append(p("4. Architecture", "H1"))
    story.append(p(
        "Next.js renders. Express decides. Supabase stores, when configured. The browser never sees the "
        "service-role key or the Anthropic key, and it never sends raw CSV rows to a model."
    ))
    story.append(Preformatted(
        "data/ CSVs and images\n"
        "    |\n"
        "    +-- seed script --> Supabase Postgres + Storage\n"
        "    |\n"
        "    +-- Express loads CSV, or Supabase if both keys are set\n"
        "            |\n"
        "            +-- risk.ts + metrics.ts     facts and bands\n"
        "            +-- summary.ts               discussion brief\n"
        "            +-- grants.ts                facts, template, Claude\n"
        "                        |\n"
        "                        v\n"
        "                 Next.js /review  /review/prepare  /grants",
        S["CodeBlock"],
    ))
    story.append(table(
        ["Path", "Responsibility"],
        [
            ["web/", "Next.js App Router. No business math."],
            ["server/src/domain/", "Parse, risk, metrics, summary, grants, Claude."],
            ["server/src/app.ts", "HTTP routes and image serving."],
            ["server/src/seed.ts", "Clears and reloads Supabase. Uploads images."],
            ["server/src/loadSupabase.ts", "Reads seeded tables into the same model."],
            ["supabase/migrations/", "Tables, RLS, evidence bucket."],
            ["data/pbl, data/grants, data/images", "The three months, grant files, and nine images."],
        ],
        [58 * mm, 116 * mm],
    ))

    story.append(p("5. Data model", "H1"))
    story.append(p(
        "school_responses holds one row per school per month: 2,300 schools across July, August, and "
        "September 2025. Columns include district, block, whether PBL was conducted, whether evidence "
        "was submitted, raw class and subject text, enrollment for Classes 6, 7, and 8, and Science and "
        "Math attendance for each class. source_risk_status is stored and ignored by the classifier."
    ))
    story.append(p(
        "session_facts is the grade and subject grain: six rows per school-month, for grades 6, 7, and 8 "
        "and subjects Science and Math. The seed writes this table. At request time Express applies the "
        "same grain in metrics.ts from the school row, so CSV mode and Supabase mode share one tested function."
    ))
    story.append(p(
        "grants, grant_finance, grant_performance, and evidence_assets come from the three grant CSVs. "
        "Finance is unique on grant, month, and budget line. Performance is unique on grant and month. "
        "Evidence rows point at a file in data/images and, after seed, at a public Storage URL."
    ))
    story.append(table(
        ["Grant", "Covered districts"],
        [
            ["GRANT_AA_2025, Donor AA", "T, G, AK, S"],
            ["GRANT_BB_2025, Donor BB", "K, AB, O, L"],
            ["GRANT_CC_2025, Donor CC", "J, E, I, F"],
        ],
        [70 * mm, 104 * mm],
    ))
    story.append(Spacer(1, 3 * mm))
    story.append(p(
        "Activity photos are indexed in August. News clips and recognition images are indexed in September. "
        "July has finance and outcomes and no image. Duplicate CSVs whose names end in _1 are not loaded. "
        "Row level security is on for every table. No anonymous policy is granted. The service role bypasses RLS."
    ))

    story.append(p("6. Calculations", "H1"))
    story.append(p("Who is in the slice", "H2"))
    story.append(bullets([
        "Month, district, and block decide which school responses are included. An empty district or block means all.",
        "A school participates when PBL was conducted and, if a grade or subject is selected, that grade or subject was taught.",
        "Evidence count is participating schools that also marked evidence Yes.",
        "Evidence rate is that count divided by participating schools. Schools that did not run PBL are outside the denominator.",
    ]))
    story.append(p("Enrollment and attendance", "H2"))
    story.append(p(
        "Enrollment is summed once per class in the filter. Selecting both subjects does not double-count students. "
        "Attendance is the sum of the session cells in the filter. The rate is:"
    ))
    story.append(Preformatted(
        "attendance rate = attendance / (enrollment x subject sessions)\n"
        "two subjects  -> denominator is enrollment x 2\n"
        "one subject   -> denominator is enrollment x 1",
        S["CodeBlock"],
    ))
    story.append(p(
        "School AAKD in July, code SYN-264-AAKD, is the fixture. Enrollment is 27 + 35 + 32 = 94. "
        "Session attendance is 17 + 18 + 24 + 22 + 26 + 26 = 133. The rate is 133 / (94 x 2) = 0.7074, "
        "which is Behind. The unit test loads the real July CSV and checks this row."
    ))
    story.append(p(
        "Month-over-month deltas use the same district, block, grade, and subject and are expressed in "
        "percentage points. July returns null for every delta."
    ))
    story.append(p(
        "KPI cards honor every filter, including district and block. The district ranking still lists every "
        "district for the month, grade, and subject, so the selected district can be compared with the rest. "
        "Block ranking is limited to the selected district. With no district selected, the page shows the "
        "12 weakest follow-up blocks and 8 strongest blocks instead of all 395."
    ))

    story.append(p("7. Risk rules", "H1"))
    story.append(p(
        "classifyRate in server/src/domain/risk.ts is the only classifier. The CSV risk column is not used for labels."
    ))
    story.append(table(
        ["Rate", "Band"],
        [
            ["75% or higher", "On Track"],
            ["60% up to, but not including, 75%", "Behind"],
            ["35% up to, but not including, 60%", "At Risk"],
            ["Below 35%", "Critical"],
            ["Null, because the denominator was zero", "No data"],
        ],
        [90 * mm, 84 * mm],
    ))
    story.append(Spacer(1, 3 * mm))
    story.append(p(
        "A geography or grant takes the weakest of participation, evidence, and attendance. No data is skipped "
        "unless every indicator is No data. The sentence on each row names the indicators that fell on that "
        "weakest band. Follow-up means At Risk or Critical. High performing means all three are On Track. "
        "Behind is shown as a watch list."
    ))
    story.append(p("Grant AA, July 2025, checked against the school rows", "H2"))
    story.append(bullets([
        "661 sampled schools in Districts T, G, AK, and S. 515 conducted PBL. Completion 77.9%, On Track.",
        "341 submitted evidence. 51.6% of all sampled schools (At Risk) and 66.2% of participating schools (Behind).",
        "Enrollment 115,517. Attendance 103,997. Rate 103997 / (115517 x 2) = 45.0%, At Risk.",
        "Weakest outcome band is At Risk, matching the performance file.",
        "Utilization is 130 of 425 approved units, 30.6%, Critical.",
    ]))
    story.append(p(
        "The two evidence percentages answer different questions. The dashboard asks how many schools that "
        "ran PBL also sent evidence. The grant file asks how many sampled schools sent evidence. Both are labeled."
    ))

    story.append(p("8. Claude and the fallback", "H1"))
    story.append(p(
        "The preferred order is deterministic calculation, then a structured fact object, then an optional narrative. "
        "Dashboard metrics, risk labels, the discussion brief, and the grant fact panel never call a model."
    ))
    story.append(p(
        "POST /api/grants/:grantId/narrative accepts month and useAi. When useAi is false, the handler fills a "
        "template from the fact object. When useAi is true, Express calls the Anthropic Messages API with "
        "ANTHROPIC_MODEL, default claude-haiku-4-5-20251001. The user message is JSON: grant name, donor, "
        "districts, counts, formatted rates, milestones, finance notes, and evidence ids. The draft paragraph "
        "from the CSV is not included."
    ))
    story.append(p(
        "The system prompt requires two paragraphs of plain sentences, forbids a title and markdown, and forbids "
        "any district, milestone, photo, or figure that is not in the JSON. toPlainProse still strips headings "
        "and bullets if the model adds them. The page shows the paragraphs first and a short note under them: "
        "which model wrote the section from the figures below."
    ))
    story.append(p(
        "If the key is missing, the balance is empty, or the HTTP call fails, mode is template_fallback and the "
        "note explains why. The fact panel stays filled. Checking Use Claude on the Grants page sends the request. "
        "Unchecking it requests the template again."
    ))

    story.append(p("9. HTTP API", "H1"))
    story.append(table(
        ["Method and path", "Returns"],
        [
            ["GET /api/health", "ok, source csv or supabase, row counts"],
            ["GET /api/meta/filters", "months, districts, blocks, grades, subjects"],
            ["GET /api/review/dashboard", "KPIs, bands, movement"],
            ["GET /api/review/geographies", "district and block rows with reasons"],
            ["GET /api/review/summary", "brief sections and copyText"],
            ["GET /api/grants", "AA, BB, CC and their months"],
            ["GET /api/grants/:id?month", "fact panel, finance, evidence URLs"],
            ["POST /api/grants/:id/narrative", "template or Claude text, plus sources"],
            ["GET /api/evidence/files/:name", "PNG from data/images, basename only"],
        ],
        [68 * mm, 106 * mm],
    ))
    story.append(Spacer(1, 3 * mm))
    story.append(p(
        "Month must be 2025-07, 2025-08, or 2025-09. Grade must be 6, 7, or 8. Subject must be Math or Science. "
        "Empty filter values mean all."
    ))

    story.append(p("10. How to run", "H1"))
    story.append(Preformatted(
        "npm install\n"
        "npm install --prefix server\n"
        "npm install --prefix web\n"
        "cp server/.env.example server/.env\n"
        "npm run dev",
        S["CodeBlock"],
    ))
    story.append(p(
        "The site is http://localhost:3000 and the API is http://localhost:4000. npm test does not need "
        "Supabase or Claude. To load Supabase, run both SQL files in supabase/migrations, set SUPABASE_URL "
        "and SUPABASE_SERVICE_ROLE_KEY, then npm run seed, and restart the API. ANTHROPIC_API_KEY is optional. "
        "Do not commit server/.env."
    ))

    story.append(p("11. Tests", "H1"))
    story.append(bullets([
        "Band edges at 75%, 60%, 35%, and a null rate.",
        "AAKD attendance on a fixture and on the real July CSV.",
        "Evidence denominator excludes a non-participating school.",
        "A grade filter drops a school that did not teach that grade.",
        "July movement is null. August is compared with July.",
        "The July brief says there is no prior month.",
        "The template cites 77.9%, 51.6%, and 45.0% and does not copy the source draft.",
        "useAi false does not call Claude. A missing key falls back to the template.",
        "Markdown from a model reply is reduced to plain prose.",
    ]))

    story.append(p("12. Assumptions", "H1"))
    story.append(bullets([
        "Dashboard evidence uses participating schools. The grant file uses all sampled schools. Both are shown.",
        "Zero attendance cells are included. That is how the CSV attendance rate was derived.",
        "Class and subject text is parsed by the tokens 6, 7, 8, Math, and Science.",
        "July is the first month, so there is no June comparison.",
        "Grant outcome counts are the performance-file rollup. They match a fresh sum of the covered districts for completion, enrollment, and attendance.",
        "Timestamps are stored as UTC. Finance units are the synthetic units in the file, not a currency.",
        "Monthly utilization is the sum of cumulative utilized units divided by the sum of approved units.",
    ]))

    story.append(p("13. Production notes and limits", "H1"))
    story.append(p(
        "Keep the service-role key and the Anthropic key on the API host. The evidence bucket is public only "
        "because the images are synthetic. Real student photos need a private bucket, signed URLs, and a "
        "retention rule. Six thousand nine hundred rows fit in one process. A larger extract should roll up "
        "in SQL. Generated text is not stored. A production system should save the fact JSON, model name, "
        "and requester. Add authentication before the API leaves a laptop. CORS is open for the local Next.js app."
    ))
    story.append(p(
        "Not built, and called out so a review does not have to discover it: login, a saved action tracker "
        "with owner and due date, a PDF or DOCX export of the donor section, and a hosted URL. The copy "
        "button is the Tier 2 export. This PDF is the engineering document, not a donor deliverable."
    ))

    story.append(p("14. Live review script", "H1"))
    story.append(bullets([
        "Show one school row and the six session facts behind a grade and subject filter.",
        "Open September, then Class 6 and Science. Enrollment and attendance change because the denominator changed.",
        "Read a follow-up reason aloud. The band came from classifyRate.",
        "Open a grant with Claude off. Facts, finance, milestones, and images are already there.",
        "Turn Claude on, then off. The facts remain. If the key is removed, the template remains.",
        "If asked to change a threshold, edit classifyRate and rerun npm test.",
    ]))
    story.append(HRFlowable(width="100%", thickness=0.4, color=LINE, spaceBefore=8))
    story.append(p(
        "Companion file: README.md at the repository root. Regenerate this PDF with python3 docs/build_technical_pdf.py.",
        "Small",
    ))

    doc.build(story, onFirstPage=header_footer, onLaterPages=header_footer)
    print(OUT)


if __name__ == "__main__":
    build()
