-- Add redeemed_at field to bets table for manual claim tracking
ALTER TABLE bets
  ADD COLUMN redeemed_at TIMESTAMPTZ;

-- Index for finding bets ready to redeem
CREATE INDEX idx_bets_redeem ON bets(user_id, bet_option_id)
  WHERE status = 'won' AND payout IS NOT NULL AND redeemed_at IS NULL;