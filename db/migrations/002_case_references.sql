-- M1: Case reference generation table
-- Tracks allocated references for atomic, idempotent allocation

CREATE TABLE IF NOT EXISTS case_references (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  office_id UUID NOT NULL REFERENCES offices(id),
  series VARCHAR(2) NOT NULL,
  -- 'LS' for cases, 'TR' for transmittals
  year INT NOT NULL,
  number INT NOT NULL,
  reference VARCHAR(32) NOT NULL UNIQUE,
  idempotency_key VARCHAR(255) NOT NULL,
  allocated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE(office_id, series, year, number),
  UNIQUE(office_id, idempotency_key)
);

CREATE INDEX idx_case_references_office_series_year ON case_references(office_id, series, year);
CREATE INDEX idx_case_references_idempotency_key ON case_references(idempotency_key);
