# Milestones

Where the Cancer Open Data API is in its development, and what comes next.
Last updated: 30 November 2026. **Scope: Davao City** (see [Notes](#notes)).

| # | Milestone | What it covers | Status |
|---|---|---|---|
| 0 | **Capstone data** | 5 datasets (feeds, financial institutions, health institutions, medical specialists, support groups), each with a JSON Schema | ✅ Done |
| 1 | **Public API (v1) live** | Cloudflare Worker; CI that validates, tests, deploys, smoke-tests and rolls back on failure; Swagger docs and OpenAPI | ✅ Done (10 Nov 2026) |
| 2 | **v1 growth and fixes** | 11 more specialists, a new support group, PhilHealth Z Benefits, real SPMC services; then fixes found in the v2 review (wrong contacts removed, placeholder photos cleared, short feed summaries, official Facebook pages, YAKAP from its official page, simpler Z Benefits steps) | ✅ Live (13 Nov 2026, version `8d206e1`) |
| 3 | **v2 design and build** | New data shape: 6 datasets (Accommodation added), branches, lists of sources, cancer types, separate amounts, booking type, eligibility as a list, one fixed list of contact types, hospital `coverage` of money-help programs, "Not given" for any `null` value. `meta.lastUpdated` is the only date (`lastVerified` was dropped). No loans. PCSO (Medical Assistance Program) and DOH (MAIFIP) added; SSS, GSIS and Pag-IBIG are not in v2 | ✅ Done (live at `/v2/` as beta, 27 Nov 2026) |
| 4 | **Contract with apps** | Apps that read the API accept every value the schema allows. The schema states the limits apps rely on, so CI catches a mismatch before deploy | 🟡 In progress: every v2 record passes the Must tier (27 Nov 2026). Next: the `null`-only schema change (breaking), merged after CancerLine agrees |
| 5 | **Data completeness** | Fill values that are not available yet (map points, contacts, booking info, office hours), correct source links, check photo consent | 🟡 In progress: about 84% of v2 values given (`/curation.json`, 29 Nov 2026). All 7 places to stay have map points; specialist clinics have none yet. Photo consent still open |
| 6 | **v2 release** | v2 served at `/v2/` next to v1; v2 docs and tests; known users told before it goes live | 🟡 Live as beta (27 Nov 2026), with docs (v1/v2 picker) and tests; CancerLine told. Marked stable after milestones 4 and 5 and once CancerLine reads v2 |
| 7 | **Deprecate v1** | Mark v1 as deprecated in the docs and in `GET /`, announce a v1 stop date agreed with CancerLine, then remove the v1 files (and the loan programs) after that date | ⏳ Next: needs CancerLine on `/v2/` and the agreed stop date |
| 8 | **Events (v2.1 beta)** | Additional data only: existing v2 data does not change. Cancer care events with their description, organizer, venue, dates, how to register (a link, or where to register if there is none) and poster. Saved in a database: anyone can read them (GET), and only the team can add them (POST) | ⏳ Planned, not started. Next: agree on the routes and fields with CancerLine. Comes before RAG integration (milestone 9). Not tied to milestone 7, so it can start before it |
| 9 | **RAG integration** | Let AI assistants and chatbots answer questions from the v2 data (retrieval-augmented generation): answers only from the records, each with the record's `sources`, and "Not given" when a value is empty. Starts after v1 is deprecated, so it reads v2 only; builds on milestones 4 and 5, since answers are only as good as the data | ⏳ Planned (scope to be defined) |
| ∞ | **Keep it healthy** | Monthly source recheck, deploy notifications, missing-data list | Ongoing |

## Notes
- **Scope: Davao City.** Every record has at least one office, clinic or group in Davao City, or an online clinic for Davao City patients. National programs (like PhilHealth, PCSO and DOH) are listed with their Davao City office. A doctor's other clinics outside the city may also be listed. Places in other cities are out of scope for now.
- **v1 is frozen.** It stays online, read-only, at the same links until apps have moved to v2 and a stop date is agreed.
- **v2 is the main version**, at a new path (`/v2/…`). Both v1 and v2 are labeled beta.
- A `null` or empty value means the information is **not given yet**. Apps should show "Not given".
