"""Says whether a finding about speed came out again. The numbers themselves differ on every computer."""
import csv, sys

kit, *files = sys.argv[1:]
runs = [list(csv.DictReader(open(file))) for file in files]

if kit == "EXP-019":
    late = {mode: sum(int(row["missingSlots"]) for run in runs for row in run if row["mode"] == mode) for mode in ("shared", "split")}
    print(f"Requests that left 100 ms late or more: {late['shared']} of 120 when one thread also draws (recorded: 44),",
          f"and {late['split']} of 120 when another thread draws (recorded: 0).")

if kit == "EXP-029":
    times = [{(row["trial"], row["layout"]): float(row["medianDraw"]) for row in run} for run in runs]
    faster = [run[trial, "proc"] < run[trial, "list"] for run in times for trial in "123"]
    print(f"The grid without a list of triangles was the faster one in {sum(faster)} of {len(faster)} rounds (recorded: 6 of 6).")
