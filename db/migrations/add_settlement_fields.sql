-- Add settlement tracking fields to markets table
ALTER TABLE markets
  ADD COLUMN resolved_at TIMESTAMPTZ,
  ADD COLUMN winner TEXT CHECK (winner IN ('HOME', 'AWAY', 'DRAW')),
  ADD COLUMN settled_seq INT,
  ADD COLUMN merkle_proof JSONB;

-- Ensure either both resolved_at and winner are set, or neither
ALTER TABLE markets
  ADD CONSTRAINT unique_resolution
  CHECK (
    (resolved_at IS NULL AND winner IS NULL) OR
    (resolved_at IS NOT NULL AND winner IS NOT NULL)
  );

-- Index for finding unresolved markets
CREATE INDEX idx_markets_resolved ON markets(resolved_at);
CREATE INDEX idx_markets_unresolved ON markets(status, match_id)
  WHERE status = 'open' AND resolved_at IS NULL;