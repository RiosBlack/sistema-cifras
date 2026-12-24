import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getSessionUserId, SESSION_COOKIE } from '@/lib/session-token'

// Rotas que requerem autenticação
const protectedRoutes = ['/dashboard', '/repertorio']

// Rotas que requerem permissão de administrador
const adminRoutes = ['/admin']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  // Verificar se a rota está protegida
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route))
  const isAdminRoute = adminRoutes.some(route => pathname.startsWith(route))
  
  if (!isProtectedRoute && !isAdminRoute) return NextResponse.next()

  const isAuthenticated = !!(await getSessionUserId(request.cookies.get(SESSION_COOKIE)?.value))

  // Se tentar acessar rota protegida sem estar logado
  if (isProtectedRoute && !isAuthenticated) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(loginUrl)
  }
  
  // Se tentar acessar rota de admin sem estar logado
  if (isAdminRoute && !isAuthenticated) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(loginUrl)
  }
  
  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
