import { createContext, useContext } from 'react'
import type { Api } from './api'
import type { Cifra, Download, RepertorioItem, User } from './models'

export type SongView = { cifra: Cifra; selectedKey?: string }

export type Screen =
  | { name: 'cifra-editor'; cifra?: Cifra }
  | { name: 'viewer'; songs: SongView[]; index?: number; offline?: boolean }
  | { name: 'setlist'; id: string }
  | { name: 'setlist-form'; repertorio?: { id: string; name: string; description: string | null } }
  | { name: 'add-song'; repertorioId: string; included: string[] }
  | { name: 'change-key'; repertorioId: string; item: RepertorioItem }
  | { name: 'saved-setlist'; id: string }
  | { name: 'users' }

export interface Workspace {
  api: Api
  user: User
  downloads: Download[]
  storageError: string
  reloadDownloads: () => Promise<void>
  save: (download: Download) => Promise<void>
  remove: (kind: Download['kind'], id: string) => Promise<void>
  open: (screen: Screen) => void
  back: () => void
  onCifraSaved: (cifra: Cifra) => void
}

export const WorkspaceContext = createContext<Workspace | null>(null)

export function useWorkspace() {
  const workspace = useContext(WorkspaceContext)
  if (!workspace) throw new Error('Área de trabalho indisponível')
  return workspace
}
