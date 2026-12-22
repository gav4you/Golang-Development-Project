# D13-002E | A deferred action can start the course a second time
18 December 2026, 19:09 Israel · ForX Division 13 · GO-32–39, 53, 56

## Decision
Check how many times the page installs its Play handler, even if opening and both Play results look right. Keep both sides of an import cycle under one immutable directory as a conservative reference. For a pure player, try removing its import back to the course entirely. Pass just the two Go functions needed at the moment of Play. The ready-to-preview files are in site/order/leaf. They display 100 synthetic cue identifiers, not playable video. Serve only that directory as a static root with a local HTTP server and visit /course/1/. No private data or service is involved.

## Go reference path, pending compilation
Work from this directory on Linux amd64 with Go 1.26.12. Run sh reference.sh /tmp/d13-clean with a fresh destination. No network, npm, Node, Wasm, service worker or app installation required. For the individual course use go build -trimpath -o /tmp/d13-builder build.go here and run /tmp/d13-builder leaf /tmp/d13-out from inputs/order/src. Use a fresh path. Review report.json outside the public files. It explains each resource, startup order, blockers, hashes and gzip sizes. Only serve HTML and JS. If using .gz set Content-Encoding correctly. Keep old immutable JS during rollout. Authenticate dynamic operations separately.

The new leaf mode in build.go inspects typed uses across the cut, sorts function names, wraps pure deferred declarations in run and computes action then entry digests. Globals or init in deferred code keep it eager. A live variable from an eager package also forces a bundle because copying that value can change behavior. reference.sh adds this negative input, checks the report and compares raw JS and HTML with the saved test mirror for all three original cases. The Go tool here was a board game. Only shell syntax was checked for this path. This restricted emitter does not implement general Go, protect against a compromised origin or replace the two full compilers.

## Offline replay
Use Node v24.24.0 (zlib 1.4-02826db), Python 3.12.16 and standard Linux tools. No external packages. Run sh replay.sh for a fresh HTTP comparison including 30 s idle per visit (about a minute total). Use sh replay.sh 50 for short smoke testing only. Linux filenames in the query control contain a literal question mark to label server fixtures. Do not deploy them. Node is optional test instrumentation. The source of record is Division_13_002CD_Initialization_Order.zip, SHA-256 3116dc7d413135efdb129a90e410db6f35dabea031bb5dd252f22ed6c47b85c2. changes.diff compares its build.go with this proposal. inputs contains the three source trees, their auto outputs and the native or model transcripts. SHA256SUMS pins the kit.

A = order, registration M then Z. B = barrier, empty zz dependency and predicted Z then M. Override also registers P and must stay eager. A and override use archived native output. B uses model.expected only. This run made no new native comparison. emit.py derives the exact test variants from these archived modules. It is a pinned transformation, not proof of the Go build. In particular both original action files share SHA-256 8a93987784948e4219fcdb3de5a5bf6f569efe5604b49c59d25c6f7650817a65. The rewritten action has SHA-256 52c3e609210e3f480886dd38e70cef0b97f050df4b0a7e53b6232dc7bf93e2b9.

## Tests and failures
Hypothesis: labeling just course.js with a version query preserves one initialization when first Play imports an identical action. The action imports bare ./course.js. Its URL differs from the entry's, so even identical bytes can execute twice. esm.mjs tests twelve combinations using Node's built-in ESM file loader in fresh directories. No custom resolver. The two unchanged query cases return correct text despite two button bindings. Both release switches change the winner. Pair and leaf have exactly one binding and correct output in all eight tests. See esm.json.

cold.mjs runs a separate server per visit on loopback, compares every response with the observed client requests, uses URL-keyed VM modules with Wasm disabled and a minimal button/output stub. Compare A→A, A→B, B→A and B→B under / and /repo/ for all three strategies plus two eager controls. Current release switches during idle. Old pair files remain available. trace1.json and trace2.json each have 26 visits and 84 GETs. Per run all eight query cases bound twice, four switched cases returned wrong output on both clicks. All sixteen pair and leaf cases and two override controls matched their references. No idle or repeat requests in scope. No prefetcher, browser UI, real user input or service worker exists in this harness.

| A cold | Opening gzip B | First Play gzip B | Total B | GETs | Handler assignments | First call to updated output and enabled button ms |
|---|---:|---:|---:|---:|---:|---:|
| Entry query | 577 | 4343 | 4920 | 4 | 2 | 59.0–91.2 |
| Pair directory | 620 | 3937 | 4557 | 3 | 1 | 41.9–60.9 |
| Function arguments | 638 | 3882 | 4520 | 3 | 1 | 40.5–59.3 |

Eight A samples per row across two concurrent loopback batches. Gzip level 9 for all bodies, HTML included. Trace rows also record decoded bytes. No headers, transport overhead, mobile timing or causal speed claim. Do not compare directly against the earlier Go gzip measurements. Differences include compression settings.

run.mjs repeats these 26 visits and adds four sequential pairs using a fresh VM document and an explicit in-memory cache for responses marked immutable at the same origin. full1.json records 34 visits, 106 GETs and two modeled hits, each with a 30 s idle window per visit. On each mount an A→B warm return required 622 + 3937 bytes under pair versus 639 + 0 under leaf. The shared action was fetched once across the two visits. This assumes identical pure code, a retained cache entry and no eviction. Device storage, browser caches and unrelated catalog growth are untested here. Neither fix guarantees availability after deletion of an old dependency.

Harness failures retained here: the first query server omitted the unversioned course alias and raised ENOENT before comparison. It now maps the bare request to the active release. First warm rehearsal hit UND_ERR_SOCKET reusing a closed loopback connection. The warm server now sends Connection: close. Chromium's launcher lacked its executable. A local display could not open a Unix socket. No browser result was substituted.

## Next gate
Compile reference.sh, then compare minified GoESM v0.0.1-beta.9 and GopherJS v1.21.1 with native Go including zz. Run both path prefixes with an actual service worker and inspect requests across updates, cancellation, eviction and rollback. Reject one changed output byte, multiple bindings, stale state, unrelated request, missed eager blocker or hidden Wasm. Test a growing catalog and real mobile tap latency separately before acceptance.

## Prior art and sources checked 18 December 2026
* https://html.spec.whatwg.org/multipage/webappapis.html#module-map — identity includes the URL and module type, with a query example.
* https://url.spec.whatwg.org/#relative-state — resolving a sibling path clears the base query.
* https://rollupjs.org/configuration-options/#output-manualchunks — moving code can change when effects occur.
* https://webpack.js.org/guides/caching/#output-filenames — content hashes for asset caching.
* https://go.dev/ref/spec#Program_initialization — reference order. D13-002C/D supply the callback fixtures. Platform EXP-020 and EXP-026 cover stale asset URLs. This test targets a reverse import repeating startup, not hash validation or an originality claim.
