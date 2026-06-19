import React, { useEffect, useRef } from 'react'
import { MapPin } from 'lucide-react'

// Leaflet is loaded via CDN to avoid SSR/bundler icon path issues
// We inject the CSS once and use the global L object

function impactColor(score) {
  if (score >= 8)   return { color: '#ef4444', label: 'Critical', text: 'text-red-400',    border: 'border-red-500/30',    bg: 'bg-red-500/10' }
  if (score >= 6.5) return { color: '#f97316', label: 'High',     text: 'text-orange-400', border: 'border-orange-500/30', bg: 'bg-orange-500/10' }
  if (score >= 5)   return { color: '#eab308', label: 'Medium',   text: 'text-yellow-400', border: 'border-yellow-500/30', bg: 'bg-yellow-500/10' }
  return              { color: '#22c55e', label: 'Low',      text: 'text-emerald-400',border: 'border-emerald-500/30',bg: 'bg-emerald-500/10' }
}

function injectLeafletCSS() {
  if (document.getElementById('leaflet-css')) return
  const link = document.createElement('link')
  link.id = 'leaflet-css'
  link.rel = 'stylesheet'
  link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
  document.head.appendChild(link)
}

function injectLeafletScript() {
  return new Promise((resolve) => {
    if (window.L) { resolve(); return }
    const script = document.createElement('script')
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
    script.onload = resolve
    document.head.appendChild(script)
  })
}

