export const dynamic = 'force-dynamic'

import { createAdminClient } from '@/lib/supabase-server'

export async function Leaderboard() {
  const admin = createAdminClient()

  const { data: leaderboard } = await admin.from('leaderboard').select('*').limit(10)

  return (
    <div className="ticket rounded-md p-4">
      <h3 className="font-display font-bold uppercase tracking-wide text-ink mb-3">Leaderboard</h3>

      <div className="space-y-2">
        {leaderboard?.map((entry, index) => (
          <div
            key={entry.id}
            className="flex items-center justify-between py-2 border-b border-dashed border-line last:border-b-0"
          >
            <div className="flex items-center gap-2">
              <span className="text-sm font-mono font-medium w-6 text-ink-faint">
                {index + 1 === 1 ? '🥇' : index + 1 === 2 ? '🥈' : index + 1 === 3 ? '🥉' : index + 1}
              </span>
              <span className="text-sm text-ink-dim">{entry.display_name ?? 'Anonymous'}</span>
            </div>
            <div className="text-right">
              <div className="text-sm font-mono font-medium text-win">
                ${entry.total_winnings?.toLocaleString() ?? 0}
              </div>
              <div className="text-xs text-ink-faint font-mono">{entry.bets_won} wins</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}