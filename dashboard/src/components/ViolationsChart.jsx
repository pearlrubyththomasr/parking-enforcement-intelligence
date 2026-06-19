import React from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts'
import { Clock } from 'lucide-react'

// Colour bands based on real data pattern: night peak (00–07h), daytime trough, evening recovery
function barFill(hour) {
  const h = parseInt(hour)
  if (h >= 0  && h <= 6)  return '#6366f1' // night peak — indigo
  if (h >= 7  && h <= 11) return '#3b82f6' // morning decline — blue
  if (h >= 12 && h <= 17) return '#1e3a5f' // midday trough — dim
  if (h >= 18 && h <= 20) return '#f97316' // evening recovery — orange
  return '#a855f7'                          // late night — purple
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#0d1526] border border-white/10 rounded-xl px-3 py-2 text-xs shadow-2xl">
      <p className="text-slate-400 mb-1">{label}</p>
      <p className="text-white font-semibold">{payload[0].value.toLocaleString()} violations</p>
    </div>
  )
}

export default function ViolationsChart({ data }) {
  return (
    <div className="fade-up rounded-2xl border border-white/8 bg-[#0d1526] p-5" style={{ animationDelay: '320ms' }}>
      <div className="mb-4">
        <h3 className="text-white font-semibold flex items-center gap-2">
          <Clock size={16} className="text-blue-400" />
          Violations by Hour of Day
        </h3>
        <p className="text-slate-500 text-xs mt-0.5">
          Night pattern (00–07h) dominates — overnight enforcement deployment
        </p>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 mb-4 text-[10px] text-slate-500">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-indigo-500 inline-block"/>Night peak (00–06h)</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-blue-500 inline-block"/>Morning (07–11h)</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm inline-block" style={{background:'#1e3a5f'}}/>Midday trough</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-orange-500 inline-block"/>Evening (18–20h)</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-purple-500 inline-block"/>Late night (21–23h)</span>
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} barSize={9} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <XAxis
            dataKey="hour"
            tick={{ fill: '#475569', fontSize: 9 }}
            tickLine={false}
            axisLine={false}
            interval={2}
            tickFormatter={v => v.replace(':00', 'h')}
          />
          <YAxis
            tick={{ fill: '#475569', fontSize: 9 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
          <Bar dataKey="count" radius={[3, 3, 0, 0]}>
            {data.map((entry, i) => (
              <Cell key={i} fill={barFill(entry.hour)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
