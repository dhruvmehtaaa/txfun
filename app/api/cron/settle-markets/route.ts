import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase-server'
import { settleMarket } from '@/lib/settlement-service'
import { getUnresolvedMarkets } from '@/lib/settlement-queries'

export async function POST(request: NextRequest) {
  try {
    // Optional auth check for CRON_SECRET
    const authHeader = request.headers.get('authorization')
    if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const admin = createAdminClient()

    // 1. Get all unresolved markets
    const markets = await getUnresolvedMarkets(admin)

    const results = []

    // 2. Settle each market
    for (const market of markets) {
      if (!market.external_id) continue

      const fixtureId = parseInt(market.external_id.replace('txodds_', ''), 10)
      if (!fixtureId) continue

      // 3. Call settlement service
      const result = await settleMarket(market.id, fixtureId, admin)
      results.push(result)
    }

    // 4. Return summary
    const succeeded = results.filter((r) => r.success).length
    const failed = results.filter((r) => !r.success).length

    return NextResponse.json({
      success: true,
      total: results.length,
      succeeded,
      failed,
      results,
    })
  } catch (error) {
    console.error('Settlement error:', error)
    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}