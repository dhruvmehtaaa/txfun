'use client'

import { useState } from 'react'
import { toast } from 'react-hot-toast'
import { useAuth } from '@/lib/auth-context'

interface DepositButtonProps {
  onBalanceUpdate?: () => void
}

export function DepositButton({ onBalanceUpdate }: DepositButtonProps) {
  const { user } = useAuth()
  const [amount, setAmount] = useState<string>('')
  const [isDepositing, setIsDepositing] = useState(false)

  const handleDeposit = async () => {
    if (!user) {
      toast.error('Please connect wallet first')
      return
    }
    const num = parseFloat(amount)
    if (isNaN(num) || num <= 0) return

    setIsDepositing(true)
    const response = await fetch('/api/deposit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: num }),
    })

    if (response.ok) {
      toast.success(`Added $${num} to wallet`)
      setAmount('')

      // Trigger a custom event - the balance component will handle the update
      window.dispatchEvent(new CustomEvent('wallet-balance-updated'))

      onBalanceUpdate?.()
    } else {
      const error = await response.json()
      toast.error(error.error || 'Deposit failed')
    }
    setIsDepositing(false)
  }

  if (!user) return null

  return (
    <div className="flex items-center gap-2">
      <input
        type="number"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        placeholder="Amount"
        className="w-24 px-2 py-1 bg-surface-raised border border-line-bright rounded-md font-mono text-ink text-sm focus:outline-none focus:border-accent"
        min="1"
        max="10000"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      />
      <button
        onClick={handleDeposit}
        disabled={isDepositing || !amount}
        className="px-3 py-1 bg-win text-accent-ink rounded-md font-display font-bold uppercase tracking-wide text-sm hover:bg-win/90 disabled:opacity-50 transition-colors"
        type="button"
      >
        {isDepositing ? '...' : 'Deposit'}
      </button>
    </div>
  )
}