import { useCallback, useEffect, useState } from 'react'
import { Alert, AppState, BackHandler, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { ApiError, apiOrigin, login, request, type Api, type RequestOptions } from './src/api'
import { accountKey, clearSession, listDownloads, readSession, removeDownload, saveDownload, saveSession } from './src/storage'
import type { Cifra, Download, Session, User } from './src/models'
import { Library } from './src/library'
import { CifraEditor } from './src/editor'
import { AddSong, ItemKeyForm, SavedSetlist, Setlist, SetlistForm, Setlists } from './src/setlists'
import { Viewer } from './src/viewer'
import { Users } from './src/admin'
import { AppearanceProvider, useAppearance, type ThemePreference } from './src/appearance'
import { CollectionBanner } from './src/collection-banner'
import { palettes, type Palette } from './src/palette'
import { guitarPhoto } from './src/artwork'
import { WorkspaceContext, useWorkspace, type Screen } from './src/workspace'
import {
  ActionStatus, Button, CardRow, Chip, Empty, Field, Heading, Loading, Notice, Page,
  confirm, errorMessage, useUI, useAction, type IconName,
} from './src/ui'

type Tab = 'cifras' | 'repertorios' | 'downloads' | 'conta'
const tabs: { name: Tab; label: string; icon: IconName }[] = [
  { name: 'cifras', label: 'Cifras', icon: 'musical-notes-outline' },
  { name: 'repertorios', label: 'Repertórios', icon: 'list-outline' },
  { name: 'downloads', label: 'Downloads', icon: 'download-outline' },
  { name: 'conta', label: 'Conta', icon: 'person-circle-outline' },
]

export default function App() {
  return <SafeAreaProvider><AppearanceProvider><AppContent /></AppearanceProvider></SafeAreaProvider>
}

function AppContent() {
  const { mode, styles } = useUI()
  const chrome = chromeStyles[mode]
  const [session, setSession] = useState<Session | null>()
  const [restoreError, setRestoreError] = useState('')

  useEffect(() => {
    readSession().then(setSession, (error) => { setRestoreError(errorMessage(error)); setSession(null) })
  }, [])

  async function enter(current: Session) {
    await saveSession(current)
    setRestoreError('')
    setSession(current)
  }

  async function logout() {
    await clearSession()
    setSession(null)
  }

  return (
    <SafeAreaView style={chrome.safe}>
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} />
      {session === undefined ? <View style={styles.center}><Loading /></View>
        : session ? <Main key={accountKey(session)} session={session} onLogout={logout} onLogin={enter} />
        : <Login onLogin={enter} initialError={restoreError} />}
    </SafeAreaView>
  )
}

function Login({ onLogin, initialError = '', renew }: {
  onLogin: (session: Session) => Promise<void>
  initialError?: string
  renew?: Session
}) {
  const { styles } = useUI()
  const [registering, setRegistering] = useState(false)
  const [email, setEmail] = useState(renew?.user.email || '')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [registered, setRegistered] = useState(false)
  const action = useAction()

  async function submit() {
    if (registering) {
      if (password !== repeat) throw new Error('As senhas precisam coincidir.')
      await request('/auth/register', { method: 'POST', body: { name: name.trim(), email: email.trim(), password } })
      setRegistered(true)
      setRegistering(false)
      setPassword('')
      setRepeat('')
      return
    }

    const session = await login(email.trim(), password)
    if (renew && session.user.id !== renew.user.id) {
      throw new Error('Entre com a conta que está aberta no aplicativo.')
    }
    await onLogin(session)
  }

  return (
    <Page narrow>
      {renew ? <Heading title="Renovar sessão" /> : (
        <>
          <View style={{ alignItems: 'flex-end' }}><ThemeToggle /></View>
          <CollectionBanner title="Sistema de Cifras" icon="musical-notes" image={guitarPhoto} />
        </>
      )}
      {!apiOrigin && <Notice text="Configure EXPO_PUBLIC_API_URL com o endereço do sistema." error />}
      {!!initialError && <Notice text={initialError} error />}
      {registered && <Notice text="Conta criada. Entre com seu e-mail e senha." />}
      <View style={styles.panel}>
        <Text accessibilityRole="header" style={styles.subtitle}>{registering ? 'Crie sua conta' : 'Entre com sua conta'}</Text>
        {registering && <Field label="Nome" value={name} onChangeText={setName} autoComplete="name" />}
        <Field label="E-mail" value={email} onChangeText={setEmail} editable={!renew}
          autoCapitalize="none" keyboardType="email-address" autoComplete="email" autoCorrect={false} />
        <Field label="Senha" value={password} onChangeText={setPassword} secureTextEntry={!showPassword}
          autoComplete={registering ? 'new-password' : 'current-password'} />
        {registering && <Field label="Confirmar senha" value={repeat} onChangeText={setRepeat} secureTextEntry={!showPassword} />}
        <Button label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} variant="ghost" icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
          onPress={() => setShowPassword(!showPassword)} />
        <Button label={registering ? 'Criar conta' : 'Entrar'} variant="primary"
          disabled={action.busy || !apiOrigin || !email.trim() || password.length < 6 || (registering && (name.trim().length < 2 || !repeat))}
          onPress={() => action.run(submit)} />
        {!renew && (
          <Button label={registering ? 'Voltar para entrar' : 'Criar uma conta'} variant="ghost"
            onPress={() => { setRegistering(!registering); setRegistered(false); setPassword(''); setRepeat('') }} />
        )}
      </View>
      <ActionStatus action={action} />
    </Page>
  )
}

