export interface User {
  id: string
  name: string
  email: string
  role: 'ADMIN' | 'USER'
}

export interface Session {
  user: User
  token: string
  origin: string
}

export interface Tag {
  id: string
  name: string
  color: string
}

export type Difficulty = 'FACIL' | 'MEDIO' | 'DIFICIL'

export interface CifraSummary {
  id: string
  title: string
  artist: string
  currentKey: string | null
  lyrics: string
}

export interface Cifra extends CifraSummary {
  userId: string
  updatedAt: string
  originalKey: string | null
  capoPosition: number
  difficulty: Difficulty | null
  notes: string | null
  tags: { tag: Tag }[]
}

export interface RepertorioItem<T extends CifraSummary = Cifra> {
  id: string
  cifraId: string
  selectedKey: string
  order: number
  cifra: T
}

export interface Repertorio<T extends CifraSummary = Cifra> {
  id: string
  userId: string
  name: string
  description: string | null
  cifras: RepertorioItem<T>[]
}

export interface Pagination {
  page: number
  limit: number
  total: number
  pages: number
}

export type Download =
  | { kind: 'cifra'; data: Cifra; savedAt: string }
  | { kind: 'repertorio'; data: Repertorio; savedAt: string }

export type DraftCifra = {
  title: string
  artist: string
  lyrics: string
  originalKey: string
  currentKey: string
  capoPosition: number
  difficulty: Difficulty | null
  notes: string
  tags: string[]
}
