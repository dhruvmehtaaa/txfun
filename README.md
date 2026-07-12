# txfun 🎯

**TxODDS based sports betting, built on real odds, settled by real results.**

A full-stack sports betting platform where bettors pool their money on match outcomes — the pool (minus a house edge) is split among winners, priced dynamically as bets come in. Live bookmaker odds are shown for reference, results are auto-verified against a live sports-data feed powered bt TxODDS, and every payout is settled atomically.

Live demo: **[txfun.vercel.app](https://txfun.vercel.app)**

Built with Next.js, TypeScript, Tailwind CSS, and Supabase (Postgres + RLS).

---



## Features

- 🔒 **Atomic bet placement** — database-level transactions (`FOR UPDATE` locks) eliminate race conditions on concurrent bets
- 🔄 **Auto match sync** — fixtures pulled from the TxOdds API every 5 minutes via cron
- ✅ **Verified auto-settlement** — results cross-checked against the TxLINE API

---

## System Architecture

```mermaid
flowchart TB
    subgraph Client["CLIENT"]
        Browser["Browser — Next.js UI"]
    end

    subgraph App["txfun — Next.js(Vercel)"]
        UI["Pages: matches • bet slip • leaderboard • admin"]
        Zustand["Zustand store (client state)"]
        API_bets["POST /api/bets"]
        API_sync["/api/sync + /api/sync/odds"]
        API_settle["/api/admin/settle"]
        API_cron["/api/cron/settle-markets"]
    end

    subgraph Data["Supabase (Postgres)"]
        RPC["RPC: place_bet() / settle_market()\n(FOR UPDATE locks)"]
        DB["profiles • matches • markets • bets"]
        RLS["Row-Level Security"]
    end

    subgraph External["External"]
        TxOdds["TxOdds API — fixtures & 1X2 odds"]
        TxLINE["TxLINE API — result verification"]
        Cron["Vercel Cron — every 2h"]
    end

    Browser --> UI
    UI <--> Zustand
    UI --> API_bets --> RPC --> DB
    DB -.-> RLS

    Cron --> API_sync --> TxOdds
    API_sync --> DB

    Cron --> API_cron --> API_settle --> TxLINE
    API_settle --> RPC
    UI -. "admin manual" .-> API_settle
```

---

## User Flow: Placing a Bet

```mermaid
sequenceDiagram
    actor User
    participant UI as Match/Bet Slip UI
    participant API as POST /api/bets
    participant RPC as place_bet() RPC
    participant DB as Postgres

    User->>UI: Open match, pick market & outcome
    User->>UI: Enter stake
    UI->>UI: Check wallet balance client-side
    UI->>API: Submit bet
    API->>RPC: Call place_bet() (atomic)
    RPC->>DB: FOR UPDATE lock on market
    DB-->>RPC: Lock acquired
    RPC->>DB: Insert bet, deduct wallet, re-price pool
    DB-->>RPC: Committed
    RPC-->>API: Success + new odds
    API-->>UI: Confirmed
    UI-->>User: Wallet & pool odds update live
```

---

## Settlement Flow

```mermaid
flowchart LR
    Cron["Vercel Cron\nfires every 2h"] --> Endpoint["/api/cron/settle-markets\n(CRON_SECRET auth)"]
    Endpoint --> Find["Find unresolved\nmarkets past kickoff"]
    Find --> TxLINE["Query TxLINE API\nfor fixture result"]
    TxLINE --> Logic["settlement-logic.ts\n(pure function)\ndetermine winners"]
    Logic --> RPC["settle_market() RPC\npay out pool"]
    RPC --> Proof["Merkle settlement\nproof generated"]
    Proof --> Board["Leaderboard & wallets updated"]
```

---

## Data Model

```mermaid
erDiagram
    profiles ||--o{ bets : places
    markets ||--o{ bets : receives
    matches ||--o{ markets : has

    profiles {
        uuid id PK
        text role
        numeric wallet_balance
        numeric total_winnings
        timestamp created_at
    }
    matches {
        bigint id PK
        text txodds_fixture_id
        text home_team
        text away_team
        timestamp kickoff_at
        text status
    }
    markets {
        bigint id PK
        bigint match_id FK
        text market_type
        numeric pool_total
        jsonb external_odds
        text settlement_status
        text settlement_proof
    }
    bets {
        bigint id PK
        uuid user_id FK
        bigint market_id FK
        text outcome
        numeric stake
        boolean early_bird_bonus
        numeric payout
        timestamp created_at
    }
```

---

## Setup

1. **Create a Supabase project** and get your API keys

2. **Configure environment variables**:

   ```bash
   cp .env.example .env.local
   # Fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
   ```

3. **Apply the database schema**:

   ```bash
   # Run in Supabase SQL editor or via CLI
   psql -f db/schema.sql
   psql -f db/rls.sql
   psql -f db/functions.sql
   psql -f db/triggers.sql  # Auto-create profiles on signup
   ```

4. **Set the first admin**:

   ```sql
   UPDATE profiles SET role = 'admin' WHERE id = 'your-user-uuid';
   ```

5. **Run the app**:

   ```bash
   npm run dev
   ```

---

## Project Structure

```
/app
  /page.tsx                        Main betting page
  /admin/page.tsx                  Admin dashboard
  /loading.tsx                     Loading component
  /api/bets/route.ts               Place bet endpoint
  /api/admin/settle/route.ts       Settle market endpoint (with TxLINE verification)
  /api/cron/settle-markets/route.ts  Auto-settlement cron endpoint
  /api/sync/route.ts               Match sync from TxOdds
  /api/sync/odds/route.ts          External odds sync

/components
  bet-slip.tsx                     Sidebar bet slip
  match-card.tsx                   Match display
  market-list.tsx                  Markets (always expanded)
  bet-option-selector.tsx          Bet placement UI
  wallet-balance.tsx               User balance display
  settlement-proof-viewer.tsx      Merkle proof display
  market-settlement-status.tsx     Settlement status badge

/db
  schema.sql                       Database tables
  migrations/
    add_settlement_fields.sql      Settlement tracking fields
  rls.sql                          Row-level security policies
  functions.sql                    Stored procedures (place_bet, settle_market)
  cron.sql                         Cron job setup queries

/lib
  supabase-server.ts               Server-side Supabase clients
  odds.ts                          TxODDS based odds calculation
  store.ts                         Zustand state management
  types.ts                         TypeScript types
  types/txline.ts                  TxLINE API types
  txline-client.ts                 TxLINE API client
  settlement-logic.ts              Pure settlement functions
  settlement-queries.ts            Database settlement queries
  settlement-service.ts            Settlement orchestrator
```

---

## API Endpoints

### Match Sync
- `POST /api/sync` — Fetches matches from TxOdds, populates the matches table
- `PUT /api/sync` — Creates betting markets for upcoming matches
- `POST /api/sync/odds` — Fetches external odds for reference display

### Betting
- `POST /api/bets` — Place a bet
- `POST /api/admin/settle` — Admin: settle a market (accepts optional `fixtureId` for automatic resolution via TxLINE)

### Settlement
- `POST /api/cron/settle-markets` — Auto-settle all unresolved markets (requires `CRON_SECRET`)
- `POST /api/admin/settle` — Manual settlement with optional TxLINE verification via `fixtureId` parameter

---

## Security Notes

- Service role key is **never** exposed to the client
- All bets are placed via an RPC function using `FOR UPDATE` locks — no race conditions on concurrent bets
- Row-level security ensures users can't see others' financial data
- Admin role is checked on the database on every admin request

---

## Tech Stack

`Next.js(App Router)` · `TypeScript` · `Tailwind CSS` · `Supabase (Postgres + RLS)` · `Zustand` · `Vercel Cron` · `TxOdds API` · `TxLINE API`

---

## Roadmap

- [ ] More market types beyond 1X2 (over/under, both-teams-to-score)
- [ ] Multi-sport support beyond football
- [ ] Push notifications for market close & settlement
