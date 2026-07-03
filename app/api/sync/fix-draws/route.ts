import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase-server'

const TXODDS_UPDATES_URL = 'https://txline-dev.txodds.com/api/odds/updates'

export async function POST(request: NextRequest) {
  try {
    const admin = createAdminClient()

    const jwtToken = process.env.TXODDS_JWT_TOKEN
    const apiToken = process.env.TXODDS_API_TOKEN

    if (!jwtToken || !apiToken) {
      return NextResponse.json({ error: 'API credentials not configured' }, { status: 500 })
    }

    // Find markets without draw options
    const { data: markets } = await admin
      .from('markets')
      .select('id, match_id')
      .eq('status', 'open')

    if (!markets || markets.length === 0) {
      return NextResponse.json({ success: true, message: 'No markets found' })
    }

    let drawsAdded = 0

    for (const market of markets) {
      // Check if this market already has a draw option
      const { data: existingOptions } = await admin
        .from('bet_options')
        .select('label')
        .eq('market_id', market.id)

      const hasDraw = existingOptions?.some(o => o.label.toLowerCase() === 'draw')
      if (hasDraw) continue

      // Get the match info
      const { data: match } = await admin
        .from('matches')
        .select('team_a, team_b, external_id')
        .eq('id', market.match_id)
        .single()

      if (!match?.external_id) continue

      // Check if the API has draw odds for this match
      const fixtureId = match.external_id.replace('txodds_', '')
      try {
        const response = await fetch(`${TXODDS_UPDATES_URL}/${fixtureId}`, {
          headers: {
            'Authorization': `Bearer ${jwtToken}`,
            'X-Api-Token': apiToken,
          },
        })

        if (response.ok) {
          const oddsData = await response.json()
          const hasDraw = oddsData.some((o: any) =>
            o.SuperOddsType === '1X2_PARTICIPANT_RESULT' &&
            o.PriceNames?.includes('draw')
          )

          if (hasDraw) {
            // Add draw option
            await admin.from('bet_options').insert({
              market_id: market.id,
              label: 'draw',
              display_label: 'Draw',
              total_amount_bet: 0,
              external_odds: null,
            })
            drawsAdded++
          }
        }
      } catch (e) {
        // Continue
      }
    }

    return NextResponse.json({
      success: true,
      drawsAdded,
    })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error', details: String(error) }, { status: 500 })
  }
}