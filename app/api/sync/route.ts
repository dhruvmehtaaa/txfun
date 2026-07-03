import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase-server'

const TXODDS_API_URL = 'https://txline-dev.txodds.com/api/fixtures/snapshot'

interface TxOddsFixture {
  Ts: number
  StartTime: number
  Competition: string
  CompetitionId: number
  FixtureGroupId: number
  Participant1Id: number
  Participant1: string
  Participant2Id: number
  Participant2: string
  FixtureId: number
  Participant1IsHome: boolean
}

// Maps external fixture to match schema
function mapFixtureToMatch(fixture: TxOddsFixture) {
  return {
    external_id: `txodds_${fixture.FixtureId}`.toString(),
    team_a: fixture.Participant1,
    team_b: fixture.Participant2,
    match_date: new Date(fixture.StartTime).toISOString(),
    venue: fixture.Competition,
    status: 'upcoming',
    created_at: new Date(fixture.Ts).toISOString(),
  }
}

// Sync matches from txodds API
export async function POST(request: NextRequest) {
  try {
    // Skip auth if CRON_SECRET is not set (dev mode)
    // In production, uncomment the auth check below
    /*
    const authHeader = request.headers.get('authorization')
    if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    */

    const admin = createAdminClient()

    // Fetch fixtures from txodds
    const jwtToken = process.env.TXODDS_JWT_TOKEN
    const apiToken = process.env.TXODDS_API_TOKEN

    if (!jwtToken || !apiToken) {
      return NextResponse.json({ error: 'API credentials not configured' }, { status: 500 })
    }

    const response = await fetch(TXODDS_API_URL, {
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'X-Api-Token': apiToken,
      },
    })

    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to fetch fixtures' }, { status: response.status })
    }

    const fixtures: TxOddsFixture[] = await response.json()

    // Transform and upsert matches
    const matches = fixtures.map(mapFixtureToMatch)

    // Upsert matches using external_id for conflict resolution
    const { error } = await admin.from('matches').upsert(matches, {
      onConflict: 'external_id',
    })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      count: matches.length,
    })
  } catch (error) {
    console.error('Sync error:', error)
    return NextResponse.json({ error: 'Internal server error', details: String(error) }, { status: 500 })
  }
}

// Trigger match market creation for upcoming matches
export async function PUT(request: NextRequest) {
  try {
    const admin = createAdminClient()

    const jwtToken = process.env.TXODDS_JWT_TOKEN
    const apiToken = process.env.TXODDS_API_TOKEN

    if (!jwtToken || !apiToken) {
      return NextResponse.json({ error: 'API credentials not configured' }, { status: 500 })
    }

    // Find matches that already have open markets
    const { data: existingMarketMatches } = await admin
      .from('markets')
      .select('match_id')
      .eq('status', 'open')

    const matchesWithMarkets = new Set(existingMarketMatches?.map((m: { match_id: string }) => m.match_id))

    // Find upcoming matches without open markets
    const { data: matches, error: matchesError } = await admin
      .from('matches')
      .select('id, team_a, team_b, external_id')
      .eq('status', 'upcoming')

    if (matchesError) {
      return NextResponse.json({ error: matchesError.message }, { status: 500 })
    }

    // Filter out matches that already have markets
    const matchesWithoutMarkets = matches?.filter((m) => !matchesWithMarkets.has(m.id)) ?? []

    let marketsCreated = 0
    let optionsCreated = 0

    // Create markets for matches without existing markets
    for (const match of matchesWithoutMarkets) {
      const fixtureId = match.external_id?.replace('txodds_', '')
      let oddsData: any[] = []

      // Try to fetch odds to determine market types (use /updates for better coverage)
      if (fixtureId) {
        try {
          const oddsResponse = await fetch(`https://txline-dev.txodds.com/api/odds/updates/${fixtureId}`, {
            headers: {
              'Authorization': `Bearer ${jwtToken}`,
              'X-Api-Token': apiToken,
            },
          })
          if (oddsResponse.ok) {
            oddsData = await oddsResponse.json()
          }
        } catch (e) {
          // Continue without odds
        }
      }

      // Check if 1X2 market has draw option
      const hasDraw = oddsData.some((o: any) =>
        o.SuperOddsType === '1X2_PARTICIPANT_RESULT' &&
        o.PriceNames?.includes('draw')
      )

      // Create match winner market
      const { data: market } = await admin
        .from('markets')
        .insert({
          match_id: match.id,
          title: hasDraw
            ? `Match Winner: ${match.team_a} vs ${match.team_b}`
            : `Winner: ${match.team_a} vs ${match.team_b}`,
          market_type: 'match_winner',
          status: 'open',
          total_pool: 0,
          house_edge_pct: 5.0,
        })
        .select('id')
        .single()

      if (market) {
        // Create options with draw if available
        const options = hasDraw
          ? [
              { market_id: market.id, label: match.team_a, display_label: match.team_a, total_amount_bet: 0, external_odds: null },
              { market_id: market.id, label: 'draw', display_label: 'Draw', total_amount_bet: 0, external_odds: null },
              { market_id: market.id, label: match.team_b, display_label: match.team_b, total_amount_bet: 0, external_odds: null },
            ]
          : [
              { market_id: market.id, label: match.team_a, total_amount_bet: 0, external_odds: null },
              { market_id: market.id, label: match.team_b, total_amount_bet: 0, external_odds: null },
            ]

        await admin.from('bet_options').insert(options)
        optionsCreated += options.length
        marketsCreated++
      }
    }

    return NextResponse.json({
      success: true,
      matchesFound: matches?.length ?? 0,
      marketsCreated,
      optionsCreated,
    })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error', details: String(error) }, { status: 500 })
  }
}