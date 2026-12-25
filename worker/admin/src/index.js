// Admin for user reports. Cloudflare Access asks for a login in front of this Worker, and the
// Worker checks the Access login token again on every request, so it stays closed if Access is
// ever turned off or set up wrong. No CORS headers: other websites can't read it.
// Never log report details.
import { createRemoteJWKSet, jwtVerify } from "jose";
import { PAGE, SCRIPT } from "./page.js";

const STATUSES = ["new", "checking", "fixed", "rejected"];
const KEEP_DAYS = { resolved: 90, open: 365 };
const DAY = 24 * 60 * 60 * 1000;

const HEADERS = {
  "Cache-Control": "no-store",
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

const send = (body, type, status = 200) =>
  new Response(body, { status, headers: { ...HEADERS, "Content-Type": `${type}; charset=utf-8` } });
const json = (status, body) => send(JSON.stringify(body, null, 2), "application/json", status);
const error = (status, message) => json(status, { error: { status, message } });

const keySets = new Map(); // team domain -> its public keys (jose caches them)

async function hasSession(request, env) {
  const team = env.ACCESS_TEAM_DOMAIN;
  const audience = env.ACCESS_AUD;
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!team || !audience || !token) return false;
  try {
    if (!keySets.has(team)) keySets.set(team, createRemoteJWKSet(new URL("/cdn-cgi/access/certs", team)));
    await jwtVerify(token, keySets.get(team), {
      issuer: team,
      audience,
      algorithms: ["RS256"],
      requiredClaims: ["exp"],
    });
    return true;
  } catch (e) {
    console.warn("Access token refused:", e?.code ?? e?.name);
    return false;
  }
}

// Stored in UTC, shown in Philippine time (UTC+8, no daylight saving).
const manila = (iso) =>
  iso && new Date(Date.parse(iso) + 8 * 60 * 60 * 1000).toISOString().replace(/\.\d+Z$/, "+08:00");

const toReport = (r) => ({
  reportID: r.report_id,
  reportItem: { dataset: r.dataset, id: r.record_id, field: r.field },
  reportDetails: r.details,
  status: r.status,
  timestamps: {
    createdAt: manila(r.created_at),
    updatedAt: manila(r.updated_at),
    resolvedAt: manila(r.resolved_at),
  },
});

// GET /v2/reports?status=new&limit=50&before=<reportID>, newest first.
async function list(url, env) {
  const status = url.searchParams.get("status");
  const limit = Number(url.searchParams.get("limit") ?? 50);
  const before = Number(url.searchParams.get("before") ?? Number.MAX_SAFE_INTEGER);
  if (status !== null && !STATUSES.includes(status)) return error(400, `status must be one of: ${STATUSES.join(", ")}.`);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) return error(400, "limit must be 1 to 100.");
  if (!Number.isSafeInteger(before) || before < 1) return error(400, "before must be a reportID.");
  const { results } = await env.DB
    .prepare("SELECT * FROM reports WHERE report_id < ?1 AND (?2 IS NULL OR status = ?2) ORDER BY report_id DESC LIMIT ?3")
    .bind(before, status, limit + 1)
    .all();
  const page = results.slice(0, limit);
  return json(200, {
    reports: page.map(toReport),
    nextBefore: results.length > limit ? page.at(-1).report_id : null,
  });
}

async function setStatus(request, env, id) {
  const body = await request.json().catch(() => null);
  if (!body || Object.keys(body).join() !== "status" || !STATUSES.includes(body.status)) {
    return error(400, `Send { "status" } with one of: ${STATUSES.join(", ")}.`);
  }
  // resolved_at is the first time it was closed. Opening it again clears it.
  const row = await env.DB
    .prepare(`UPDATE reports SET status = ?1, updated_at = ?2,
      resolved_at = CASE WHEN ?1 IN ('fixed', 'rejected') THEN COALESCE(resolved_at, ?2) END
      WHERE report_id = ?3 RETURNING *`)
    .bind(body.status, new Date().toISOString(), id)
    .first();
  return row ? json(200, toReport(row)) : error(404, "No such report.");
}

async function handle(request, env) {
  if (!(await hasSession(request, env))) return error(401, "Sign in first.");

  const url = new URL(request.url);
  const { method } = request;
  // A browser sends Origin with every change: refuse changes started by another website.
  if (method !== "GET") {
    const origin = request.headers.get("Origin");
    if (origin !== null && origin !== url.origin) return error(403, "Changes from other websites are not allowed.");
  }

  if (method === "GET" && url.pathname === "/") return send(PAGE, "text/html");
  if (method === "GET" && url.pathname === "/admin.js") return send(SCRIPT, "text/javascript");
  if (url.pathname === "/v2/reports") {
    return method === "GET" ? list(url, env) : error(405, "Use GET.");
  }
  const match = /^\/v2\/reports\/([1-9]\d{0,14})$/.exec(url.pathname);
  if (!match) return error(404, "Not found.");
  const id = Number(match[1]);

  if (method === "GET") {
    const row = await env.DB.prepare("SELECT * FROM reports WHERE report_id = ?1").bind(id).first();
    return row ? json(200, toReport(row)) : error(404, "No such report.");
  }
  if (method === "PATCH") return setStatus(request, env, id);
  if (method === "DELETE") {
    const row = await env.DB.prepare("DELETE FROM reports WHERE report_id = ?1 RETURNING report_id").bind(id).first();
    return row ? json(200, { deleted: id }) : error(404, "No such report.");
  }
  return error(405, "Use GET, PATCH or DELETE.");
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (e) {
      console.error("Unhandled error:", e?.stack || e);
      return error(500, "Internal error. Please try again later.");
    }
  },

  // Daily job: closed reports go 90 days after they were closed, open ones 1 year after they came in.
  async scheduled(event, env) {
    const cut = (days) => new Date(event.scheduledTime - days * DAY).toISOString();
    const { meta } = await env.DB
      .prepare("DELETE FROM reports WHERE resolved_at < ?1 OR (resolved_at IS NULL AND created_at < ?2)")
      .bind(cut(KEEP_DAYS.resolved), cut(KEEP_DAYS.open))
      .run();
    console.log(`Deleted ${meta.changes} old reports.`);
  },
};