function Main({ session, onLogout, onLogin }: {
  session: Session
  onLogout: () => Promise<void>
  onLogin: (session: Session) => Promise<void>
}) {
  const { mode, color, styles } = useUI()
  const chrome = chromeStyles[mode]
  const [tab, setTab] = useState<Tab>('cifras')
  const [stack, setStack] = useState<Screen[]>([])
  const [downloads, setDownloads] = useState<Download[]>([])
  const [storageError, setStorageError] = useState('')
  const [expiredToken, setExpiredToken] = useState('')
  const [role, setRole] = useState(session.user.role)
  const account = accountKey(session)
  const expired = expiredToken === session.token
  const action = useAction()

  const reloadDownloads = useCallback(async () => {
    try {
      setDownloads(await listDownloads(account))
      setStorageError('')
    } catch (error) {
      setStorageError(errorMessage(error))
    }
  }, [account])

  useEffect(() => { void reloadDownloads() }, [reloadDownloads])

  const api: Api = useCallback(async <T,>(path: string, options?: RequestOptions): Promise<T> => {
    try {
      return await request<T>(path, options, session.token)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) setExpiredToken(session.token)
      throw error
    }
  }, [session.token])

  useEffect(() => {
    const controller = new AbortController()
    async function refreshAccount() {
      try {
        const { user } = await api<{ user: User }>('/auth/session', { signal: controller.signal })
        if (!controller.signal.aborted) setRole(user.role)
      } catch {
        // A previous login also opens downloaded content while the server is unreachable.
      }
    }
    void refreshAccount()
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshAccount()
    })
    return () => { controller.abort(); subscription.remove() }
  }, [api])

  const back = useCallback(() => setStack((current) => current.slice(0, -1)), [])
  const open = useCallback((screen: Screen) => setStack((current) => [...current, screen]), [])

  useEffect(() => {
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!stack.length) return false
      back()
      return true
    })
    return () => handler.remove()
  }, [stack.length, back])

  async function save(download: Download) {
    await saveDownload(account, download)
    setDownloads((current) => [download, ...current.filter((item) => item.kind !== download.kind || item.data.id !== download.data.id)])
  }

  async function remove(kind: Download['kind'], id: string) {
    await removeDownload(account, kind, id)
    setDownloads((current) => current.filter((item) => item.kind !== kind || item.data.id !== id))
  }

  function onCifraSaved(cifra: Cifra) {
    setStack((current) => current.slice(0, -1).map((screen) => screen.name === 'viewer'
      ? { ...screen, songs: screen.songs.map((song) => song.cifra.id === cifra.id ? { ...song, cifra } : song) }
      : screen))
  }

  function selectTab(value: Tab) {
    setStack([])
    setTab(value)
  }

  const screen = stack.at(-1)
  const user = { ...session.user, role }

  function renderContent() {
    if (screen) return <ScreenContent key={screen.name + stack.length} screen={screen} />
    if (tab === 'downloads') return <Downloads />
    if (tab === 'conta') {
      if (expired) return <Login renew={session} onLogin={onLogin} />
      return (
        <Page>
          <Heading title="Conta" />
          <View style={[styles.panel, styles.flow]}>
            <View style={styles.symbol}>
              <Ionicons name="person-outline" size={22} color={color.accent} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.subtitle}>{user.name || user.email}</Text>
              {!!user.name && <Text style={styles.muted}>{user.email}</Text>}
            </View>
          </View>
          <AppearanceSettings />
          <View style={styles.panel}>
            {role === 'ADMIN' && <Button label="Gerenciar usuários" icon="people-outline" onPress={() => open({ name: 'users' })} />}
            <Button label="Sair da conta" icon="log-out-outline" variant="danger" disabled={action.busy}
              onPress={() => action.run(onLogout)} />
            <ActionStatus action={action} />
          </View>
        </Page>
      )
    }
    return tab === 'cifras' ? <Library /> : <Setlists />
  }

  return (
    <WorkspaceContext.Provider value={{ api, user, downloads, storageError, reloadDownloads, save, remove, back, open, onCifraSaved }}>
      <View style={chrome.header}>
        {screen && <Button label="Voltar" icon="arrow-back" compact variant="ghost" onPress={back} />}
        {!screen && <View style={chrome.mark}>
          <Ionicons name="musical-note" size={17} color={color.onPrimary} />
        </View>}
        <Text numberOfLines={1} style={[chrome.brand, styles.flex]}>Sistema de Cifras</Text>
        <ThemeToggle />
      </View>
      {expired && (
        <View style={chrome.expired}>
          <Text style={[styles.muted, styles.flex]}>Sessão online expirada. Seus downloads continuam disponíveis.</Text>
          {tab === 'conta'
            ? <Button label="Sair da conta" icon="log-out-outline" compact variant="danger" disabled={action.busy}
                onPress={() => action.run(onLogout)} />
            : <Button label="Entrar" onPress={() => selectTab('conta')} />}
        </View>
      )}
      {expired && tab === 'conta' && action.error && <Notice text={action.error} error />}
      <View style={styles.flex}>{renderContent()}</View>
      <View style={chrome.tabsInset}>
        <View style={chrome.tabs}>
        {tabs.map(({ label, name, icon }) => {
          const active = name === tab
          return (
            <Pressable key={name} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: active }}
              style={({ pressed }) => [chrome.tab, pressed && styles.pressed]} onPress={() => selectTab(name)}>
              <View style={[chrome.tabIcon, active && chrome.tabActive]}>
                <Ionicons name={icon} size={19} color={active ? color.onPrimary : color.muted} />
              </View>
              <Text style={[chrome.tabLabel, active && chrome.tabLabelActive]}>{label}</Text>
            </Pressable>
          )
        })}
        </View>
      </View>
    </WorkspaceContext.Provider>
  )
}

