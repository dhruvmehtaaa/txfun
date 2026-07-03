export const dynamic = 'force-dynamic'

import { createServerClientClient, createAdminClient } from '@/lib/supabase-server'

export default async function AdminPage() {
  const supabase = await createServerClientClient()
  const admin = createAdminClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return <div className="p-8 bg-bg min-h-screen text-ink font-mono">Please log in</div>
  }

  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    return <div className="p-8 bg-bg min-h-screen text-loss font-mono">Forbidden - Admin access required</div>
  }

  const [{ data: matches }, { data: markets }] = await Promise.all([
    admin.from('matches').select('*').order('match_date', { ascending: false }),
    admin.from('markets').select('*, bet_options(*), matches!inner(external_id)').order('created_at', { ascending: false }),
  ])

  return (
    <div className="min-h-screen bg-bg p-8">
      <h1 className="font-display text-3xl font-black uppercase tracking-wide text-accent mb-6">Admin Dashboard</h1>

      <section className="mb-8">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide text-ink-dim mb-4">Matches</h2>
        <div className="ticket rounded-md p-4">
          <p className="text-ink-faint font-mono text-sm">Match management coming soon</p>
          {matches?.map((match) => (
            <div key={match.id} className="border-b border-dashed border-line py-2 last:border-b-0">
              <div className="text-ink">
                {match.team_a} vs {match.team_b}
              </div>
              <div className="text-sm text-ink-faint font-mono">{match.match_date}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold uppercase tracking-wide text-ink-dim mb-4">Open Markets</h2>
        <div className="ticket rounded-md p-4">
          {markets?.map((market) => (
            <div key={market.id} className="border-b border-dashed border-line py-3 last:border-b-0">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-ink">{market.title}</div>
                  <div className="text-sm text-ink-faint font-mono">
                    Pool: ${market.total_pool?.toLocaleString()}
                  </div>
                </div>
                <form action="/api/admin/settle" method="post" className="flex gap-2">
                  <input type="hidden" name="marketId" value={market.id} />
                  <input
                    type="hidden"
                    name="fixtureId"
                    value={(market.matches as any)?.external_id?.replace('txodds_', '') || ''}
                  />
                  <select name="winningOptionId" className="bg-surface-raised border border-line-bright rounded-md px-2 py-1 text-ink font-mono text-sm">
                    {market.bet_options?.map((opt: { id: string; label: string; display_label?: string | null }) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.display_label || opt.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="px-3 py-1 bg-win text-accent-ink rounded-md font-display font-bold uppercase tracking-wide text-sm hover:bg-win/90 transition-colors"
                  >
                    Settle
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
