'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { getUsers } from '@/app/lib/api'
import { fmtCost, fmtDate, fmtDateTime, fmtNum, fmtTokens } from '@/app/lib/format'
import type { User, UsersResponse } from '@/app/lib/types'

const LIMIT = 20

export default function UsersPage() {
  const router = useRouter()
  const [data, setData] = useState<UsersResponse | null>(null)
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  function load(p: number) {
    setLoading(true)
    setError('')
    getUsers(p, LIMIT)
      .then((d) => { setData(d); setPage(p) })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load(1) }, [])

  const totalPages = data ? Math.ceil(data.total / LIMIT) : 0

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Users</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {data ? `${fmtNum(data.total)} registered accounts` : 'Loading...'}
          </p>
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
                    <th className="px-5 py-3 bg-gray-50">Email</th>
                    <th className="px-5 py-3 bg-gray-50">Joined</th>
                    <th className="px-5 py-3 bg-gray-50">Last Active</th>
                    <th className="px-5 py-3 bg-gray-50 text-right">AI Calls</th>
                    <th className="px-5 py-3 bg-gray-50 text-right">Tokens</th>
                    <th className="px-5 py-3 bg-gray-50 text-right">Cost</th>
                    <th className="px-5 py-3 bg-gray-50 text-right">Diet</th>
                    <th className="px-5 py-3 bg-gray-50 text-right">Workouts</th>
                    <th className="px-5 py-3 bg-gray-50 text-right">Scans</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data?.users.map((user: User) => (
                    <tr
                      key={user.id}
                      onClick={() => router.push(`/ai-logs?user_id=${user.id}`)}
                      className="hover:bg-indigo-50 cursor-pointer transition-colors group"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                            <span className="text-xs font-semibold text-indigo-600">
                              {user.email[0].toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <div className="font-medium text-gray-900 group-hover:text-indigo-700 transition-colors">
                              {user.email}
                            </div>
                            {user.is_admin && (
                              <span className="text-xs text-amber-600 font-medium">admin</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-gray-500 whitespace-nowrap">{fmtDate(user.created_at)}</td>
                      <td className="px-5 py-3.5 text-gray-500 whitespace-nowrap">
                        {user.last_ai_call ? fmtDateTime(user.last_ai_call) : (
                          <span className="text-gray-300">Never</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right text-gray-700 font-medium tabular-nums">{fmtNum(user.total_ai_calls)}</td>
                      <td className="px-5 py-3.5 text-right text-gray-600 tabular-nums">{fmtTokens(user.total_tokens)}</td>
                      <td className="px-5 py-3.5 text-right text-gray-600 tabular-nums">{fmtCost(user.estimated_cost_usd)}</td>
                      <td className="px-5 py-3.5 text-right text-gray-500 tabular-nums">{user.diet_items}</td>
                      <td className="px-5 py-3.5 text-right text-gray-500 tabular-nums">{user.workouts}</td>
                      <td className="px-5 py-3.5 text-right text-gray-500 tabular-nums">{user.body_scans}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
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

      <p className="text-xs text-gray-400 mt-3">
        Click a row to view that user&apos;s AI call log.
      </p>
    </div>
  )
}
