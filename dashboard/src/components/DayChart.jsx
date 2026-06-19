import React from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts'
import { CalendarDays } from 'lucide-react'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#0d1526] border border-white/10 rounded-xl px-3 py-2 text-xs shadow-2xl">
      <p className="text-slate-400 mb-1">{label}</p>
      <p className="text-white font-semibold">{payload[0].value.toLocaleString()} violations</p>
    </div>
  )
}

export default function DayChart({ data }) {
  const max = Math.max(...data.map(d => d.count))
  const avg = Math.round(data.reduce((s, d) => s + d.count, 0) / data.length)

  return (
    <div className="fade-up rounded-2xl border border-white/8 bg-[#0d1526] p-5" style={{ animationDelay: '400ms' }}>
      <div className="mb-4">
        <h3 className="text-white font-semibold flex items-center gap-2">
          <CalendarDays size={16} className="text-orange-400" />
          Violations by Day of Week
        </h3>
        <p className="text-slate-500 text-xs mt-0.5">
          Fairly uniform across all days — slight weekday elevation
        </p>
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} barSize={28} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <XAxis
            dataKey="day"
            tick={{ fill: '#475569', fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={v => v.slice(0, 3)}
          />
          <YAxis
            tick={{ fill: '#475569', fontSize: 9 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={v => `${(v/1000).toFixed(0)}k`}
            domain={[0, 'auto']}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
          <ReferenceLine
            y={avg}
            stroke="#334155"
            strokeDasharray="4 3"
            label={{ value: `avg ${avg.toLocaleString()}`, fill: '#475569', fontSize: 9, position: 'insideTopRight' }}
          />
          <Bar dataKey="count" radius={[4, 4, 0, 0]}>
            {data.map((entry, i) => (
              <Cell
                key={i}
                fill={entry.count === max ? '#f97316' : entry.day === 'Saturday' || entry.day === 'Sunday' ? '#1e3a5f' : '#1d4ed8'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      <p className="text-slate-600 text-[10px] mt-2 text-center">
        Weekends (dimmed) slightly lower · Thursday peak · avg {avg.toLocaleString()}/day
      </p>
    </div>
  )
}
