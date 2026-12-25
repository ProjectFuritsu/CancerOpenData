-- Reports from users about wrong or old data. A report is a lead: it never changes the data.
-- Times are UTC ISO text (2026-12-25T02:30:00.000Z), so they sort and compare as text.
-- No IP address, name or contact detail of the sender is stored.
CREATE TABLE reports (
  report_id   INTEGER PRIMARY KEY AUTOINCREMENT, -- AUTOINCREMENT: ids of deleted reports are never reused
  dataset     TEXT    NOT NULL,
  record_id   INTEGER NOT NULL,
  field       TEXT,
  details     TEXT    NOT NULL CHECK (length(details) BETWEEN 10 AND 1000),
  status      TEXT    NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'checking', 'fixed', 'rejected')),
  created_at  TEXT    NOT NULL,
  updated_at  TEXT,
  resolved_at TEXT
);

CREATE INDEX reports_status ON reports (status, report_id);
