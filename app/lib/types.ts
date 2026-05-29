export interface EndpointStat {
  endpoint: string
  calls: number
  total_tokens: number
  avg_latency_ms: number
  errors: number
  estimated_cost_usd: number
}

export interface OverviewData {
  total_users: number
  active_users_7d: number
  active_users_30d: number
  total_ai_calls: number
  total_prompt_tokens: number
  total_completion_tokens: number
  total_tokens: number
  total_embedding_tokens: number
  estimated_cost_usd: number
  calls_today: number
  tokens_today: number
  estimated_cost_today_usd: number
  by_endpoint: EndpointStat[]
}

export interface User {
  id: string
  email: string
  is_admin: boolean
  created_at: string
  last_ai_call: string | null
  total_ai_calls: number
  total_tokens: number
  embedding_tokens: number
  estimated_cost_usd: number
  diet_items: number
  workouts: number
  body_scans: number
}

export interface UsersResponse {
  total: number
  page: number
  limit: number
  users: User[]
}

export interface AILog {
  id: string
  user_id: string
  user_email: string
  endpoint: string
  model: string
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
  embedding_tokens: number
  latency_ms: number
  success: boolean
  error: string | null
  has_rag: boolean
  rag_log_id: string | null
  estimated_cost_usd: number
  created_at: string
}

export interface AILogsResponse {
  total: number
  page: number
  limit: number
  logs: AILog[]
}

export interface RAGLog {
  id: string
  user_id: string
  user_email: string
  question: string
  chunks_retrieved: number
  chunk_texts: string[]
  embedding_tokens: number
  created_at: string
}

export interface RAGLogsResponse {
  total: number
  page: number
  limit: number
  logs: RAGLog[]
}

export interface TokenStat {
  date: string
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
  embedding_tokens: number
  ai_calls: number
  unique_users: number
  estimated_cost_usd: number
}
