'use client'

import { BetOptionSelector } from './bet-option-selector'

interface MarketListProps {
  markets: Array<{
    id: string
    match_id: string
    title: string
    market_type: string
    status: string
    total_pool: number
    result: string | null
    house_edge_pct: number
    bet_options: Array<{
      id: string
      label: string
      total_amount_bet: number
      external_odds: number | null
      display_label?: string | null
    }>
  }>
}

export function MarketList({ markets }: MarketListProps) {
  if (markets.length === 0) {
    return (
      <div className="p-4 text-center font-mono text-sm text-ink-faint">
        No open markets for this match
      </div>
    )
  }

  return (
    <div>
      {markets.map((market) => (
        <div key={market.id} className="border-b border-dashed border-line last:border-b-0">
          <div className="p-4">
            <div className="mb-3 flex items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-accent">&#9670;</span>
              <span className="font-medium text-ink">{market.title}</span>
            </div>

            <BetOptionSelector
              marketId={market.id}
              options={market.bet_options}
            />
          </div>
        </div>
      ))}
    </div>
  )
}