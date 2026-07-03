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

    // Check admin role from database (not JWT)
    const { data: profile } = await admin
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json().catch(() => ({}))
    const formData = body && Object.keys(body).length > 0 ? body : await request.formData()
    const marketId = body?.marketId || formData.get('marketId')
    const winningOptionId = body?.winningOptionId || formData.get('winningOptionId')
    const fixtureId = body?.fixtureId ? parseInt(body.fixtureId, 10) : formData.get('fixtureId') ? parseInt(formData.get('fixtureId') as string, 10) : null

    if (!marketId || !winningOptionId) {
      return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 })
    }

    // If fixtureId provided, fetch resolution data from TxLINE
    let resolutionData: { winner: string; merkle_proof: any; resolved_at: string } | null = null
    if (fixtureId) {
      const jwt = process.env.TXODDS_JWT_TOKEN
      const apiToken = process.env.TXODDS_API_TOKEN

      if (jwt && apiToken) {
        try {
          // Fetch snapshot to get game_finalised event (API returns array directly)
          const snapshotResponse = await fetch(
            `https://txline-dev.txodds.com/api/scores/snapshot/${fixtureId}`,
            { headers: { Authorization: `Bearer ${jwt}`, 'X-Api-Token': apiToken } }
          )

          if (snapshotResponse.ok) {
            const snapshot = await snapshotResponse.json()
            const finalisedEvent = (snapshot as any).find?.((e: any) => e.Action === 'game_finalised')

            if (finalisedEvent) {
              // Fetch stat-validation for merkle proof
              const validationResponse = await fetch(
                `https://txline-dev.txodds.com/api/scores/stat-validation?fixtureId=${fixtureId}&seq=${finalisedEvent.Seq}&statKey=1&statKey2=2`,
                { headers: { Authorization: `Bearer ${jwt}`, 'X-Api-Token': apiToken } }
              )

              if (validationResponse.ok) {
                const validation = await validationResponse.json()

                // Determine winner from statToProve values (key 1 = home, key 2 = away)
                const homeGoals = validation.statToProve?.value ?? 0
                const awayGoals = validation.statToProve2?.value ?? 0
                const winner = homeGoals > awayGoals ? 'HOME' : awayGoals > homeGoals ? 'AWAY' : 'DRAW'

                resolutionData = {
                  winner,
                  merkle_proof: validation,
                  resolved_at: new Date().toISOString(),
                }
              }
            }
          }
        } catch (e) {
          // Continue without resolution data if TxLINE calls fail
          console.error('TxLINE resolution fetch failed:', e)
        }
      }
    }

    // Settle market via RPC (this now marks bets as won but doesn't auto-pay)
    const { error } = await admin.rpc('settle_market', {
      p_market_id: marketId,
      p_winning_option_id: winningOptionId,
    })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    // Store resolution data if available
    if (resolutionData) {
      await admin
        .from('markets')
        .update({
          resolved_at: resolutionData.resolved_at,
          winner: resolutionData.winner,
          merkle_proof: resolutionData.merkle_proof,
        })
        .eq('id', marketId)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}