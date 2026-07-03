import { createTxlineClient } from './txline-client'
import {
  findGameFinalisedEvent,
  determineWinner,
  buildSettlementData,
} from './settlement-logic'
import { updateMarketWithSettlement, findBetOptionByLabel } from './settlement-queries'
import { SupabaseClient } from '@supabase/supabase-js'
import { SettlementUpdate } from './types/txline'

export interface SettlementResult {
  marketId: string
  success: boolean
  winner?: 'HOME' | 'AWAY' | 'DRAW'
  error?: string
}

export async function settleMarket(
  marketId: string,
  fixtureId: number,
  supabase: SupabaseClient
): Promise<SettlementResult> {
  const jwt = process.env.TXODDS_JWT_TOKEN
  const apiToken = process.env.TXODDS_API_TOKEN

  if (!jwt || !apiToken) {
    return {
      marketId,
      success: false,
      error: 'API credentials not configured',
    }
  }

  const client = createTxlineClient({ jwt, apiToken })

  try {
    // 1. Fetch fixture snapshot
    const snapshot = await client.fetchFixtureSnapshot(fixtureId)

    // 2. Find game_finalised event (snapshot is an array directly)
    const finalisedEvent = findGameFinalisedEvent(snapshot)
    if (!finalisedEvent) {
      return {
        marketId,
        success: false,
        error: 'No game_finalised event found',
      }
    }

    // 3. Fetch stat-validation with the sequence number
    const statValidation = await client.fetchStatValidation(
      fixtureId,
      finalisedEvent.Seq
    )

    // 4. Determine winner from goals (statToProve.key 1 = home, key 2 = away)
    const winner = determineWinner(
      statValidation.statToProve?.value ?? 0,
      statValidation.statToProve2?.value ?? 0
    )

    // 5. Build settlement data
    const settlement: SettlementUpdate = buildSettlementData(
      marketId,
      statValidation,
      winner,
      finalisedEvent.Seq
    )

    // 6. Find the winning bet option ID
    const winningOptionId = await findBetOptionByLabel(supabase, marketId, winner)
    if (!winningOptionId) {
      return {
        marketId,
        success: false,
        error: 'Could not find winning bet option',
      }
    }

    // 7. Call settle_market RPC to mark bets as won/lost
    const { error } = await supabase.rpc('settle_market', {
      p_market_id: marketId,
      p_winning_option_id: winningOptionId,
    })

    if (error) {
      return {
        marketId,
        success: false,
        error: error.message,
      }
    }

    // 8. Update database with settlement proof
    await updateMarketWithSettlement(supabase, marketId, settlement)

    return {
      marketId,
      success: true,
      winner,
    }
  } catch (error) {
    console.error(`Settlement error for market ${marketId}:`, error)
    return {
      marketId,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}