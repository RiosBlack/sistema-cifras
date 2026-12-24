import type { Prisma } from '@prisma/client'
import { NextResponse, type NextRequest } from 'next/server'
import { getSessionFromRequest, type User } from './auth'

export function apiError(status: number, error: string) {
  return NextResponse.json({ error }, { status })
}

export async function requireUser(request: NextRequest, admin = false) {
  const user = await getSessionFromRequest(request)
  if (!user) throw apiError(401, 'Entre na sua conta para continuar')
  if (admin && user.role !== 'ADMIN') throw apiError(403, 'Acesso restrito a administradores')
  return user
}

export function canReadCifra(user: User, cifra: { userId: string; user: { role: User['role'] } }) {
  return cifra.userId === user.id || user.role === 'ADMIN' || cifra.user.role === 'ADMIN'
}

export function canReadRepertorio(user: User, repertorio: { userId: string; user: { role: User['role'] } }) {
  return repertorio.userId === user.id || (user.role === 'USER' && repertorio.user.role === 'ADMIN')
}

export function visibleRepertorioCifras(user: User): Prisma.RepertorioCifraWhereInput {
  if (user.role === 'ADMIN') return {}
  return { cifra: { OR: [{ userId: user.id }, { user: { role: 'ADMIN' } }] } }
}
