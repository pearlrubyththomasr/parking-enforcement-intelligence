import React from 'react'
import { Flame, Clock, MapPin } from 'lucide-react'

function tierStyle(tier) {
  switch (tier) {
    case 'High':   return 'bg-red-500/15 text-red-400 border-red-500/30'
    case 'Medium': return 'bg-orange-500/15 text-orange-400 border-orange-500/30'
    default:       return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
  }
}

function barColor(impact) {
  if (impact >= 7)   return 'bg-red-500'
  if (impact >= 5.5) return 'bg-orange-500'
  if (impact >= 4)   return 'bg-yellow-500'
  return 'bg-emerald-500'
}

function timeBucketLabel(bucket) {
  switch (bucket) {
    case 'morning_peak': return '🌅 Morning peak'
    case 'evening_peak': return '🌆 Evening peak'
    case 'night':        return '🌙 Night'
    case 'midday':       return '☀️ Midday'
    default:             return bucket
  }
}

export default function HotspotTable({ hotspots }) {
  const sorted = [...hotspots].sort((a, b) => b.impact - a.impact).slice(0, 15)

  return (
    <div className="fade-up rounded-2xl border border-white/8 bg-[#0d1526] flex flex-col overflow-hidden" style={{ animationDelay: '240ms' }}>
      <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
        <div>
          <h2 className="text-white font-semibold flex items-center gap-2">
            <Flame size={16} className="text-orange-400" />
            Top Enforcement Zones
          </h2>
          <p className="text-slate-500 text-xs mt-0.5">Ranked by congestion impact score</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-white/5" style={{ maxHeight: 440 }}>
        {sorted.map((h, i) => (
          <div key={h.id} className="px-4 py-3 hover:bg-white/3 transition-colors">
            <div className="flex items-start gap-3">
              {/* Rank */}
              <span className="text-slate-600 text-xs font-mono mt-0.5 w-5 shrink-0 text-right">
                {i + 1}
              </span>

              <div className="flex-1 min-w-0">
                {/* Name + tier */}
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <p className="text-slate-200 text-xs font-medium leading-tight truncate flex-1">{h.name}</p>
                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border shrink-0 ${tierStyle(h.priority_tier)}`}>
                    {h.priority_tier}
                  </span>
                </div>

                {/* Impact bar */}
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="flex-1 bg-white/5 rounded-full h-1">
                    <div
                      className={`h-1 rounded-full ${barColor(h.impact)}`}
                      style={{ width: `${(h.impact / 10) * 100}%` }}
                    />
                  </div>
                  <span className="text-slate-300 text-[11px] font-bold tabular-nums shrink-0">
                    {h.impact.toFixed(1)}
                  </span>
                </div>

                {/* Meta row */}
                <div className="flex items-center gap-3 text-[10px] text-slate-500">
                  <span>{h.violations.toLocaleString()} total</span>
                  <span className="text-slate-600">·</span>
                  <span>{h.violations_per_day}/day</span>
                  <span className="text-slate-600">·</span>
                  <span>{timeBucketLabel(h.dominant_time_bucket)}</span>
                </div>

                {/* Police station */}
                {h.police_station && (
                  <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-600">
                    <MapPin size={9} />
                    {h.police_station}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="px-5 py-3 border-t border-white/5 text-[10px] text-slate-600 flex items-center gap-1">
        <Clock size={10} /> Impact: 0–10 · log-normalized across {hotspots.length} clusters
      </div>
    </div>
  )
}
