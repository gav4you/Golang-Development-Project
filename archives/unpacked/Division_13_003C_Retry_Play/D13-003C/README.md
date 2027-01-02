# D13-003C | When Retry Play serves the same wrong cue
20 December 2026, 01:12 Israel · Division 13 · GO-38–39, GO-43–48 and GO-53

## Decision
Require a check on the bytes actually consumed before Play mutates the registry. Keep the canceled-action guard. A hash in the filename alone failed. The next browser comparison should pit a small per-course integrity map against checked binary cue data. Neither path qualifies yet. Never load another release's action to recover a retired file.

This tests the exact D13-002H direct page, including its archived GoESM v0.0.1-beta.9 runtime and startup registration. Each Play returns all 100 cue IDs under that Go contract. Fetching fewer IDs would change the output. The packed approach therefore moves the 100 IDs into 3,200 bytes and recreates the exact text before calling the owner's CountPlay and Dispatch. No JS is evaluated from data. No app installation, Node, npm or WebAssembly is required by the proposed static build or page. All content here is public synthetic data. Keep private data and writes on a separately authorized service.

## Try the local reference
From here run `python3 -m http.server 8765 --bind 127.0.0.1 --directory sites/packed/public`. Visit http://127.0.0.1:8765/course/1/ and press Play twice. The trace should begin with Course 1 base|shared|setM|setP|setZ. Each successful Play adds one play|Z pair followed by the cues. Only serve a single public directory. Sibling report.json describes each download. This simple preview omits compression and fault injection. The other two sites are controls. Keep them off public hosts.

## Normal build candidate and native gate
Use Go 1.26.12 on PATH and run `sh build.sh ../new-003c` from this folder with a fresh output path. It runs the native program and records inittrace, compares the full transcript, checks archived compiler and native hashes, builds both module and packed variants, compares each public tree with the included fixture and rejects a modified compiler file. Inspect packed/report.json. Only this pinned compiler output can use the extraction. Keep other cases eager pending the 002H callback gate. The seed is already compiled, so this does not regenerate GoESM output from source. Run 002H native.sh and compilers.sh separately for its case matrix.

This host lacked a Go SDK. Shell syntax checked only. The sites tested here were generated independently in Python. The input source, native traces and compiler bytes are under seed. Original archived Go 1.26.12, 1.21.13 and 1.27.3 stdout files match. The original module arm is byte-identical to the 002H direct export, checked by original.json. The optional map control is generated in Python for the test only.

## Reproduce offline
Linux x86_64 6.18.64, Python 3.12.16 with zlib 1.4, Node v24.24.0 with Undici 7.30.4, V8 13.6.233.17-node.66, zlib 1.4-02826db, Brotli 1.2.1. Use `sh replay.sh` with GNU coreutils and diff. No dependencies to install. The replay compares hashes and regenerated sites, then runs the two suites in parallel and compares all non-timing fields to the two recorded repetitions. For recorded results only, run `python3 -B verify.py`. A successful verification requires reproducing the known failures. Use trusted fixtures only.

test.mjs uses Node's own ESM cache with hooks.mjs for local HTTP transport. server.mjs serves gzip responses from a worker thread at unique loopback origins with no-store. No extra hash check in the original JS path. The map arm adds one HTML import-map integrity entry for this course. rule.mjs simulates enforcement with a Node loader hook over the decoded module before evaluation. A browser may ignore the field. The packed arm uses actual Fetch integrity and redirect rejection, plus an exact length check, with page-local reuse after success. It trusts the HTML and entry. It does not bound decoding memory or authenticate a release. No HTTP cache, browser module map, service worker or UI rendering was simulated as evidence of support.

## Results
Two repetitions at / and /repo/ of six scenarios per arm gave 72 visits and 264 logged GETs. Each opening requested HTML and one entry. No extra, unrelated, idle (at least 30 s) or successful repeat request reached these servers. Each clean first tap used one request. This does not observe outside traffic. One counterexample can change the decision even when a synthetic count is small.

| Strategy | Opening gzip | Play gzip | Total gzip | Opening Brotli | Play Brotli | Total Brotli |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Unchecked module from 002H | 18,407 | 3,922 | 22,329 | 16,331 | 3,577 | 19,908 |
| Same module, modeled integrity map | 18,545 | 3,922 | 22,467 | 16,456 | 3,577 | 20,033 |
| Packed data, Fetch integrity | 18,712 | 3,223 | 21,935 | 16,593 | 3,204 | 19,797 |

