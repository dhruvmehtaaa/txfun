import { NextRequest, NextResponse } from 'next/server'
import { createServerClientRW, createAdminClient } from '@/lib/supabase-server'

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
    const betId = body.betId

    if (!betId) {
      return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 })
    }

    // Get the bet, verify it's won and not yet redeemed, and get payout amount
    const { data: bet, error: betError } = await admin
      .from('bets')
      .select('id, status, payout, redeemed_at')
      .eq('id', betId)
      .eq('user_id', user.id)
      .single()

    if (betError || !bet) {
      return NextResponse.json({ error: 'Bet not found' }, { status: 404 })
    }

    if (bet.status !== 'won') {
      return NextResponse.json({ error: 'Bet is not won yet' }, { status: 400 })
    }

    if (bet.redeemed_at) {
      return NextResponse.json({ error: 'Bet already redeemed' }, { status: 400 })
    }

    if (!bet.payout || bet.payout <= 0) {
      return NextResponse.json({ error: 'No winnings to redeem' }, { status: 400 })
    }

    // Atomically redeem the bet and add funds to wallet
    const { error } = await admin.rpc('redeem_bet', {
      p_bet_id: betId,
      p_user_id: user.id,
    })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ success: true, payout: bet.payout })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}