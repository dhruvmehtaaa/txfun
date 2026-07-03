-- Reset all settled bets to pending (for testing the new redeem flow)
UPDATE bets SET status = 'pending', payout = NULL, settled_at = NULL, redeemed_at = NULL
WHERE status IN ('won', 'lost');

-- Reset all settled markets to open
UPDATE markets SET status = 'open', result = NULL
WHERE status = 'settled';

-- Clear resolution fields
UPDATE markets SET resolved_at = NULL, winner = NULL, settled_seq = NULL, merkle_proof = NULL
WHERE resolved_at IS NOT NULL;