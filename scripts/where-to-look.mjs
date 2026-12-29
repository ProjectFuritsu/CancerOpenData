// Where to look for a value that is not given yet, by field name.
// Used by missing-v2.mjs (the checklist) and curation.mjs (/curation.json).
export const empty = (v) => v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0);

export const WHERE = {
  bgImageURL: "the institution's own logo, or a photo we took or one that is CC0 or public domain",
  imageURL: "a photo the doctor agreed to share (consent needed)",
  contacts: "the official website's contact page, the official Facebook page, or a phone call",
  branchName: "the official website or the office signboard",
  latitude: "Google Maps pin of the office (copy the coordinates)",
  longitude: "Google Maps pin of the office (copy the coordinates)",
  schedule: "the official website, the Facebook page, or a phone call",
  cancerTypes: "the program or service page (only if it names the cancers)",
  applicationURL: "the official website (online application page)",
  sources: "the official page the facts come from",
  amount: "the official circular or program page",
  fee: "the hospital's billing office or price list",
  meetingSchedule: "the group's Facebook page or a message to the group",
  tags: "write 1–3 topics from the post",
  bookingType: "the hospital's doctor page or a call to the clinic",
  description: "the hospital's doctor page",
  socmedURL: "the group's official Facebook page",
  serviceSchedule: "the hospital's service page or a phone call",
  requirements: "the hospital's service page, Malasakit desk or social worker",
  procedure: "the hospital's service page, Malasakit desk or social worker",
  eligibility: "the program page",
  founders: "the group's About page",
};
