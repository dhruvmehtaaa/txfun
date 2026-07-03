-- Ensure the bets table broadcasts changes via Supabase Realtime.
-- Without this, the bet-slip's postgres_changes subscription never fires,
-- so a bet that gets settled server-side (cron or admin) won't show its
-- updated status/redeem button until the page is manually reloaded.
ALTER PUBLICATION supabase_realtime ADD TABLE bets;
