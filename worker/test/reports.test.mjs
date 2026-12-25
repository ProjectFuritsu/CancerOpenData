// Tests the reports: the public POST /v2/reports, the private admin Worker and the daily delete.
// Uses a real local D1 database in a temporary folder and login tokens signed with a test key.
// Run after worker.test.mjs, which builds dist/. Usage: npm test (in worker/)
import { getPlatformProxy, unstable_startWorker } from "wrangler";
import { generateKeyPair, exportJWK, SignJWT } from "jose";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

import api from "../src/index.js";
import { rateKey } from "../src/reports.js";
import admin from "../admin/src/index.js";
import { SCRIPT } from "../admin/src/page.js";

const here = dirname(fileURLToPath(import.meta.url));
const config = join(here, "..", "wrangler.jsonc");
const state = mkdtempSync(join(tmpdir(), "cod-reports-"));

let passed = 0;
async function test(name, fn) {
  try { await fn(); passed++; console.log(`PASS ${name}`); }
  catch (e) { console.error(`FAIL ${name}\n     ${e.message}`); process.exitCode = 1; }
}
const quiet = async (fn) => {
  const { warn, error, log } = console;
  console.warn = console.error = console.log = () => {};
  try { return await fn(); } finally { Object.assign(console, { warn, error, log }); }
};

const { env, dispose } = await getPlatformProxy({ configPath: config, persist: { path: join(state, "v3") } });
const DB = env.DB;
const sql = readFileSync(join(here, "..", "migrations", "0001_reports.sql"), "utf8").replace(/--.*$/gm, "");
for (const s of sql.split(";").filter((x) => x.trim())) await DB.prepare(s).run();
const clear = () => DB.prepare("DELETE FROM reports").run();
const count = () => DB.prepare("SELECT count(*) AS n FROM reports").first("n");

// ---- Public: POST /v2/reports ----
const ASSETS = {
  fetch: async (url) => {
    const { pathname } = new URL(url);
    if (pathname === "/v2/index.json") return Response.json({ datasets: [{ name: "Feeds", data: "/v2/Feeds/FeedsData.json" }] });
    if (pathname === "/v2/Feeds/FeedsData.json") return Response.json({ $schema: "x", meta: {}, feed: [{ id: 3 }] });
    return new Response(null, { status: 404 });
  },
};
const allow = { limit: async () => ({ success: true }) };
const good = { reportItem: { dataset: "Feeds", id: 3, field: "branches[0].contacts" }, reportDetails: "The phone number no longer works." };
const post = (body, { headers = {}, ...bindings } = {}) =>
  api.fetch(new Request("https://api.test/v2/reports", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  }), { ASSETS, DB, REPORT_LIMIT: allow, ...bindings });

await test("a good report is saved, and only its id comes back", async () => {
  const res = await post(good);
  assert.equal(res.status, 201);
  assert.equal(res.headers.get("access-control-allow-origin"), "*");
  assert.deepEqual(Object.keys(await res.json()), ["reportID"]);
  const row = await DB.prepare("SELECT * FROM reports").first();
  assert.equal(row.status, "new");
  assert.equal(row.details, good.reportDetails);
  assert.equal(row.field, "branches[0].contacts");
  assert.equal(row.resolved_at, null);
});

await test("bad reports are refused with 400 and nothing is saved", async () => {
  await clear();
  const item = good.reportItem;
  for (const [why, body] of Object.entries({
    "not JSON": "{oops",
    "null": null,
    "a list": [],
    "no item": { reportDetails: good.reportDetails },
    "extra key": { ...good, status: "fixed" },
    "extra item key": { ...good, reportItem: { ...item, name: "x" } },
    "unknown dataset": { ...good, reportItem: { ...item, dataset: "Nope" } },
    "built-in name as dataset": { ...good, reportItem: { ...item, dataset: "constructor" } },
    "unknown record": { ...good, reportItem: { ...item, id: 99 } },
    "id as text": { ...good, reportItem: { ...item, id: "3" } },
    "free text in field": { ...good, reportItem: { ...item, field: "call Juan 0917" } },
    "no details": { reportItem: item },
    "too short": { ...good, reportDetails: "  short   \n  " },
    "too long": { ...good, reportDetails: "x".repeat(1001) },
    "only NULs": { ...good, reportDetails: "\0".repeat(20) },
  })) {
    const res = await post(body);
    assert.equal(res.status, 400, why);
    assert.equal(typeof (await res.json()).error.message, "string", why);
  }
  assert.equal(await count(), 0);
});

