# Division 13 • Experiment 001B • The cost of a course directory

18 December 2026, 07:03 Israel | Local HTTP test | Initial design decision

**Keep the full file directory in the build tool.** For each public course, generate an entry that names only that course's content-hashed module. Count the size of any inlined lookup data in the download report. Course discovery can have its own separately tested, paginated route.

## Why request counts missed a failure

We held course 1 and its 100 synthetic lessons constant. Both JavaScript loaders fetched the same three resources on opening, then the same 54-byte player stub on demand. One included an array of all course paths and picked the first. The second knew only the active path. Each path included a 64-character SHA-256 digest of the corresponding module. The control is a deliberately constructed design. A real bundler might remove unused paths.

| Courses | All paths in entry | Selected path only |
| ---: | ---: | ---: |
| 1 | 3,196 | 3,182 |
| 100 | 6,771 | 3,182 |
| 10,000 | 369,859 | 3,182 |
| 10,000 after editing course 10,000 | 369,860 | 3,182 |

Figures are gzip response body bytes through opening, excluding headers. At 10,000 courses the all-paths entry and lesson data used 369,756 compressed JS bytes, above the provisional 50,000 limit. Total opening bytes exceeded the 150,000 non-media limit too. The selected-path strategy used 3,079 JS bytes. Its complete request paths and content hashes stayed identical through growth and an unrelated edit. This enables reuse if cache policy permits it. No cache hit was measured.

## Replay

Use Node 24.24.0 on Linux x64 with zlib 1.4-02826db. No dependencies to install. From the extracted directory run

    node --experimental-vm-modules growth.mjs
    cmp results.json observed.json

The VM warning is expected. The harness writes results.json. Two runs matched byte for byte. Different zlib builds may change sizes. The preserved observed.json includes request paths, phases, raw and compressed lengths, hashes and source fingerprints. The initial console output describes the imported 100-course fixture. The eight-row table gives the new results.

Based on Division_13_Delivery_Lab_v0.1.zip, SHA-256 0699243d7d785154459bd1c15505d41e7277ac8cc48c60590c5427a4193c87f4. The generator checks its first 100 modules against the original. It constructs and hashes 10,000 modules individually but serves only course 1. The harness checks every selected row and the ID returned on play. Any extra HTTP request, changed scoped trace, incorrect result or scoped budget violation fails the replay.

## Limits and next test

This isolates metadata cost. A Node VM uses simulated document text, a stub player and a scripted idle phase of zero duration. The harness does not exercise 30 seconds of browser idling, a service worker, an optimizing compiler, real playback or phone performance. Unselected modules are not hosted. It does not test navigation between courses.

Repeat on compiler output with a real browser, selecting first, middle and last routes. Fail on changed Go initialization, unrequested course data, delayed first use beyond the agreed budget, or growth of the fixed route's dependencies. Include the HTML, import maps, workers and speculative requests during the first 30 seconds.

Related approaches include [Vite's build manifest and selection of entry dependencies](https://vite.dev/guide/backend-integration.html) and [dynamic module loading](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import). Neither source supplies these measurements.
