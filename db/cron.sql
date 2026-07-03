-- Supabase Cron Jobs (requires pg_cron extension)
-- Run: SELECT cron.schedule('match-sync', '0 */2 * * *', $$SELECT net.http_post('http://your-app-url/api/sync', '{}', 'application/json', headers=>'{Authorization: Bearer your-cron-secret}'$$) );

-- Alternative: Direct HTTP function for external API sync
-- This would be set up in a Supabase edge function or database webhook

-- For testing, you can manually trigger sync via:
-- curl -X POST http://localhost:3000/api/sync \
--   -H "Authorization: Bearer your-cron-secret"

-- Match status updates (close markets for started/finished matches)
-- UPDATE matches SET status = 'in_progress' WHERE match_date < NOW() AND status = 'upcoming';
-- UPDATE matches SET status = 'completed' WHERE match_date < NOW() - INTERVAL '3 hours' AND status = 'in_progress';

-- Close markets for completed matches
-- UPDATE markets SET status = 'closed' WHERE match_id IN (SELECT id FROM matches WHERE status IN ('in_progress', 'completed'));