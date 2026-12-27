CREATE TABLE IF NOT EXISTS work_requests (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL,
  workers_required INTEGER NOT NULL CHECK (workers_required > 0),
  location TEXT NOT NULL,
  work_date DATE NOT NULL,
  daily_pay NUMERIC(10, 2) NOT NULL CHECK (daily_pay > 0),
  prerequisites TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);