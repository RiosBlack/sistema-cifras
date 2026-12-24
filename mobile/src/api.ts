import type { Cifra, Pagination, Repertorio, Session, User } from './models'

const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim()

function getOrigin() {
  if (!configuredUrl) return null
  try {
    const url = new URL(configuredUrl)
    if (url.protocol === 'https:' || (__DEV__ && url.protocol === 'http:')) return url.origin
  } catch {
    // The login screen reports invalid configuration.
  }
  return null
}

export const apiOrigin = getOrigin()

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message)
  }
}

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: object
  signal?: AbortSignal
}

export type Api = <T>(path: string, options?: RequestOptions) => Promise<T>

export async function request<T>(
  path: string,
  { method = 'GET', body, signal }: RequestOptions = {},
  token?: string,
): Promise<T> {
  if (!apiOrigin) throw new Error('Configure o endereço do Sistema de Cifras.')
  const controller = new AbortController()
  const abort = () => controller.abort()
  if (signal?.aborted) abort()
  else signal?.addEventListener('abort', abort, { once: true })
  const timeout = setTimeout(abort, 12000)

  try {
    const response = await fetch(apiOrigin + '/api' + path, {
      method,
      headers: {
        Accept: 'application/json',
        'X-Cifras-Client': 'mobile',
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: 'Bearer ' + token }),
      },
      body: body && JSON.stringify(body),
      signal: controller.signal,
    }).catch(() => {
      throw new Error('Servidor indisponível. Verifique sua conexão e tente novamente.')
    })
    const result = await response.json().catch(() => null)
    if (!response.ok) {
      const message = result?.details?.[0]?.message ?? result?.error ?? 'O servidor retornou um erro.'
      throw new ApiError(response.status, message)
    }
    if (!result) throw new Error('O servidor respondeu em um formato inesperado.')
    return result
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener('abort', abort)
  }
}

export async function login(email: string, password: string): Promise<Session> {
  const { user, token } = await request<{ user: User; token?: string }>('/auth/login', {
    method: 'POST', body: { email, password },
  })
  if (!token || !apiOrigin) throw new Error('Atualize o servidor para habilitar o acesso pelo aplicativo.')
  return { user, token, origin: apiOrigin }
}

export function listCifras(api: Api, search: string, page: number, tags: string, includeShared: boolean, signal?: AbortSignal) {
  const params = new URLSearchParams({ page: String(page), limit: '12', includeAdminCifras: String(includeShared) })
  if (search.trim()) params.set('search', search.trim())
  if (tags) params.set('tags', tags)
  return api<{ data: Cifra[]; pagination: Pagination }>('/cifras?' + params.toString(), { signal })
}

export async function getCifra(api: Api, id: string) {
  return (await api<{ data: Cifra }>('/cifras/' + encodeURIComponent(id))).data
}

export async function getRepertorio(api: Api, id: string, signal?: AbortSignal) {
  return (await api<{ data: Repertorio }>('/repertorios/' + encodeURIComponent(id), { signal })).data
}
