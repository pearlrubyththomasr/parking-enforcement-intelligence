import React from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { Tag } from 'lucide-react'

const COLORS = ['#3b82f6', '#f97316', '#eab308', '#a855f7', '#22c55e', '#ec4899']

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  const d = payload[0]
  return (
    <div className="bg-[#0d1526] border border-white/10 rounded-xl px-3 py-2 text-xs shadow-2xl">
      <p className="text-white font-semibold mb-1">{d.name}</p>
      <p className="text-slate-400">{d.value.toLocaleString()} violations</p>
      <p className="text-slate-500">{(d.payload.percent * 100).toFixed(1)}%</p>
    </div>
  )
}

const CustomLegend = ({ payload }) => (
  <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 mt-4">
    {payload.map((entry, i) => (
      <div key={i} className="flex items-center gap-1.5 text-xs text-slate-400">
        <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: entry.color }} />
        <span className="truncate max-w-[160px]">{entry.value}</span>
      </div>
    ))}
  </div>
)

export default function ViolationTypeChart({ data }) {
  const total = data.reduce((s, d) => s + d.count, 0)
  const withPct = data.map(d => ({ ...d, percent: d.count / total }))

  return (
    <div className="fade-up rounded-2xl border border-white/8 bg-[#0d1526] p-5" style={{ animationDelay: '480ms' }}>
      <div className="mb-2">
        <h3 className="text-white font-semibold flex items-center gap-2">
          <Tag size={16} className="text-purple-400" />
          Violation Type Breakdown
        </h3>
        <p className="text-slate-500 text-xs mt-0.5">
          Distribution across {total.toLocaleString()} exploded violation records
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        {/* Donut */}
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie
              data={withPct}
              dataKey="count"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={65}
              outerRadius={105}
              paddingAngle={2}
              strokeWidth={0}
            >
              {withPct.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>

        {/* Bar breakdown */}
        <div className="space-y-3">
          {withPct.map((d, i) => (
            <div key={i}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-300 truncate max-w-[220px]">{d.name}</span>
                <span className="text-slate-400 tabular-nums shrink-0 ml-2">
                  {d.count.toLocaleString()} <span className="text-slate-600">({(d.percent * 100).toFixed(1)}%)</span>
                </span>
              </div>
              <div className="w-full bg-white/5 rounded-full h-1.5">
                <div
                  className="h-1.5 rounded-full transition-all duration-700"
                  style={{ width: `${d.percent * 100}%`, background: COLORS[i % COLORS.length] }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
