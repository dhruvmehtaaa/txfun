// TxLINE/TXODDS API Types

// Fixture snapshot returns an array of events directly
export type FixtureSnapshot = Event[]

export interface Event {
  FixtureId: number
  Action: string
  Seq: number
  Ts: number
  Score?: {
    Participant1?: {
      Total?: { Goals: number }
    }
    Participant2?: {
      Total?: { Goals: number }
    }
  }
}

export interface ScoresStatValidation {
  ts: number
  statToProve: ScoreStat
  statToProve2: ScoreStat
  eventStatRoot: number[]
  summary: {
    fixtureId: number
    updateStats?: object
    eventStatsSubTreeRoot?: number[]
  }
  statProof: ProofNode[]
  statProof2: ProofNode[]
  subTreeProof: ProofNode[]
  mainTreeProof: ProofNode[]
}

export interface ScoreStat {
  key: number
  value: number
  period: number
}

export interface ProofNode {
  hash: number[]
  isRightSibling: boolean
}

export interface SettlementUpdate {
  marketId: string
  winner: 'HOME' | 'AWAY' | 'DRAW'
  resolvedAt: Date
  settledSeq: number
  merkleProof: ScoresStatValidation
}