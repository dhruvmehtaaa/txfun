import { NextRequest, NextResponse } from 'next/server'
import { createServerClientRW, createAdminClient } from '@/lib/supabase-server'

// Test endpoint - in production this would be protected or removed
export async function POST(request: NextRequest) {
  const admin = createAdminClient()

  // For testing: get the first user
  const { data: user } = await admin.from('profiles').select('id').limit(1).single()
  if (!user) {
    return NextResponse.json({ error: 'No users found' }, { status: 404 })
  }

  const { error } = await admin
    .from('profiles')
    .update({ wallet_balance: 100 })
    .eq('id', user.id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true, message: `Added test balance to user ${user.id}` })
}