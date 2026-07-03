'use client'

import { useEffect, useState } from 'react'
import { formatCurrency } from '@/lib/odds'
import { createBrowserClientClient } from '@/lib/supabase-client'
import { useAuth } from '@/lib/auth-context'

interface WalletBalanceProps {
  // Optional SSR-provided initial value, purely for first-paint speed.
  // It is never trusted on its own - it's only shown once `useAuth()`
  // confirms a real, current session for this exact user.
  initialBalance?: number
}

export function WalletBalance({ initialBalance }: WalletBalanceProps) {
  const { user, isLoading: authLoading } = useAuth()
  const [balance, setBalance] = useState<number | null>(null)

  useEffect(() => {
    // No confirmed user -> no balance, period. This also covers the
    // "still figuring out auth state" case (authLoading), so we never
    // render a balance before login is actually confirmed.
    if (!user) {
      setBalance(null)
      return
    }

    // Guard against a race where the user logs out (or a different
    // wallet logs in) while a fetch for the *previous* user is still
    // in flight - only apply the result if it still matches the user
    // this effect run was started for.
    let cancelled = false
    const currentUserId = user.id
    const supabase = createBrowserClientClient()

    const fetchBalance = async () => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('wallet_balance')
        .eq('id', currentUserId)
        .single()

      if (cancelled) return
      if (profile?.wallet_balance !== undefined) {
        setBalance(profile.wallet_balance)
      }
    }

    fetchBalance()

    const handleBalanceUpdate = () => fetchBalance()
    window.addEventListener('wallet-balance-updated', handleBalanceUpdate)

    const interval = setInterval(fetchBalance, 5000)

    return () => {
      cancelled = true
      window.removeEventListener('wallet-balance-updated', handleBalanceUpdate)
      clearInterval(interval)
    }
  }, [user])

  if (authLoading || !user || balance === null) {
    return null
  }

  return (
    <div className="bg-felt border border-line-bright rounded-md px-4 py-2 transition-all duration-300">
      <span className="text-ink-faint text-xs uppercase tracking-wide font-mono">Balance</span>
      <span className="ml-2 font-mono font-semibold text-win">{formatCurrency(balance)}</span>
    </div>
  )
}
