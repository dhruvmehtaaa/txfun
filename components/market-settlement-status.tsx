'use client'

import { Market } from '@/lib/types'

interface MarketSettlementStatusProps {
  market: Market & {
    resolved_at?: string | null
    winner?: string | null
  }
}

export function MarketSettlementStatus({ market }: MarketSettlementStatusProps) {
  if (market.status === 'open') {
    return (
      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-mono font-medium bg-accent/15 text-accent-bright ring-1 ring-inset ring-accent/30">
        Open
      </span>
    )
  }

  if (market.status === 'settled' && market.winner) {
    const winnerLabel = market.winner.toLowerCase()
    return (
      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-mono font-medium bg-win/15 text-win ring-1 ring-inset ring-win/30">
        Settled: {winnerLabel}
      </span>
    )
  }

  return (
    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-mono font-medium bg-surface-raised text-ink-faint ring-1 ring-inset ring-line-bright">
      {market.status}
    </span>
  )
}