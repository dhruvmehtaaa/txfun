'use client'

import { useEffect, useState } from 'react'
import { calcPayout, formatCurrency } from '@/lib/odds'
import { createBrowserClientClient } from '@/lib/supabase-client'
import { useAuth } from '@/lib/auth-context'

async function redeemBet(betId: string): Promise<{success: boolean, payout?: number, error?: string}> {
  const response = await fetch('/api/bets/redeem', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ betId }),
  })
  return response.json()
}

interface Bet {
  id: string
  amount: number
  odds_at_placement: number
  status: string
  payout: number | null
  placed_at: string
  redeemed_at: string | null
  markets: {
    title: string
    matches: { team_a: string; team_b: string } | null
  } | null
  bet_options: { label: string; display_label: string | null } | null
}

export function BetSlip() {
  const { user, isLoading: authLoading } = useAuth()
  const [bets, setBets] = useState<Bet[]>([])
  const [redeemingId, setRedeemingId] = useState<string | null>(null)

  useEffect(() => {
    if (!user) {
      setBets([])
      return
    }

    let cancelled = false
    const currentUserId = user.id
    const supabase = createBrowserClientClient()

    const fetchBets = async () => {
      const { data: betsData } = await supabase
        .from('bets')
        .select(`
          id,
          amount,
          odds_at_placement,
          status,
          payout,
          placed_at,
          redeemed_at,
          markets!market_id!inner(title, match_id, matches!match_id(team_a, team_b)),
          bet_options!bet_option_id!inner(label, display_label)
        `)
        .order('placed_at', { ascending: false })
        .limit(10)

      if (cancelled || user.id !== currentUserId) return
      setBets((betsData as unknown as Bet[]) || [])
    }

    fetchBets()

    const channel = supabase
      .channel(`user-bets-${currentUserId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bets' }, () => {
        fetchBets()
      })
      .subscribe()

    return () => {
      cancelled = true
      supabase.removeChannel(channel)
    }
  }, [user])

  if (authLoading) {
    return (
      <div className="ticket rounded-md p-4">
        <div className="text-center text-ink-faint font-mono text-sm py-4">Loading predictions...</div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="ticket rounded-md p-4">
        <div className="text-center text-ink-faint py-4">
          <div className="text-sm">Connect wallet to see your predictions</div>
        </div>
      </div>
    )
  }

  if (bets.length === 0) {
    return (
      <div className="ticket rounded-md p-4">
        <div className="text-center text-ink-faint py-4">
          <div className="text-sm">No bets placed yet</div>
          <div className="text-xs mt-1 font-mono">Place predictions from the markets below</div>
        </div>
      </div>
    )
  }

  return (
    <div className="ticket rounded-md p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-bold uppercase tracking-wide text-ink">Your Predictions</h3>
        <span className="text-xs font-mono text-accent bg-felt border border-line-bright rounded-full px-2 py-0.5">{bets.length}</span>
      </div>

      <div className="space-y-2.5 max-h-[calc(100vh-12rem)] overflow-y-auto pr-1">
        {bets.map((bet) => {
          const match = bet.markets?.matches
          const marketTitle = bet.markets?.title ?? 'Market'
          const optionLabel = bet.bet_options?.display_label ?? bet.bet_options?.label ?? 'Option'

          const statusStyles = {
            won: { border: 'border-l-win', dot: 'bg-win', badge: 'bg-win/10 text-win ring-1 ring-inset ring-win/30' },
            lost: { border: 'border-l-loss', dot: 'bg-loss', badge: 'bg-loss/10 text-loss ring-1 ring-inset ring-loss/30' },
            pending: { border: 'border-l-ink-faint', dot: 'bg-ink-faint', badge: 'bg-surface-raised text-ink-dim ring-1 ring-inset ring-line-bright' },
          } as const
          const s = statusStyles[bet.status as keyof typeof statusStyles] ?? statusStyles.pending

          const handleRedeem = async () => {
            setRedeemingId(bet.id)
            const result = await redeemBet(bet.id)
            if (result.error) {
              alert(result.error)
              setRedeemingId(null)
            } else {
              // Successful redeem - refresh page to prevent double-click
              setTimeout(() => window.location.reload(), 500)
            }
          }

          return (
            <div key={bet.id} className={`bg-surface-raised border-l-4 ${s.border} rounded-r-md rounded-l-sm p-3`}>
              {match && (
                <div className="text-[11px] uppercase tracking-wide text-ink-faint font-medium mb-1 font-mono">
                  {match.team_a} <span className="text-line-bright">vs</span> {match.team_b}
                </div>
              )}

              <div className="flex items-baseline justify-between gap-2 mb-2">
                <span className="text-sm text-ink-dim">{marketTitle}</span>
                <span className="text-sm font-semibold text-ink">{optionLabel}</span>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-ink-faint block leading-tight">To win</span>
                  <span className="text-sm font-mono font-semibold text-win tabular-nums">
                    {formatCurrency(calcPayout(bet.amount, bet.odds_at_placement))}
                  </span>
                </div>

                <span className={`inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-full capitalize ${s.badge}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                  {bet.status}
                </span>
              </div>

              {/* Won bets that haven't been redeemed - show Redeem button */}
              {bet.status === 'won' && bet.payout && bet.payout > 0 && !bet.redeemed_at && (
                <div className="mt-2 pt-2 border-t border-dashed border-line">
                  <button
                    onClick={handleRedeem}
                    disabled={redeemingId === bet.id}
                    className="w-full text-center text-xs font-display font-bold uppercase tracking-wide text-accent-ink bg-win hover:bg-win/90 rounded-md py-1.5 transition-colors disabled:opacity-50"
                  >
                    {redeemingId === bet.id ? 'Claiming...' : `Redeem ${formatCurrency(bet.payout)}`}
                  </button>
                </div>
              )}

              {/* Lost bets - show Resolved status */}
              {bet.status === 'lost' && (
                <div className="mt-2 pt-2 border-t border-dashed border-line text-xs text-ink-faint text-center font-mono">
                  Resolved
                </div>
              )}

              {/* Redeemed bets - show claimed status */}
              {bet.redeemed_at && bet.status === 'won' && (
                <div className="mt-2 pt-2 border-t border-dashed border-line text-xs text-win text-center font-mono">
                  Claimed
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}