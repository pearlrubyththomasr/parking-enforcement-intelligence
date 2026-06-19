"""
Flask backend API for Parking Enforcement Intelligence Dashboard
Serves aggregated parking violation data and hotspot analytics
"""

from flask import Flask, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
import sys
import os
from pathlib import Path

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))

from clean_data import load_and_clean
from cluster_hotspots import cluster_hotspots, summarize_clusters
from impact_score import score_hotspots

app = Flask(__name__)
CORS(app)

# Global cache for data
_cache = {
    'data': None,
    'summary': None,
    'hotspots': None,
}


def load_data():
    """Load and process parking violation data"""
    if _cache['data'] is not None:
        return _cache['data'], _cache['summary'], _cache['hotspots']

    try:
        # Load and clean data — returns (exploded, events, stats)
        csv_path = Path(__file__).parent.parent / 'dataset.csv'
        exploded, events, clean_stats = load_and_clean(str(csv_path), keep_pending=False)

        # Cluster hotspots — returns (clustered_df, cluster_stats)
        clustered_df, cluster_stats = cluster_hotspots(exploded, eps_meters=120, min_samples=8)

        # Summarize clusters into one-row-per-hotspot table
        cluster_summary = summarize_clusters(clustered_df)

        # Score hotspots — returns scored summary df
        scored_summary = score_hotspots(clustered_df, cluster_summary)

        # Cache both full exploded df (for time charts) and clustered df
        _cache['data'] = exploded
        _cache['clustered'] = clustered_df

        # Generate summary statistics
        n_hotspots = len(scored_summary)
        avg_impact_raw = float(scored_summary['impact_score'].mean()) if n_hotspots > 0 else 0.0
        tier_counts = scored_summary['priority_tier'].value_counts().to_dict()
        summary = {
            'total_violations': len(exploded),
            'total_events': len(events),
            'active_hotspots': n_hotspots,
            'high_priority': int(tier_counts.get('High', 0)),
            'medium_priority': int(tier_counts.get('Medium', 0)),
            'peak_hours': _get_peak_hours(exploded),
            'avg_impact_score': round(avg_impact_raw / 10.0, 2),
        }
        _cache['summary'] = summary

        # Build hotspot list from scored summary
        hotspots_data = []
        for _, row in scored_summary.iterrows():
            hotspot_info = {
                'id': int(row['cluster_id']),
                'name': _get_hotspot_name_from_row(row),
                'lat': float(row['centroid_lat']),
                'lon': float(row['centroid_lon']),
                'violations': int(row['n_violations']),
                'impact': round(float(row['impact_score']) / 10.0, 2),
                'priority_tier': str(row['priority_tier']),
                'violations_per_day': round(float(row['violations_per_day']), 1),
                'n_distinct_days': int(row['n_distinct_days']),
                'dominant_violation': str(row['dominant_violation']),
                'dominant_time_bucket': str(row['dominant_time_bucket']),
                'peak_hour': int(row['peak_hour']) if not isinstance(row['peak_hour'], str) else 0,
                'police_station': str(row['police_station']),
                'road_criticality': round(float(row['road_criticality_raw']), 2),
                'pct_weekend': round(float(row['pct_weekend']), 1),
                'cluster': int(row['cluster_id']),
            }
            hotspots_data.append(hotspot_info)

        # Already sorted by impact from score_hotspots
        _cache['hotspots'] = hotspots_data

        return exploded, summary, hotspots_data

    except Exception as e:
        print(f"Error loading data: {e}")
        import traceback; traceback.print_exc()
        return None, None, None


def _get_peak_hours(df):
    """Get peak violation hours"""
    hour_counts = df['hour'].value_counts().sort_index()
    if len(hour_counts) > 0:
        peak_hour = hour_counts.idxmax()
        peak_hour_str = f"{peak_hour:02d}:00"
        next_hour = (peak_hour + 1) % 24
        next_hour_str = f"{next_hour:02d}:00"
        return f"{peak_hour_str}-{next_hour_str}"
    return "N/A"


def _get_hotspot_name(group):
    """Generate hotspot name from location data"""
    if 'location' in group.columns and len(group['location']) > 0:
        loc = group['location'].iloc[0]
        if pd.notna(loc) and loc:
            return str(loc)[:50]

    if 'junction_name' in group.columns and len(group['junction_name']) > 0:
        junction = group['junction_name'].iloc[0]
        if pd.notna(junction) and junction:
            return f"Junction: {str(junction)[:40]}"

    # Default name based on coordinates
    lat = group['latitude'].mean()
    lon = group['longitude'].mean()
    return f"Hotspot ({lat:.2f}, {lon:.2f})"


def _get_hotspot_name_from_row(row):
    """Generate hotspot name from scored summary row"""
    loc = row.get('sample_location')
    if pd.notna(loc) and loc:
        return str(loc)[:50]
    lat = row['centroid_lat']
    lon = row['centroid_lon']
    return f"Hotspot ({lat:.2f}, {lon:.2f})"


@app.route('/api/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({'status': 'ok', 'service': 'Parking Enforcement API'})


@app.route('/api/dashboard', methods=['GET'])
def get_dashboard():
    """Get complete dashboard data"""
    df, summary, hotspots = load_data()

    if df is None:
        return jsonify({'error': 'Failed to load data'}), 500

    # Violations by hour
    hourly_data = []
    for hour in range(24):
        count = len(df[df['hour'] == hour])
        hourly_data.append({'hour': f"{hour:02d}:00", 'count': count})

    # Violations by day of week
    day_names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    daily_data = []
    for day_num, day_name in enumerate(day_names):
        count = len(df[df['day_of_week'] == day_num])
        daily_data.append({'day': day_name, 'count': count})

    # Violations by type
    viol_counts = df['violation'].value_counts().head(6)
    viol_data = [{'name': k, 'count': int(v)} for k, v in viol_counts.items()]

    return jsonify({
        'summary': summary,
        'hotspots': hotspots[:30],
        'violations_by_hour': hourly_data,
        'violations_by_day': daily_data,
        'violations_by_type': viol_data,
    })


@app.route('/api/hotspots', methods=['GET'])
def get_hotspots():
    """Get detailed hotspot data"""
    df, _, hotspots = load_data()
    if df is None:
        return jsonify({'error': 'Failed to load data'}), 500
    return jsonify(hotspots)


@app.route('/api/summary', methods=['GET'])
def get_summary():
    """Get summary statistics"""
    _, summary, _ = load_data()
    if summary is None:
        return jsonify({'error': 'Failed to load data'}), 500
    return jsonify(summary)


if __name__ == '__main__':
    # Pre-load data
    print("Loading parking violation data...")
    load_data()
    print("Data loaded. Starting Flask server...")
    app.run(debug=True, port=5000, host='0.0.0.0')
