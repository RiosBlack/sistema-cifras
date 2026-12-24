import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import type { NextRequest } from 'next/server'
import { getSessionUserId, SESSION_COOKIE } from './session-token'

const prisma = new PrismaClient()

export interface LoginCredentials {
  email: string
  password: string
}

export interface User {
  id: string
  email: string
  name: string
  role: 'USER' | 'ADMIN'
}

export async function authenticateUser(credentials: LoginCredentials): Promise<User | null> {
  try {
    // Buscar usuário pelo email
    const user = await prisma.user.findUnique({
      where: { email: credentials.email }
    })

    if (!user) {
      return null
    }

    // Verificar senha
    const isValidPassword = await bcrypt.compare(credentials.password, user.password)

    if (!isValidPassword) {
      return null
    }

    // Retornar dados do usuário (sem a senha)
    return {
      id: user.id,
      email: user.email,
      name: user.name || '',
      role: user.role
    }
  } catch (error) {
    console.error('Erro na autenticação:', error)
    return null
  }
}

export async function getUserById(id: string): Promise<User | null> {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, name: true, role: true },
  })
  return user ? { ...user, name: user.name || '' } : null
}

export async function getSessionFromRequest(request: NextRequest): Promise<User | null> {
  const authorization = request.headers.get('authorization')
  const token = authorization
    ? authorization.match(/^Bearer (\S+)$/i)?.[1]
    : request.cookies.get(SESSION_COOKIE)?.value
  const userId = await getSessionUserId(token)
  return userId ? getUserById(userId) : null
}
