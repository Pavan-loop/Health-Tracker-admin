'use client'

import { useEffect, useState } from 'react'
import { getOverview } from '@/app/lib/api'
import { fmtCost, fmtNum, fmtTokens } from '@/app/lib/format'
import type { EndpointStat, OverviewData } from '@/app/lib/types'

function StatCard({
  label,
  value,
  sub,
  color,
}: {
  label: string
  value: string
  sub?: string
  color: string
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
      <p className={`text-2xl font-bold mt-1.5 ${color}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  )
}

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

export default function DashboardPage() {
  const [data, setData] = useState<OverviewData | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getOverview()
      .then(setData)
      .catch((e: Error) => setError(e.message))
  }, [])

  if (error) {
    return (
      <div className="p-8 flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-red-500 font-medium">{error}</p>
          <button
            onClick={() => { setError(''); getOverview().then(setData).catch((e: Error) => setError(e.message)) }}
            className="mt-2 text-sm text-indigo-600 hover:underline"
          >
            Try again
          </button>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="p-8 flex items-center justify-center h-64">
        <span className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-0.5">Platform overview and AI usage summary</p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-4 mb-4 lg:grid-cols-4">
        <StatCard
          label="Total Users"
          value={fmtNum(data.total_users)}
          color="text-gray-900"
        />
        <StatCard
          label="Active (7d)"
          value={fmtNum(data.active_users_7d)}
          sub={`${fmtNum(data.active_users_30d)} in last 30 days`}
          color="text-emerald-600"
        />
        <StatCard
          label="Total AI Calls"
          value={fmtNum(data.total_ai_calls)}
          sub={`${fmtNum(data.calls_today)} today`}
          color="text-violet-600"
        />
        <StatCard
          label="Est. Total Cost"
          value={fmtCost(data.estimated_cost_usd)}
          sub={`${fmtCost(data.estimated_cost_today_usd)} today`}
          color="text-gray-900"
        />
      </div>

      <div className="grid grid-cols-2 gap-4 mb-8 lg:grid-cols-4">
        <StatCard
          label="Total Tokens"
          value={fmtTokens(data.total_tokens)}
          sub={`${fmtTokens(data.total_embedding_tokens)} embedding`}
          color="text-sky-600"
        />
        <StatCard
          label="Prompt Tokens"
          value={fmtTokens(data.total_prompt_tokens)}
          color="text-gray-700"
        />
        <StatCard
          label="Completion Tokens"
          value={fmtTokens(data.total_completion_tokens)}
          color="text-gray-700"
        />
        <StatCard
          label="Tokens Today"
          value={fmtTokens(data.tokens_today)}
          color="text-sky-600"
        />
      </div>

      {/* Endpoint Breakdown */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-900">Endpoint Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                <th className="px-6 py-3 bg-gray-50">Endpoint</th>
                <th className="px-6 py-3 bg-gray-50 text-right">Calls</th>
                <th className="px-6 py-3 bg-gray-50 text-right">Tokens</th>
                <th className="px-6 py-3 bg-gray-50 text-right">Avg Latency</th>
                <th className="px-6 py-3 bg-gray-50 text-right">Errors</th>
                <th className="px-6 py-3 bg-gray-50 text-right">Est. Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.by_endpoint.map((ep: EndpointStat) => (
                <tr key={ep.endpoint} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-3.5">
                    <EndpointBadge name={ep.endpoint} />
                  </td>
                  <td className="px-6 py-3.5 text-right text-gray-700 font-medium tabular-nums">
                    {fmtNum(ep.calls)}
                  </td>
                  <td className="px-6 py-3.5 text-right text-gray-700 tabular-nums">
                    {fmtTokens(ep.total_tokens)}
                  </td>
                  <td className="px-6 py-3.5 text-right text-gray-500 tabular-nums">
                    {ep.avg_latency_ms.toLocaleString()}ms
                  </td>
                  <td className="px-6 py-3.5 text-right tabular-nums">
                    {ep.errors > 0 ? (
                      <span className="text-red-600 font-medium">{ep.errors}</span>
                    ) : (
                      <span className="text-gray-400">0</span>
                    )}
                  </td>
                  <td className="px-6 py-3.5 text-right text-gray-700 tabular-nums">
                    {fmtCost(ep.estimated_cost_usd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
