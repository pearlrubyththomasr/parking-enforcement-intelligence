# Parking Enforcement Intelligence — Bengaluru

AI-driven illegal parking hotspot detection and congestion impact analysis for Bengaluru, built for the Flipkart Grid challenge.

## Problem

On-street illegal parking near commercial areas, metro stations, and junctions chokes carriageways. Enforcement is patrol-based and reactive — no heatmap of violations vs. congestion impact, no way to prioritise zones.

## Solution

A three-stage ML pipeline that ingests raw parking violation records, clusters spatial hotspots, scores them by congestion impact, and serves the results through an interactive dashboard.

---

## Pipeline

### Stage 1 — `clean_data.py`
- Filters to `approved` validations (drops rejected/duplicate)
- Geo-bounds check (Bengaluru bounding box)
- Deduplication using corrected vehicle numbers + 5-min time window
- Explodes JSON-array `violation_type` to one row per violation
- Derives time features: hour, day-of-week, time bucket

### Stage 2 — `cluster_hotspots.py`
- DBSCAN on (x_metres, y_metres, circular_hour_encoding)
- `eps=120m`, `min_samples=8` → ~330 actionable hotspot clusters
- Micro-clusters (< 15 violations) filtered as noise
- Produces centroid, dominant violation, peak hour, police station per cluster

### Stage 3 — `impact_score.py`
- **Violation pressure** (35%) — violations/day, log-normalised to handle skew
- **Road criticality** (30%) — keyword-matched from location + BTP junction DB
- **Recurrence** (20%) — distinct calendar days active
- **Peak alignment** (15%) — fraction during morning/evening rush
- Output: 0–100 impact score → tiered (High / Medium / Low)

---

## Dashboard

React + Vite frontend with a Flask API backend.

**Features:**
- Real Bengaluru map (Leaflet + Stadia dark tiles) with sized/coloured hotspot markers
- KPI strip: total violations, unique detections, hotspot clusters, high-priority count
- Hourly chart — colour-coded by time pattern (night peak dominates)
- Day-of-week chart with average reference line
- Violation type breakdown (donut + bar)
- Hotspot table with per-day rate, active days, police station

---

## Setup

### Python pipeline

```bash
pip install -r dashboard/requirements.txt
```

### Run the API

```bash
python dashboard/api.py
```

### Run the frontend

```bash
cd dashboard
npm install
npm run dev
```

Open `http://localhost:5173`

---

## Dataset

298,450 raw parking violation records from Bengaluru (Nov 2023 – Apr 2024).  
After cleaning: **115,200 unique events**, **133,116 exploded violation rows**.

## Tech Stack

- Python · pandas · scikit-learn (DBSCAN) · Flask
- React 18 · Vite · Tailwind CSS · Recharts · Leaflet
