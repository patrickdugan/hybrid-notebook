"""Audit the spectator pulse placement in the provider's returned timing traces."""

import argparse
import csv
from io import StringIO
import json
from pathlib import Path

from check_fez import write_json


def audit(schedules):
    rows = {}
    for name, trace in schedules.items():
        if trace is None:
            rows[name] = {"schedule_available": False, "ordering_verified": False}
            continue
        pulses = [
            (branch, instruction, channel, int(start), int(duration), kind)
            for branch, instruction, channel, start, duration, kind
            in csv.reader(StringIO(trace["timing"]))
        ]
        spectator = sorted((start, start + duration) for _, op, _, start, duration, kind in pulses
                           if op == "sx_143" and kind == "play")
        first_prefix = min(start for _, op, channel, start, _, kind in pulses
                           if op in {"measure_123", "measure_136"} and channel.startswith("Qubit ")
                           and kind == "play")
        reset_end = max(start + duration for _, op, _, start, duration, _ in pulses
                        if op in {"reset_123", "reset_136"})
        target_end = max(start + duration for _, op, _, start, duration, _ in pulses
                         if op in {"sx_136", "rz_136"})
        spectator_readout = min(start for _, op, channel, start, _, kind in pulses
                                if op == "measure_143" and channel == "Qubit 143" and kind == "play")
        branches = sorted(start for branch, op, channel, start, _, _ in pulses
                          if branch == "then" and op == "rz_136" and channel == "Qubit 136")
        early = "_early_" in name
        position_ok = len(spectator) == 2 and (
            spectator[0][1] <= first_prefix if early else spectator[0][0] >= max(reset_end, target_end)
        )
        branch_count_ok = len(branches) == (2 if name.startswith("dynamic_") else 0)
        rows[name] = {
            "schedule_available": True,
            "spectator_sx_windows_ticks": spectator,
            "first_prefix_readout_start_ticks": first_prefix,
            "prefix_reset_end_ticks": reset_end,
            "target_gate_end_ticks": target_end,
            "spectator_readout_start_ticks": spectator_readout,
            "conditional_rz_start_ticks": branches,
            "ordering_verified": position_ok and branch_count_ok and spectator[-1][1] <= spectator_readout,
        }
    return {
        "time_unit": "provider scheduler ticks",
        "pubs": rows,
        "ordering_verified_pubs": sum(row["ordering_verified"] for row in rows.values()),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("schedule", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    result = audit(json.loads(args.schedule.read_bytes()))
    write_json(args.output, result)
    print(f"Spectator exposure ordering verified for {result['ordering_verified_pubs']} PUBs.")
