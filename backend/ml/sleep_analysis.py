"""
Sleep Pattern Analysis Module.
Statistical, rule-based sleep evaluation (NOT a clinical polysomnography ML diagnosis).
"""
from typing import List, Dict, Any
import numpy as np

def analyze_sleep_patterns(records: List[Dict[str, Any]]) -> Dict[str, Any]:
    if not records:
        return {
            "average_duration_hours": 0.0,
            "average_efficiency_percent": 0.0,
            "consistency_score": "No data",
            "fragmentation_note": "No sleep records recorded.",
            "is_statistical_estimate": True,
            "disclaimer": "Statistical rule-based summary for prototype display only. Not a clinical polysomnography or sleep medicine evaluation."
        }

    durations = [r["sleep_duration_hours"] for r in records if "sleep_duration_hours" in r]
    efficiencies = [r["sleep_efficiency_percent"] for r in records if "sleep_efficiency_percent" in r]
    wake_counts = [r["wake_count"] for r in records if "wake_count" in r]

    avg_dur = round(float(np.mean(durations)), 1) if durations else 0.0
    avg_eff = round(float(np.mean(efficiencies)), 1) if efficiencies else 0.0
    avg_wakes = round(float(np.mean(wake_counts)), 1) if wake_counts else 0.0

    # Bedtime consistency calculation
    bedtime_minutes = []
    for r in records:
        bt = r.get("bedtime_local", "")
        if ":" in bt:
            parts = bt.split(":")
            try:
                hrs = int(parts[0])
                mins = int(parts[1])
                # Normalize midnight wrap-around: hours < 12 are past midnight (e.g., 00:30 -> 24.5)
                tot_min = (hrs + 24 if hrs < 12 else hrs) * 60 + mins
                bedtime_minutes.append(tot_min)
            except ValueError:
                pass

    if len(bedtime_minutes) > 1:
        bedtime_std = float(np.std(bedtime_minutes))
        if bedtime_std < 25:
            consistency = "High consistency (±20 min)"
        elif bedtime_std < 50:
            consistency = "Moderate consistency (±40 min)"
        else:
            consistency = "Variable bedtime schedule (>50 min variation)"
    else:
        consistency = "Consistent demo baseline"

    if avg_wakes > 3.0 or avg_eff < 75.0:
        frag_note = f"Elevated sleep fragmentation observed (average {avg_wakes} awakenings/night, {avg_eff}% efficiency estimate)."
    else:
        frag_note = f"Normal sleep continuity within demo parameters (average {avg_wakes} awakenings/night)."

    return {
        "average_duration_hours": avg_dur,
        "average_efficiency_percent": avg_eff,
        "consistency_score": consistency,
        "fragmentation_note": frag_note,
        "is_statistical_estimate": True,
        "disclaimer": "Statistical rule-based summary for prototype display only. Not a clinical polysomnography or sleep medicine evaluation."
    }