await test("1,000 emoji are accepted: the limit counts characters, not bytes", async () => {
  assert.equal((await post({ ...good, reportDetails: "🎗".repeat(1000) })).status, 201);
});

await test("wrong content type is 415, a huge body is 413", async () => {
  assert.equal((await post(good, { headers: { "Content-Type": "text/plain" } })).status, 415);
  assert.equal((await post("x".repeat(20000))).status, 413);
});

await test("over the rate limit is 429, and the limit is per IP address", async () => {
  await clear();
  let key;
  const res = await post(good, {
    headers: { "CF-Connecting-IP": "203.0.113.7" },
    REPORT_LIMIT: { limit: async (o) => { key = o.key; return { success: false }; } },
  });
  assert.equal(res.status, 429);
  assert.equal(res.headers.get("retry-after"), "60");
  assert.equal(key, "203.0.113.7");
  assert.equal(await count(), 0);
});

await test("IPv6 addresses in one /64 block share a limit", async () => {
  assert.equal(rateKey("2001:db8:0:1::1"), rateKey("2001:db8:0:1:aaaa:bbbb:cccc:dddd"));
  assert.equal(rateKey("2001:db8::1"), rateKey("2001:0DB8:0000:0000:1:2:3:4"));
  assert.notEqual(rateKey("2001:db8:0:1::1"), rateKey("2001:db8:0:2::1"));
});

await test("without a database or a rate limit, reports are closed (503)", async () => {
  assert.equal((await post(good, { DB: undefined })).status, 503);
  assert.equal((await post(good, { REPORT_LIMIT: undefined })).status, 503);
});

await test("the public API can't read, change or delete reports", async () => {
  await clear();
  const { reportID } = await (await post(good)).json();
  for (const path of ["/v2/reports", "/v2/reports/", `/v2/reports/${reportID}`]) {
    for (const method of ["GET", "HEAD", "PUT", "PATCH", "DELETE"]) {
      const res = await api.fetch(new Request(`https://api.test${path}`, { method }), { ASSETS, DB, REPORT_LIMIT: allow });
      assert.equal(res.status, 401, `${method} ${path}`);
      assert.doesNotMatch(await res.text(), /phone number/);
    }
  }
  assert.equal(await count(), 1);
});

// ---- Admin: login check ----
const TEAM = "https://test-team.cloudflareaccess.com";
const AUD = "a".repeat(64);
const { publicKey, privateKey } = await generateKeyPair("RS256");
const other = await generateKeyPair("RS256");
const jwk = { ...(await exportJWK(publicKey)), kid: "k1", alg: "RS256", use: "sig" };
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) =>
  String(input?.url ?? input) === `${TEAM}/cdn-cgi/access/certs` ? Response.json({ keys: [jwk] }) : realFetch(input, init);

const token = ({ iss = TEAM, aud = AUD, exp = "5m", key = privateKey } = {}) => {
  const jwt = new SignJWT({ email: "tester@example.com" }).setProtectedHeader({ alg: "RS256", kid: "k1" }).setIssuer(iss).setAudience(aud).setIssuedAt();
  return (exp ? jwt.setExpirationTime(exp) : jwt).sign(key);
};
const session = await token();
const adminEnv = { DB, ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD };
const ask = (path, { method = "GET", body, jwt = session, headers = {}, env: e = adminEnv } = {}) =>
  admin.fetch(new Request(`https://admin.test${path}`, {
    method,
    headers: { ...(jwt ? { "Cf-Access-Jwt-Assertion": jwt } : {}), ...headers },
    body: body && JSON.stringify(body),
  }), e);

