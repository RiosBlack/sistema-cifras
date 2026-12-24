"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import type { User } from './auth'

interface AuthContextType {
  user: User | null
  loading: boolean
  isAuthenticated: boolean
  setUser: (user: User | null) => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    async function loadUser() {
      try {
        const response = await fetch('/api/auth/session', { signal: controller.signal })
        if (response.ok) {
          const { user } = await response.json()
          if (!controller.signal.aborted) setUser(user)
        }
      } catch (error) {
        if (!controller.signal.aborted) console.error('Erro ao carregar sessão:', error)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    void loadUser()
    return () => controller.abort()
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, isAuthenticated: !!user, setUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuthContext() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuthContext must be used within an AuthProvider')
  return context
}
