import { NextRequest, NextResponse } from 'next/server'
import { createServerClientRW, createAdminClient } from '@/lib/supabase-server'

interface BetRequest {
  marketId: string
  betOptionId: string
  amount: number
  externalOdds?: number | null
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClientRW()
    const admin = createAdminClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const bets: BetRequest[] = Array.isArray(body.bets) ? body.bets : [body]

    if (bets.length === 0 || bets.some(b => !b.marketId || !b.betOptionId || !b.amount || b.amount <= 0)) {
      return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 })
    }

    const results = []
    const errors = []

    // Place each bet atomically
    for (const bet of bets) {
      // Verify market is open and get options
      const { data: market, error: marketError } = await admin
        .from('markets')
        .select('*, bet_options(*)')
        .eq('id', bet.marketId)
        .single()

      if (marketError || !market || market.status !== 'open') {
        errors.push({ marketId: bet.marketId, error: 'Market not open' })
        continue
      }

      // If external odds provided, use them; otherwise calculate pari-mutuel
      let odds = bet.externalOdds
      if (!odds) {
        // Calculate pari-mutuel odds from current pool
        const totalPool = market.bet_options.reduce((s: number, o: { total_amount_bet: number }) => s + o.total_amount_bet, 0) + bet.amount
        const selected = market.bet_options.find((o: { id: string }) => o.id === bet.betOptionId)
        if (!selected) {
          errors.push({ marketId: bet.marketId, error: 'Invalid option' })
          continue
        }
        const amountOnSelected = selected.total_amount_bet + bet.amount
        if (amountOnSelected <= 0) {
          errors.push({ marketId: bet.marketId, error: 'Cannot calculate odds' })
          continue
        }
        odds = Math.max(1.01, (totalPool / amountOnSelected) * (1 - market.house_edge_pct / 100))
      }

      // Place bet via RPC for atomicity
      const { data, error } = await supabase.rpc('place_bet', {
        p_user_id: user.id,
        p_market_id: bet.marketId,
        p_bet_option_id: bet.betOptionId,
        p_amount: bet.amount,
        p_odds: odds,
      })

      if (error) {
        errors.push({ marketId: bet.marketId, error: error.message })
      } else {
        results.push({ marketId: bet.marketId, betId: data?.bet_id })
      }
    }

    if (errors.length > 0 && results.length === 0) {
      return NextResponse.json({ error: 'All bets failed', errors }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      placed: results.length,
      errors: errors.length > 0 ? errors : undefined,
    })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}