export default function HotspotMap({ hotspots }) {
  const mapRef = useRef(null)
  const instanceRef = useRef(null)
  const markersRef = useRef([])

  useEffect(() => {
    injectLeafletCSS()
    injectLeafletScript().then(() => {
      const L = window.L
      if (!mapRef.current || instanceRef.current) return

      // Init map centered on Bengaluru
      const map = L.map(mapRef.current, {
        center: [12.9716, 77.5946],
        zoom: 12,
        zoomControl: true,
        attributionControl: true,
      })

      // Dark OSM tile layer (Stadia Alidade Smooth Dark — free, no key)
      L.tileLayer('https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png', {
        maxZoom: 18,
        attribution: '&copy; <a href="https://stadiamaps.com/">Stadia Maps</a>, &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map)

      instanceRef.current = map

      // Add hotspot markers
      const bounds = []
      hotspots.forEach(h => {
        const c = impactColor(h.impact)
        // impact from API is 0-10 scale; radius in metres proportional to score
        const radius = 80 + (h.impact / 10) * 250

        // Pulsing circle marker
        const circle = L.circleMarker([h.lat, h.lon], {
          radius: 7 + (h.impact / 10) * 9,
          fillColor: c.color,
          fillOpacity: 0.9,
          color: '#ffffff',
          weight: 1.5,
        })

        // Outer glow ring
        const ring = L.circle([h.lat, h.lon], {
          radius,
          fillColor: c.color,
          fillOpacity: 0.08,
          color: c.color,
          weight: 1,
          opacity: 0.3,
        })

        const popup = L.popup({
          className: 'hotspot-popup',
          closeButton: false,
          maxWidth: 260,
        }).setContent(`
          <div style="font-family:Inter,sans-serif;padding:4px 2px">
            <p style="font-weight:600;font-size:12px;color:#f1f5f9;margin-bottom:8px;line-height:1.4">${h.name}</p>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px">
              <div style="background:rgba(255,255,255,0.05);border-radius:8px;padding:6px">
                <p style="font-size:10px;color:#64748b;margin-bottom:2px">Violations</p>
                <p style="font-size:13px;font-weight:700;color:#f1f5f9">${h.violations.toLocaleString()}</p>
              </div>
              <div style="background:rgba(255,255,255,0.05);border-radius:8px;padding:6px">
                <p style="font-size:10px;color:#64748b;margin-bottom:2px">Per Day</p>
                <p style="font-size:13px;font-weight:700;color:#f1f5f9">${h.violations_per_day ?? '—'}</p>
              </div>
              <div style="background:rgba(255,255,255,0.05);border-radius:8px;padding:6px">
                <p style="font-size:10px;color:#64748b;margin-bottom:2px">Active Days</p>
                <p style="font-size:13px;font-weight:700;color:#f1f5f9">${h.n_distinct_days ?? '—'}</p>
              </div>
              <div style="background:rgba(255,255,255,0.05);border-radius:8px;padding:6px">
                <p style="font-size:10px;color:#64748b;margin-bottom:2px">Weekend %</p>
                <p style="font-size:13px;font-weight:700;color:#f1f5f9">${h.pct_weekend ?? '—'}%</p>
              </div>
            </div>
            <div style="margin-bottom:6px;background:rgba(255,255,255,0.05);border-radius:8px;padding:6px">
              <p style="font-size:10px;color:#64748b;margin-bottom:2px">Top Violation</p>
              <p style="font-size:11px;font-weight:600;color:#f1f5f9">${h.dominant_violation ?? '—'}</p>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
              <span style="font-size:10px;color:#64748b">${h.police_station ?? ''}</span>
              <span style="font-size:11px;font-weight:600;padding:2px 8px;border-radius:999px;background:${c.color}22;color:${c.color};border:1px solid ${c.color}44">
                ${c.label} · ${h.impact.toFixed(1)}
              </span>
            </div>
          </div>
        `)

        circle.bindPopup(popup)
        circle.addTo(map)
        ring.addTo(map)
        bounds.push([h.lat, h.lon])
        markersRef.current.push(circle, ring)
      })

      // Fit map to all markers with padding
      if (bounds.length > 0) {
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 })
      }
    })

    return () => {
      if (instanceRef.current) {
        instanceRef.current.remove()
        instanceRef.current = null
        markersRef.current = []
      }
    }
  }, [])

  // Update markers when hotspots data changes
  useEffect(() => {
    if (!instanceRef.current || !window.L) return
    // handled on initial mount; for live data updates you'd diff here
  }, [hotspots])

  return (
    <div className="fade-up rounded-2xl border border-white/8 bg-[#0d1526] overflow-hidden" style={{ animationDelay: '160ms' }}>
      {/* Header */}
      <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
        <div>
          <h2 className="text-white font-semibold flex items-center gap-2">
            <MapPin size={16} className="text-blue-400" />
            Hotspot Map — Bengaluru
          </h2>
          <p className="text-slate-500 text-xs mt-0.5">Real-time spatial clustering · click markers for details</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          {[['#ef4444','Critical'],['#f97316','High'],['#eab308','Medium'],['#22c55e','Low']].map(([c,l]) => (
            <span key={l} className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full inline-block shrink-0" style={{ background: c }} />{l}
            </span>
          ))}
        </div>
      </div>

      {/* Map container */}
      <div ref={mapRef} style={{ height: 440 }} />

      {/* Leaflet popup dark theme override */}
      <style>{`
        .hotspot-popup .leaflet-popup-content-wrapper {
          background: #0d1526;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 12px;
          box-shadow: 0 25px 50px rgba(0,0,0,0.6);
          color: #f1f5f9;
        }
        .hotspot-popup .leaflet-popup-tip {
          background: #0d1526;
        }
        .hotspot-popup .leaflet-popup-content {
          margin: 12px 14px;
        }
        .leaflet-control-attribution {
          background: rgba(13,21,38,0.8) !important;
          color: #475569 !important;
          font-size: 10px !important;
        }
        .leaflet-control-attribution a { color: #64748b !important; }
        .leaflet-control-zoom a {
          background: #0d1526 !important;
          color: #94a3b8 !important;
          border-color: rgba(255,255,255,0.1) !important;
        }
        .leaflet-control-zoom a:hover { background: #1e293b !important; }
      `}</style>
    </div>
  )
}
