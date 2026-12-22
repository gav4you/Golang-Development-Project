# D13-003B · The worker can carry the catalog
ForX Division 13 · 19 December 2026 · Israel · GO-38–39, 48, 53, 56

## Decision
Ship the reference fixture with plain static files by default. Reject a global course directory in the worker or its imports, even with precaching disabled. Keep a directory-free worker experimental. Charge every worker fetch and update to the visit. A hit for both application modules can coexist with a 735,042-byte unrelated worker update. The stable worker adds 790 gzip bytes cold over plain. This experiment provides no evidence that installing one beats ordinary HTTP caching.

## Working example
Serve the included preview locally from the kit directory, for example with
```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory preview
```
Open http://127.0.0.1:8765/course/1/ and press Play twice. The selected list is in HTML, with a small startup module, guarded dynamic import and two calls to one shared registry. Ready means the synthetic result changed. There is no decoder, account or installation. This example server does not reproduce compression or cache policy. Only public fixture data belongs here. Keep private reads and writes behind a separate authorized service. The worker must never mediate an API.

## Build and native gate (proposed, uncompiled)
Use an offline Go 1.26.12 SDK on PATH, from this directory, and fresh output paths.
```sh
sh build.sh ../plain-build 10000 plain
sh build.sh ../worker-build 10000 worker
```
The default with only the output argument is one course, plain. No external Node, npm, Wasm or app installation in the proposed normal build or runtime. reference.sh runs the D13-002F native matrix first, collecting actual output, init traces, symbols, guard outcomes and matrix.tsv. Inspect blocked cases and preserve discrepancies. Only the precedence-fixed export proceeds after exact comparison to public. cmd/catalog accepts these pinned inputs and expands synthetic titles and cues at build time. This is a narrow fixture compiler, with no claim of general safe splitting. Serve only site/public. Its sibling downloads.jsonl records reason, course (0 means all), path, SHA-256, decoded length and Go gzip estimate. Compression implementations can differ.

The native SDK and browser executable were unavailable here. Shell syntax checked. Go code and emitted Go reports still require execution. Also run the inherited sh compilers.sh ../parity with GO21 and GO27 set to Go 1.21.13 and 1.27.3 SDK directories, GopherJS v1.21.1 and GoESM v0.0.1-beta.9 on PATH, local dependencies and Node for this comparison only. Stop on changed startup, number of calls or result. Correct the model if the native record contradicts it.

## Reproduce the measurements
Linux x86_64, Python 3.12.16 and Node 24.24.0 with zlib 1.4-02826db. Use a fresh output path, about 601 MiB, no downloads. Leave assertions enabled.
```sh
sh replay.sh ../trial
```
This independently expands public using generate.py, runs worker-test.mjs, replays both suites, and compares all non-timing row fields including hashes to trace.json and full.json. trace.json uses conditional requests by default. full.json forces a full response. To check proposed Go builds after both paths run, use
```sh
python3 checksite.py ../plain-build/site ../trial/trees/plain10000
python3 checksite.py ../worker-build/site ../trial/trees/worker10000
```
Never deploy the test trees. Files named control-*.txt substitute for sw.js only in the negative control. The Go path omits them. preview is a copy of plain1. The complete fixture has 10,000 HTML pages and 20,000 different content-addressed modules at the largest size, plus the optional worker. A separate edited worker build changes only cue 0 in course 10,000 by appending edit to the hash input. Its action and referencing entry get new names. The other 19,998 module names and the stable worker remain present.

## Test and counterexample
Can a cache-on-request worker keep cost flat if it carries every allowed asset name? Compare plain, stable (scope-relative hash pattern) and global (same worker plus a Set of two immutable names per course). Neither worker preloads anything. Each suite covers both / and /repo/, 1, 100 and 10,000 courses, first, lower middle and last distinct routes. Forty-two concurrent cold visits each wait at least 30 seconds after opening, press Play twice and check every output. Eight extra visits per suite cover cache fill and post-edit return to course 1 at both mounts in both worker arms, without another idle interval. Each suite recorded 178 HTTP requests. Cold idle and repeat generated zero requests in the harness.

Course 1 compressed response bodies, gzip level 9. Opening includes registration checks. Every cold first Play added one request and 3,882 bytes. All counts exclude HTTP headers and transport.

| Strategy | Opening GETs | 1 | 100 | 10,000 | JS at 10,000 | After edit, conditional / full |
|---|---:|---:|---:|---:|---:|---:|
| Plain | 2 | 1,125 | 1,125 | 1,125 | 632 | untested |
| Stable | 3 | 1,915 | 1,915 | 1,915 | 1,421 | 494 / 1,201 |
| Global | 3 | 2,041 | 9,480 | 736,251 | 735,757 | 735,536 / 735,536 |

