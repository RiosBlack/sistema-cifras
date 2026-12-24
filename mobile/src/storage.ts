import * as SecureStore from 'expo-secure-store'
import * as SQLite from 'expo-sqlite'
import { apiOrigin } from './api'
import type { Download, Session } from './models'

const sessionKey = 'sistema-cifras.session.v1'
let database: Promise<SQLite.SQLiteDatabase> | undefined

function openDatabase() {
  database ??= (async () => {
    const db = await SQLite.openDatabaseAsync('cifras-offline.db')
    try {
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS downloads (
          account TEXT NOT NULL,
          kind TEXT NOT NULL CHECK (kind IN ('cifra', 'repertorio')),
          id TEXT NOT NULL,
          payload TEXT NOT NULL,
          saved_at TEXT NOT NULL,
          PRIMARY KEY (account, kind, id)
        )
      `)
      return db
    } catch (error) {
      await db.closeAsync()
      throw error
    }
  })().catch((error) => {
    database = undefined
    throw error
  })
  return database
}

export function accountKey(session: Session) {
  return JSON.stringify([session.origin, session.user.id])
}

export async function readSession(): Promise<Session | null> {
  const raw = await SecureStore.getItemAsync(sessionKey)
  if (!raw) return null
  const session = JSON.parse(raw) as Session
  return session.origin === apiOrigin && session.user?.id && session.token ? session : null
}

export function saveSession(session: Session) {
  return SecureStore.setItemAsync(sessionKey, JSON.stringify(session))
}

export function clearSession() {
  return SecureStore.deleteItemAsync(sessionKey)
}

export async function listDownloads(account: string): Promise<Download[]> {
  const db = await openDatabase()
  const rows = await db.getAllAsync<{ kind: Download['kind']; payload: string; saved_at: string }>(
    'SELECT kind, payload, saved_at FROM downloads WHERE account = ? ORDER BY saved_at DESC',
    account,
  )
  return rows.map((row) => ({
    kind: row.kind,
    data: JSON.parse(row.payload),
    savedAt: row.saved_at,
  }) as Download)
}

export async function saveDownload(account: string, download: Download) {
  const db = await openDatabase()
  await db.runAsync(
    `INSERT INTO downloads (account, kind, id, payload, saved_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (account, kind, id) DO UPDATE SET payload = excluded.payload, saved_at = excluded.saved_at`,
    account, download.kind, download.data.id, JSON.stringify(download.data), download.savedAt,
  )
}

export async function removeDownload(account: string, kind: Download['kind'], id: string) {
  const db = await openDatabase()
  await db.runAsync('DELETE FROM downloads WHERE account = ? AND kind = ? AND id = ?', account, kind, id)
}
