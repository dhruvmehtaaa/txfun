import { createServerClientClient } from '@/lib/supabase-server'
import { createAdminClient } from '@/lib/supabase-server'
import { BetSlip } from '@/components/bet-slip'
import { MatchCard } from '@/components/match-card'
import { WalletBalance } from '@/components/wallet-balance'
import { WalletLogin } from '@/components/wallet-login'
import { DepositButton } from '@/components/deposit-button'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const supabase = await createServerClientClient()
  const admin = createAdminClient()

  const [{ data: { user } }, { data: matches }, { data: markets }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from('matches').select('*').order('match_date', { ascending: true }),
    supabase.from('markets').select('*, bet_options(*)').eq('status', 'open').order('created_at', { ascending: false }),
  ])

  // Get profile only for authenticated user
  let profile = null
  if (user) {
    const { data: profileData } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
    profile = profileData

    // If user logged in but no profile exists (wallet login), create one
    if (!profile) {
      await admin.from('profiles').insert({
        id: user.id,
        display_name: user.email?.slice(0, 10) ?? 'Anonymous',
        role: 'user',
        wallet_balance: 0,
      })
      // Re-fetch after insert
      const { data: newProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      profile = newProfile
    }
  }

  const visibleMatches = matches?.filter((match) => {
    const matchMarkets = markets?.filter((m) => m.match_id === match.id) ?? []
    // Only show if match has markets AND at least one market has odds
    return matchMarkets.length > 0 && matchMarkets.some((m) => m.bet_options?.some((opt: any) => opt.external_odds !== null))
  }) ?? []

  const tickerItems = visibleMatches.length > 0 ? visibleMatches : null

  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b border-line bg-bg-raised">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <h1 className="font-display text-3xl font-black tracking-tight text-accent [text-shadow:0_0_18px_rgba(242,169,59,0.35)]">
              Tx<span className="text-ink">.fun</span>
            </h1>
            <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-[0.2em] text-ink-faint">
              board&nbsp;open
            </span>
          </div>
          <div className="flex items-center gap-3">
            <DepositButton />
            <WalletBalance initialBalance={profile?.wallet_balance ?? undefined} />
            <WalletLogin />
          </div>
        </div>

        {/* Odds ticker */}
        <div className="overflow-hidden border-t border-line bg-felt-deep py-1.5">
          {tickerItems ? (
            <div className="ticker-track">
              {[...tickerItems, ...tickerItems].map((match, i) => (
                <span
                  key={`${match.id}-${i}`}
                  className="flex items-center gap-2 px-6 font-mono text-xs text-accent-bright whitespace-nowrap"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-win" />
                  {match.team_a} <span className="text-ink-faint">vs</span> {match.team_b}
                </span>
              ))}
            </div>
          ) : (
            <div className="px-6 font-mono text-xs text-ink-faint">board resetting&hellip;</div>
          )}
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3 mb-5">
              <h2 className="font-display text-xl font-bold uppercase tracking-wide text-ink">
                Live Matches
              </h2>
              <div className="h-px flex-1 bg-line" />
              <span className="font-mono text-xs text-ink-faint">{visibleMatches.length} listed</span>
            </div>
            <div className="space-y-5">
              {visibleMatches.map((match, i) => (
                <div
                  key={match.id}
                  className="animate-flip"
                  style={{ animationDelay: `${Math.min(i, 8) * 70}ms` }}
                >
                  <MatchCard
                    match={match}
                    markets={markets?.filter((m) => m.match_id === match.id) ?? []}
                  />
                </div>
              ))}
              {visibleMatches.length === 0 && (
                <div className="ticket rounded-md p-8 text-center text-ink-dim font-mono text-sm">
                  No markets on the board right now. Check back soon.
                </div>
              )}
            </div>
          </div>

          <div className="lg:sticky lg:top-6 lg:self-start animate-rise" style={{ animationDelay: "120ms" }}>
            <BetSlip />
          </div>
        </div>
      </main>
    </div>
  )
}
