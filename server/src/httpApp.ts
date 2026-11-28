import cors from "cors";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { buildGrantFacts, generateNarrative, listGrants } from "./domain/grants.js";
import { buildDashboard, rankGeographies } from "./domain/metrics.js";
import { buildSummary } from "./domain/summary.js";
import type { Dataset, Grade, ReviewFilters, Subject } from "./domain/types.js";

const MONTHS = new Set(["2025-07", "2025-08", "2025-09"]);
const SUBJECTS = new Set<Subject>(["Math", "Science"]);

function text(value: unknown): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

function readFilters(query: express.Request["query"]): ReviewFilters | { error: string } {
  const month = text(query.month) ?? "2025-09";
  if (!MONTHS.has(month)) return { error: "month must be 2025-07, 2025-08, or 2025-09" };
  const gradeText = text(query.grade);
  if (gradeText && !["6", "7", "8"].includes(gradeText)) return { error: "grade must be 6, 7, or 8" };
  const subjectText = text(query.subject);
  if (subjectText && !SUBJECTS.has(subjectText as Subject)) {
    return { error: "subject must be Math or Science" };
  }
  return {
    month,
    district: text(query.district),
    block: text(query.block),
    grade: gradeText ? (Number(gradeText) as Grade) : undefined,
    subject: subjectText as Subject | undefined,
  };
}

export function createApp(dataset: Dataset, dataDir: string) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const localFileUrl = (fileName: string): string | null => {
    const safeName = path.basename(fileName);
    const full = path.join(dataDir, "images", safeName);
    return fs.existsSync(full) ? `/api/evidence/files/${encodeURIComponent(safeName)}` : null;
  };

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      source: dataset.source,
      schools: dataset.responses.length,
      grants: dataset.grants.length,
      evidence: dataset.evidence.length,
    });
  });

  app.get("/api/meta/filters", (req, res) => {
    const month = text(req.query.month);
    const district = text(req.query.district);
    const monthRows = dataset.responses.filter((row) => !month || row.reportingMonth === month);
    const districtRows = monthRows.filter((row) => !district || row.district === district);
    const months = [...new Set(dataset.responses.map((row) => row.reportingMonth))].sort();
    const districts = [...new Set(monthRows.map((row) => row.district))].sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true }),
    );
    const blocks = [...new Set(districtRows.map((row) => row.block))].sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true }),
    );
    res.json({ months, districts, blocks, grades: [6, 7, 8], subjects: ["Math", "Science"] });
  });

  app.get("/api/review/dashboard", (req, res) => {
    const filters = readFilters(req.query);
    if ("error" in filters) {
      res.status(400).json(filters);
      return;
    }
    res.json(buildDashboard(dataset.responses, filters));
  });

  app.get("/api/review/geographies", (req, res) => {
    const filters = readFilters(req.query);
    if ("error" in filters) {
      res.status(400).json(filters);
      return;
    }
    res.json({
      districts: rankGeographies(dataset.responses, filters, "district"),
      blocks: rankGeographies(dataset.responses, filters, "block"),
      note: "District rows compare every district for the selected month, grade, and subject. Block rows stay inside the selected district when one is set. KPI cards on the dashboard follow every filter, including district and block.",
    });
  });

  app.get("/api/review/summary", (req, res) => {
    const filters = readFilters(req.query);
    if ("error" in filters) {
      res.status(400).json(filters);
      return;
    }
    res.json(buildSummary(dataset.responses, filters));
  });

  app.get("/api/grants", (_req, res) => {
    res.json({ grants: listGrants(dataset) });
  });

  app.get("/api/grants/:grantId", (req, res) => {
    const month = text(req.query.month) ?? "2025-09";
    if (!MONTHS.has(month)) {
      res.status(400).json({ error: "month must be 2025-07, 2025-08, or 2025-09" });
      return;
    }
    const facts = buildGrantFacts(dataset, req.params.grantId, month, localFileUrl);
    if (!facts) {
      res.status(404).json({ error: "No performance row for that grant and month." });
      return;
    }
    res.json(facts);
  });

  app.post("/api/grants/:grantId/narrative", async (req, res) => {
    const month = text(req.body?.month) ?? "2025-09";
    const useAi = Boolean(req.body?.useAi);
    if (!MONTHS.has(month)) {
      res.status(400).json({ error: "month must be 2025-07, 2025-08, or 2025-09" });
      return;
    }
    const facts = buildGrantFacts(dataset, req.params.grantId, month, localFileUrl);
    if (!facts) {
      res.status(404).json({ error: "No performance row for that grant and month." });
      return;
    }
    res.json(await generateNarrative(facts, useAi));
  });

  app.get("/api/evidence/files/:fileName", (req, res) => {
    const fileName = path.basename(req.params.fileName);
    const imagesDir = path.resolve(dataDir, "images");
    const full = path.resolve(imagesDir, fileName);
    const relative = path.relative(imagesDir, full);
    if (relative.startsWith("..") || path.isAbsolute(relative)) {
      res.status(400).json({ error: "Invalid file name." });
      return;
    }
    if (!fs.existsSync(full)) {
      res.status(404).json({ error: "Image file is not in data/images." });
      return;
    }
    res.sendFile(full);
  });

  return app;
}
