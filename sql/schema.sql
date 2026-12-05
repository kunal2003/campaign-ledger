-- Nqobani Masayile
CREATE TABLE IF NOT EXISTS raw_snapshot (
  snapshot_date TEXT NOT NULL,
  source TEXT NOT NULL,
  project_id INTEGER NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY (snapshot_date, source, project_id)
);

CREATE TABLE IF NOT EXISTS campaign (
  project_id INTEGER PRIMARY KEY,
  name TEXT,
  main_category TEXT NOT NULL,
  category TEXT NOT NULL,
  country TEXT NOT NULL,
  currency TEXT NOT NULL,
  goal REAL NOT NULL CHECK (goal > 0),
  goal_usd REAL NOT NULL CHECK (goal_usd > 0),
  launched_at TEXT NOT NULL,
  deadline TEXT NOT NULL,
  duration_days REAL NOT NULL CHECK (duration_days > 0),
  state TEXT NOT NULL CHECK (state IN ('successful', 'failed', 'canceled', 'suspended', 'live', 'undefined')),
  pledged_usd REAL,
  backers INTEGER,
  source_snapshot TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS campaign_split (
  project_id INTEGER PRIMARY KEY REFERENCES campaign (project_id),
  split TEXT NOT NULL CHECK (split IN ('train', 'validation', 'test'))
);

CREATE TABLE IF NOT EXISTS model_run (
  run_id INTEGER PRIMARY KEY,
  model TEXT NOT NULL,
  trained_through TEXT NOT NULL,
  created_at TEXT NOT NULL,
  test_auc REAL,
  test_brier REAL
);

CREATE TABLE IF NOT EXISTS prediction (
  run_id INTEGER NOT NULL REFERENCES model_run (run_id),
  project_id INTEGER NOT NULL REFERENCES campaign (project_id),
  probability REAL NOT NULL CHECK (probability BETWEEN 0 AND 1),
  expected_pledges_if_funded REAL,
  PRIMARY KEY (run_id, project_id)
);

CREATE TABLE IF NOT EXISTS support_assignment (
  project_id INTEGER PRIMARY KEY REFERENCES campaign (project_id),
  arm TEXT NOT NULL CHECK (arm IN ('support', 'control')),
  assigned_at TEXT NOT NULL,
  cost_usd REAL
);

CREATE TABLE IF NOT EXISTS settlement (
  project_id INTEGER PRIMARY KEY REFERENCES campaign (project_id),
  collected_usd REAL,
  platform_fee_usd REAL,
  refunded_usd REAL,
  settled_at TEXT
);

CREATE VIEW IF NOT EXISTS category_outcomes AS
SELECT main_category,
       COUNT(*) AS resolved,
       SUM(state = 'successful') AS funded,
       ROUND(AVG(state = 'successful'), 4) AS success_rate,
       ROUND(SUM(CASE WHEN state = 'successful' THEN pledged_usd ELSE 0 END)) AS funded_usd
FROM campaign
WHERE state IN ('successful', 'failed')
GROUP BY main_category;

CREATE VIEW IF NOT EXISTS pilot_readout AS
SELECT a.arm,
       COUNT(*) AS campaigns,
       ROUND(AVG(c.state = 'successful'), 4) AS funded_rate,
       ROUND(AVG(COALESCE(s.platform_fee_usd, 0)), 2) AS fee_per_campaign,
       ROUND(AVG(COALESCE(a.cost_usd, 0)), 2) AS cost_per_campaign
FROM support_assignment a
JOIN campaign c ON c.project_id = a.project_id
LEFT JOIN settlement s ON s.project_id = a.project_id
GROUP BY a.arm;