function ScreenContent({ screen }: { screen: Screen }) {
  switch (screen.name) {
    case 'cifra-editor': return <CifraEditor cifra={screen.cifra} />
    case 'viewer': return <Viewer songs={screen.songs} index={screen.index} offline={screen.offline} />
    case 'setlist': return <Setlist id={screen.id} />
    case 'setlist-form': return <SetlistForm repertorio={screen.repertorio} />
    case 'add-song': return <AddSong repertorioId={screen.repertorioId} included={screen.included} />
    case 'change-key': return <Page><Heading title="Mudar tom" /><ItemKeyForm repertorioId={screen.repertorioId} cifra={screen.item.cifra} item={screen.item} /></Page>
    case 'saved-setlist': return <SavedSetlist id={screen.id} />
    case 'users': return <Users />
  }
}

function Downloads() {
  const { styles } = useUI()
  const { downloads, remove, open, storageError, reloadDownloads } = useWorkspace()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'todos' | Download['kind']>('todos')
  const action = useAction()
  const query = search.trim().toLocaleLowerCase()
  const visible = downloads.filter((item) => (filter === 'todos' || filter === item.kind) && (
    item.kind === 'cifra'
      ? [item.data.title, item.data.artist]
      : [item.data.name, item.data.description || '']
  ).some((text) => text.toLocaleLowerCase().includes(query)))

  return (
    <Page>
      <CollectionBanner title="Downloads" icon="cloud-download-outline"
        subtitle={downloads.length ? downloads.length + (downloads.length === 1 ? ' item disponível offline' : ' itens disponíveis offline') : 'Cifras e repertórios disponíveis sem internet'} />
      {!!storageError && <>
        <Notice text={storageError} error />
        <Button label="Tentar novamente" onPress={() => action.run(reloadDownloads)} />
      </>}
      {!!downloads.length && (
        <>
          <Field placeholder="Buscar downloads" icon="search-outline" value={search} onChangeText={setSearch} />
          <View style={styles.flow}>
            {([['todos', 'Todos'], ['cifra', 'Cifras'], ['repertorio', 'Repertórios']] as const).map(([kind, label]) => (
              <Button key={kind} label={label} selected={filter === kind} variant={filter === kind ? 'primary' : 'secondary'}
                onPress={() => setFilter(kind)} />
            ))}
          </View>
        </>
      )}
      {!visible.length && !storageError && (
        <Empty icon="download-outline" title={downloads.length ? 'Nenhum download encontrado' : 'Nenhum download salvo'}
          hint={downloads.length ? undefined : 'Abra uma cifra ou um repertório com internet e toque em Baixar.'} />
      )}
      <ActionStatus action={action} />
      {visible.map((item) => {
        const title = item.kind === 'cifra' ? item.data.title : item.data.name
        return (
          <CardRow key={item.kind + item.data.id} title={title}
            subtitle={item.kind === 'cifra' ? item.data.artist : item.data.cifras.length + (item.data.cifras.length === 1 ? ' cifra' : ' cifras')}
            icon={item.kind === 'cifra' ? 'musical-note-outline' : 'list-outline'}
            onPress={() => item.kind === 'cifra'
              ? open({ name: 'viewer', songs: [{ cifra: item.data }], offline: true })
              : open({ name: 'saved-setlist', id: item.data.id })}
            action={<View style={styles.flow}>
              <Button label="Remover download" icon="trash-outline" variant="danger" disabled={action.busy}
                onPress={() => confirm('Remover download?', title, () => {
                  void action.run(() => remove(item.kind, item.data.id))
                }, 'Remover')} />
            </View>}>
            <Chip label="Offline" icon="checkmark-circle-outline" accent />
          </CardRow>
        )
      })}
    </Page>
  )
}

