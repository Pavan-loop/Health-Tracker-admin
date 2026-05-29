'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { getRAGLogs } from '@/app/lib/api'
import { fmtDateTime, fmtNum } from '@/app/lib/format'
import type { RAGLog, RAGLogsResponse } from '@/app/lib/types'

const LIMIT = 50

function RAGLogsContent() {
  const searchParams = useSearchParams()
  const [data, setData] = useState<RAGLogsResponse | null>(null)
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [expandedRow, setExpandedRow] = useState<string | null>(null)
  const [filterUserId, setFilterUserId] = useState(searchParams.get('user_id') ?? '')

  function load(p: number) {
    setLoading(true)
    setError('')
    getRAGLogs({ page: p, limit: LIMIT, user_id: filterUserId || undefined })
      .then((d) => { setData(d); setPage(p) })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load(1) }, [filterUserId])

  const totalPages = data ? Math.ceil(data.total / LIMIT) : 0

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">RAG Inspector</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Inspect what context was retrieved for each AI analysis
        </p>
      </div>

      {/* Filter */}
      <div className="flex gap-3 mb-5">
        <div className="relative">
          <input
            type="text"
            value={filterUserId}
            onChange={(e) => setFilterUserId(e.target.value)}
            placeholder="Filter by user UUID..."
            className="bg-white border border-gray-200 rounded-lg pl-3 pr-8 py-2 text-sm text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-72"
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
        <div className="text-sm text-gray-400 flex items-center">
          {data ? `${fmtNum(data.total)} retrieval events` : ''}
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
                    <th className="px-5 py-3 bg-gray-50">Question</th>
                    <th className="px-5 py-3 bg-gray-50 text-right">Chunks</th>
                    <th className="px-5 py-3 bg-gray-50 text-right">Embed Tokens</th>
                    <th className="px-5 py-3 bg-gray-50 text-center">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data?.logs.map((log: RAGLog) => (
                    <>
                      <tr
                        key={log.id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-5 py-3.5 text-gray-500 whitespace-nowrap text-xs">
                          {fmtDateTime(log.created_at)}
                        </td>
                        <td className="px-5 py-3.5 text-gray-700 max-w-[160px] truncate" title={log.user_email}>
                          {log.user_email}
                        </td>
                        <td className="px-5 py-3.5 text-gray-800 max-w-[300px]">
                          <span className="line-clamp-2" title={log.question}>{log.question}</span>
                        </td>
                        <td className="px-5 py-3.5 text-right tabular-nums">
                          <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
                            {log.chunks_retrieved}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right text-gray-500 tabular-nums">
                          {fmtNum(log.embedding_tokens)}
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <button
                            onClick={() => setExpandedRow(expandedRow === log.id ? null : log.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 transition"
                          >
                            {expandedRow === log.id ? (
                              <>
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                  <polyline points="18 15 12 9 6 15"/>
                                </svg>
                                Hide
                              </>
                            ) : (
                              <>
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                  <polyline points="6 9 12 15 18 9"/>
                                </svg>
                                View
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                      {expandedRow === log.id && (
                        <tr key={`${log.id}-exp`}>
                          <td colSpan={6} className="px-5 py-4 bg-slate-50 border-b border-slate-100">
                            <div className="mb-2 text-xs font-semibold text-gray-600 uppercase tracking-wide">
                              Retrieved chunks ({log.chunks_retrieved})
                            </div>
                            <div className="space-y-2">
                              {log.chunk_texts.map((chunk, i) => (
                                <div key={i} className="flex gap-3">
                                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-indigo-100 text-indigo-600 text-xs flex items-center justify-center font-semibold mt-0.5">
                                    {i + 1}
                                  </span>
                                  <p className="text-xs text-gray-700 leading-5 bg-white border border-gray-200 rounded-lg px-3 py-2 flex-1">
                                    {chunk}
                                  </p>
                                </div>
                              ))}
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
    </div>
  )
}

export default function RAGLogsPage() {
  return (
    <Suspense>
      <RAGLogsContent />
    </Suspense>
  )
}
