'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { getAILogs } from '@/app/lib/api'
import { fmtCost, fmtDateTime, fmtMs, fmtNum, fmtTokens } from '@/app/lib/format'
import type { AILog, AILogsResponse } from '@/app/lib/types'

const LIMIT = 50
const ENDPOINTS = ['', 'analyze', 'diet-parse', 'nutrition', 'workout-parse']
const ENDPOINT_COLORS: Record<string, string> = {
  analyze: 'bg-violet-100 text-violet-700',
  'diet-parse': 'bg-emerald-100 text-emerald-700',
  nutrition: 'bg-sky-100 text-sky-700',
  'workout-parse': 'bg-orange-100 text-orange-700',
}

function EndpointBadge({ name }: { name: string }) {
  const cls = ENDPOINT_COLORS[name] ?? 'bg-gray-100 text-gray-600'
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${cls}`}>
      {name}
    </span>
  )
}

function AILogsContent() {
  const searchParams = useSearchParams()
  const [data, setData] = useState<AILogsResponse | null>(null)
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [expandedRow, setExpandedRow] = useState<string | null>(null)

  const [filterEndpoint, setFilterEndpoint] = useState('')
  const [filterSuccess, setFilterSuccess] = useState<string>('')
  const [filterUserId, setFilterUserId] = useState(searchParams.get('user_id') ?? '')

  function load(p: number) {
    setLoading(true)
    setError('')
    getAILogs({
      page: p,
      limit: LIMIT,
      endpoint: filterEndpoint || undefined,
      user_id: filterUserId || undefined,
      success: filterSuccess === '' ? null : filterSuccess === 'true',
    })
      .then((d) => { setData(d); setPage(p) })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load(1) }, [filterEndpoint, filterSuccess, filterUserId])

  const totalPages = data ? Math.ceil(data.total / LIMIT) : 0

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">AI Call Log</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {data ? `${fmtNum(data.total)} total calls` : 'Loading...'}
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <select
          value={filterEndpoint}
          onChange={(e) => setFilterEndpoint(e.target.value)}
          className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All endpoints</option>
          {ENDPOINTS.slice(1).map(e => <option key={e} value={e}>{e}</option>)}
        </select>

        <select
          value={filterSuccess}
          onChange={(e) => setFilterSuccess(e.target.value)}
          className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All statuses</option>
          <option value="true">Success only</option>
          <option value="false">Errors only</option>
        </select>

        <div className="relative">
          <input
            type="text"
            value={filterUserId}
            onChange={(e) => setFilterUserId(e.target.value)}
            placeholder="Filter by user UUID..."
            className="bg-white border border-gray-200 rounded-lg pl-3 pr-8 py-2 text-sm text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-64"
          />
          {filterUserId && (
            <button
              onClick={() => setFilterUserId('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        {loading && !data ? (
          <div className="flex items-center justify-center h-64">
            <span className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-64 text-center">
            <div>
              <p className="text-red-500 font-medium">{error}</p>
              <button onClick={() => load(page)} className="mt-2 text-sm text-indigo-600 hover:underline">Try again</button>
            </div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-medium text-gray-500 uppercase tracking-wide border-b border-gray-100">
                    <th className="px-5 py-3 bg-gray-50">Time</th>
                    <th className="px-5 py-3 bg-gray-50">User</th>
                    <th className="px-5 py-3 bg-gray-50">Endpoint</th>
                    <th className="px-5 py-3 bg-gray-50">Model</th>
                    <th className="px-5 py-3 bg-gray-50 text-right">Tokens</th>
                    <th className="px-5 py-3 bg-gray-50 text-right">Latency</th>
                    <th className="px-5 py-3 bg-gray-50 text-right">Cost</th>
                    <th className="px-5 py-3 bg-gray-50 text-center">RAG</th>
                    <th className="px-5 py-3 bg-gray-50 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data?.logs.map((log: AILog) => (
                    <>
                      <tr
                        key={log.id}
                        onClick={() => setExpandedRow(expandedRow === log.id ? null : log.id)}
                        className={`cursor-pointer hover:bg-gray-50 transition-colors ${
                          !log.success ? 'bg-red-50/40' : ''
                        }`}
                      >
                        <td className="px-5 py-3 text-gray-500 whitespace-nowrap text-xs">
                          {fmtDateTime(log.created_at)}
                        </td>
                        <td className="px-5 py-3 text-gray-700 max-w-[180px] truncate" title={log.user_email}>
                          {log.user_email}
                        </td>
                        <td className="px-5 py-3">
                          <EndpointBadge name={log.endpoint} />
                        </td>
                        <td className="px-5 py-3 text-gray-500 text-xs">{log.model}</td>
                        <td className="px-5 py-3 text-right text-gray-700 tabular-nums">{fmtTokens(log.total_tokens)}</td>
                        <td className="px-5 py-3 text-right text-gray-500 tabular-nums">{fmtMs(log.latency_ms)}</td>
                        <td className="px-5 py-3 text-right text-gray-600 tabular-nums">{fmtCost(log.estimated_cost_usd)}</td>
                        <td className="px-5 py-3 text-center">
                          {log.has_rag ? (
                            <Link
                              href={`/rag-logs?user_id=${log.user_id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center justify-center w-5 h-5 bg-indigo-100 text-indigo-600 rounded-full hover:bg-indigo-200 transition"
                              title="View RAG log"
                            >
                              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65" strokeLinecap="round"/>
                              </svg>
                            </Link>
                          ) : (
                            <span className="text-gray-300 text-xs">â€”</span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-center">
                          {log.success ? (
                            <span className="inline-flex items-center justify-center w-5 h-5 bg-emerald-100 text-emerald-600 rounded-full">
                              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                <polyline points="20 6 9 17 4 12"/>
                              </svg>
                            </span>
                          ) : (
                            <span className="inline-flex items-center justify-center w-5 h-5 bg-red-100 text-red-500 rounded-full">
                              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                              </svg>
                            </span>
                          )}
                        </td>
                      </tr>
                      {expandedRow === log.id && (
                        <tr key={`${log.id}-exp`} className="bg-slate-50">
                          <td colSpan={9} className="px-5 py-3">
                            <div className="grid grid-cols-2 gap-4 text-xs text-gray-600">
                              <div>
                                <span className="font-medium text-gray-500 block mb-0.5">Log ID</span>
                                <code className="text-gray-700">{log.id}</code>
                              </div>
                              <div>
                                <span className="font-medium text-gray-500 block mb-0.5">User ID</span>
                                <code className="text-gray-700">{log.user_id}</code>
                              </div>
                              <div>
                                <span className="font-medium text-gray-500 block mb-0.5">Tokens (P / C / E)</span>
                                <span>{fmtNum(log.prompt_tokens)} / {fmtNum(log.completion_tokens)} / {fmtNum(log.embedding_tokens)}</span>
                              </div>
                              {log.error && (
                                <div className="col-span-2">
                                  <span className="font-medium text-red-500 block mb-0.5">Error</span>
                                  <span className="text-red-600">{log.error}</span>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3.5 border-t border-gray-100">
                <p className="text-xs text-gray-500">
                  Page {page} of {totalPages} · {data ? fmtNum(data.total) : 'â€”'} total
                </p>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => load(page - 1)}
                    disabled={page === 1 || loading}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => load(page + 1)}
                    disabled={page === totalPages || loading}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <p className="text-xs text-gray-400 mt-3">Click a row to expand details.</p>
    </div>
  )
}

export default function AILogsPage() {
  return (
    <Suspense>
      <AILogsContent />
    </Suspense>
  )
}
