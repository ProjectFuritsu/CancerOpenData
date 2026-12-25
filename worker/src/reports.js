// POST /v2/reports: anyone can report wrong or old data. Nothing here can read a report:
// reading, changing and deleting are only in the admin Worker (worker/admin/).
// Never log the request body or the IP address.
import { CORS, error, json } from "./http.js";

export const REPORT_RULES = { minLength: 10, maxLength: 1000, maxBodyBytes: 16 * 1024 };

const METHODS = { "Access-Control-Allow-Methods": "POST, OPTIONS" };
const FIELD = /^[A-Za-z][A-Za-z0-9_.[\]]{0,99}$/; // a field path, like branches[0].contacts
const SHAPE = 'Send { "reportItem": { "dataset", "id", "field" (optional) }, "reportDetails" }.';

const fail = (status, message, extra = {}) => error(status, message, {}, { ...METHODS, ...extra });
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const onlyKeys = (o, allowed) => Object.keys(o).every((k) => allowed.includes(k));

// One IPv6 user usually has a whole /64 block, so limit by block, not by single address.
export function rateKey(ip) {
  if (!ip) return "unknown";
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.toLowerCase().split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  const groups = tail === undefined
    ? start
    : [...start, ...Array(Math.max(0, 8 - start.length - end.length)).fill("0"), ...end];
  return groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":");
}

// Reads at most `max` bytes, so a huge body is never held in memory. Returns null when too big.
async function readText(request, max) {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

async function loadAsset(url, env, path) {
  const res = await env.ASSETS.fetch(new URL(path, url.origin));
  if (!res.ok) throw new Error(`${path} returned ${res.status}`);
  return res.json();
}

// Returns a message when the dataset or the record doesn't exist in the live v2 data.
async function findProblem(url, env, { dataset, id }) {
  const { datasets } = await loadAsset(url, env, "/v2/index.json");
  const entry = datasets.find((d) => d.name === dataset);
  if (!entry) return `reportItem.dataset must be one of: ${datasets.map((d) => d.name).join(", ")}.`;
  const records = Object.values(await loadAsset(url, env, entry.data)).find(Array.isArray) ?? [];
  return records.some((r) => r.id === id) ? null : `reportItem.id ${id} is not in ${dataset}.`;
}

export async function handleReports(request, env, url) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: { ...CORS, ...METHODS } });
  }
  if (request.method !== "POST" || url.pathname !== "/v2/reports") {
    return fail(401, "Reports are private. Only POST /v2/reports is open to everyone.");
  }
  // Without its database or rate limit, this route stays closed.
  if (!env.DB || !env.REPORT_LIMIT) return fail(503, "Reports are not available right now.");

  const { success } = await env.REPORT_LIMIT.limit({ key: rateKey(request.headers.get("CF-Connecting-IP")) });
  if (!success) return fail(429, "Too many reports. Please wait a minute and try again.", { "Retry-After": "60" });

  if (!/^application\/json\s*(;|$)/i.test(request.headers.get("Content-Type") ?? "")) {
    return fail(415, "Send JSON with the header Content-Type: application/json.");
  }
  const text = await readText(request, REPORT_RULES.maxBodyBytes);
  if (text === null) return fail(413, "The report is too big.");

  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return fail(400, "The body is not valid JSON.");
  }
  if (!isObject(body) || !onlyKeys(body, ["reportItem", "reportDetails"])) return fail(400, SHAPE);
  const item = body.reportItem;
  if (!isObject(item) || !onlyKeys(item, ["dataset", "id", "field"])) return fail(400, SHAPE);
  if (typeof item.dataset !== "string") return fail(400, "reportItem.dataset must be text.");
  if (!Number.isSafeInteger(item.id)) return fail(400, "reportItem.id must be a whole number.");
  const field = item.field ?? null;
  if (field !== null && (typeof field !== "string" || !FIELD.test(field))) {
    return fail(400, "reportItem.field must be a field name, like contacts or branches[0].contacts.");
  }
  // Remove NUL characters: SQLite's length() stops at the first one.
  const details = typeof body.reportDetails === "string" ? body.reportDetails.replaceAll("\0", "").trim() : "";
  const length = [...details].length; // characters, as SQLite counts them
  if (length < REPORT_RULES.minLength || length > REPORT_RULES.maxLength) {
    return fail(400, `reportDetails must be ${REPORT_RULES.minLength} to ${REPORT_RULES.maxLength} characters.`);
  }
  const problem = await findProblem(url, env, item);
  if (problem) return fail(400, problem);

  const row = await env.DB
    .prepare("INSERT INTO reports (dataset, record_id, field, details, created_at) VALUES (?1, ?2, ?3, ?4, ?5) RETURNING report_id")
    .bind(item.dataset, item.id, field, details, new Date().toISOString())
    .first();
  return json(201, { reportID: row.report_id }, METHODS);
}
