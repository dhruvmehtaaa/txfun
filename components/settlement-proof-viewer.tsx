'use client'

import { ScoresStatValidation } from '@/lib/types/txline'

interface SettlementProofViewerProps {
  merkleProof: ScoresStatValidation | null
  winner: string | null
  homeGoals: number
  awayGoals: number
}

export function SettlementProofViewer({
  merkleProof,
  winner,
  homeGoals,
  awayGoals,
}: SettlementProofViewerProps) {
  if (!merkleProof) {
    return (
      <div className="bg-surface border border-line rounded-md p-4">
        <p className="text-ink-faint text-sm font-mono">No settlement proof available</p>
      </div>
    )
  }

  return (
    <div className="bg-surface border border-line rounded-md p-4 space-y-3">
      <div>
        <h4 className="text-sm font-display font-bold uppercase tracking-wide text-ink-dim mb-2">
          Settlement Proof
        </h4>
        <div className="grid grid-cols-2 gap-4 text-sm font-mono">
          <div>
            <span className="text-ink-faint">Final Score:</span>
            <span className="ml-2 text-ink">
              {homeGoals} - {awayGoals}
            </span>
          </div>
          <div>
            <span className="text-ink-faint">Winner:</span>
            <span className="ml-2 text-win font-medium">
              {winner?.toLowerCase() || 'N/A'}
            </span>
          </div>
          <div>
            <span className="text-ink-faint">Proven:</span>
            <span className="ml-2 text-accent-bright">
              {merkleProof.ts}
            </span>
          </div>
          <div>
            <span className="text-ink-faint">Root Hash:</span>
            <span className="ml-2 text-ink-dim text-xs truncate">
              {merkleProof.eventStatRoot}
            </span>
          </div>
        </div>
      </div>

      <details className="text-xs">
        <summary className="text-ink-faint cursor-pointer hover:text-accent font-mono">
          View Full Proof JSON
        </summary>
        <pre className="mt-2 bg-bg p-3 rounded-md overflow-x-auto text-ink-dim font-mono">
          {JSON.stringify(merkleProof, null, 2)}
        </pre>
      </details>
    </div>
  )
}