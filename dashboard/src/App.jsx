import React, { useState, useEffect } from 'react'
import Header from './components/Header'
import KPIStrip from './components/KPIStrip'
import HotspotMap from './components/HotspotMap'
import ViolationsChart from './components/ViolationsChart'
import DayChart from './components/DayChart'
import HotspotTable from './components/HotspotTable'
import ViolationTypeChart from './components/ViolationTypeChart'

const MOCK = {
  summary: {
    total_violations: 133116,
    total_events: 115200,
    active_hotspots: 330,
    high_priority: 18,
    medium_priority: 191,
    peak_hours: '05:00–06:00',
    avg_impact_score: 3.29,
  },
  hotspots: [
    { id: 9,   name: 'Navarang Circle, Rajaji Nagar',          lat: 12.99269, lon: 77.55071, violations: 14539, impact: 8.03, priority_tier: 'High',   violations_per_day: 105.4, n_distinct_days: 116, dominant_violation: 'WRONG PARKING',  dominant_time_bucket: 'night',        peak_hour: 5,  police_station: 'Malleshwaram',       road_criticality: 1.0,  pct_weekend: 26.4 },
    { id: 5,   name: 'City Market Circle, KR Market',          lat: 12.97592, lon: 77.57719, violations: 32668, impact: 8.0,  priority_tier: 'High',   violations_per_day: 230.1, n_distinct_days: 122, dominant_violation: 'WRONG PARKING',  dominant_time_bucket: 'night',        peak_hour: 3,  police_station: 'Upparpet',           road_criticality: 0.85, pct_weekend: 29.4 },
    { id: 0,   name: 'Outer Ring Road, Bellandur',             lat: 12.93531, lon: 77.69119, violations: 9717,  impact: 7.43, priority_tier: 'High',   violations_per_day: 72.0,  n_distinct_days: 98,  dominant_violation: 'WRONG PARKING',  dominant_time_bucket: 'night',        peak_hour: 22, police_station: 'HAL Old Airport',    road_criticality: 1.0,  pct_weekend: 10.3 },
    { id: 17,  name: 'Dispensary Road, Shivaji Nagar',         lat: 12.98230, lon: 77.60742, violations: 11383, impact: 7.14, priority_tier: 'High',   violations_per_day: 83.1,  n_distinct_days: 114, dominant_violation: 'WRONG PARKING',  dominant_time_bucket: 'night',        peak_hour: 5,  police_station: 'Shivajinagar',       road_criticality: 0.85, pct_weekend: 38.7 },
    { id: 24,  name: 'Jeevan Bhima Nagar, Indiranagar',        lat: 12.96909, lon: 77.64443, violations: 1752,  impact: 6.6,  priority_tier: 'High',   violations_per_day: 13.4,  n_distinct_days: 94,  dominant_violation: 'NO PARKING',     dominant_time_bucket: 'night',        peak_hour: 2,  police_station: 'Jeevanbheemanagar',  road_criticality: 1.0,  pct_weekend: 53.7 },
    { id: 477, name: 'Outer Ring Road, Mahadevapura',          lat: 12.98671, lon: 77.69011, violations: 26,    impact: 6.59, priority_tier: 'High',   violations_per_day: 26.0,  n_distinct_days: 1,   dominant_violation: 'WRONG PARKING',  dominant_time_bucket: 'evening_peak', peak_hour: 19, police_station: 'Mahadevapura',       road_criticality: 1.0,  pct_weekend: 0.0  },
    { id: 2,   name: 'RPC Layout, Vijayanagara',               lat: 12.96698, lon: 77.53787, violations: 2308,  impact: 6.49, priority_tier: 'High',   violations_per_day: 17.4,  n_distinct_days: 92,  dominant_violation: 'WRONG PARKING',  dominant_time_bucket: 'night',        peak_hour: 5,  police_station: 'Vijayanagara',       road_criticality: 1.0,  pct_weekend: 36.7 },
    { id: 40,  name: 'NH 75, Tamarikannan Junction',           lat: 12.97464, lon: 77.62118, violations: 1972,  impact: 6.45, priority_tier: 'High',   violations_per_day: 15.2,  n_distinct_days: 97,  dominant_violation: 'NO PARKING',     dominant_time_bucket: 'night',        peak_hour: 23, police_station: 'Halasur',            road_criticality: 1.0,  pct_weekend: 27.3 },
    { id: 104, name: '13th Main Road, HSR Layout',             lat: 12.91253, lon: 77.63599, violations: 878,   impact: 6.26, priority_tier: 'High',   violations_per_day: 6.8,   n_distinct_days: 83,  dominant_violation: 'NO PARKING',     dominant_time_bucket: 'night',        peak_hour: 7,  police_station: 'HSR Layout',         road_criticality: 1.0,  pct_weekend: 42.6 },
    { id: 18,  name: 'Devasandra Junction, KR Puram',          lat: 13.00867, lon: 77.69552, violations: 1387,  impact: 6.18, priority_tier: 'High',   violations_per_day: 10.5,  n_distinct_days: 97,  dominant_violation: 'WRONG PARKING',  dominant_time_bucket: 'night',        peak_hour: 19, police_station: 'K.R. Pura',          road_criticality: 0.85, pct_weekend: 30.4 },
    { id: 28,  name: 'Da Ra Bendre Circle, Jayanagar',         lat: 12.92843, lon: 77.58364, violations: 1253,  impact: 6.09, priority_tier: 'High',   violations_per_day: 9.8,   n_distinct_days: 91,  dominant_violation: 'NO PARKING',     dominant_time_bucket: 'night',        peak_hour: 3,  police_station: 'Jayanagara',         road_criticality: 1.0,  pct_weekend: 45.7 },
    { id: 4,   name: '5th Main Road, Basavanagudi',            lat: 12.94377, lon: 77.57051, violations: 1147,  impact: 6.08, priority_tier: 'High',   violations_per_day: 8.6,   n_distinct_days: 91,  dominant_violation: 'WRONG PARKING',  dominant_time_bucket: 'night',        peak_hour: 5,  police_station: 'Basavanagudi',       road_criticality: 1.0,  pct_weekend: 32.3 },
    { id: 8,   name: 'Marathahalli Underpass, Ashwath Nagar',  lat: 12.95774, lon: 77.70167, violations: 925,   impact: 5.83, priority_tier: 'High',   violations_per_day: 7.0,   n_distinct_days: 86,  dominant_violation: 'NO PARKING',     dominant_time_bucket: 'night',        peak_hour: 22, police_station: 'HAL Old Airport',    road_criticality: 1.0,  pct_weekend: 29.8 },
    { id: 184, name: 'Mumbai-Bengaluru Highway, Yeshwanthpur', lat: 13.03003, lon: 77.53748, violations: 601,   impact: 5.82, priority_tier: 'High',   violations_per_day: 4.8,   n_distinct_days: 73,  dominant_violation: 'WRONG PARKING',  dominant_time_bucket: 'night',        peak_hour: 20, police_station: 'Yeshwanthpura',      road_criticality: 1.0,  pct_weekend: 42.3 },
    { id: 53,  name: '3rd Main Road, Mahadevapura',            lat: 13.00031, lon: 77.67699, violations: 1016,  impact: 5.79, priority_tier: 'High',   violations_per_day: 7.8,   n_distinct_days: 60,  dominant_violation: 'NO PARKING',     dominant_time_bucket: 'night',        peak_hour: 1,  police_station: 'Mahadevapura',       road_criticality: 1.0,  pct_weekend: 13.0 },
    { id: 167, name: 'JJR Main Road, Goripalya',               lat: 12.96440, lon: 77.55421, violations: 485,   impact: 5.41, priority_tier: 'Medium', violations_per_day: 3.7,   n_distinct_days: 72,  dominant_violation: 'NO PARKING',     dominant_time_bucket: 'night',        peak_hour: 5,  police_station: 'Magadi Road',        road_criticality: 1.0,  pct_weekend: 30.5 },
    { id: 57,  name: 'Thavarekere Main Road, Sadduguntepalya', lat: 12.92735, lon: 77.60946, violations: 477,   impact: 5.36, priority_tier: 'Medium', violations_per_day: 3.7,   n_distinct_days: 62,  dominant_violation: 'WRONG PARKING',  dominant_time_bucket: 'night',        peak_hour: 21, police_station: 'Mico Layout',        road_criticality: 1.0,  pct_weekend: 14.5 },
  ],
  violations_by_hour: [
    { hour: '00:00', count: 10688 }, { hour: '01:00', count: 8499  },
    { hour: '02:00', count: 12491 }, { hour: '03:00', count: 12195 },
    { hour: '04:00', count: 12333 }, { hour: '05:00', count: 13954 },
    { hour: '06:00', count: 10253 }, { hour: '07:00', count: 5679  },
    { hour: '08:00', count: 3445  }, { hour: '09:00', count: 1424  },
    { hour: '10:00', count: 249   }, { hour: '11:00', count: 212   },
    { hour: '12:00', count: 69    }, { hour: '13:00', count: 13    },
    { hour: '14:00', count: 4     }, { hour: '15:00', count: 25    },
    { hour: '16:00', count: 103   }, { hour: '17:00', count: 163   },
    { hour: '18:00', count: 510   }, { hour: '19:00', count: 4256  },
    { hour: '20:00', count: 5534  }, { hour: '21:00', count: 9067  },
    { hour: '22:00', count: 10638 }, { hour: '23:00', count: 11312 },
  ],
  violations_by_day: [
    { day: 'Monday', count: 16231 }, { day: 'Tuesday',   count: 18766 },
    { day: 'Wednesday', count: 20660 }, { day: 'Thursday', count: 21006 },
    { day: 'Friday', count: 18877 }, { day: 'Saturday',  count: 18130 },
    { day: 'Sunday', count: 19446 },
  ],
  violations_by_type: [
    { name: 'WRONG PARKING',                        count: 60092 },
    { name: 'NO PARKING',                           count: 57088 },
    { name: 'PARKING IN A MAIN ROAD',               count: 8552  },
    { name: 'DEFECTIVE NUMBER PLATE',               count: 3057  },
    { name: 'PARKING ON FOOTPATH',                  count: 1300  },
    { name: 'PARKING NEAR BUS STOP/SCHOOL/HOSPITAL',count: 865   },
  ],
}

export default function App() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [usingMock, setUsingMock] = useState(false)

  useEffect(() => {
    fetch('/api/dashboard')
      .then(r => { if (!r.ok) throw new Error(); return r.json() })
      .then(json => { setData(json); setLoading(false) })
      .catch(() => { setData(MOCK); setUsingMock(true); setLoading(false) })
  }, [])

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0f1e]">
      <div className="text-center space-y-4">
        <div className="w-12 h-12 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-slate-400 text-sm tracking-wide">Loading parking intelligence...</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#0a0f1e]">
      <Header usingMock={usingMock} />
      <main className="max-w-[1400px] mx-auto px-6 pb-12 space-y-6">
        <KPIStrip summary={data.summary} />

        {/* Map + Table */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2">
            <HotspotMap hotspots={data.hotspots} />
          </div>
          <HotspotTable hotspots={data.hotspots} />
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ViolationsChart data={data.violations_by_hour} />
          <DayChart data={data.violations_by_day} />
        </div>

        {/* Violation type breakdown */}
        <ViolationTypeChart data={data.violations_by_type} />
      </main>
    </div>
  )
}
