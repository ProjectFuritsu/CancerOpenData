// CI check: the reports settings in both wrangler.jsonc files are filled in, so a merge can't
// start a deploy that fails halfway. Setup: MAINTAINING.md > Reports.
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const value = (text, key) => new RegExp(`"${key}":\\s*"([^"]*)"`).exec(text)?.[1] ?? "";

const api = read("wrangler.jsonc");
const admin = read("admin/wrangler.jsonc");
const id = value(api, "database_id");
const problems = [];

if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id) || /^[0-]+$/.test(id)) problems.push("wrangler.jsonc: database_id is not set");
if (value(admin, "database_id") !== id) problems.push("admin/wrangler.jsonc: database_id is not the same as in wrangler.jsonc");
if (!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(value(admin, "ACCESS_TEAM_DOMAIN"))) problems.push("admin/wrangler.jsonc: ACCESS_TEAM_DOMAIN must be https://<team>.cloudflareaccess.com");
if (!/^[0-9a-f]{64}$/.test(value(admin, "ACCESS_AUD"))) problems.push("admin/wrangler.jsonc: ACCESS_AUD is not set");

for (const p of problems) console.error(`FAIL worker/${p}`);
if (problems.length) process.exit(1);
console.log("Reports settings are filled in.");
