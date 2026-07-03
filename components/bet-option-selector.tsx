'use client'

import { useState, useRef, useEffect } from 'react'
import { calcPayout } from '@/lib/odds'
import { toast } from 'react-hot-toast'

interface BetOption {
  id: string
  label: string
  total_amount_bet: number
  external_odds: number | null
  display_label?: string | null
}

interface BetOptionSelectorProps {
  marketId: string
  options: BetOption[]
}

export function BetOptionSelector({
  marketId,
  options,
}: BetOptionSelectorProps) {
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null)
  const [stake, setStake] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)

  const selectedOption = options.find((o) => o.id === selectedOptionId)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setSelectedOptionId(null)
        setStake('')
      }
    }

    document.addEventListener('mousedown', handleClickOutside)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const handlePlaceBet = async () => {
    const stakeNum = parseFloat(stake)

    if (!selectedOption || isNaN(stakeNum) || stakeNum <= 0) return

    const response = await fetch('/api/bets', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        marketId,
        betOptionId: selectedOption.id,
        amount: stakeNum,
        externalOdds: selectedOption.external_odds ?? null,
      }),
    })

    if (response.ok) {
      toast.success('Prediction made!')
      setStake('')
      setSelectedOptionId(null)

      // Refresh to update balance and bet list
      setTimeout(() => window.location.reload(), 500)
    } else {
      const error = await response.json()

      const errorMsg = error.errors
        ? `Failed: ${error.errors
            .map((e: any) => e.error)
            .join(', ')}`
        : error.error || 'Failed to place prediction'

      toast.error(errorMsg)
    }
  }

  return (
    <div ref={containerRef} className="space-y-4">
      <div
        className={`grid gap-2 ${
          options.some(
            (o) => (o.display_label ?? o.label).toLowerCase() === 'draw'
          )
            ? 'grid-cols-3'
            : 'grid-cols-2'
        }`}
      >
        {options.map((option) => {
          const isSelected = selectedOptionId === option.id

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => {
                if (selectedOptionId === option.id) {
                  setSelectedOptionId(null)
                  setStake('')
                } else {
                  setSelectedOptionId(option.id)
                }
              }}
              className={`p-3 rounded-md border transition-all duration-200 ${
                isSelected
                  ? 'border-accent bg-accent/15 scale-[1.02] shadow-md shadow-accent/20'
                  : 'border-line-bright bg-surface-raised hover:border-ink-faint hover:bg-surface active:scale-95'
              }`}
            >
              <div
                className={`font-display font-bold text-lg uppercase tracking-wide ${
                  isSelected ? 'text-accent-bright' : 'text-ink-dim'
                }`}
              >
                {option.display_label ?? option.label}
              </div>

              {option.external_odds && (
                <div
                  className={`mt-2 font-mono text-xl font-bold ${
                    isSelected ? 'text-win' : 'text-win/80'
                  }`}
                >
                  {option.external_odds.toFixed(2)}x
                </div>
              )}
            </button>
          )
        })}
      </div>

      <div>
        <input
          type="number"
          step="1"
          min="1"
          max="1000"
          value={stake}
          onChange={(e) => setStake(e.target.value)}
          placeholder="Enter stake"
          className="w-full px-3 py-2 bg-surface-raised border border-line-bright rounded-md font-mono text-ink placeholder-ink-faint focus:outline-none focus:border-accent"
        />
      </div>

      {selectedOption && stake && (
        <div className="felt-panel rounded-md p-3 space-y-2 border border-line">
          <div>
            <div className="text-xs font-mono uppercase tracking-wide text-ink-faint">Potential Payout</div>

            {selectedOption.external_odds ? (
              <div className="text-lg font-mono font-semibold text-win">
                $
                {calcPayout(
                  parseFloat(stake),
                  selectedOption.external_odds
                ).toLocaleString()}
              </div>
            ) : (
              <div className="text-xs text-ink-faint">
                Pari-mutuel odds calculated at placement
              </div>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handlePlaceBet}
        disabled={!selectedOptionId || !stake || parseFloat(stake) <= 0}
        className="w-full py-2 bg-accent text-accent-ink rounded-md font-display font-bold uppercase tracking-wide disabled:opacity-40 disabled:cursor-not-allowed hover:bg-accent-bright transition-colors"
      >
        Predict
      </button>
    </div>
  )
}