import { SupabaseClient } from '@supabase/supabase-js'
import { Market, BetOption } from './types'
import { SettlementUpdate } from './types/txline'

// Extended Market type with settlement fields
export interface MarketWithExternal extends Market {
  external_id?: string | null
  resolved_at: string | null
  winner: string | null
  settled_seq: number | null
  merkle_proof: any
}

// Get all unresolved open markets that need settlement
export async function getUnresolvedMarkets(
  supabase: SupabaseClient
): Promise<MarketWithExternal[]> {
  const { data, error } = await supabase
    .from('markets')
    .select(
      '*, matches!inner(external_id)'
    )
    .eq('status', 'open')
    .is('resolved_at', null)
    .order('created_at', { ascending: true })

  if (error) throw error
  return (data || []).map((m) => ({
    ...m,
    external_id: (m.matches as any)?.external_id,
  })) as MarketWithExternal[]
}

// Get a single market by fixture ID
export async function getMarketByFixtureId(
  supabase: SupabaseClient,
  fixtureId: number
): Promise<MarketWithExternal | null> {
  const { data, error } = await supabase
    .from('markets')
    .select(
      '*, matches!inner(external_id)'
    )
    .eq('matches.external_id', `txodds_${fixtureId}`)
    .single()

  if (error) return null
  return {
    ...data,
    external_id: (data?.matches as any)?.external_id,
  } as MarketWithExternal
}

// Update market with settlement data
export async function updateMarketWithSettlement(
  supabase: SupabaseClient,
  marketId: string,
  settlement: SettlementUpdate
): Promise<void> {
  const { error } = await supabase
    .from('markets')
    .update({
      resolved_at: settlement.resolvedAt.toISOString(),
      winner: settlement.winner,
      settled_seq: settlement.settledSeq,
      merkle_proof: settlement.merkleProof,
      status: 'settled',
    })
    .eq('id', marketId)

  if (error) throw error
}

// Find bet option ID by label (HOME/AWAY/DRAW)
export async function findBetOptionByLabel(
  supabase: SupabaseClient,
  marketId: string,
  label: string
): Promise<string | null> {
  const { data: market } = await supabase
    .from('markets')
    .select('*, matches!inner(team_a, team_b)')
    .eq('id', marketId)
    .single()

  if (!market) return null

  const teamA = (market.matches as any)?.team_a as string | undefined
  const teamB = (market.matches as any)?.team_b as string | undefined

  const targetLabel = (label === 'HOME' ? teamA : label === 'AWAY' ? teamB : 'draw')?.toLowerCase()
  if (!targetLabel) return null

  // bet_options.label is stored with the original team-name casing (e.g. "Manchester United"),
  // so compare case-insensitively instead of doing an exact-match .eq() against a lowercased value.
  const { data: options } = await supabase
    .from('bet_options')
    .select('id, label')
    .eq('market_id', marketId)

  const match = options?.find((o) => o.label?.toLowerCase() === targetLabel)

  return match?.id || null
}