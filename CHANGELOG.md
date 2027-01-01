# Changelog

What changed in the Cancer Open Data API, newest first.
The API's version is the deployed Git commit: `GET /` returns it in `version`.
Dates are Philippine time (UTC+8). See [MILESTONES.md](MILESTONES.md) for the bigger plan.

## Unreleased

### Docs
- New [DATA-POLICY.md](DATA-POLICY.md): how we keep data accurate, how long we keep it, how removals work, and a check log. v2 records are checked at least every 6 months (MILESTONES.md said monthly). README.md now says that not all data is word for word, and SECURITY.md lists v2 as live.
- New image rule (decided by Fritz, 2026-12-30): photos must be our own, or CC0 or public domain. Logos are the one exception. See [images/README.md](images/README.md) and [LICENSE-DATA.md](LICENSE-DATA.md). The licenses stay the same: MIT for code, CC0 1.0 for data.

### Schema (breaking, v2 HealthInstitution)
- Hospitals no longer have institution-level `contacts`: the field is removed from the HealthInstitution schema and data. All contacts are in `branches[].contacts`. The Facebook pages of Davao Doctors Hospital (#2) and Brokenshire Medical Center (#3) moved there (same values); SPMC had none left. Apps that read `healthInsti[].contacts` must read `branches[].contacts` instead. FinancialInstitution and Accommodation keep their institution `contacts`.

### API
- New `GET /curation.json`: how the data is curated, for curators and developers (not patients). Counts from the v2 data at build time (records, where sources come from by website kind, how many values are given per field, hardest fields with where to look) plus the process, rules, realities and open problems written in `docs/curation.json`. `GET /` and `GET /v2/` link it as `curation`.

### Data
- House of Hope Foundation for Kids with Cancer Inc. (SupportGroups #2): map point corrected from 7.0988565, 125.6158224 to 7.098880851148699, 125.6182287955609 (about 265 m east; pin given by Fritz, 2027-01-01).
- 8 photos removed from v2 because they do not fit the new image rule (we have no record that their owners released them as CC0): `bgImageURL` is now empty for Red Planet Davao, Hop Inn Davao, Seda Abreeza and Acacia Hotel Davao (Accommodation #4, #5, #6, #8), Davao Doctors Hospital and Brokenshire Medical Center (HealthInstitution #2, #3), and Feeds #1 and #2. Apps should show their fallback, like an icon. The 5 copies hosted by this API are deleted, so their old `/images/…` links now return 404. v1 is frozen and not changed.
- Seda Abreeza (Accommodation #6): map point corrected again, from 7.0894014, 125.6096283 to 7.0895397, 125.6102698 (about 70 m east; pin given by Fritz, 2026-12-26). Replaces the point set earlier the same day.
- Acacia Hotel Davao (Accommodation #8): map point corrected from 7.0996126, 125.623302 to 7.0994927, 125.6280838 (about 530 m east; Google Maps pin given by Fritz, 2026-12-26).
- Seda Abreeza (Accommodation #6): map point corrected from 7.0894738, 125.6076706 to 7.0894014, 125.6096283 (about 220 m east; Google Maps pin given by Fritz, 2026-12-26).
- PhilHealth (FinancialInstitution #1), branch 1, Local Health Insurance Office (LHIO) Davao City, Bolton Ext.: map point corrected from 7.0655, 125.6128 to 7.0623783, 125.6074729 (about 680 m southwest; Google Maps pin given by Fritz, 2026-12-26).
- Brokenshire Medical Center, Madapo: map point corrected from 7.0836433, 125.6006496 to 7.074078561868086, 125.59833746475259 (about 1.1 km south; Google Maps pin given by Fritz, 2026-12-25). Changed on the hospital's branch (HealthInstitution #3) and on 8 clinics in the same place (specialists 4, 6, 10, 18 and 22–25).
- Rogen Inn (Accommodation #10): map point corrected from 7.0732165, 125.6023387 to 7.073249655207269, 125.60496331828949 (about 290 m east; pin given by Fritz, 2026-12-25).
- Apo View Hotel (Accommodation #13): map point corrected again, from 7.0694444, 125.6040085 to 7.0696202, 125.6069495 (about 330 m east; pin given by Fritz, 2026-12-25). Replaces the point set earlier the same day.
- Apo View Hotel (Accommodation #13): map point changed from 7.0694497, 125.6052029 to 7.0694444, 125.6040085 (about 130 m west; Google Maps pin given by Fritz, 2026-12-25).
- Davao Doctors Hospital, 118 E. Quirino Avenue: map point corrected from 7.0702828, 125.5928016 to 7.0703675, 125.6046491 (about 1.3 km east; Google Maps pin given by Fritz, 2026-12-25). Changed on the hospital's branch (HealthInstitution #2) and on 11 clinics in the same building (specialists 3, 9, 14–21 and 27).
- Southern Philippines Medical Center (HealthInstitution #1): `bgImageURL` is now `/images/HealthInstitution/spmc.webp`, a photo of the SPMC building and sign taken by Fritz (no people in it; 720 × 405 WebP). It replaces `/images/HealthInstitution/spmc-cancer-institute.webp` in v2. That file stays, because the frozen v1 still uses it.
- House of Hope (SupportGroups #2): `bgImageURL` is now `/images/SupportGroups/house-of-hope.webp`, a photo of its sign and building taken by Fritz (no people in it; 596 × 335 WebP, metadata removed). Was empty.
- Medical specialists: map points (`latitude`, `longitude`) for 18 more clinics, one Google Maps pin each (given by Fritz): specialist 2 (Davao Doctors Care Center - SM Lanang; his Jesusa Complex clinic), 5 (Tagum Global Medical Center), 8 (M300 Health Science Wellness Center), 11 (Ecoland Medical and Wellness Center; Good Shepherd Hospital of Panabo City; Davao Outpatient Surgery and Advanced Wound Care Center; Malta Medical Center), 12 (Davao Medical School Foundation Hospital), 13 (Integrated Clinics of Otolaryngology), 25 (Rivera Medical Center), 26 (Anda Riverview Medical Center), 28 (Clinica Tan; Lorenzo Surgical Clinic; General Santos Doctor's Hospital; Dadiangas Medical Center) and 29 (GSDH Medical Suites Building, its own pin; St. Elizabeth Hospital). Still without a pin: Matunog Cancer Care Clinic (#7), the ENT Head & Neck clinic in Bajada (#13) and the online clinics (kept `null`). Part of #16.
- Medical specialists: map points (`latitude`, `longitude`) for 28 clinics in 4 hospital buildings, one Google Maps pin per building (given or confirmed by Fritz). Davao Doctors Hospital, 118 E. Quirino Ave (7.0702828, 125.5928016, same as HealthInstitution #2): 11 clinics, in specialists 3, 9, 14–21 and 27. Brokenshire Medical Center, Madapo Hill (7.0836433, 125.6006496, same as HealthInstitution #3): 8 clinics, in specialists 4, 6, 10, 18, 22–25. Metro Davao Medical and Research Center, Bajada (7.089113, 125.6121742): 7 clinics, in specialists 1, 4, 5, 6, 11, 12 and 29. San Pedro Hospital of Davao City (7.0823838, 125.6168588): 2 clinics, in specialists 13 and 26. Davao Doctors Care Center at SM Lanang is a different place and stays without a pin. Part of #16.
- Map points (`latitude`, `longitude`), one Google Maps pin each (given by Fritz): PhilHealth (FinancialInstitution #1) branch 4, OSSCO Gaisano Mall Davao (7.0778869, 125.6044633); the Malasakit Center at SPMC, PCSO (#5) branch 2 and DOH (#6) branch 1 (7.097353, 125.6189843, its own building pin, not the SPMC hospital pin); PCSO (#5) branch 1, Davao City Branch at Maharlika Center (7.0930443, 125.6218356); House of Hope (SupportGroups #2) (7.0988565, 125.6158224). Still without a pin: PhilHealth Express Calinan and Toril. AMUMA stays `null` (location is only "Davao City"). Part of #16.
- PCSO (FinancialInstitution #5), MAP (505001): new benefit `Orthopedic (bone) Implant / Medical Devices` (amount not given) and its 2 requirements (medical abstract and doctor's request; 3 supplier quotations and schedule of operation), from PCSO's MAP page (https://www.pcso.gov.ph/ProgramsAndServices/CAD/MedicalAccessProgram.aspx, read 2026-12-16), already in the program's `sources`.
- DOH (FinancialInstitution #6), from a recheck of its 7 doh.gov.ph links on 2026-12-16 (all live; the other facts still match):
  - Institution `contacts` (was empty): the Malasakit Program Office landline `(02) 8651 – 7800 Local: 1810 • 1811 • 2711` and email `malasakitprogramoffice@doh.gov.ph`, as written on DOH's "Process of Availing of Medical Assistance" page, which is added to the record's `sources`.
  - CSPMAP (606003) `cancerTypes` (was `null`): the 8 types as written in DOH's Lung Cancer Awareness Month press release.
  - CAF (606002) and CSPMAP (606003) `sources`: the two DOH press-release links now redirect, so they point to the final URLs (`https://doh.gov.ph/doh-implements-cancer-assistance-fund-to-support-cancer-patients-and-survivors/` and `https://doh.gov.ph/doh-leads-national-lung-cancer-awareness-month-free-medicines-available-nationwide/`).
- Davao Doctors Hospital (HealthInstitution #2) and Brokenshire Medical Center (#3): `bgImageURL` now points to photos hosted by this API, `/images/HealthInstitution/davao-doc.jpg` and `/images/HealthInstitution/brokenshire.jpg`. Photos from the hospitals' official sites (given by Fritz); photos belong to their owners. Kept as JPG for now (WebP is the standard).
- Davao Doctors Hospital (#2): map point 7.0702828, 125.5928016 for its one branch (given by Fritz).
- SPMC (#1), Davao Doctors Hospital (#2) and Brokenshire Medical Center (#3): the one branch of each is named `Main` (`branchName`, given by Fritz; was not given).
- Southern Philippines Medical Center (#1) and Davao Doctors Hospital (#2): landlines, telefax and email moved from the institution's `contacts` to its branch's `contacts` (same values; each hospital has one branch). Facebook pages stay in the institution's `contacts`. SPMC's institution `contacts` is now empty. Apps that show only institution contacts should also show `branches[].contacts`.
- Davao Doctors Hospital (HealthInstitution #2): its About Us page `https://ddh.com.ph/about-us/` added to `sources`. The record's description (opened in 1969 with 50 beds; Radiation Oncology Department) is from that page, not the homepage. Rechecked 2026-11-28: the other source pages are live and match the data.
- Davao Doctors Hospital (#2) and Brokenshire Medical Center (#3): official Facebook pages added to institution `contacts` (type `Facebook`): `https://www.facebook.com/DavaoDoctorsHospital/` and `https://www.facebook.com/brokenshiremedicalcenter/`. Both links are from the footers of the hospitals' official websites (checked 2026-11-28).
- Hop Inn Davao (#5) and Seda Abreeza (#6): `bgImageURL` now points to copies hosted by this API (`/images/Accommodation/hop-inn-davao.webp`, `/images/Accommodation/seda-abreeza.webp`, 1200 × 675 WebP) instead of images on the hotels' own sites. Same photos, from their official sites; photos belong to their owners.
- Red Planet Davao (Accommodation #4): `bgImageURL` now points to a copy hosted by this API, `/images/Accommodation/red-planet-davao.webp` (1200 × 675 WebP, 51 KB), instead of the 1.5 MB image on the hotel's website. Same photo, from Red Planet's official site; photos belong to their owners.
- Specialist #12 (Michael Jonathan Latayan): his SeriousMD profile link was in `imageURL` and he had no `source`. `imageURL` is now empty (no photo without consent) and `source` is `https://seriousmd.com/doc/mlatayan` (issue #10).
- Specialist #12: clinic "Latayan Urology Clinic DMSF" is now "Davao Medical School Foundation Hospital", as his SeriousMD page names it (checked 2026-11-16). His 3 clinics' schedules and booking already matched the page.
- AMUMA: removed the landline (082) 295-2133. PhilHealth's official directory lists it as PhilHealth Regional Office XI's trunkline.
- SSS (Financial #2): `bgImageURL` is now empty. The old link (https://www.sss.gov.ph/sss/images/SSS_Building.jpg) returns 404 (checked 2026-11-27). Apps show no background image until an official one is found.
- Red Planet Davao (Accommodation #4): `cost` is now "Estimated ₱1,764 to ₱2,200 per night (as of 27 November 2026)" (regular rate, 2 adults, 1 room, total incl. taxes and fees, checked on the official booking engine for the night of 10 December 2026); `roomCapacity` 2 to 2; 12 `amenities` and the photo link from the official page; map point 7.0994106, 125.6212232 (checked by Fritz on Google Maps); description notes the Senior Citizen & PWD rate. Booking engine added to `sources`.
- Hop Inn Hotel Davao (Accommodation #5): `cost` is now "Estimated ₱1,800 to ₱3,000 per night (as of 27 November 2026)" (Best Flexible Rate, 2 adults, 1 room, Standard to Triple, official booking engine, night of 10 December 2026; taxes not shown); `roomCapacity` 2 to 3 (adults, as the official page writes "up to 2 adults and 1 child" and "up to 3 adults and 1 child"); landmark, 5 `amenities` and the photo link from the official pages; map point 7.0979918, 125.6186796 (checked by Fritz on Google Maps); description notes the Senior Citizen rate. Booking engine added to `sources`.
- Seda Abreeza (Accommodation #6): `cost` is now "Estimated ₱6,605 to ₱14,267 per night, excluding taxes and fees (as of 27 November 2026)" (regular Flexible Rate, 2 adults, 1 room, Standard room only to One-Bedroom Suite with breakfast, official booking engine, night of 10 December 2026; the engine shows prices without taxes and fees); `roomCapacity` 4 to 4 (every room type says "Sleeps 4"). Landmark "Beside Abreeza Mall" and map point 7.0894738, 125.6076706 (both given by Fritz, map point checked on Google Maps). Photo link: the main image of its official page (lobby). Booking engine added to `sources`.
- Rogen Inn (Accommodation #10): its official Facebook page added to `sources` (it has no website); it confirms the mobile number and email. 5 `amenities` as written on that page. Price and room capacity are not given there, so they stay Not given.
- Apo View Hotel (Accommodation #13): `cost` is now "Estimated ₱4,018 to ₱6,938 per night (as of 27 November 2026)" (the price shown on its official booking page, Superior Twin to Family Room, no code needed; crossed-out list prices ₱5,375 to ₱7,825; taxes not stated); `roomCapacity` 2 to 4 ("Maximum of Two (2) occupants" to "Maximum of four (4) occupants"). 4 `amenities` shared by all rooms, as written on the booking page. Rooms and booking pages added to `sources`.
- Map points for Park Inn (#7) 7.0973367, 125.6175165; Acacia (#8) 7.0996126, 125.623302; Rogen Inn (#10) 7.0732165, 125.6023387; Apo View (#13) 7.0694497, 125.6052029 (given by Fritz, checked on Google Maps). All 7 places to stay now have a map point.
- Acacia Hotel Davao (Accommodation #8): 6 `amenities` (its "Hotel Facilities" list) and the photo link (building front), both from its official website; accommodation page added to `sources`. Price and room capacity are not given there, so they stay Not given.
- SPMC (HealthInstitution #1): `fee` is now `null` (Not given) for Adult Cancer Clinic and Infusion Unit, Radiation Therapy (Linear Accelerator) and Breast Imaging. Their fees were from SPMC's Rates and Fees PDF, "As of August 31, 2022". New rule (Fritz, 28 November 2026): fees only from 2025 or newer, with a source. The PDF is removed from those services' `sources`, as it no longer supports any value shown.
- SPMC services 1 (Adult Cancer Clinic and Infusion Unit) and 2 (Radiation Therapy (Linear Accelerator)): schedule, requirements and (service 1) steps and fee from SPMC's official Citizen's Charter 2026, 1st Edition (pp. 292-293 "Adult and Pediatric Oncology Chemotherapy Procedure"; p. 313 "Radiation Oncology Daily Treatment"). Service 1 fee: "P 50.00 for loss card/new; P 100.00 chemotherapy fee (* can be socialized)"; service 2 fee stays Not given ("Refer to approved Schedule of Fees"). Descriptions reworded from the Charter. New rule (Fritz, 28 November 2026): official sources only (the institution or a government agency); news is a lead, not a source (Feeds excepted). SunStar removed from both services.
- SPMC services 5 to 9 from the Citizen's Charter 2026 (added to their `sources`): Oncology Clinic (Internal Medicine) and Hematology Clinic (p. 208): requirements and steps; Hematology schedule "Monday to Friday, 11:00 AM to 1 PM (triage time)" (was Tuesday and Thursday, 1 pm to 5 pm). Surgical Oncology (p. 290): schedule Monday to Friday 8:00am to 4:00pm (was 5PM), requirements, steps. Gynecologic Oncology and Trophoblastic Service Clinic (p. 708): triaging and consultation hours by day, cancer types, requirements, steps, fee "Php 0.00". Where the Charter and an older department page disagree, the Charter (2026) is used.

### Repo: v2 is the main version
- MAINTAINING.md: rules for facts with no link (personal communication): who counts, what to write down, how the CHANGELOG cites them, privacy, proof, conflicts and rechecks.
- v1 and v2 are both labeled **beta**: the docs picker shows "v1 (beta)" and "v2 (beta)", each OpenAPI title says "(beta)", and `GET /` and `GET /v2/` have `"status": "beta"` (v2 was "preview"). `GET /` also gets `"apiVersion": "v1"`. Nothing else changes: same links, same data.
- `data-v2/` is now the source of truth: v2 is edited directly, and validate and the Worker tests require it. `data/` (v1) is frozen and stays online read-only until a stop date is agreed. `scripts/convert-v2.mjs` is frozen (it stops unless run with `--unfreeze`); its last run after PR #18 changed nothing.

### v2 (in development, not public)
A new data shape, to be served at `/v2/…` next to v1. Not live yet; v1 is unchanged by it.
- Institutions get `branches` (address, map point, hours and contacts per office).
- Lists of `sources` and `cancerTypes`, and one fixed list of contact types. (Records have no `lastVerified`; each file's `meta.lastUpdated` says when its records last changed.)
- Benefit `amount` separate from the benefit name; clinic `bookingType` instead of `isWalkIns` and `canDoBoth`; `eligibility` as a list.
- No loan programs. New: PCSO (Medical Assistance Program) and DOH (MAIFIP).
- Feeds: 6 posts from the Philippine Society of Medical Oncology (psmo.ph): NCCN's locally adapted treatment guidelines, PANAG-ISTORYA (Davao City), the National Cancer Alliance, Barangayan in Gingoog City, "Ano ang Sarcoma?" and the 1st National Patient Navigation Conference. Titles, authors and dates as written; short summaries in our own words, with a link to each post.
- Feeds: 7 Davao City cancer news posts (2025–2026) from the City Government of Davao, SunStar Davao, MindaNews and the Daily Tribune: free cervical and breast cancer screening in health centers, breast and cervical cancer deaths, child cancer treatment at SPMC, SPMC's stereotactic radiosurgery, and a Malasakit Center patient story. Same rules.
- Health institutions: "SPMC Cancer Institute" is renamed "Southern Philippines Medical Center", since its cancer clinics are in several departments. It gets its official site as source, its main contacts, and 8 department cancer clinics with schedules (adult oncology and hematology, surgical oncology, gynecologic oncology, trophoblastic clinic, colposcopy and Pap smear, pediatric oncology, breast imaging). New: Davao Doctors Hospital with 6 cancer services (radiation oncology, external beam radiation, brachytherapy, in-patient chemotherapy, radioactive iodine therapy, long-term radiotherapy). Sources: spmc.doh.gov.ph and ddh.com.ph.
- SPMC fees for radiation therapy, the adult cancer unit (room and board, average chemotherapy fees) and breast imaging, as written in SPMC's official Rates and Fees PDF (tables as of August 31, 2022). The PDF is listed in each service's sources.
- Where to go for financial help, from official directories: PhilHealth's LHIO Davao City, PhilHealth Express Calinan and Toril, and the Gaisano Mall service desk, plus the eGovPH Super App (YAKAP's apply-online link); PCSO's Davao City office, its Online MAP Application link, and a first step listing the online, office and hospital Malasakit options; DOH MAIFIP at the hospital's Malasakit Center or Medical Social Work Unit, or online through eMAIFIP in the eGovPH app (PTV News and PNA, August–September 2026).
- Support groups: removed (082) 295-2133 from AMUMA. PhilHealth's directory lists it as PhilHealth Regional Office XI's trunkline.
- Support groups: AMUMA `founders` is Dr. Jose Beltran only, as given by the maintainer (Fritz, 2026-11-27; not from a published source). The two news articles in its `sources` name Dra. Margaret P. Domingo and Fr. Albert E. Alejo, S.J. as co-founders and Dr. Beltran as President; they stay in `sources` for the record's other facts.
- PhilHealth Z Benefits is one program (`Z Benefits`) instead of five. Every benefit and amount, every eligibility rule and each cancer's description from v1 is kept, labeled with its cancer (for example "Breast Cancer (cStage 0 to IV): Total package").
- A `null` or empty value means "Not given".
- Served at `/v2/` next to v1: the files at `/v2/<Folder>/<File>.json`, the dataset list at `GET /v2/`, and its own spec at `/v2/openapi.json`. v1 paths don't change.
- The docs page has a version picker (v1 or v2); `/docs/?version=v2` opens v2.
- DOH programs: Cancer Assistance Fund (CAF, up to P150,000 for 8 priority cancer types; Southern Philippines Medical Center is the Davao City access site) and CSPMAP (free cancer medicines not yet covered by PhilHealth). Sources: DOH-DBM Joint Memorandum Circular 2023-001, the DOH-WHO release of 14 February 2024, and news.
- PCSO has one branch, the "Davao City Branch", and DOH's office branch is the "DOH Office Davao City" (names chosen by the maintainer).
- Feeds 16 to 18: PhilHealth's lists of hospitals contracted for Z Benefits, accredited cancer screening providers and accredited YAKAP clinics, all as of September 30, 2026, with the Davao City facilities in each summary.
- Health institutions get `coverage`: the programs each hospital accepts or is accredited for. Each item has a `programID` that links to a financial program, or `null` when that program isn't in the API.
- New dataset `Accommodation` (`/v2/Accommodation/AccommodationData.json`): places where patients and companions can stay near the hospitals. Each place has a type, operator, cost, `amenities` (a list, as written), `roomCapacity` (people per room as a range: `min` and `max`, each a whole number or `null`), contacts, sources, and branches with address, landmark and map point; who can stay is in the description. Apps can sort them by distance from a hospital using the branches' `latitude` and `longitude` (filled in as GPS readings come in). For now: 7 paid hotels and inns a few minutes from SPMC (Red Planet Davao, Hop Inn, Seda Abreeza, Park Inn by Radisson, Acacia) or Davao Doctors Hospital (Rogen Inn, Apo View Hotel). RedDoorz, D'Morvie Suites and The Bourke Hotel were dropped: only booking-site listings, no official or news source. Free shelters and halfway houses will be added after the maintainer talks with them. Every place has at least one source. Landmarks for Red Planet and Park Inn, as written by their own pages.
- Accommodation: contacts added for 6 places that had none, as written on each source: Hop Inn, Seda Abreeza, Park Inn by Radisson, Acacia Hotel and Apo View (official hotel pages; new sources: the Seda, Acacia and Apo View contact pages) and Rogen Inn (SunStar, 2022; no website). Every place to stay now has at least one contact.
- Every branch (financial offices, hospitals, places to stay) gets `landmark`: a landmark that helps people find it, as written, or `null`. Addresses that already include a landmark stay as written. `latitude` and `longitude` are described as decimal degrees from an official source or an on-site GPS reading.
- Every v2 file starts with a `meta` block: title, description, `apiVersion`, `lastUpdated` (the date its records last changed, Philippine time), `recordCount`, coverage, language, license (CC0-1.0) with its link, publisher, contact (GitHub issues) and the schema path.
- **All v2 keys are camelCase**, with `ID` and `URL` kept upper case (as in `programID` and `imageURL`). Records keys: `feed`, `financialInsti`, `healthInsti`, `medicalSpecialist`, `supportGroup`, `accommodation`. Inside records: `contactID`, `contactDetails`, `programName`, `programDescription`, `benefitID`, `benefitName`, `requirementID`, `requirementDescription`, `serviceName`, `serviceDescription`, `serviceSchedule`. v1 keeps its old names.
- **Every source is a `sources` list** (links, no repeats). Feeds, financial and health institutions had one `source` link; places to stay had both `source` and `sources`. Feeds and institutions must have at least one link; elsewhere an empty list means "Not given". Values are unchanged.
- Specialists: no SeriousMD page gives a booking type for an online clinic, so all 9 online clinics have `bookingType` `null`.
- DOH programs use official sources instead of news: the DOH Malasakit Program Office pages (MAIFIP requirements, how to apply, eMAIFIP access sites), DOH Davao's Citizen's Charter 2025, and DOH's own releases on CAF and CSPMAP. Facts that only news gave are removed until an official source is found: MAIFIP's "no fixed cap" and 12-working-day payment, applying through the eGovPH app, and CAF's "up to P150,000" (both amounts are now "Not given").
- Display rule for apps: when a program's or service's `requirements` or `procedure` is empty, show "Not given yet. Visit the facility and ask the staff in charge (for example the social worker or the help desk) about the requirements." (or "…about the steps."). The text is in the schemas and the v2 OpenAPI spec; the data stays empty, so the missing-data list still shows these gaps.
- Same display rule for an empty money-help `eligibility`: show "Not given yet. Visit the facility and ask the staff in charge (for example the social worker or the help desk) about who can apply." (first used by DOH's CSPMAP, 606003).
- DOH has one branch, the Malasakit Center (beside SPMC). The "DOH Office Davao City" branch (PRRD Bldg) is removed: DOH's MAIFIP steps send patients to the Malasakit Center, and no listed source says to apply at that office. MAIP is written MAIFIP everywhere.

### Repo
- Issue forms: wrong data, new resource, API problem, privacy or removal request. Blank issues are off.
- Pull request template: every pull request starts with the kind of change, its sources, and a checklist of the data rules (values as written, a source for every value, no personal data, no medical advice) and checks (validate, Worker tests, images, schema notice, changelog).
- [ACCESSIBILITY.md](ACCESSIBILITY.md): what the API does for accessibility, a checklist for app builders, known limits (the docs page is not audited yet; the goal is WCAG 2.2 Level AA), and how to report a problem.
- **License:** code under the [MIT License](LICENSE); data in the public domain under [CC0 1.0](LICENSE-DATA.md). Logos and photos in `images/` stay with their owners.
- [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) (private reports through GitHub's private vulnerability reporting, now turned on) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) (Contributor Covenant 2.1).
- Deploy emails: after each successful deploy, an email with the new version, the changes and the changed files goes to the people who build on the API (setup in [MAINTAINING.md](MAINTAINING.md#deploy-emails)).

## 2026-11-14 · version `416aad5`

### Data
- Clinics and schedules of 12 specialists (#1–#11, #13) updated from NowServing (read 2026-11-14): new clinics for #2, #3, #11 and #13, more days, and booking types as NowServing shows them. Schedules are now one line per day.

## 2026-11-14 · version `8abad69`

### Data
- 5 more medical specialists (ids 25–29), from the NowServing Davao City oncology listing: Anna Mariel Rivera, Jeannine Anjelica Ledesma-Quijada, Romulo Ong Abrantes, Kristine Kamille Nieto-Lorenzo and Adrian Lorenzo. Sources: their SeriousMD profile pages. No photos (consent needed); clinic contacts not copied (personal mobile numbers).
- Fixed `source` of specialists #6, #10 and #11: each pointed to another doctor's page.

## 2026-11-14 · version `4f92f54`

### Images
- PhilHealth, SPMC Cancer Institute and AMUMA now use images hosted by this API (`/images/…`, WebP) instead of links to other sites. AMUMA has a new image: `amuma.webp` replaces `amuma.jpg`.
- Image standard ([images/README.md](images/README.md)): WebP; doctor photos square up to 800 × 800, other images 16:9 up to 1200 × 675. `npm run validate` warns about images that are not WebP.
- Images for PCSO and DOH are ready for v2.

### Docs
- Added [MILESTONES.md](MILESTONES.md) and this changelog.
- README is now a short quick start. The full API reference moved to [API-GUIDE.md](API-GUIDE.md), and how the API is served and maintained to [MAINTAINING.md](MAINTAINING.md).
- "Not given" is now "Not available" in the docs, the word apps should show for `null` or empty values.
- Scope stated: **Davao City**. Every record has at least one place in Davao City (or an online clinic for Davao City patients); a doctor's other clinics outside the city may also be listed.

## 2026-11-13 · version `8d206e1`

### Added
- 11 medical specialists (ids 14–24) at Davao Doctors Hospital and Brokenshire Medical Center.
- Support group: House of Hope Foundation for Kids with Cancer Inc. (id 2).
- 5 PhilHealth Z Benefits programs: Breast, Acute Lymphocytic / Lymphoblastic Leukemia, Prostate, Cervical and Colorectal Cancer.
- `source` on financial programs: a link to the program's official page (optional).
- SPMC Cancer Institute: 3 real services (Adult Cancer Clinic and Infusion Unit, Radiation Therapy, Cancer Assistance Fund), replacing 3 placeholder services.
- PhilHealth YAKAP: 7 benefits, including screening for breast, liver, colorectal and lung cancer.

### Changed
- **Schema: these fields can now be `null`** (not known yet): program `source`, clinic `isWalkIns` and `canDoBoth`, support group `socmedURL` and `founder`. Apps should show "Not available" for `null`, and check booking with `=== true` / `=== false`.
- PhilHealth YAKAP rewritten from its official page (philhealth.gov.ph/yakap): name, member groups, description, requirement and 5 steps.
- Z Benefits: one requirement ("PhilHealth ID") and one step (go to the hospital's Z Benefits coordinator). Official details stay in each program's `source`.
- Feeds: `content` is now a short summary; the link to the full article stays in `source`.
- AMUMA and House of Hope: `socmedURL` is now the group's official Facebook page.

### Removed
- SPMC Cancer Institute's 3 contacts: they belonged to other organizations. SPMC's `contacts` is now an empty list.
- 12 placeholder doctor photos (`imageURL` is now empty for ids 1–11 and 13).

### Note for apps
Some text is now longer than before (one YAKAP benefit is 387 characters). Apps that check text length or require `true`/`false` may need to allow these values.

## 2026-11-10 · version `9bcd4cb` · first public release

### Added
- Public read-only API on a Cloudflare Worker (Workers Static Assets): 5 datasets, each with a JSON data file and a JSON Schema. `GET /` lists them.
- CI on every change: validate every file against its schema, run the Worker tests, deploy, smoke-test the live URL, and roll back automatically if the smoke test fails.
- JSON error responses with CORS, and a crash guard in the Worker.
- Images served from the repo at `/images/…` (AMUMA's image is the first).
- API docs: `/docs` (Swagger UI) and `/openapi.json` (OpenAPI 3.1).
- README as a full API reference.

### Tried and dropped the same day
- AWS S3, then Cloudflare R2, as the host (replaced by Workers Static Assets).
- An email of the update list on each data change (removed).
