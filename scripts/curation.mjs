// Builds /curation.json: how the data is curated and what the web does and doesn't give.
//   - counted from data-v2/: records, where the sources come from (by website kind),
//     how many values are given per field, and the hardest fields to fill
//   - written by hand in docs/curation.json: the process, rules, realities and open problems
// It is for the people who curate and build on the data, not for patients.
// build-site.mjs calls buildCuration(); run it alone to print the JSON:
//   node scripts/curation.mjs
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { empty, WHERE } from "./where-to-look.mjs";

const DATA_V2 = "data-v2";
const NOTES = join("docs", "curation.json");
const HARD = 0.5; // a field is "hard" when less than half of its values are given

// Kind of website a source URL is on, by domain. First match wins.
const KINDS = [
  ["government website", /(^|\.)gov\.ph$/],
  ["Facebook", /(^|\.)facebook\.com$/],
  ["doctor booking site", /(^|\.)(seriousmd\.com|nowserving\.ph)$/],
  ["news site", /(^|\.)(sunstar\.com\.ph|mindanews\.com|tribune\.net\.ph|davaocatholicherald\.com|inquirer\.net|philstar\.com|pna\.gov\.ph)$/],
  ["shared file (Google Drive)", /(^|\.)drive\.google\.com$/],
  ["law library", /(^|\.)lawphil\.net$/],
];
export function sourceKind(url) {
  let host;
  try { host = new URL(url).hostname.toLowerCase(); } catch { return "not a link"; }
  for (const [kind, re] of KINDS) if (re.test(host)) return kind;
  return "organization's own website";
}

// The list of records in a v2 data file: the one array next to $schema and meta.
const recordsOf = (data) => Object.entries(data).find(([k, v]) => k !== "meta" && Array.isArray(v))?.[1] ?? [];

// Counts given values per field path, e.g. "clinics[].contacts". Lists count as one value
// (given when not empty); objects inside lists are walked too.
function fieldCounts(records) {
  const counts = new Map();
  const add = (path, given) => {
    const c = counts.get(path) ?? { given: 0, total: 0 };
    c.total++; if (given) c.given++;
    counts.set(path, c);
  };
  const walk = (obj, prefix) => {
    for (const [k, v] of Object.entries(obj)) {
      const path = prefix + k;
      add(path, !empty(v));
      if (Array.isArray(v)) for (const x of v) if (x && typeof x === "object" && !Array.isArray(x)) walk(x, `${path}[].`);
    }
  };
  for (const r of records) walk(r, "");
  return counts;
}

function sourcesIn(obj, out = []) {
  if (Array.isArray(obj)) obj.forEach((x) => sourcesIn(x, out));
  else if (obj && typeof obj === "object") {
    for (const [k, v] of Object.entries(obj)) {
      if (k === "sources" && Array.isArray(v)) out.push(...v.filter((s) => typeof s === "string"));
      else sourcesIn(v, out);
    }
  }
  return out;
}

const tally = (items) => Object.fromEntries(
  Object.entries(items.reduce((t, x) => ((t[x] = (t[x] ?? 0) + 1), t), {})).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])));

function datasetSummary(name, data) {
  const records = recordsOf(data);
  const sources = sourcesIn(records);
  const fields = [...fieldCounts(records)]
    .map(([field, { given, total }]) => ({ field, given, total, percent: Math.round((given / total) * 100) }))
    .sort((a, b) => a.percent - b.percent || a.field.localeCompare(b.field));
  return {
    name,
    title: data.meta?.title ?? name,
    coverage: data.meta?.coverage ?? null,
    lastUpdated: data.meta?.lastUpdated ?? null,
    records: records.length,
    sources: {
      total: sources.length,
      pdf: sources.filter((s) => /\.pdf($|[?#])/i.test(s)).length,
      byKind: tally(sources.map(sourceKind)),
      byWebsite: tally(sources.map((s) => { try { return new URL(s).hostname.replace(/^www\./, ""); } catch { return "not a link"; } })),
    },
    fields,
    hardestFields: fields
      .filter((f) => f.given / f.total < HARD)
      .map((f) => ({ ...f, whereToLook: WHERE[f.field.split(".").pop().replace("[]", "")] ?? "the official source" })),
  };
}

function readNotes() {
  const notes = JSON.parse(readFileSync(NOTES, "utf8"));
  for (const k of ["about", "process", "rules", "realities", "openProblems"]) {
    if (!(k in notes)) throw new Error(`${NOTES} has no "${k}"`);
  }
  return notes;
}

export function buildCuration({ version = null, dataUpdated = null } = {}) {
  const datasets = [];
  for (const folder of readdirSync(DATA_V2, { withFileTypes: true }).filter((d) => d.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    const file = readdirSync(join(DATA_V2, folder.name)).find((f) => f.endsWith(".json") && !f.endsWith(".schema.json"));
    if (file) datasets.push(datasetSummary(folder.name, JSON.parse(readFileSync(join(DATA_V2, folder.name, file), "utf8"))));
  }
  const all = datasets.flatMap((d) => d.fields);
  const given = all.reduce((n, f) => n + f.given, 0);
  const total = all.reduce((n, f) => n + f.total, 0);
  const { about, ...notes } = readNotes();
  return {
    name: "Cancer Open Data: how the data is curated",
    about,
    apiVersion: "v2",
    version,
    dataUpdated,
    counted: "Counts come from the v2 data at build time. A value is given when it is not null, empty text or an empty list. Source kinds are guessed from each link's website.",
    totals: {
      records: datasets.reduce((n, d) => n + d.records, 0),
      sources: datasets.reduce((n, d) => n + d.sources.total, 0),
      valuesGiven: given,
      values: total,
      percentGiven: total ? Math.round((given / total) * 100) : 0,
      sourcesByKind: tally(datasets.flatMap((d) => Object.entries(d.sources.byKind).flatMap(([k, n]) => Array(n).fill(k)))),
    },
    ...notes,
    datasets,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(buildCuration(), null, 2));
}
