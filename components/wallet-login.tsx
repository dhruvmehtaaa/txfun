'use client'

import { useState, useEffect } from 'react'
import { createBrowserClientClient } from '@/lib/supabase-client'
import { useAuth } from '@/lib/auth-context'
import { LogIn, LogOut } from 'lucide-react'
import { toast } from 'react-hot-toast'

declare global {
  interface Window {
    solana?: {
      isPhantom?: boolean
      publicKey?: { toString: () => string }
      connect: () => Promise<{ publicKey: { toString: () => string } }>
      signMessage: (message: Uint8Array, encoding?: string) => Promise<{ signature: Uint8Array }>
    }
  }
}

export function WalletLogin() {
  // The button's state now comes from the SAME confirmed session as
  // WalletBalance / BetSlip (via useAuth), instead of the Phantom
  // extension's own connection state. Phantom being "connected" just
  // means a wallet is plugged in - it says nothing about whether
  // Supabase actually accepted the signed message and created a
  // session. Those are two different things and this bug was born
  // from treating them as the same one.
  const { user, isLoading } = useAuth()
  const [isConnecting, setIsConnecting] = useState(false)
  const [hasMounted, setHasMounted] = useState(false)

  useEffect(() => {
    setHasMounted(true)
  }, [])

  const handleLogin = async () => {
    if (!window.solana?.isPhantom) {
      window.open('https://phantom.app', '_blank')
      return
    }

    setIsConnecting(true)
    try {
      await window.solana.connect()

      const supabase = createBrowserClientClient()
      const { error } = await supabase.auth.signInWithWeb3({
        chain: 'solana',
        statement: 'I accept the Terms of Service at https://yourapp.com/tos',
        wallet: window.solana as any,
      })

      if (error) {
        console.error('Supabase signInWithWeb3 error:', error)
        toast.error('Wallet sign-in failed, please try again')
        return
      }
      // No manual state update needed here - AuthProvider's
      // onAuthStateChange listener picks up the new session and every
      // consumer (balance, bet slip, this button) updates together.
    } catch (error) {
      console.error('Phantom connection error:', error)
      toast.error('Could not connect to Phantom')
    } finally {
      setIsConnecting(false)
    }
  }

  const handleLogout = async () => {
    const supabase = createBrowserClientClient()
    await supabase.auth.signOut()
  }

  if (user) {
    const address = user.user_metadata?.custom_claims?.address ?? user.email ?? 'Wallet'
    return (
      <button
        onClick={handleLogout}
        className="flex items-center gap-2 px-4 py-2 bg-surface-raised border border-line-bright text-ink rounded-md font-mono text-sm hover:border-accent-dim hover:text-accent-bright transition-colors"
        type="button"
      >
        <LogOut size={16} />
        {typeof address === 'string' && address.length > 12
          ? `${address.slice(0, 4)}...${address.slice(-4)}`
          : address}
      </button>
    )
  }

  return (
    <button
      onClick={handleLogin}
      disabled={hasMounted && (isConnecting || isLoading)}
      className="flex items-center gap-2 px-4 py-2 bg-accent text-accent-ink rounded-md font-display font-bold uppercase tracking-wide text-sm hover:bg-accent-bright disabled:opacity-50 transition-colors glow-pulse"
      type="button"
    >
      <LogIn size={16} />
      {isConnecting ? 'Connecting...' : 'Connect Phantom'}
    </button>
  )
}