await test("admin: every route is 401 without a valid login", () => quiet(async () => {
  const none = `${btoa('{"alg":"none"}')}.${btoa(JSON.stringify({ iss: TEAM, aud: AUD, exp: 9999999999 }))}.`.replaceAll("=", "");
  const bad = {
    "no token": null,
    "not a token": "abc",
    "unsigned token": none,
    "other app": await token({ aud: "b".repeat(64) }),
    "other team": await token({ iss: "https://evil.cloudflareaccess.com" }),
    "expired": await token({ exp: Math.floor(Date.now() / 1000) - 60 }),
    "no end time": await token({ exp: null }),
    "wrong key": await token({ key: other.privateKey }),
  };
  for (const [why, jwt] of Object.entries(bad)) {
    for (const [method, path] of [["GET", "/"], ["GET", "/admin.js"], ["GET", "/v2/reports"], ["GET", "/v2/reports/1"], ["PATCH", "/v2/reports/1"], ["DELETE", "/v2/reports/1"]]) {
      assert.equal((await ask(path, { method, jwt })).status, 401, `${why}: ${method} ${path}`);
    }
  }
}));

await test("admin: stays closed when the Access settings are empty", async () => {
  assert.equal((await ask("/v2/reports", { env: { ...adminEnv, ACCESS_AUD: "" } })).status, 401);
  assert.equal((await ask("/v2/reports", { env: { ...adminEnv, ACCESS_TEAM_DOMAIN: "" } })).status, 401);
});

// ---- Admin: with a session ----
await test("admin: a report has the agreed shape, in Philippine time, with no CORS", async () => {
  await clear();
  await DB.prepare("INSERT INTO reports (dataset, record_id, details, created_at) VALUES ('Feeds', 3, 'The link is dead.', '2026-12-25T18:30:00.000Z')").run();
  const res = await ask("/v2/reports");
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("access-control-allow-origin"), null);
  assert.equal(res.headers.get("cache-control"), "no-store");
  const { reports, nextBefore } = await res.json();
  assert.equal(nextBefore, null);
  const { reportID, ...rest } = reports[0];
  assert.deepEqual(rest, {
    reportItem: { dataset: "Feeds", id: 3, field: null },
    reportDetails: "The link is dead.",
    status: "new",
    timestamps: { createdAt: "2026-12-26T02:30:00+08:00", updatedAt: null, resolvedAt: null },
  });
  assert.deepEqual(await (await ask(`/v2/reports/${reportID}`)).json(), reports[0]);
});

await test("admin: list filters by status and pages through everything once", async () => {
  await clear();
  for (let i = 0; i < 5; i++) await post(good);
  const seen = [];
  let before = "";
  do {
    const page = await (await ask(`/v2/reports?limit=2${before}`)).json();
    seen.push(...page.reports.map((r) => r.reportID));
    before = page.nextBefore && `&before=${page.nextBefore}`;
  } while (before);
  assert.equal(new Set(seen).size, 5);
  assert.deepEqual(seen, [...seen].sort((a, b) => b - a), "newest first");
  await ask(`/v2/reports/${seen[0]}`, { method: "PATCH", body: { status: "checking" } });
  assert.equal((await (await ask("/v2/reports?status=checking")).json()).reports.length, 1);
  for (const q of ["status=nope", "limit=0", "limit=101", "limit=x", "before=0"]) assert.equal((await ask(`/v2/reports?${q}`)).status, 400, q);
});

await test("admin: status changes set the dates, and reopening clears resolvedAt", async () => {
  await clear();
  const { reportID } = await (await post(good)).json();
  const set = async (status) => (await (await ask(`/v2/reports/${reportID}`, { method: "PATCH", body: { status } })).json()).timestamps;
  assert.equal((await set("checking")).resolvedAt, null);
  const fixed = await set("fixed");
  assert.ok(fixed.resolvedAt && fixed.updatedAt);
  assert.equal((await set("rejected")).resolvedAt, fixed.resolvedAt, "keeps the first closing date");
  assert.equal((await set("new")).resolvedAt, null);
  for (const body of [{ status: "done" }, { status: "new", reportDetails: "x" }, {}, []]) {
    assert.equal((await ask(`/v2/reports/${reportID}`, { method: "PATCH", body })).status, 400);
  }
});