function ThemeToggle() {
  const { mode, setPreference } = useAppearance()
  const action = useAction()
  const dark = mode === 'dark'
  return (
    <Button label={dark ? 'Ativar tema claro' : 'Ativar tema escuro'} icon={dark ? 'sunny-outline' : 'moon-outline'}
      compact disabled={action.busy} onPress={() => action.run(async () => {
        try {
          await setPreference(dark ? 'light' : 'dark')
        } catch (error) {
          Alert.alert('Não foi possível salvar a aparência', errorMessage(error))
        }
      })} />
  )
}

const appearanceOptions = [
  { value: 'system', label: 'Sistema', icon: 'phone-portrait-outline' },
  { value: 'light', label: 'Claro', icon: 'sunny-outline' },
  { value: 'dark', label: 'Escuro', icon: 'moon-outline' },
] satisfies { value: ThemePreference; label: string; icon: IconName }[]

function AppearanceSettings() {
  const { preference, setPreference } = useAppearance()
  const { styles } = useUI()
  const action = useAction()

  return (
    <View style={styles.panel}>
      <Text accessibilityRole="header" style={styles.subtitle}>Aparência</Text>
      <View style={styles.flow}>
        {appearanceOptions.map(({ value, label, icon }) => (
          <Button key={value} label={label} icon={icon} selected={preference === value} disabled={action.busy}
            variant={preference === value ? 'primary' : 'secondary'} onPress={() => action.run(() => setPreference(value))} />
        ))}
      </View>
      <ActionStatus action={action} />
    </View>
  )
}

function makeChrome(color: Palette) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: color.background },
    header: {
      width: '100%', maxWidth: 720, alignSelf: 'center', minHeight: 57, flexDirection: 'row', alignItems: 'center',
      gap: 11, paddingHorizontal: 20, paddingBottom: 4,
    },
    mark: { width: 35, height: 35, borderRadius: 13, backgroundColor: color.primary, alignItems: 'center', justifyContent: 'center' },
    brand: { color: color.ink, fontSize: 17, fontWeight: '800', letterSpacing: -0.5 },
    tabsInset: { paddingHorizontal: 20, paddingTop: 5, paddingBottom: 5, width: '100%', maxWidth: 720, alignSelf: 'center' },
    tabs: {
      flexDirection: 'row', paddingHorizontal: 4, paddingVertical: 5, gap: 1,
      borderWidth: 1, borderColor: color.border, borderRadius: 25, backgroundColor: color.surface,
      shadowColor: color.shadow, shadowRadius: 10, shadowOpacity: 0.12, shadowOffset: { width: 0, height: 3 },
    },
    tab: { flex: 1, minHeight: 49, alignItems: 'center', justifyContent: 'center', gap: 2 },
    tabIcon: { width: 43, height: 27, justifyContent: 'center', alignItems: 'center', borderRadius: 18 },
    tabActive: { backgroundColor: color.primary },
    tabLabel: { fontSize: 11, fontWeight: '700', color: color.muted, textAlign: 'center' },
    tabLabelActive: { color: color.ink },
    expired: {
      flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingHorizontal: 12,
      marginHorizontal: 20, backgroundColor: color.tint, borderRadius: 16,
    },
  })
}

const chromeStyles = { light: makeChrome(palettes.light), dark: makeChrome(palettes.dark) }
