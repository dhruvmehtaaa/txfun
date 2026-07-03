import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase-server'

const TXODDS_UPDATES_URL = 'https://txline-dev.txodds.com/api/odds/updates'

interface TxOddsEntry {
  FixtureId: number
  MessageId: string
  Ts: number
  Bookmaker: string
  BookmakerId: number
  SuperOddsType: string
  GameState: string | null
  InRunning: boolean
  MarketParameters: string | null
  MarketPeriod: string | null
  PriceNames: string[]
  Prices: number[]
  Pct: string[]
}

export async function POST(request: NextRequest) {
  try {
    const admin = createAdminClient()

    const jwtToken = process.env.TXODDS_JWT_TOKEN
    const apiToken = process.env.TXODDS_API_TOKEN

    if (!jwtToken || !apiToken) {
      return NextResponse.json({ error: 'API credentials not configured' }, { status: 500 })
    }

    // Get all upcoming matches with their external IDs
    const { data: matches } = await admin
      .from('matches')
      .select('id, external_id')
      .eq('status', 'upcoming')

    if (!matches || matches.length === 0) {
      return NextResponse.json({ success: true, message: 'No matches to fetch odds for' })
    }

    const oddsResults: Array<{ match_id: string; odds: number[] }> = []
    const missingOdds: string[] = []

    // Fetch odds for each match using updates endpoint
    for (const match of matches) {
      if (!match.external_id) continue

      const fixtureId = match.external_id.replace('txodds_', '')

      try {
        const response = await fetch(`${TXODDS_UPDATES_URL}/${fixtureId}`, {
          headers: {
            'Authorization': `Bearer ${jwtToken}`,
            'X-Api-Token': apiToken,
          },
        })

        if (!response.ok) {
          missingOdds.push(`Fixture ${fixtureId} - HTTP ${response.status}`)
          continue
        }

        const oddsData: TxOddsEntry[] = await response.json()

        // Find the latest 1X2 (match winner) market entry
        const matchWinnerEntries = oddsData
          .filter(o => o.SuperOddsType === '1X2_PARTICIPANT_RESULT')
          .sort((a, b) => b.Ts - a.Ts)

        if (matchWinnerEntries.length > 0) {
          oddsResults.push({
            match_id: match.id,
            odds: matchWinnerEntries[0].Prices.map(p => p / 1000), // Convert to decimal
          })
        } else {
          missingOdds.push(`Fixture ${fixtureId} - no 1X2 market`)
        }
      } catch (error) {
        missingOdds.push(`Fixture ${fixtureId} - error`)
      }
    }

    // Update bet_options with external odds
    const now = new Date().toISOString()

    for (const result of oddsResults) {
      // Find the market for this match
      const { data: market } = await admin
        .from('markets')
        .select('id')
        .eq('match_id', result.match_id)
        .eq('status', 'open')
        .single()

      if (!market) continue

      // Get match teams to map odds correctly
      const { data: match } = await admin
        .from('matches')
        .select('team_a, team_b')
        .eq('id', result.match_id)
        .single()

      if (!match) continue

      // Update bet_options with external odds
      // odds[0] = team_a odds (part1), odds[1] = draw odds, odds[2] = team_b odds (part2)
      const { data: options } = await admin
        .from('bet_options')
        .select('id, label, display_label')
        .eq('market_id', market.id)

      for (const option of options ?? []) {
        let externalOdds: number | null = null
        const optLabel = (option.display_label ?? option.label).toLowerCase()

        if (option.label === match.team_a && result.odds[0]) {
          externalOdds = result.odds[0]
        } else if (option.label === match.team_b && result.odds[2]) {
          externalOdds = result.odds[2]
        } else if (optLabel === 'draw') {
          externalOdds = result.odds[1] ?? null
        }

        if (externalOdds !== null && externalOdds > 0) {
          await admin
            .from('bet_options')
            .update({ external_odds: externalOdds, fetched_at: now })
            .eq('id', option.id)
        }
      }
    }

    return NextResponse.json({
      success: true,
      matchesProcessed: matches.length,
      oddsFetched: oddsResults.length,
      missingOdds: missingOdds,
      message: `${oddsResults.length} odds fetched, ${missingOdds.length} missing`,
    })
  } catch (error) {
    console.error('Odds sync error:', error)
    return NextResponse.json({ error: 'Internal server error', details: String(error) }, { status: 500 })
  }
}