await test("admin: delete removes the report, and its id is not used again", async () => {
  await clear();
  const { reportID } = await (await post(good)).json();
  assert.equal((await ask(`/v2/reports/${reportID}`, { method: "DELETE" })).status, 200);
  assert.equal((await ask(`/v2/reports/${reportID}`)).status, 404);
  assert.equal((await ask(`/v2/reports/${reportID}`, { method: "DELETE" })).status, 404);
  assert.ok((await (await post(good)).json()).reportID > reportID);
});

await test("admin: changes started by another website are refused", async () => {
  await clear();
  const { reportID } = await (await post(good)).json();
  const path = `/v2/reports/${reportID}`;
  assert.equal((await ask(path, { method: "DELETE", headers: { Origin: "https://evil.example" } })).status, 403);
  assert.equal((await ask(path, { method: "DELETE", headers: { Origin: "https://admin.test" } })).status, 200);
});

await test("admin: the page has a strict CSP and its script never writes HTML", async () => {
  const page = await ask("/");
  assert.match(page.headers.get("content-type"), /^text\/html/);
  assert.match(page.headers.get("content-security-policy"), /script-src 'self'/);
  assert.match((await ask("/admin.js")).headers.get("content-type"), /^text\/javascript/);
  assert.doesNotMatch(SCRIPT, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  new Function(SCRIPT); // it parses
});

await test("daily job: deletes closed reports after 90 days and open ones after 365", async () => {
  await clear();
  const now = Date.parse("2028-01-01T18:00:00Z");
  const ago = (days) => (days === null ? null : new Date(now - days * 86400000).toISOString());
  for (const [name, created, resolved] of [
    ["keep: open for 364 days", 364, null],
    ["drop: open for 366 days", 366, null],
    ["keep: closed 89 days ago, very old", 800, 89],
    ["drop: closed 91 days ago", 100, 91],
  ]) {
    await DB.prepare("INSERT INTO reports (dataset, record_id, details, created_at, resolved_at) VALUES ('Feeds', 3, ?1, ?2, ?3)").bind(name, ago(created), ago(resolved)).run();
  }
  await quiet(() => admin.scheduled({ scheduledTime: now }, adminEnv));
  const { results } = await DB.prepare("SELECT details FROM reports ORDER BY details").all();
  assert.deepEqual(results.map((r) => r.details), ["keep: closed 89 days ago, very old", "keep: open for 364 days"]);
});

await clear();
await dispose();

// ---- The real public Worker over HTTP, with the real data, database and rate limit ----
const worker = await unstable_startWorker({
  config,
  dev: { server: { hostname: "127.0.0.1", port: 0 }, inspector: false, watch: false, logLevel: "warn", persist: state },
});
try {
  await worker.ready;
  const base = (await worker.url).origin;
  const send = (body) => fetch(`${base}/v2/reports`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

  await test("http: CORS preflight allows a JSON POST", async () => {
    const res = await fetch(`${base}/v2/reports`, {
      method: "OPTIONS",
      headers: { Origin: "https://example.com", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type" },
    });
    assert.equal(res.status, 204);
    assert.equal(res.headers.get("access-control-allow-origin"), "*");
    assert.match(res.headers.get("access-control-allow-methods"), /POST/);
  });

  await test("http: a report on a real record is saved, GET stays private", async () => {
    const res = await send({ reportItem: { dataset: "HealthInstitution", id: 3 }, reportDetails: "Test: the phone number is old." });
    assert.equal(res.status, 201, await res.clone().text());
    assert.ok((await res.json()).reportID > 0);
    const read = await fetch(`${base}/v2/reports`);
    assert.equal(read.status, 401);
    await read.arrayBuffer();
  });

  await test("http: the 5 per minute limit works", async () => {
    const codes = [];
    for (let i = 0; i < 12; i++) {
      const res = await send({ reportItem: { dataset: "Feeds", id: 1 }, reportDetails: "Test: this link is dead." });
      await res.arrayBuffer();
      codes.push(res.status);
    }
    // 12 in a row pass two limits of 5 even when a new minute starts in the middle.
    assert.ok(codes.includes(429), codes.join());
  });
} finally {
  await worker.dispose();
  rmSync(state, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

console.log(`\n${passed} passed${process.exitCode ? ", some FAILED" : ""}.`);
process.exit(); // jose and Wrangler can keep handles open
