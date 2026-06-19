"""
Stage 1 — Cleaning & preparation.

Handles the real quirks of this dataset:
- violation_type / offence_code stored as JSON-array strings -> exploded
- duplicate detections (same vehicle, near-identical location, few minutes apart)
- validation_status filtering (drop rejected, optionally drop pending)
- datetime parsing + derived time features (hour, day-of-week, is_weekend)
- basic lat/lon sanity bounds for Bengaluru
"""

import json
import pandas as pd
import numpy as np

# Rough Bengaluru bounding box — drop obvious bad geocodes
LAT_MIN, LAT_MAX = 12.75, 13.20
LON_MIN, LON_MAX = 77.35, 77.85

# Statuses that represent confirmed, actionable violations
APPROVED_STATUSES = {"approved"}
# Statuses that are unfinished but not rejected — kept when keep_pending=True
PENDING_STATUSES = {"pending", "created1", "processing"}


def _parse_json_list(val):
    """violation_type / offence_code arrive as stringified JSON lists."""
    if pd.isna(val):
        return []
    if isinstance(val, list):
        return val
    try:
        parsed = json.loads(val)
        return parsed if isinstance(parsed, list) else [parsed]
    except (json.JSONDecodeError, TypeError):
        return [val]


def load_and_clean(csv_path, keep_pending=False, dedup_window_minutes=5):
    """
    Returns (exploded, events, stats).

    exploded : one row per (violation_event × violation_type)
    events   : one row per unique detection (pre-explode)
    stats    : dict of row counts at each stage

    Parameters
    ----------
    keep_pending : if True, keeps unvalidated rows (pending/created1/processing)
                   alongside approved. 'rejected' and 'duplicate' are always dropped.
    dedup_window_minutes : collapse repeat detections of the same vehicle within
                   this many minutes at near-identical coordinates.
    """
    df = pd.read_csv(csv_path)
    n_raw = len(df)  # true raw count before any filtering

    # --- 0. Parse datetime ---
    df["created_datetime"] = pd.to_datetime(
        df["created_datetime"], errors="coerce", utc=True
    )
    n_bad_dt = df["created_datetime"].isnull().sum()
    df = df.dropna(subset=["created_datetime"])

    # --- 1. Filter by validation status ---
    valid_statuses = APPROVED_STATUSES | (PENDING_STATUSES if keep_pending else set())
    df = df[df["validation_status"].isin(valid_statuses)].copy()
    n_after_validation = len(df)

    # --- 2. Geo sanity filter ---
    df = df[
        df["latitude"].between(LAT_MIN, LAT_MAX) &
        df["longitude"].between(LON_MIN, LON_MAX)
    ].copy()
    n_after_geo = len(df)

    # --- 3. Dedup near-identical repeat detections ---
    # Use the best available vehicle number (updated_vehicle_number takes priority).
    # Round coords to ~11m precision to group "same spot".
    df["_best_vehicle"] = df["updated_vehicle_number"].fillna(df["vehicle_number"]).astype(str)
    df["lat_r"] = df["latitude"].round(4)
    df["lon_r"] = df["longitude"].round(4)
    df = df.sort_values("created_datetime")

    df["_dedup_key"] = (
        df["_best_vehicle"] + "_" +
        df["lat_r"].astype(str) + "_" +
        df["lon_r"].astype(str)
    )
    df["_time_since_last"] = df.groupby("_dedup_key")["created_datetime"].diff()
    is_repeat = (
        df["_time_since_last"].notna() &
        (df["_time_since_last"] <= pd.Timedelta(minutes=dedup_window_minutes))
    )
    df = df[~is_repeat].copy()
    n_after_dedup = len(df)

    # --- 4. Time features ---
    df["hour"] = df["created_datetime"].dt.hour
    df["day_of_week"] = df["created_datetime"].dt.dayofweek  # 0=Mon
    df["is_weekend"] = df["day_of_week"].isin([5, 6])
    df["date"] = df["created_datetime"].dt.date

    # Time buckets tuned to Bengaluru traffic patterns
    # Note: this dataset peaks at night (00–07h) due to overnight enforcement
    def time_bucket(h):
        if 7 <= h < 11:
            return "morning_peak"
        elif 11 <= h < 16:
            return "midday"
        elif 16 <= h < 21:
            return "evening_peak"
        else:
            return "night"

    df["time_bucket"] = df["hour"].apply(time_bucket)

    # --- 5. Parse violation arrays, then explode to one row per violation ---
    df["violation_list"] = df["violation_type"].apply(_parse_json_list)
    df["offence_code_list"] = df["offence_code"].apply(_parse_json_list)
    df["n_stacked_violations"] = df["violation_list"].apply(len)

    exploded = df.explode("violation_list").rename(columns={"violation_list": "violation"})
    exploded["violation"] = exploded["violation"].str.strip().fillna("UNSPECIFIED")

    stats = {
        "raw_rows": n_raw,
        "unparseable_datetime": n_bad_dt,
        "after_validation_filter": n_after_validation,
        "after_geo_filter": n_after_geo,
        "after_dedup": n_after_dedup,
        "exploded_violation_rows": len(exploded),
        "dropped_non_approved": n_raw - n_bad_dt - n_after_validation,
        "dropped_bad_geo": n_after_validation - n_after_geo,
        "dropped_duplicate_detections": n_after_geo - n_after_dedup,
    }

    keep_cols = [
        "id", "latitude", "longitude", "location", "vehicle_number", "vehicle_type",
        "violation", "n_stacked_violations", "created_datetime", "hour",
        "day_of_week", "is_weekend", "time_bucket", "date",
        "device_id", "police_station", "center_code", "junction_name",
        "validation_status",
    ]
    exploded = exploded[keep_cols].reset_index(drop=True)

    return exploded, df.reset_index(drop=True), stats


if __name__ == "__main__":
    exploded, events, stats = load_and_clean("dataset.csv")
    print("Cleaning stats:")
    for k, v in stats.items():
        print(f"  {k}: {v}")
    print("\nSample exploded rows:")
    print(exploded.head(8).to_string())
    print("\nViolation type distribution:")
    print(exploded["violation"].value_counts())
