# Division 13 delivery lab, version 0.1

Read CHARTER.md for the research mandate, measurements, acceptance criteria and work queue.

## Replay

Run the following command in this directory with Node 24.24.0. No package install or outside network connection is needed. The experimental VM modules warning is expected. Node is a test instrument only.

    node --experimental-vm-modules experiment.mjs

The script starts a temporary loopback server and rewrites results.json. Compare it with the preserved baseline.json. The source hashes, traces and reference runtime are recorded in both. gzip sizes can depend on runtime and compression library versions.

Each case gets a fresh module graph and response cache. The HTML fixture points at the entry module, which imports either the complete catalog or the active course. The harness fetches the remaining courses during the cache-all control. It invokes a delayed player stub to check the selected ID. The simulated document stores the selected rows as text. No actual media, DOM rendering, mobile browser, service worker or Go compiler is used.

## What to check

- open, idle, beforePlay and play are compressed HTTP body bytes. beforePlay combines open and idle.
- unwanted counts requests for a full catalog, unselected courses or an early player. A full catalog is one offending request.
- Course indices 0, 49 and 99 correspond to courses 1, 50 and 100.
- A failed assertion stops the run. Keep the failing output alongside the input and environment before making a change.
- The small first-course measurement from catalog.mjs excludes HTML and the loader. The HTTP replay adds both.
