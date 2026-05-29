import type {
  AILogsResponse,
  OverviewData,
  RAGLogsResponse,
  TokenStat,
  UsersResponse,
} from './types'

const API_BASE = 'http://localhost:8000'

export function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('admin_token')
}

export function setToken(token: string): void {
  localStorage.setItem('admin_token', token)
}

export function clearToken(): void {
  localStorage.removeItem('admin_token')
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getToken()
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  })

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      clearToken()
      window.location.replace('/login')
      throw new Error('Unauthorized')
    }
    const body = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }))
    throw new Error(body.detail || `HTTP ${res.status}`)
  }

  return res.json() as Promise<T>
}

export async function login(email: string, password: string) {
  return apiFetch<{ access_token: string; user: { id: string; email: string } }>(
    '/auth/login',
    { method: 'POST', body: JSON.stringify({ email, password }) }
  )
}

export async function getOverview(): Promise<OverviewData> {
  return apiFetch('/admin/overview')
}

export async function getUsers(page = 1, limit = 20): Promise<UsersResponse> {
  return apiFetch(`/admin/users?page=${page}&limit=${limit}`)
}

export async function getAILogs(params: {
  page?: number
  limit?: number
  endpoint?: string
  user_id?: string
  success?: boolean | null
}): Promise<AILogsResponse> {
  const sp = new URLSearchParams()
  if (params.page) sp.set('page', String(params.page))
  if (params.limit) sp.set('limit', String(params.limit))
  if (params.endpoint) sp.set('endpoint', params.endpoint)
  if (params.user_id) sp.set('user_id', params.user_id)
  if (params.success !== null && params.success !== undefined)
    sp.set('success', String(params.success))
  return apiFetch(`/admin/ai-logs?${sp.toString()}`)
}

export async function getRAGLogs(params: {
  page?: number
  limit?: number
  user_id?: string
}): Promise<RAGLogsResponse> {
  const sp = new URLSearchParams()
  if (params.page) sp.set('page', String(params.page))
  if (params.limit) sp.set('limit', String(params.limit))
  if (params.user_id) sp.set('user_id', params.user_id)
  return apiFetch(`/admin/rag-logs?${sp.toString()}`)
}

export async function getTokenStats(days = 30): Promise<TokenStat[]> {
  return apiFetch(`/admin/token-stats?days=${days}`)
}
