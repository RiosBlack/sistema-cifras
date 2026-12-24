import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Appearance, useColorScheme } from 'react-native'
import * as SecureStore from 'expo-secure-store'

export type ThemeMode = 'light' | 'dark'
export type ThemePreference = 'system' | ThemeMode

type AppearanceSettings = {
  mode: ThemeMode
  preference: ThemePreference
  setPreference: (preference: ThemePreference) => Promise<void>
}

const preferenceKey = 'sistema-cifras.appearance.v1'
const AppearanceContext = createContext<AppearanceSettings | null>(null)

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const systemMode = useColorScheme()
  const [saved, setSaved] = useState<ThemePreference>()
  const pendingSave = useRef(Promise.resolve())

  useEffect(() => {
    let active = true
    void SecureStore.getItemAsync(preferenceKey).then((value) => {
      if (active) setSaved(value === 'light' || value === 'dark' ? value : 'system')
    }, () => {
      if (active) setSaved('system')
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (saved) Appearance.setColorScheme(saved === 'system' ? 'unspecified' : saved)
  }, [saved])

  const setPreference = useCallback((value: ThemePreference) => {
    const save = pendingSave.current.then(async () => {
      await SecureStore.setItemAsync(preferenceKey, value)
      setSaved(value)
    })
    pendingSave.current = save.catch(() => {})
    return save
  }, [])

  if (!saved) return null

  const mode = saved === 'system' ? systemMode === 'dark' ? 'dark' : 'light' : saved
  return <AppearanceContext.Provider value={{ mode, preference: saved, setPreference }}>{children}</AppearanceContext.Provider>
}

export function useAppearance() {
  const settings = useContext(AppearanceContext)
  if (!settings) throw new Error('Aparência indisponível')
  return settings
}
