import { Match } from '@/lib/types'
import { MarketList } from './market-list'
import { format } from 'date-fns'

interface MatchCardProps {
  match: Match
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

// Sport icon mapping based on venue/competition
function getSportIcon(venue: string | null): string {
  const v = venue?.toLowerCase() || ''
  if (v.includes('world cup') || v.includes('friendly')) return '⚽'
  if (v.includes('premier league') || v.includes('championship')) return '⚽'
  if (v.includes('nba') || v.includes('basketball')) return '🏀'
  if (v.includes('nfl') || v.includes('football')) return '🏈'
  if (v.includes('mlb') || v.includes('baseball')) return '⚾'
  if (v.includes('tennis') || v.includes('atp')) return '🎾'
  return '⚽' // Default to soccer
}

export function MatchCard({ match, markets }: MatchCardProps) {
  const matchTime = match.match_date ? format(new Date(match.match_date), 'MMM d, h:mm a') : 'TBD'

  return (
    <div className="ticket rounded-md overflow-hidden
      transition-all duration-300 hover:border-accent-dim hover:shadow-lg hover:shadow-black/50 hover:-translate-y-0.5">
      <div className="p-4 pt-5 border-b border-dashed border-line">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-felt border border-line-bright rounded-full flex items-center justify-center">
              <span className="text-base">{getSportIcon(match.venue)}</span>
            </div>
            <div>
              <h3 className="font-display text-xl font-bold tracking-wide text-ink uppercase">
                {match.team_a} <span className="text-accent">vs</span> {match.team_b}
              </h3>
              <p className="text-xs font-mono text-ink-faint">{match.venue}</p>
            </div>
          </div>
          <span className="text-xs font-mono text-ink-dim border border-line-bright rounded px-2 py-1">{matchTime}</span>
        </div>
      </div>

      <MarketList markets={markets} />
    </div>
  )
}