'use client'

import { useEffect, useState } from 'react'
import { getTokenStats } from '@/app/lib/api'
import { fmtCost, fmtDate, fmtNum, fmtTokens } from '@/app/lib/format'
import type { TokenStat } from '@/app/lib/types'

const DAY_OPTIONS = [7, 14, 30, 90]

function LineChart({
  data,
  valueKey,
  color,
  formatValue,
}: {
  data: TokenStat[]
  valueKey: keyof TokenStat
  color: string
  formatValue: (v: number) => string
}) {
  if (!data.length) return <div className="text-sm text-gray-400 text-center py-12">No data</div>

  const values = data.map((d) => Number(d[valueKey]))
  const maxVal = Math.max(...values) || 1

  const W = 800
  const H = 190
  const PL = 60
  const PR = 20
  const PT = 15
  const PB = 35
  const cW = W - PL - PR
  const cH = H - PT - PB

  const px = (i: number) => PL + (i / Math.max(data.length - 1, 1)) * cW
  const py = (v: number) => PT + (1 - v / maxVal) * cH

  const linePoints = data.map((d, i) => `${px(i)},${py(Number(d[valueKey]))}`).join(' ')
  const areaPoints =
    `${PL},${PT + cH} ` +
    data.map((d, i) => `${px(i)},${py(Number(d[valueKey]))}`).join(' ') +
    ` ${px(data.length - 1)},${PT + cH}`

  const gridFracs = [0.25, 0.5, 0.75, 1]
  const step = Math.max(1, Math.floor(data.length / 8))

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className="w-full"
      style={{ height: H }}
    >
      <defs>
        <linearGradient id={`grad-${String(valueKey)}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.18" />
          <stop offset="100%" stopColor={color} stopOpacity="0.01" />
        </linearGradient>
      </defs>

      {/* Grid */}
      {gridFracs.map((f, i) => {
        const gv = maxVal * f
        const gy = py(gv)
        return (
          <g key={i}>
            <line x1={PL} y1={gy} x2={W - PR} y2={gy} stroke="#f1f5f9" strokeWidth="1" />
            <text x={PL - 6} y={gy + 4} textAnchor="end" fontSize="10" fill="#94a3b8">
              {formatValue(Math.round(gv))}
            </text>
          </g>
        )
      })}

      {/* Area */}
      <polygon points={areaPoints} fill={`url(#grad-${String(valueKey)})`} />

      {/* Line */}
      <polyline
        points={linePoints}
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* Dots on data points (only if not many) */}
      {data.length <= 30 &&
        data.map((d, i) => (
          <circle
            key={i}
            cx={px(i)}
            cy={py(Number(d[valueKey]))}
            r="2.5"
            fill={color}
          />
        ))}

      {/* X axis labels */}
      {data
        .filter((_, i) => i % step === 0 || i === data.length - 1)
        .map((d, idx) => {
          const actualI = data.indexOf(d)
          return (
            <text key={idx} x={px(actualI)} y={H - 8} textAnchor="middle" fontSize="10" fill="#94a3b8">
              {String(d.date).slice(5)}
            </text>
          )
        })}

      {/* X axis line */}
      <line x1={PL} y1={PT + cH} x2={W - PR} y2={PT + cH} stroke="#e2e8f0" strokeWidth="1" />
    </svg>
  )
}

