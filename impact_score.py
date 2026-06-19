"""
Stage 3 — Congestion impact scoring.

We don't have ground-truth speed/flow data, so impact is a *modeled proxy*,
not a measurement. The score combines four independent signals:

1. violation_pressure   — violations/day (normalized). Measures chronic load,
                           not raw count, to avoid rewarding longer observation windows.
                           Uses log-scale normalization because this dataset has
                           extreme skew (top cluster: 226/day, median: ~1.7/day).

2. road_criticality     — proxy for carriageway capacity loss. Inferred from
                           location text AND junction_name (BTP junction database),
                           which covers ~50k rows missed by location text alone.

3. recurrence           — distinct calendar days active. Chronic problems
                           (active 120 days) outrank one-off incidents.

4. peak_alignment       — fraction of violations during morning/evening rush.
                           Night violations matter less for congestion impact.
                           NOTE: this dataset is ~84% night — most hotspots score
                           low here by design. That's correct: night parking near
                           a closed market is less congestion-impactful than the
                           same spot at 8am.

Normalization: violation_pressure uses log1p + minmax to handle the heavy
right skew. Other components use linear minmax. All normalized to [0,1].
"""

import re
import numpy as np
import pandas as pd

ROAD_KEYWORDS = {
    "arterial": {
        "weight": 1.0,
        "patterns": [
            r"\bouter ring road\b", r"\bmain road\b", r"\bhighway\b",
            r"\bring road\b", r"\bnh[-\s]?\d*\b", r"\bexpressway\b",
            r"\bbypass\b", r"\bflyover\b", r"\bunderpass\b",
            r"\b80\s*feet\b", r"\b100\s*feet\b",  # Bengaluru BDA roads
        ],
    },
    "junction": {
        "weight": 0.85,
        "patterns": [r"\bjunction\b", r"\bcircle\b", r"\bsignal\b",
                     r"\bcross\b", r"\bsquare\b"],
    },
    "collector": {
        "weight": 0.55,
        "patterns": [r"\broad\b", r"\bavenue\b", r"\bnagar\b"],
    },
    "local": {
        "weight": 0.3,
        "patterns": [r"\bcross road\b", r"\blane\b", r"\bstreet\b", r"\blayout\b"],
    },
}
DEFAULT_ROAD_WEIGHT = 0.4


def _road_criticality_score(location_text, junction_text):
    """
    Highest matching tier wins across BOTH location and junction_name.
    Junction name is checked first because the BTP database is more structured.
    """
    best = None

    for text in [junction_text, location_text]:
        if not isinstance(text, str):
            continue
        t = text.lower()
        # Skip the "No Junction" placeholder
        if t.strip() == "no junction":
            continue
        for tier, cfg in ROAD_KEYWORDS.items():
            for pat in cfg["patterns"]:
                if re.search(pat, t):
                    if best is None or cfg["weight"] > best:
                        best = cfg["weight"]

    return best if best is not None else DEFAULT_ROAD_WEIGHT


def _minmax(s):
    lo, hi = s.min(), s.max()
    if hi - lo < 1e-9:
        return pd.Series(0.5, index=s.index)
    return (s - lo) / (hi - lo)


def _log_minmax(s):
    """Log-scale normalization — handles heavy right skew."""
    log_s = np.log1p(s)
    return _minmax(log_s)


def score_hotspots(clustered_df, cluster_summary_df, weights=None):
    """
    Returns cluster_summary_df with impact sub-scores and composite impact_score (0–100).

    Parameters
    ----------
    weights : optional dict to override component weights. Must sum to 1.0.
    """
    default_weights = {
        "violation_pressure": 0.35,
        "road_criticality":   0.30,
        "recurrence":         0.20,
        "peak_alignment":     0.15,
    }
    w = {**default_weights, **(weights or {})}

    points = clustered_df[clustered_df["cluster_id"] != -1]
    summary = cluster_summary_df.copy()

    # --- 1. Violation pressure (log-normalized to handle skew) ---
    summary["violation_pressure_raw"] = summary["violations_per_day"]
    summary["violation_pressure_n"] = _log_minmax(summary["violation_pressure_raw"])

    # --- 2. Road criticality (location + junction_name) ---
    summary["road_criticality_raw"] = summary.apply(
        lambda row: _road_criticality_score(
            row.get("sample_location"),
            row.get("junction_name"),
        ),
        axis=1,
    )
    summary["road_criticality_n"] = _minmax(summary["road_criticality_raw"])

    # --- 3. Recurrence ---
    recurrence = points.groupby("cluster_id")["date"].nunique().rename("n_distinct_days")
    summary = summary.merge(recurrence, on="cluster_id", how="left")
    summary["recurrence_raw"] = summary["n_distinct_days"].fillna(1)
    summary["recurrence_n"] = _minmax(summary["recurrence_raw"])

    # --- 4. Peak alignment ---
    peak_frac = (
        points
        .assign(is_peak=points["time_bucket"].isin(["morning_peak", "evening_peak"]))
        .groupby("cluster_id")["is_peak"].mean()
        .rename("peak_alignment_raw")
    )
    summary = summary.merge(peak_frac, on="cluster_id", how="left")
    summary["peak_alignment_raw"] = summary["peak_alignment_raw"].fillna(0)
    summary["peak_alignment_n"] = summary["peak_alignment_raw"]  # already [0,1]

    # --- Composite score ---
    summary["impact_score"] = (100 * (
        w["violation_pressure"] * summary["violation_pressure_n"]
        + w["road_criticality"]  * summary["road_criticality_n"]
        + w["recurrence"]        * summary["recurrence_n"]
        + w["peak_alignment"]    * summary["peak_alignment_n"]
    )).round(1)

    # Tier thresholds re-calibrated for log-normalized distribution
    summary["priority_tier"] = pd.cut(
        summary["impact_score"],
        bins=[-0.1, 30, 55, 100],
        labels=["Low", "Medium", "High"],
    )

    summary = summary.sort_values("impact_score", ascending=False).reset_index(drop=True)
    summary["rank"] = summary.index + 1

    return summary


if __name__ == "__main__":
    from clean_data import load_and_clean
    from cluster_hotspots import cluster_hotspots, summarize_clusters

    exploded, events, stats = load_and_clean("dataset.csv")
    clustered, cluster_stats = cluster_hotspots(exploded)
    summary = summarize_clusters(clustered)
    scored = score_hotspots(clustered, summary)

    print(f"\nTop hotspots by impact score ({len(scored)} total):")
    print(scored.head(15)[[
        "rank", "impact_score", "priority_tier", "n_violations",
        "violations_per_day", "n_distinct_days", "road_criticality_raw",
        "dominant_time_bucket", "peak_hour", "police_station", "sample_location",
    ]].to_string())

    print(f"\nPriority tier distribution:")
    print(scored["priority_tier"].value_counts().to_string())

    print(f"\nImpact score distribution:")
    print(scored["impact_score"].describe())
