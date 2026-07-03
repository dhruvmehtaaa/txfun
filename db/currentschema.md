## Table `profiles`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `display_name` | `text` |  Nullable |
| `role` | `user_role` |  Nullable |
| `wallet_balance` | `numeric` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |

## Table `matches`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `team_a` | `text` |  |
| `team_b` | `text` |  |
| `match_date` | `timestamptz` |  Nullable |
| `venue` | `text` |  Nullable |
| `status` | `text` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |
| `external_id` | `text` |  Nullable Unique |

## Table `markets`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `match_id` | `uuid` |  Nullable |
| `title` | `text` |  Nullable |
| `market_type` | `text` |  |
| `status` | `market_status` |  Nullable |
| `result` | `text` |  Nullable |
| `total_pool` | `numeric` |  Nullable |
| `house_edge_pct` | `numeric` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |
| `updated_at` | `timestamptz` |  Nullable |
| `resolved_at` | `timestamptz` |  Nullable |
| `winner` | `text` |  Nullable |
| `settled_seq` | `int4` |  Nullable |
| `merkle_proof` | `jsonb` |  Nullable |

## Table `bet_options`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `market_id` | `uuid` |  Nullable |
| `label` | `text` |  |
| `total_amount_bet` | `numeric` |  Nullable |
| `external_odds` | `numeric` |  Nullable |
| `fetched_at` | `timestamptz` |  Nullable |
| `display_label` | `text` |  Nullable |

## Table `bets`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  Nullable |
| `market_id` | `uuid` |  Nullable |
| `bet_option_id` | `uuid` |  Nullable |
| `amount` | `numeric` |  |
| `odds_at_placement` | `numeric` |  Nullable |
| `status` | `bet_status` |  Nullable |
| `payout` | `numeric` |  Nullable |
| `placed_at` | `timestamptz` |  Nullable |
| `settled_at` | `timestamptz` |  Nullable |
| `redeemed_at` | `timestamptz` |  Nullable |

## Table `transactions`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  Nullable |
| `type` | `transaction_type` |  |
| `amount` | `numeric` |  |
| `description` | `text` |  Nullable |
| `reference_id` | `uuid` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |

