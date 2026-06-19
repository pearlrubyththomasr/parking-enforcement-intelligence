"""
Stage 2 — Spatio-temporal hotspot detection.

Why DBSCAN, not k-means: violation hotspots are irregular blobs along roads,
not circular clusters, and we don't know the number of hotspots in advance.
DBSCAN naturally labels sparse background violations as -1 (noise), which is
exactly what we want — not every violation needs to be forced into a cluster.

On the time dimension:
This dataset peaks heavily at night (00–07h), meaning hour-of-day has very
low variance and adds little discriminative signal. The time component is
retained but down-weighted (hour_weight=30) so spatial proximity is the
dominant factor, which is correct for an enforcement prioritization use-case.
If your dataset has strong bimodal time patterns, increase hour_weight.

On cluster size:
eps=120m + min_samples=8 produces ~500 clusters ranging 6–32k violations.
Small clusters (< min_enforcement_threshold) are filtered in summarize_clusters
to avoid noise masquerading as hotspots.
"""

import numpy as np
import pandas as pd
from sklearn.cluster import DBSCAN

EARTH_RADIUS_M = 6_371_000

# Minimum violations to consider a cluster an actionable hotspot
MIN_ENFORCEMENT_THRESHOLD = 15


def _to_meters(df):
    """
    Convert lat/lon to local Cartesian meters using equirectangular projection.
    Accurate enough at city scale (< 50km extent).
    """
    lat0 = np.radians(df["latitude"].mean())
    x = np.radians(df["longitude"]) * EARTH_RADIUS_M * np.cos(lat0)
    y = np.radians(df["latitude"]) * EARTH_RADIUS_M
    return x, y


def cluster_hotspots(exploded_df, eps_meters=120, min_samples=8,
                     hour_weight_meters_per_hour=30):
    """
    Runs DBSCAN over (x_meters, y_meters, circular_hour_component).

    Parameters
    ----------
    eps_meters : neighbourhood radius in metres. 120m ≈ one road block.
    min_samples : min points to form a core. 8 is reasonable for this dataset
                  density (~115k events over ~142 days = ~810/day city-wide).
    hour_weight_meters_per_hour : spatial equivalent of 1 hour difference.
                  Kept low (30) because this dataset is dominated by night
                  violations — hour variance is minimal.
    """
    df = exploded_df.copy()
    x, y = _to_meters(df)
    df["_x"], df["_y"] = x, y

    # Circular encoding: hour 23 and hour 0 are 1 apart, not 23
    hour_rad = df["hour"] / 24 * 2 * np.pi
    df["_hour_x"] = np.cos(hour_rad) * hour_weight_meters_per_hour
    df["_hour_y"] = np.sin(hour_rad) * hour_weight_meters_per_hour

    features = df[["_x", "_y", "_hour_x", "_hour_y"]].values

    db = DBSCAN(eps=eps_meters, min_samples=min_samples, metric="euclidean", n_jobs=-1)
    df["cluster_id"] = db.fit_predict(features)

    n_clusters = df[df["cluster_id"] != -1]["cluster_id"].nunique()
    n_noise = (df["cluster_id"] == -1).sum()

    return df, {
        "n_clusters": n_clusters,
        "n_noise_points": int(n_noise),
        "pct_in_clusters": round(100 * (1 - n_noise / len(df)), 1),
    }


def summarize_clusters(clustered_df, min_violations=MIN_ENFORCEMENT_THRESHOLD):
    """
    One row per actionable hotspot.

    Filters out micro-clusters below min_violations to avoid noise
    being treated as enforcement priorities.
    """
    clustered = clustered_df[clustered_df["cluster_id"] != -1].copy()

    def mode_or_na(s):
        return s.mode().iloc[0] if not s.mode().empty else "NA"

    summary = clustered.groupby("cluster_id").agg(
        n_violations=("id", "count"),
        n_unique_vehicles=("vehicle_number", "nunique"),
        centroid_lat=("latitude", "mean"),
        centroid_lon=("longitude", "mean"),
        dominant_violation=("violation", mode_or_na),
        dominant_vehicle_type=("vehicle_type", mode_or_na),
        dominant_time_bucket=("time_bucket", mode_or_na),
        peak_hour=("hour", mode_or_na),
        police_station=("police_station", mode_or_na),
        sample_location=("location", "first"),
        junction_name=("junction_name", mode_or_na),
        pct_weekend=("is_weekend", "mean"),
        date_range_days=("date", lambda d: (
            pd.to_datetime(d.max()) - pd.to_datetime(d.min())
        ).days + 1),
    ).reset_index()

    summary["violations_per_day"] = (
        summary["n_violations"] / summary["date_range_days"]
    ).round(2)
    summary["pct_weekend"] = (summary["pct_weekend"] * 100).round(1)

    # Drop micro-clusters — not actionable enforcement targets
    n_before = len(summary)
    summary = summary[summary["n_violations"] >= min_violations].copy()
    n_dropped = n_before - len(summary)

    summary = summary.sort_values("n_violations", ascending=False).reset_index(drop=True)

    if n_dropped > 0:
        print(f"[cluster] Dropped {n_dropped} micro-clusters (< {min_violations} violations)")

    return summary


if __name__ == "__main__":
    from clean_data import load_and_clean

    exploded, events, stats = load_and_clean("dataset.csv")
    clustered, cluster_stats = cluster_hotspots(exploded)
    print("Clustering stats:", cluster_stats)

    summary = summarize_clusters(clustered)
    print(f"\nActionable hotspots ({len(summary)} total):")
    print(summary.head(10)[[
        "cluster_id", "n_violations", "n_unique_vehicles", "violations_per_day",
        "dominant_violation", "dominant_time_bucket", "peak_hour",
        "police_station", "sample_location"
    ]].to_string())
