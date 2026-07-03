export type MarketStatus = 'open' | 'closed' | 'settled'
export type BetStatus = 'pending' | 'won' | 'lost' | 'void'
export type UserRole = 'user' | 'admin'

export interface Match {
  id: string
  team_a: string
  team_b: string
  match_date: string | null
  venue: string | null
  status: string
  created_at: string
}

export interface BetOption {
  id: string
  market_id: string
  label: string
  total_amount_bet: number
  external_odds: number | null
  display_label?: string | null
}

export interface Market {
  id: string
  match_id: string
  title: string
  market_type: string
  status: MarketStatus
  result: string | null
  total_pool: number
  house_edge_pct: number
  created_at: string
  updated_at: string
  bet_options: BetOption[]
}

export interface Bet {
  id: string
  user_id: string
  market_id: string
  bet_option_id: string
  amount: number
  odds_at_placement: number
  status: BetStatus
  payout: number | null
  placed_at: string
  settled_at: string | null
}

export interface Profile {
  id: string
  display_name: string | null
  role: UserRole
  wallet_balance: number
}

export interface Transaction {
  id: string
  user_id: string
  type: 'bet' | 'win' | 'topup' | 'refund'
  amount: number
  description: string | null
  reference_id: string | null
  created_at: string
}

export interface LeaderboardEntry {
  id: string
  display_name: string | null
  wallet_balance: number
  total_winnings: number
  bets_won: number
  total_bets: number
}