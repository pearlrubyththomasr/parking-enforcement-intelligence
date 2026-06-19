import React from 'react'
import { AlertTriangle, Flame, Clock, Activity, ShieldAlert, Car } from 'lucide-react'

const cards = [
  {
    key: 'total_violations',
    label: 'Total Violations',
    sub: 'exploded violation rows',
    icon: AlertTriangle,
    color: 'from-red-500/20 to-transparent',
    accent: 'text-red-400',
    border: 'border-red-500/20',
    fmt: v => Number(v).toLocaleString(),
  },
  {
    key: 'total_events',
    label: 'Unique Detections',
    sub: 'after deduplication',
    icon: Car,
    color: 'from-sky-500/20 to-transparent',
    accent: 'text-sky-400',
    border: 'border-sky-500/20',
    fmt: v => Number(v).toLocaleString(),
  },
  {
    key: 'active_hotspots',
    label: 'Hotspot Clusters',
    sub: 'actionable zones',
    icon: Flame,
    color: 'from-orange-500/20 to-transparent',
    accent: 'text-orange-400',
    border: 'border-orange-500/20',
    fmt: v => v,
  },
  {
    key: 'high_priority',
    label: 'High Priority',
    sub: 'critical enforcement zones',
    icon: ShieldAlert,
    color: 'from-rose-500/20 to-transparent',
    accent: 'text-rose-400',
    border: 'border-rose-500/20',
    fmt: v => v,
  },
  {
    key: 'peak_hours',
    label: 'Peak Window',
    sub: 'highest violation hour',
    icon: Clock,
    color: 'from-blue-500/20 to-transparent',
    accent: 'text-blue-400',
    border: 'border-blue-500/20',
    fmt: v => v,
  },
  {
    key: 'avg_impact_score',
    label: 'Avg Impact Score',
    sub: '0–10 scale across hotspots',
    icon: Activity,
    color: 'from-purple-500/20 to-transparent',
    accent: 'text-purple-400',
    border: 'border-purple-500/20',
    fmt: v => Number(v).toFixed(2) + ' / 10',
  },
]

export default function KPIStrip({ summary }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 pt-6">
      {cards.map(({ key, label, sub, icon: Icon, color, accent, border, fmt }, i) => (
        <div
          key={key}
          className={`fade-up rounded-2xl border ${border} bg-gradient-to-br ${color} bg-[#0d1526] p-5`}
          style={{ animationDelay: `${i * 60}ms` }}
        >
          <div className="flex items-start justify-between mb-3">
            <span className="text-slate-400 text-[11px] font-medium uppercase tracking-wider leading-tight">{label}</span>
            <div className={`${accent} opacity-60 shrink-0`}>
              <Icon size={14} />
            </div>
          </div>
          <p className={`text-xl font-bold ${accent} leading-none mb-1`}>{fmt(summary[key] ?? 0)}</p>
          <p className="text-slate-600 text-[10px]">{sub}</p>
        </div>
      ))}
    </div>
  )
}
