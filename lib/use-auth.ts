"use client"

import { useAuthContext } from './auth-context'

export function useAuth() {
  const { user, setUser, loading } = useAuthContext()

  const login = async (email: string, password: string) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const result = await response.json()
      if (!response.ok) return { success: false, error: result.error }
      setUser(result.user)
      return { success: true }
    } catch {
      return { success: false, error: 'Erro de conexão' }
    }
  }

  const logout = async () => {
    const response = await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null)
    if (!response?.ok) {
      window.alert('Não foi possível sair. Verifique a conexão e tente novamente.')
      return
    }
    setUser(null)
    window.location.href = '/'
  }

  return { user, loading, login, logout, isAuthenticated: !!user }
}
