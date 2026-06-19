"""
Stage 4 — Interactive HTML visualization (folium).

Produces a single self-contained HTML file with:
- a raw violation density heatmap layer (shows the underlying noise)
- hotspot bubbles sized by violation count, colored by impact tier
  (Low/Medium/High) so a patrol planner can scan visually for red circles
- a per-hotspot popup with the numbers needed to justify enforcement
  (violations/day, road type, peak alignment, dominant violation)
- a marker cluster layer of individual approved violations (off by default,
  toggle-able) so you can drill into a specific hotspot's raw points
- a layer control to toggle each layer independently

Everything is plain folium/leaflet — opens in any browser, no server needed.
"""

import folium
from folium.plugins import HeatMap, MarkerCluster
import pandas as pd
import numpy as np

TIER_COLORS = {
    "High": "#d73027",    # red
    "Medium": "#fc8d59",  # orange
    "Low": "#91bfdb",     # blue
}

VIOLATION_COLOR_FALLBACK = "#999999"


def _bubble_radius(n_violations, n_min, n_max, r_min=8, r_max=32):
    """Scale marker radius by violation count, sqrt-scaled so area (not
    radius) is roughly proportional to count — avoids huge clusters
    visually swallowing the map."""
    if n_max - n_min < 1e-9:
        return (r_min + r_max) / 2
    frac = (n_violations - n_min) / (n_max - n_min)
    return r_min + (r_max - r_min) * np.sqrt(frac)