For course 1 the stable and global HTML and entry cost 494 and 714 gzip bytes. At 10,000 their worker bodies were 707 and 735,043 bytes cold, 1,279 and 1,541,285 decoded. After the unrelated edit, HTML cost 494, both modules hit the simulated cache and the global worker cost 735,042. Stable returned 304 or a 707-byte full body. Both returns used two GETs including the check.

Across all sampled courses, plain peaked at 1,137 opening bytes and 636 JS bytes. Stable peaked at 1,924 and 1,423. First Play peaked at 3,883. Global failed both provisional limits (150,000 total, 50,000 JS) for every sampled 10,000-course opening. verify.py requires the negative control to fail. It also checks constant fixed-route bytes and hashes for the candidates, expected request phases and identical post-edit worker hashes only for stable.

## Measurement boundary
Real loopback HTTP and gzip, VM modules, disabled Wasm in the page context, stub DOM, manual worker control, Map standing in for CacheStorage. Each visit gets a fresh page module map. Control begins on the second visit. Checks are deliberately forced once per worker visit after startup. A current page keeps its original controller. No ordinary HTTP cache reuse, speculative browser fetches, actual lifecycle scheduling, real eviction pressure, offline fallback, media or device rendering modeled. Even the 304 requests count. The browser may skip, delay or repeat checks. Cold idle begins after the modeled check. No worker installation or field qualification inferred.

The traces retain phase, initiator role assigned by the harness, URL path, status, decoded and compressed body bytes, digests, hits, output hashes, control, idle, tap and elapsed timings in ms. firstMs ends when the synthetic click handler completes and the output is checked. totalThroughReadyMs includes the deliberate idle wait. Cold synthetic first-tap medians (14 per mode) were 10.92, 42.48 and 39.13 ms conditional, 15.95, 22.71 and 23.37 ms full, in table order. Concurrency and shared event-loop contention prevent device or comparative latency conclusions.

Separate VM tests exercise malformed content, damaged cache recovery, scope, query, method and destination exclusions, private/no-store responses and serial eviction at 12 entries. Digest matching only checks consistency with the filename, never publisher identity or authorization. This worker is restricted to a trusted static origin. No guarantee of byte bounds, race safety or protection for an uncontrolled first visit.

## Provenance and prior work
- [Initial Division kit]([private Drive link removed]), ZIP SHA-256 0699243d7d785154459bd1c15505d41e7277ac8cc48c60590c5427a4193c87f4. initial.mjs preserves title and index conventions. Each route embeds 100 lesson titles. Cue i is the full SHA-256 of decimal 100 × (course − 1) + i for i from 0 through 99. No posters, durations or complete real catalog.
- [Division log]([private Drive link removed]) 001B tested the entry directory. 003A supplied cancellation. 002F supplied the startup gate, fixtures and archived reference outputs, ZIP SHA-256 5a37ec9324c0b655953dd68e64289c74b638db57053aa09e6d4e8a8fe461e0b2. [Platform EXP-032]([private Drive link removed]) cautions against merging independent state by byte identity. This test keeps per-page state and reuses response bytes.
- [W3C Service Workers editor’s draft, 11 December 2026, Update](https://w3c.github.io/ServiceWorker/#update-algorithm) compares script bytes and can check imports. [Worker lifecycle](https://web.dev/articles/service-worker-lifecycle) describes initial control. [RFC 9110 §13.1.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.2) covers conditional requests. [Workbox precaching](https://developer.chrome.com/docs/workbox/modules/workbox-precaching) is prior art for revision lists. The Set control isolates directory cost and does not run Workbox or model its full behavior. No novelty claim.

## Next gate
Run the native and compiler checks, then capture page and worker network targets with ordinary caching on and off, including a no-worker warm baseline, installation, update, stale tab, interrupted action, rollback and storage pressure. Repeat at both mounts and on low-end Android and iPhone. Reject any unrelated request or catalog-dependent fixed-route byte growth, changed dispatch, mixed release, wrong readiness, exceeded budget or reproducible tap regression. Compare actual usable media and mobile p75 LCP, INP and CLS against the charter. Static hosting, authorization, data overfetch and device qualification remain open.

## Replay check
A fresh build of the synthetic trees and both HTTP suites matched all non-timing row data across 100 visits, including the failing control. Timing samples varied.
