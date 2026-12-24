import { NextRequest, NextResponse } from 'next/server'
import { authenticateUser } from '@/lib/auth'
import { createSessionToken, SESSION_COOKIE, SESSION_SECONDS } from '@/lib/session-token'
import { z } from 'zod'

const loginSchema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres')
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validar dados de entrada
    const validatedData = loginSchema.parse(body)
    
    // Autenticar usuário
    const user = await authenticateUser(validatedData)
    
    if (!user) {
      return NextResponse.json(
        { error: 'Credenciais inválidas' },
        { status: 401 }
      )
    }
    
    const token = await createSessionToken(user.id)
    const headers = { 'Cache-Control': 'no-store' }
    if (request.headers.get('x-cifras-client') === 'mobile') {
      return NextResponse.json({ success: true, user, token }, { headers })
    }

    const response = NextResponse.json({ success: true, user }, { headers })
    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_SECONDS,
    })
    return response
  } catch (error) {
    console.error('Erro no login:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.errors },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}
