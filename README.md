# Sports Betting Platform

A full-stack sports betting application using Next.js 14 (App Router), TypeScript, Tailwind CSS, and Supabase with pari-mutuel odds.

## Features

- **Pari-mutuel odds**: Pool-based betting where winners share the pool minus house edge
- **External odds reference**: Shows bookmaker odds for comparison (1X2 markets)
- **Atomic bet placement**: Database-level transactions prevent race conditions
- **Early bird bonus**: +10% payout for bets placed within 30 minutes of market creation
- **Auto match sync**: Fetches fixtures from TXOdds API every 12 hours
- **Admin dashboard**: Settle markets and manage matches
- **Leaderboard**: Real-time rankings based on total winnings
- **Row-level security**: Users only see their own financial data

## Setup

1. **Create Supabase project** and get your API keys

2. **Configure environment variables**:
```bash
cp .env.example .env.local
# Fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
```

3. **Apply database schema**:
```bash
# Run in Supabase SQL editor or via CLI
psql -f db/schema.sql
psql -f db/rls.sql
psql -f db/functions.sql
psql -f db/triggers.sql  # Auto-create profiles on signup
```

4. **Set first admin**:
```sql
UPDATE profiles SET role = 'admin' WHERE id = 'your-user-uuid';
```

5. **Run the app**:
```bash
npm run dev
```

## Project Structure

```
/app
  /page.tsx           - Main betting page
  /admin/page.tsx     - Admin dashboard
  /loading.tsx        - Loading component
  /api/bets/route.ts  - Place bet endpoint
  /api/admin/settle/route.ts - Settle market endpoint (with TxLINE verification)
  /api/cron/settle-markets/route.ts - Auto-settlement cron endpoint
  /api/sync/route.ts  - Match sync from TXOdds
  /api/sync/odds/route.ts - External odds sync

/components
  bet-slip.tsx        - Sidebar bet slip
  match-card.tsx      - Match display
  market-list.tsx     - Markets (always expanded)
  bet-option-selector.tsx - Bet placement UI
  leaderboard.tsx     - Top winners
  wallet-balance.tsx  - User balance display
  settlement-proof-viewer.tsx - Merkle proof display
  market-settlement-status.tsx - Settlement status badge

/db
  schema.sql          - Database tables
  migrations/         - Database migration scripts
    add_settlement_fields.sql - Settlement tracking fields
  rls.sql             - Row-level security policies
  functions.sql       - Stored procedures (place_bet, settle_market)
  cron.sql            - Cron job setup queries

/lib
  supabase-server.ts  - Server-side Supabase clients
  odds.ts             - Pari-mutuel odds calculation
  store.ts            - Zustand state management
  types.ts            - TypeScript types
  types/txline.ts     - TxLINE API types
  txline-client.ts    - TxLINE API client
  settlement-logic.ts - Pure settlement functions
  settlement-queries.ts - Database settlement queries
  settlement-service.ts - Settlement orchestrator
```

## API Endpoints

### Match Sync
- `POST /api/sync` - Fetches matches from TXOdds, populates matches table
- `PUT /api/sync` - Creates betting markets for upcoming matches
- `POST /api/sync/odds` - Fetches external odds for reference display

### Betting
- `POST /api/bets` - Place a bet
- `POST /api/admin/settle` - Admin: settle a market (accepts optional `fixtureId` for automatic resolution via TxLINE)

### Settlement (New)
- `POST /api/cron/settle-markets` - Auto-settle all unresolved markets (requires CRON_SECRET)
- `POST /api/admin/settle` - Manual settlement with optional TxLINE verification via `fixtureId` parameter

## Security Notes

- Service role key is NEVER exposed to client
- All bets placed via RPC function with FOR UPDATE locks
- RLS ensures users can't see others' financial data
- Admin role checked on every admin request from database
