'use client'

import { createContext, useContext, useEffect, useState, useMemo } from 'react'
import type { User } from '@supabase/supabase-js'
import { createBrowserClientClient } from '@/lib/supabase-client'

interface AuthContextValue {
  user: User | null
  // true until we have a definitive answer from Supabase about session state.
  // Every consumer MUST treat `isLoading === true` as "unknown", not "logged out",
  // otherwise you get a flash of logged-out UI (or worse, a flash of stale data).
  isLoading: boolean
}

const AuthContext = createContext<AuthContextValue>({ user: null, isLoading: true })

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Create the client once per provider instance, not once per render.
  const supabase = useMemo(() => createBrowserClientClient(), [])

  useEffect(() => {
    let cancelled = false

    // onAuthStateChange fires immediately on subscribe with the current
    // state (INITIAL_SESSION), and again for every future SIGNED_IN /
    // SIGNED_OUT / TOKEN_REFRESHED event. Because it's a single subscription
    // driving a single piece of state, events are applied in the order
    // Supabase emits them - there's no way for a stale "logged out" result
    // to land after a newer "logged in" result and clobber it, which is
    // exactly the race you'd get from multiple independent getUser() calls.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (cancelled) return
      setUser(session?.user ?? null)
      setIsLoading(false)
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [supabase])

  return (
    <AuthContext.Provider value={{ user, isLoading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
