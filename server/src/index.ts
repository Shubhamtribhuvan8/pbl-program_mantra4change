import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./httpApp.js";
import { loadDatasetFromCsv } from "./domain/parse.js";
import { loadDatasetFromSupabase } from "./loadSupabase.js";
import { supabaseCredentials } from "./supabaseEnv.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const dataDir = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(root, "data");

const supabase = supabaseCredentials();

const dataset = supabase
  ? await loadDatasetFromSupabase(supabase.url, supabase.key)
  : loadDatasetFromCsv(dataDir);

const app = createApp(dataset, dataDir);

if (!process.env.VERCEL) {
  const port = Number(process.env.PORT || 4000);
  app.listen(port, () => {
    console.log(
      `PBL API listening on http://localhost:${port} (${dataset.source}, ${dataset.responses.length} school rows)`,
    );
  });
}

export default app;
export { express };