Node gzip level 9 response bodies. Brotli defaults are offline estimates. Server writes exclude headers and transport. Python report estimates differ by encoder. Decoded opening bytes were 75,196 / 75,382 / 75,724 respectively. All fit provisional 50,000 JS and 150,000 total compressed opening budgets. A simple cold-body model favors packed data over the checked map above 167/699 or 23.9% of visits pressing Play with gzip, and 137/373 or 36.7% with Brotli. Assumes no retries, no warm reuse and one clean transfer. No visitor distribution inferred. Raw binary is 3,200 bytes, so compression increased this body slightly.

- The changed response alters the first ID, with the expected URL unchanged. Unchecked JS still parsed, committed and displayed Ready twice on all four visits. No second GET. Both checked arms rejected the response before mutation and matched both archived Go lines after retry in all eight visits.
- A first 503 and a response shortened by ten decoded bytes both recovered on a new GET in all 24 visits. The short JS lost closing syntax. Browser retry after a parse error remains untested. Persistent 404 left every one of 12 visits unable to play after two requests. Preserve supported assets or provide explicit recovery. Never auto-replay the action.
- All 12 modeled departures preserved the first accepted call. Module cancellation was issued immediately after invoking the handler. Packed cancellation waited for a 256-byte prefix. These are different schedules. Do not compare cancellation savings. No hidden page activation, real gestures or decoder.
- Raw files run1/run2 cover module and packed. map1/map2 cover the modeled map. Each records phase, reason, path, status, decoded and gzip sizes, bytes offered, hashes, full-output digest, control outcome, tap milliseconds and versions. Timings end after output and control reset. Visits overlap during idle. Taps run serially in each measurement process. This gives neither mobile latency nor a speed ranking.

Clean first taps across four visits each took 6.25–26.17 ms for module, 8.15–67.68 ms for the modeled map and 7.12–19.53 ms for packed. These overlapping, small samples cannot establish superiority. The module hook and data Fetch take different host paths.

## Failed pilots and limits
Chromium's launcher lacked its binary. WebKitGTK could not open a local test display. The original same-thread Node server stalled during imports. Moving the server to a worker thread restored progress. Removing WebAssembly before Node's first Fetch broke Undici's own HTTP parser. The harness initializes that test-only parser on HTML and hides WebAssembly before importing any fixture JS. The ordinary app does not require it. In the first delayed departure attempt the module completed before the notification reached the harness, giving two updates instead of one. The final schedule above does not settle that race. Running multiple Node-hosted runtimes added process listeners, so the harness hides process during entry evaluation. raw/pilot.json preserves a concurrent short-idle trial with a packed first tap near 879 ms. It is excluded from the two serial-tap repetitions. Non-timing checks cannot guarantee latency.

## Next gate
Enable a real browser with and without native import-map integrity support. Compare with the unchanged 003B worker absent, first visit and controlled return. Test a stale tab crossing releases, cache eviction and rollback. Include delayed departure, partial responses, a damaged first ID, a missing old action and a changed unrelated course at all three catalog sizes. Reject an incorrect Ready, owner change, missed or repeated event, unused fetch, loss of a supported action, growth of the fixed course or a mobile latency regression. No release qualification.

## Sources
- [002H inputs]([private Drive link removed]) · SHA-256 7721301edeb87cbf77836b573eafb75e445e70df40cc323b29ba43c23e950c34. Retains 003A's pre-commit guard. 003B supplies the worker follow-up. The original v0.1 kit separates opening, idle and Play. [Platform EXP-020 and EXP-037]([private Drive link removed]) distinguish stable identity from verifying the bytes and selecting a dependency.
- [HTML module fetching](https://html.spec.whatwg.org/multipage/webappapis.html#fetch-a-single-module-script) removes failed HTTP status entries from the module map. This does not establish behavior after a script parses or executes. [HTML import maps](https://html.spec.whatwg.org/multipage/webappapis.html#import-maps) define per-URL integrity metadata.
- [Fetch](https://fetch.spec.whatwg.org/#main-fetch) specifies the integrity check. [Node loader hooks](https://nodejs.org/api/module.html#customization-hooks) supply the test transport. [Vite load recovery](https://vite.dev/guide/build.html#load-error-handling) is a precedent for managing retired assets. No claim of originality or upstream defect.
