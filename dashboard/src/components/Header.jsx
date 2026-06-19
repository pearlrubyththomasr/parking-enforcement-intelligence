import React from 'react'
import { MapPin, Wifi, WifiOff } from 'lucide-react'

export default function Header({ usingMock }) {
  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-[#0a0f1e]/80 backdrop-blur-xl">
      <div className="max-w-[1400px] mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
            <MapPin size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-white font-bold text-lg leading-none">Parking Enforcement Intelligence</h1>
            <p className="text-slate-500 text-xs mt-0.5">Bengaluru · AI-driven hotspot detection</p>
          </div>
        </div>
        <div className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border ${
          usingMock
            ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
        }`}>
          {usingMock ? <WifiOff size={12} /> : <Wifi size={12} />}
          {usingMock ? 'Demo data' : 'Live data'}
        </div>
      </div>
    </header>
  )
}
