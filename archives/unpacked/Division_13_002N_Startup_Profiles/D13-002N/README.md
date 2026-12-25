# Division 13 · 002N · Reuse code across different Go startup sequences
20 December 2026, 22:05 Israel · GO-32–39

## Decision
Default to one immutable entry per reviewed startup sequence. Map a course to a program in routes.txt. Opening that page loads only its entry. Keep one shared implementation with an ordered list of registrations in the HTML experimental. It saved a second entry download when switching programs with a retained script, cost more on a cold visit and needs a trusted course-to-program binding. Selecting the last handler alone lost an earlier Go registration.

## Reference application
Run `python3 -m http.server 8765 --bind 127.0.0.1 --directory preview/exact/public` in this folder. Open http://127.0.0.1:8765/course/1/ and http://127.0.0.1:8765/course/2/ in turn. Press Play twice on each page. The first registers M then Z. The second registers M, P and Z. Both Play calls end in Z and list 100 synthetic cue IDs. Try preview/shared/public on a different port for the alternative. This preview server does not apply the test compression. No actual media or writes. Serve only public. Personalized operations require a separately authorized service.

- Normal build candidate on Linux amd64 with local Go 1.26.12, POSIX shell and GNU utilities. Run `sh build.sh ../candidate exact routes.txt` from this directory with a new external output directory. For the experimental variant use `sh build.sh ../alternate shared routes.txt`. One reviewed program name per line, order or override, up to 10,000 lines, content revision 1. It rebuilds native baselines and records init traces. capture.sh uses separate source copies to save Go callbacks at registration and invoke them after both Plays. The build checks both sample trees and rejects negative.txt before exposing site/public. Inspect site/downloads.jsonl for file, hash, byte size and purpose. This path requires no external Node, npm, Wasm or app install. The Go SDK was unavailable. Only snapshotting and shell syntax ran for this path. Do not deploy intermediate directories.
- Verified Python mirror and test replay. In this folder run `sh replay.sh ../new-run` with Linux x86-64, Python 3.12.16, GNU utilities, Node 24.24.0, V8 13.6.233.17-node.66, Undici 7.30.4 and zlib 1.4-02826db. Requires loopback and at least 30 seconds. No packages to install. Use `python3 -B check.py rerun` for the two included network captures. Time varies. The checker compares every non-timing network observation. Node is test equipment only.
- Inputs from [002G]([private Drive link removed]) in archive/ and [002M]([private Drive link removed]) in m/ (ZIP SHA-256 5784c4c9fb7566a29ea1f42fb0b8b9739a4779c1aafdc17f59de0e43010cf93b). SHA256SUMS inventories the inputs, reports and fixtures. This work uses separate full documents. It does not combine multiple concurrent requests in one app. EXP-046 owns shared cancellation.

## Compiler controls
The original compiler artifacts are full programs. compare.py executes each on Node with WebAssembly masked and compares against archived Go 1.21.13, 1.26.12 and 1.27.3 outputs for course 1. GoESM v0.0.1-beta.9 and GopherJS v1.21.1 agreed with native for order and override. Both chose M instead of Z for unordered. Block that input. Compiler agreement cannot resolve a native mismatch. No new compilation occurred.

profiles.py and profiles.go restrict adaptation to two exact GoESM byte sequences. They verify equal code outside the registration and player section, byte-identical Start, and equal remaining registry logic after excluding the known installers. Keep registration at its original point. Reuse the 002M full-document shell, verified entry, cancellation and packed data path. A new compiler output, another kind of initializer or any observation of function name or identity beyond the test contract needs fresh analysis. This is not a general optimizer.

1. **Exact** retains each original registration block after removing only Start from it. No other program's JS is needed for that course.
2. **Shared** represents the reviewed state changes with one closure per installer. The page supplies MZ or MPZ. No other course's list is fetched. The generic loop changes code shape. It cannot represent arbitrary side effects.
3. **Winner** reuses the MZ module for both pages because both programs have identical Start and select Z. The correct final callback concealed a missing P registration on every course 2 visit.

