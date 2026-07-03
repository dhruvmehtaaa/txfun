import { Event, SettlementUpdate } from './types/txline'

// Find the game_finalised event in the fixture snapshot
// Takes an array directly (API returns array, not { events: [] })
export function findGameFinalisedEvent(events: Event[] | undefined): Event | null {
  return events?.find((event) => event.Action === 'game_finalised') || null
}

// Determine winner based on goals
export function determineWinner(
  homeGoals: number,
  awayGoals: number
): 'HOME' | 'AWAY' | 'DRAW' {
  if (homeGoals > awayGoals) return 'HOME'
  if (awayGoals > homeGoals) return 'AWAY'
  return 'DRAW'
}

// Build settlement data object
export function buildSettlementData(
  marketId: string,
  merkleProof: any,
  winner: 'HOME' | 'AWAY' | 'DRAW',
  seq: number
): SettlementUpdate {
  return {
    marketId,
    winner,
    resolvedAt: new Date(),
    settledSeq: seq,
    merkleProof,
  }
}