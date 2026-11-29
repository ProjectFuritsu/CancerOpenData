// Lists every value in data-v2/ that is not given yet (null or an empty list/text),
// record by record, with where to look for it. Prints a Markdown checklist.
// Usage (from the repo root): node scripts/missing-v2.mjs > missing.md
import { readFileSync } from "node:fs";
import { empty, WHERE } from "./where-to-look.mjs";

const read = (p) => JSON.parse(readFileSync(p, "utf8"));

const out = [];
const counts = {};
let total = 0;

function check(dataset, title, obj, fields, prefix = "") {
  const items = [];
  for (const f of fields) {
    if (empty(obj[f])) {
      items.push(`- [ ] ${prefix}\`${f}\` — look in: ${WHERE[f] ?? "the official source"}`);
      counts[`${dataset} · ${f}`] = (counts[`${dataset} · ${f}`] ?? 0) + 1;
      total++;
    }
  }
  return items;
}

function section(dataset, records, fn) {
  const body = [];
  for (const r of records) {
    const items = fn(r);
    if (items.length) body.push(`\n**${r.label}** (${items.length})\n${items.join("\n")}`);
  }
  out.push(`\n## ${dataset}\n${body.length ? body.join("\n") : "\nNothing missing."}`);
}

const insti = (dataset, r, extra) => [
  // Hospitals have no institution-level contacts (all are in branches since 2026-11-29).
  ...check(dataset, r.name, r, "contacts" in r ? ["bgImageURL", "contacts"] : ["bgImageURL"]),
  ...r.branches.flatMap((b) => check(dataset, r.name, b, ["branchName", "latitude", "longitude", "schedule", "contacts"], `Branch ${b.branchID} › `)),
  ...extra,
];

const F = read("data-v2/FinancialInstitution/FinancialInstiData.json").financialInsti;
section("Financial institutions", F.map((r) => ({ ...r, label: `#${r.id} ${r.name}` })), (r) => insti("Financial", r,
  r.programs.flatMap((p) => [
    ...check("Financial", r.name, p, ["eligibility", "cancerTypes", "applicationURL", "sources", "requirements", "procedure"], `${p.programName} › `),
    ...p.benefits.flatMap((b) => check("Financial", r.name, b, ["amount"], `${p.programName} › benefit "${b.benefitName}" › `)),
  ])));

const H = read("data-v2/HealthInstitution/HealthInstiData.json").healthInsti;
section("Health institutions", H.map((r) => ({ ...r, label: `#${r.id} ${r.name}` })), (r) => insti("Health", r,
  r.services.flatMap((s) => check("Health", r.name, s, ["cancerTypes", "fee", "sources", "serviceSchedule", "requirements", "procedure"], `${s.serviceName} › `))));

const M = read("data-v2/MedicalSpecialist/MedicalSpecialistData.json").medicalSpecialist;
section("Medical specialists", M.map((r) => ({ ...r, label: `#${r.id} ${r.firstname} ${r.lastname}` })), (r) => [
  ...check("Specialist", r.lastname, r, ["description", "imageURL", "sources"]),
  ...r.clinics.flatMap((c) => check("Specialist", r.lastname, c, ["latitude", "longitude", "bookingType", "contacts", "schedule"], `${c.clinicName} › `)),
]);

const S = read("data-v2/SupportGroups/SupportGroupsData.json").supportGroup;
section("Support groups", S.map((r) => ({ ...r, label: `#${r.id} ${r.name}` })), (r) =>
  check("Support group", r.name, r, ["cancerTypes", "socmedURL", "bgImageURL", "latitude", "longitude", "founders", "meetingSchedule", "sources", "contacts"]));

const FD = read("data-v2/Feeds/FeedsData.json").feed;
section("Feeds", FD.map((r) => ({ ...r, label: `#${r.id} ${r.title}` })), (r) =>
  check("Feed", r.title, r, ["bgImageURL", "tags", "content", "authors", "sources"]));

const summary = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, n]) => `| ${k} | ${n} |`).join("\n");
console.log(`# Missing data in v2 (not given yet)

${total} values are not given yet. In the data they are \`null\` or empty; apps show "Not given".
Tick an item when the value is found and added with its source. Re-run \`node scripts/missing-v2.mjs\` to refresh this list.

| Dataset · field | Missing |
|---|---|
${summary}
${out.join("\n")}`);