callbacks.mjs runs separate instrumented executions on course 1 for both programs, preserving a reference to every callback. Both exact and shared produced the expected traces and five retained callbacks. Replacing the loop's per-iteration const with one var still matched every archived output line but produced ZZ and ZZZ on retained references. Three of five changed. This is a deliberate negative control, not an observed compiler defect. Real native retained-callback comparison is pending. Twelve malformed or absent sequence inputs were rejected before installer calls or Play. Host hooks already ran. Both valid-but-swapped sequences executed incorrectly. Entry integrity covers the script only. Review route associations and verify the entire release separately.

## Cost and acceptance
The network harness uses real loopback HTTP/1.1, gzip 9, Fetch integrity, new VM contexts per full page, simulated controls, host hooks and no WebAssembly. It holds immutable script bytes in a test map and rechecks integrity on reuse. The server itself sends no-store. HTML and cue bodies always return over the network on new visits. This deliberately models ideal script retention and does not demonstrate a browser cache hit. Server HTTP response byte totals include headers and exclude request bytes, TCP, TLS and other traffic outside these origins.

| Gzip body bytes | Exact | Shared |
|---|---:|---:|
| Cold course 1 including HTML | 18,412 | 18,503 |
| Cold course 2 including HTML | 18,444 | 18,506 |
| First Play each visit | 3,231 | 3,231 |
| Course 1 → 2 → 1 including Plays | 47,211 | 29,535 |
| Course 2 → 1 → 2 including Plays | 47,217 | 29,538 |
| Course 1 → 2 → 1 with no script retention, calculated | 64,961 | 65,205 |

The model at 1, 100 and 10,000 courses kept course 1 HTML, JS and cue hashes fixed within each strategy. growth.py generated every HTML page in memory and counted two 3,208-byte cue revisions per course. At 10,000 courses the shared tree modeled 102,840,684 public bytes versus 102,745,725 exact. The 16 or 17 bytes of added metadata on every page outweighed saving a JS file. No physical site size or deployment claim.

Each suite covered / and /repo/. Twelve concurrent three-visit journeys had 30 seconds of idle after the first opening. A separate 16 journeys ran serially with short pauses and reversed strategy order. Total 84 visits and 208 GETs per suite. No idle or repeat Play GETs or unrelated requests at the origin. The six wrong visits were all in the winner control. Course 2 expected text uses the 004A model. Only course 1 has archived native text. First Play measures to updated synthetic text and re-enabled controls. Serial medians exact/shared were 6.58/5.59 ms and 6.42/7.52 ms in the two saved runs. No speed conclusion. No browser, worker, mobile, network shaping or media qualification.

Require zero lost or repeated effects, wrong saved handlers, extra idle or repeat GETs, unrelated downloads or fixed-route growth. The 50,000-byte JS and 150,000-byte non-media opening targets were met in this fixture. Next run the Go capture gate and use a browser with service-worker takeover and eviction on both paths. Include stale HTML with a different valid sequence. Reject a wrong profile, callback, duplicate initialization, extra transfer or reproducible first-use regression.

## Primary references checked 20 December 2026
[Go initialization](https://go.dev/ref/spec#Program_initialization) and [compiler initialization tasks](https://go.dev/src/cmd/compile/internal/pkginit/init.go) · [ECMAScript for-of bindings](https://tc39.es/ecma262/multipage/ecmascript-language-statements-and-declarations.html#sec-runtime-semantics-forin-div-ofbodyevaluation-lhs-stmt-iteratorrecord-iterationkind-lhskind-labelset) · [esbuild splitting](https://esbuild.github.io/api/#splitting) · [Rollup manual chunks](https://rollupjs.org/configuration-options/#output-manualchunks) · [HTML custom data attributes](https://html.spec.whatwg.org/multipage/dom.html#custom-data-attribute). Code sharing and specializations have extensive prior art. No novelty claim.
