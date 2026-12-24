import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const user = await getSessionFromRequest(request)
  return NextResponse.json({ user }, {
    status: user ? 200 : 401,
    headers: { 'Cache-Control': 'no-store' },
  })
}