export default function TokenStatsPage() {
  const [data, setData] = useState<TokenStat[]>([])
  const [days, setDays] = useState(30)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  function load(d: number) {
    setLoading(true)
    setError('')
    getTokenStats(d)
      .then(setData)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load(days) }, [days])

  const totalCalls = data.reduce((s, d) => s + d.ai_calls, 0)
  const totalTokens = data.reduce((s, d) => s + d.total_tokens, 0)
  const totalCost = data.reduce((s, d) => s + d.estimated_cost_usd, 0)
  const peakDay = data.reduce((a, b) => (b.total_tokens > a.total_tokens ? b : a), data[0] ?? null)

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Usage Charts</h1>
          <p className="text-sm text-gray-500 mt-0.5">Token usage and cost trends over time</p>
        </div>

        {/* Day selector */}
        <div className="flex bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
          {DAY_OPTIONS.map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-3.5 py-2 text-sm font-medium transition-colors ${
                days === d
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* Summary cards */}
      {!loading && data.length > 0 && (
        <div className="grid grid-cols-2 gap-4 mb-6 lg:grid-cols-4">
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Total Calls</p>
            <p className="text-xl font-bold text-gray-900 mt-1">{fmtNum(totalCalls)}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Total Tokens</p>
            <p className="text-xl font-bold text-sky-600 mt-1">{fmtTokens(totalTokens)}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Total Cost</p>
            <p className="text-xl font-bold text-gray-900 mt-1">{fmtCost(totalCost)}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Peak Day</p>
            <p className="text-xl font-bold text-violet-600 mt-1">
              {peakDay ? fmtTokens(peakDay.total_tokens) : 'â€”'}
            </p>
            {peakDay && <p className="text-xs text-gray-400 mt-0.5">{fmtDate(peakDay.date)}</p>}
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <span className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : error ? (
        <div className="flex items-center justify-center h-64 text-center">
          <div>
            <p className="text-red-500 font-medium">{error}</p>
            <button onClick={() => load(days)} className="mt-2 text-sm text-indigo-600 hover:underline">Try again</button>
          </div>
        </div>
      ) : data.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex items-center justify-center h-48">
          <p className="text-gray-400 text-sm">No data for the selected period</p>
        </div>
      ) : (
        <>
          {/* Token chart */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm mb-5">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-gray-900">Token Usage</h2>
                <p className="text-xs text-gray-400 mt-0.5">Total LLM tokens per day</p>
              </div>
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-sky-500 rounded inline-block" />
                  Total tokens
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-violet-400 rounded inline-block" />
                  Embedding tokens
                </span>
              </div>
            </div>
            <div className="px-4 pb-4 pt-2">
              <LineChart data={data} valueKey="total_tokens" color="#0ea5e9" formatValue={fmtTokens} />
            </div>
            <div className="px-6 pt-0 pb-4 border-t border-gray-100 mt-0">
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wide mt-3 mb-2">Embedding Tokens</p>
              <LineChart data={data} valueKey="embedding_tokens" color="#a78bfa" formatValue={fmtTokens} />
            </div>
          </div>

          {/* Cost chart */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm mb-8">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Daily Cost</h2>
              <p className="text-xs text-gray-400 mt-0.5">Estimated spend per day (USD)</p>
            </div>
            <div className="px-4 py-4">
              <LineChart data={data} valueKey="estimated_cost_usd" color="#f59e0b" formatValue={(v) => `$${v.toFixed(3)}`} />
            </div>
          </div>

          {/* Daily breakdown table */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Daily Breakdown</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-medium text-gray-500 uppercase tracking-wide border-b border-gray-100">
                    <th className="px-5 py-3 bg-gray-50">Date</th>
                    <th className="px-5 py-3 bg-gray-50 text-right">Calls</th>
                    <th className="px-5 py-3 bg-gray-50 text-right">Unique Users</th>
                    <th className="px-5 py-3 bg-gray-50 text-right">Total Tokens</th>
                    <th className="px-5 py-3 bg-gray-50 text-right">Embed Tokens</th>
                    <th className="px-5 py-3 bg-gray-50 text-right">Prompt</th>
                    <th className="px-5 py-3 bg-gray-50 text-right">Completion</th>
                    <th className="px-5 py-3 bg-gray-50 text-right">Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {[...data].reverse().map((row) => (
                    <tr key={row.date} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3 font-medium text-gray-800">{fmtDate(row.date)}</td>
                      <td className="px-5 py-3 text-right text-gray-700 tabular-nums">{fmtNum(row.ai_calls)}</td>
                      <td className="px-5 py-3 text-right text-gray-600 tabular-nums">{fmtNum(row.unique_users)}</td>
                      <td className="px-5 py-3 text-right text-sky-600 font-medium tabular-nums">{fmtTokens(row.total_tokens)}</td>
                      <td className="px-5 py-3 text-right text-gray-500 tabular-nums">{fmtTokens(row.embedding_tokens)}</td>
                      <td className="px-5 py-3 text-right text-gray-500 tabular-nums">{fmtTokens(row.prompt_tokens)}</td>
                      <td className="px-5 py-3 text-right text-gray-500 tabular-nums">{fmtTokens(row.completion_tokens)}</td>
                      <td className="px-5 py-3 text-right text-amber-600 font-medium tabular-nums">{fmtCost(row.estimated_cost_usd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