def build_map(
    clustered_df,
    scored_summary_df,
    out_path="parking_congestion_map.html",
    map_center=None,
    zoom_start=12,
    show_raw_points=False,
):
    """
    Parameters
    ----------
    clustered_df : point-level dataframe from cluster_hotspots() (has cluster_id)
    scored_summary_df : one-row-per-hotspot dataframe from score_hotspots()
    show_raw_points : if True, the individual-violations marker-cluster layer
                       starts visible. Default off to keep initial load light
                       on large datasets — user can toggle it on via layer control.
    """
    points = clustered_df.copy()

    if map_center is None:
        map_center = [points["latitude"].mean(), points["longitude"].mean()]

    m = folium.Map(location=map_center, zoom_start=zoom_start, tiles="cartodbpositron")

    # --- Layer 1: raw density heatmap (all approved violations, incl. noise) ---
    heat_data = points[["latitude", "longitude"]].dropna().values.tolist()
    heat_layer = folium.FeatureGroup(name="Violation density (heatmap)", show=True)
    HeatMap(heat_data, radius=14, blur=18, max_zoom=14).add_to(heat_layer)
    heat_layer.add_to(m)

    # --- Layer 2: hotspot bubbles, sized by count, colored by impact tier ---
    hotspot_layer = folium.FeatureGroup(name="Hotspots (impact-scored)", show=True)
    n_min, n_max = scored_summary_df["n_violations"].min(), scored_summary_df["n_violations"].max()

    for _, row in scored_summary_df.iterrows():
        tier = str(row["priority_tier"])
        color = TIER_COLORS.get(tier, VIOLATION_COLOR_FALLBACK)
        radius = _bubble_radius(row["n_violations"], n_min, n_max)

        popup_html = f"""
        <div style="font-family: Arial, sans-serif; font-size: 13px; min-width: 240px;">
            <div style="font-size: 14px; font-weight: bold; margin-bottom: 4px;">
                Hotspot #{int(row['cluster_id'])} — {tier} priority
            </div>
            <div style="color:#555; margin-bottom: 6px;">{row['sample_location']}</div>
            <table style="width:100%; border-collapse: collapse;">
                <tr><td><b>Impact score</b></td><td style="text-align:right">{row['impact_score']} / 100</td></tr>
                <tr><td><b>Rank</b></td><td style="text-align:right">#{int(row['rank'])}</td></tr>
                <tr><td><b>Violations</b></td><td style="text-align:right">{int(row['n_violations'])}</td></tr>
                <tr><td><b>Violations/day</b></td><td style="text-align:right">{row['violations_per_day']}</td></tr>
                <tr><td><b>Active days</b></td><td style="text-align:right">{int(row['n_distinct_days'])}</td></tr>
                <tr><td><b>Unique vehicles</b></td><td style="text-align:right">{int(row['n_unique_vehicles'])}</td></tr>
                <tr><td><b>Peak-hour share</b></td><td style="text-align:right">{round(row['peak_alignment_raw']*100)}%</td></tr>
                <tr><td><b>Dominant violation</b></td><td style="text-align:right">{row['dominant_violation']}</td></tr>
                <tr><td><b>Dominant vehicle</b></td><td style="text-align:right">{row['dominant_vehicle_type']}</td></tr>
                <tr><td><b>Peak hour</b></td><td style="text-align:right">{int(row['peak_hour'])}:00</td></tr>
                <tr><td><b>Police station</b></td><td style="text-align:right">{row['police_station']}</td></tr>
            </table>
        </div>
        """

        folium.CircleMarker(
            location=[row["centroid_lat"], row["centroid_lon"]],
            radius=radius,
            color=color,
            weight=2,
            fill=True,
            fill_color=color,
            fill_opacity=0.55,
            popup=folium.Popup(popup_html, max_width=320),
            tooltip=f"#{int(row['rank'])} · {tier} · {int(row['n_violations'])} violations",
        ).add_to(hotspot_layer)

    hotspot_layer.add_to(m)

    # --- Layer 3: individual points, clustered, for drill-down ---
    raw_layer = folium.FeatureGroup(name="Individual violations (drill-down)", show=show_raw_points)
    marker_cluster = MarkerCluster()
    # Cap to avoid an unusably heavy HTML file on very large datasets
    sample = points if len(points) <= 5000 else points.sample(5000, random_state=42)
    for _, row in sample.iterrows():
        tier_color = "#777"
        cid = row.get("cluster_id", -1)
        if cid != -1:
            tier_row = scored_summary_df.loc[scored_summary_df["cluster_id"] == cid]
            if not tier_row.empty:
                tier_color = TIER_COLORS.get(str(tier_row.iloc[0]["priority_tier"]), "#777")
        folium.CircleMarker(
            location=[row["latitude"], row["longitude"]],
            radius=4,
            color=tier_color,
            weight=1,
            fill=True,
            fill_opacity=0.7,
            popup=(
                f"{row.get('violation', 'N/A')}<br>"
                f"{row.get('vehicle_type', '')} · {row.get('created_datetime', '')}<br>"
                f"{row.get('location', '')}"
            ),
        ).add_to(marker_cluster)
    marker_cluster.add_to(raw_layer)
    raw_layer.add_to(m)

    # --- Legend (custom HTML overlay) ---
    legend_html = """
    <div style="position: fixed; bottom: 30px; left: 30px; z-index: 9999;
                background: white; padding: 10px 14px; border-radius: 6px;
                box-shadow: 0 1px 6px rgba(0,0,0,0.3); font-family: Arial, sans-serif; font-size: 13px;">
        <div style="font-weight:bold; margin-bottom:6px;">Enforcement priority</div>
        <div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#d73027;margin-right:6px;"></span>High impact</div>
        <div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#fc8d59;margin-right:6px;"></span>Medium impact</div>
        <div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#91bfdb;margin-right:6px;"></span>Low impact</div>
        <div style="margin-top:4px; color:#777;">Bubble size = violation count</div>
    </div>
    """
    m.get_root().html.add_child(folium.Element(legend_html))

    folium.LayerControl(collapsed=False).add_to(m)

    m.save(out_path)
    return out_path


if __name__ == "__main__":
    from clean_data import load_and_clean
    from cluster_hotspots import cluster_hotspots, summarize_clusters
    from impact_score import score_hotspots

    exploded, events, stats = load_and_clean("dataset.csv")
    clustered, cluster_stats = cluster_hotspots(exploded)
    summary = summarize_clusters(clustered)
    scored = score_hotspots(clustered, summary)

    path = build_map(clustered, scored, out_path="parking_congestion_map.html")
    print(f"Map written to {path}")