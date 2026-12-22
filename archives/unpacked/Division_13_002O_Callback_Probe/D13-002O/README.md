# Division 13 · D13-002O · Which course did the callback change?

21 December 2026 · Israel · GO-32–39

Keep a reviewed startup entry per sequence. Check both the result and where it was committed. Copying a Play handler between two live pages can load the other page's cues. The prototype checks the receiving control and current handler synchronously before Play or Cancel. A misplaced click is ignored. The UI still needs the correct binding restored. This check is for accidental routing errors. It provides no authorization.

## Run locally

From the extracted D13-002O directory on Linux x86-64 use a new output directory for each command.

- Preview the Python-built reference with `python3 -m http.server 8765 --bind 127.0.0.1 --directory preview/exact/public`. Open http://127.0.0.1:8765/course/1/ and /course/2/. Press Play twice. The pages register MZ and MPZ respectively. Each lists 100 lessons and defers its synthetic cue IDs. Inspect preview/exact/downloads.jsonl for why each file exists. Serve only public. Static public data only. Writes and private content require a separately authorized service. This preview server does not compress.
- Replay with `sh replay.sh ../results`. Python 3.12.16, Node 24.24.0 with V8 13.6.233.17-node.66, Undici 7.30.4 and zlib 1.4-02826db, GNU utilities, local loopback and worker threads. Allow at least 30 seconds. VM module warnings are expected. No package installation. For the old network baseline alone, run `sh n/replay.sh ../../baseline-run`. The new replay verifies the stored baseline and recomputes the guarded network results, exports, ownership checks and growth. Timing can vary.
- Native build candidate with local Go 1.26.12 linux/amd64, POSIX shell and GNU utilities. Run `sh build.sh ../candidate exact n/routes.txt`. The plan has one reviewed program per line, order or override, 1–10,000 lines. Use shared only as an experiment. Inspect ../candidate/run/site/downloads.jsonl and site/public under that run. No Node, npm, Wasm or app install in this build or runtime. No Go SDK here, so this path is uncompiled. Do not deploy. A pinned exporter adapts two archived JS programs. New arbitrary Go programs need a compiler and a separate review.
- prepare.sh combines the unchanged 002N input tree in n/ with overlay/ in a new workspace. The build compares fresh native transcripts and an instrumented Go copy's paired callback results and live Trace() values against raw/js-observed. It also checks both sample exports and rejects the invalid plan before moving the candidate to site. The Go copy observes a single registry per process. It cannot establish cross-page isolation.

## Evidence

Hypothesis rejected. Matching every saved callback's complete return value would imply that the intended course changed. Two identical sessions suffice to disprove it.

1. probe.mjs and observer.mjs reuse EXP-047's statement selection in windows.mjs. Pause before each registration state change and each Play count. Skip the original fallback. Save the outgoing handler before replacement and the final one at first Play. Use a local Inspector worker with an explicit object group. Retain the independent Trace function, remove breakpoints, invoke saved callbacks only after both Plays, then release the group. No source hooks in the inspected JS. These probes are for pinned local fixtures. Breakpoint locations and state snapshots must agree. Timing comes from separate runs.
2. For each program a run without breakpoints and three instrumented instances printed identical transcripts. A invokes its own callbacks with B untouched. For the crossed control, B is intended but C's callbacks are used. B and C start with identical states. Four implementations times two sequences (MZ and MPZ) give 20 retained calls per arm. All 20 local calls updated the right registry. All 20 crossed calls returned the same full strings and updated only the peer. The swap was injected deliberately. No compiler fault inferred. See raw/traces and compare.py.
3. Inputs are archived GoESM v0.0.1-beta.9, GopherJS v1.21.1 and the two guarded page variants. Both original ordered programs still match archived native Go 1.21.13, 1.26.12 and 1.27.3 output through two Plays. GopherJS ran as a VM module with a window alias here. 002N also tested CommonJS. Both compilers still produce ZM for unordered where native has MZ. Block it. The shared var mutation still prints the ordered text but returns three wrong tags among five. Only course 1 has native text. MPZ was supplied on course 1 for the callback comparison. The suffix after Play in the retained test is a JS prediction pending the native build.
4. controls.mjs ran 64 cases with Node EventTarget, simulated onclick and a deferred in-memory response. Two page strategies × two source courses × two peer courses. Per version, eight Play transfers and eight Cancel transfers between simultaneously mounted controls. The old loader started eight peer requests (four for another course) and canceled eight other pending Plays. The guarded loader allowed zero of either. All 16 local controls per version behaved correctly. After restoring the original handler all misplaced Play cases recovered. These requests are simulated and excluded from the HTTP totals. This is a direct button binding. Calling onclick without an event now does nothing. Same-control reuse, delayed reassignment during fetch, delegated events and browser history restoration need separate tests.

## Transfer and acceptance

Each loopback suite recorded 208 GETs across 84 visits at / and /repo/ including six intentionally wrong winner visits. Twelve concurrent journeys waited 30 seconds after the first open. Sixteen short journeys ran serially. No idle, repeat Play or unrelated GETs observed at the test origins. Each cold visit fetched HTML and one JS, then one 3,231-byte gzip cue body on first Play. The harness retains script bytes in a map despite no-store. Browser cache, workers, speculation and traffic beyond these origins are unmeasured.

| Gzip bodies | 002N baseline | Guarded |
|---|---:|---:|
| Course 1 cold, exact | 18,412 | 18,472 |
| Course 2 cold, exact | 18,444 | 18,495 |
| Course 1 cold, shared | 18,503 | 18,562 |
| Course 2 cold, shared | 18,506 | 18,566 |
| 1 → 2 → 1 with Plays, exact | 47,211 | 47,324 |
| 1 → 2 → 1 with Plays, shared | 29,535 | 29,597 |

Course 1 exact opened with 664 compressed HTML bytes and 17,808 JS. The Python model kept course 1 hashes fixed at 1, 100 and 10,000 courses. It materialized HTML in memory and counted cue sizes. See raw/growth.jsonl. The first serial medians from tap to updated synthetic text and enabled controls were 7.265 ms exact and 7.558 ms shared at baseline, 5.714 and 6.034 ms guarded. No speed inference. Raw responses include HTTP response headers separately from gzip, excluding request and transport overhead.

Reject any callback mismatch or wrong owner, stray request, change in the selected assets as unrelated courses grow, over 50,000 gzip bytes opening JS or 150,000 opening non-media, or a repeatable first-use regression. Next run the native build and repeat in a browser with two live frames, slow responses, reassignment before completion, worker takeover and eviction on both paths. Real mobile, media, authorized service, static host and release qualification remain open.

## Sources checked 21 December

[002N inputs]([private Drive link removed]) · [EXP-047]([private Drive link removed]) · [Go closures](https://go.dev/ref/spec#Function_literals) · [Go comparison prior art](https://go.dev/src/testing/quick/quick.go) · [Inspector protocol](https://raw.githubusercontent.com/ChromeDevTools/devtools-protocol/master/pdl/js_protocol.pdl) · [Node Inspector](https://nodejs.org/api/inspector.html) · [DOM currentTarget](https://dom.spec.whatwg.org/#dom-event-currenttarget) · [HTML event handlers](https://html.spec.whatwg.org/multipage/webappapis.html#event-handler-idl-attributes) · [jQuery currentTarget prior art](https://api.jquery.com/event.currentTarget/). No originality claim.
