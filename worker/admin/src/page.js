// The admin page. Report text comes from strangers: the script only ever uses textContent.
export const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Reports - Cancer Open Data</title>
<style>
  :root { color-scheme: light dark; }
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 48rem; margin: 0 auto; padding: 1rem; }
  article { border: 1px solid #8888; border-radius: 8px; padding: 1rem; margin: 1rem 0; }
  h2 { font-size: 1.1rem; margin: 0; }
  .details { white-space: pre-wrap; overflow-wrap: anywhere; }
  select, button { font: inherit; padding: .4rem .7rem; }
</style>
</head>
<body>
<h1>Reports</h1>
<p>A report is only a lead. Check a source and open a pull request to change the data. Delete a report right away if it has patient information.</p>
<label>Show
  <select id="filter">
    <option value="">all</option>
    <option>new</option><option>checking</option><option>fixed</option><option>rejected</option>
  </select>
</label>
<p id="message" role="status"></p>
<main id="list"></main>
<button id="more" hidden>Load more</button>
<script src="/admin.js"></script>
</body>
</html>`;

export const SCRIPT = `"use strict";
const $ = (id) => document.getElementById(id);
let next = null;
let turn = 0; // ignores answers for a filter that is no longer chosen

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

async function api(path, init) {
  let res;
  try {
    res = await fetch(path, init);
  } catch {
    throw new Error("No answer. Your session may have ended: reload the page.");
  }
  const body = await res.json();
  if (!res.ok) throw new Error(body.error.message);
  return body;
}

const say = (text) => { $("message").textContent = text; };
const dates = (t) => "Created " + t.createdAt
  + (t.updatedAt ? " | Updated " + t.updatedAt : "")
  + (t.resolvedAt ? " | Resolved " + t.resolvedAt : "");

function card(report) {
  const path = "/v2/reports/" + report.reportID;
  const item = report.reportItem;
  const box = el("article");
  const when = el("p", dates(report.timestamps));

  const status = el("select");
  status.setAttribute("aria-label", "Status of report " + report.reportID);
  for (const s of ["new", "checking", "fixed", "rejected"]) status.add(new Option(s, s, false, s === report.status));
  let saved = report.status;
  status.addEventListener("change", async () => {
    try {
      const updated = await api(path, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: status.value }),
      });
      saved = updated.status;
      when.textContent = dates(updated.timestamps);
      say("Report " + report.reportID + " is now " + saved + ".");
    } catch (e) {
      status.value = saved;
      say(e.message);
    }
  });

  const remove = el("button", "Delete");
  remove.setAttribute("aria-label", "Delete report " + report.reportID);
  remove.addEventListener("click", async () => {
    if (!confirm("Delete report " + report.reportID + "? This can't be undone here.")) return;
    try {
      await api(path, { method: "DELETE" });
      box.remove();
      say("Report " + report.reportID + " deleted.");
    } catch (e) {
      say(e.message);
    }
  });

  box.append(
    el("h2", "#" + report.reportID + " " + item.dataset + " " + item.id + (item.field ? " - " + item.field : "")),
    when, el("p", report.reportDetails, "details"), status, " ", remove);
  return box;
}

async function load(reset) {
  const mine = ++turn;
  if (reset) { next = null; $("list").replaceChildren(); $("more").hidden = true; }
  say("Loading...");
  const query = new URLSearchParams();
  if ($("filter").value) query.set("status", $("filter").value);
  if (next) query.set("before", next);
  try {
    const body = await api("/v2/reports?" + query);
    if (mine !== turn) return;
    $("list").append(...body.reports.map(card));
    next = body.nextBefore;
    $("more").hidden = next === null;
    say($("list").childElementCount ? "" : "No reports.");
  } catch (e) {
    if (mine === turn) say(e.message);
  }
}

$("filter").addEventListener("change", () => load(true));
$("more").addEventListener("click", () => load(false));
load(true);
`;
