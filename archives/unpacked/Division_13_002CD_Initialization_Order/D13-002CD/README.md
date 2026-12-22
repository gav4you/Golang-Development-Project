# One course, two registrations, one correct player

ForX • Division 13 • D13-002C and D13-002D • 18 December 2026, 14:13 Israel (UTC+02)
 
**Decision.** Schedule the entire reachable graph first. Only then project that order onto packages with startup effects. Preserve those effects in order, even when emitting one file per package. Keep the player eager if startup reaches it. Reject output if any of opening state, first callback or repeated callback differs from native Go. The demo is a synthetic callback and cue index. It does not play video.

## Run the reference

Use Linux amd64, a real Go 1.26.12 SDK first on PATH, and a new destination. Work from this directory. No npm, Node, Wasm, network dependency or installation on the learner's device is required for the default build.

    sha256sum --quiet -c SHA256SUMS
    sh reference.sh /tmp/forx-reference

The script compiles build.go once. For each fixture it creates a local copy of the inputs, captures native Go output, emits modules and compares the automatic build with the saved files. The third comparison is a **pending native test**. Retain any difference. The first two cases have prior native evidence. The third has a model expectation only. The CLI builds a closed fixture with a single course and a single Play action. For direct use, build with go build -trimpath -o /tmp/d13-builder build.go and run /tmp/d13-builder auto /tmp/fresh-output from evidence/build/order/src. Inspect the adjacent report.json. It gives the startup order, blockers, split decision and decoded and gzip lengths, hash and reason for every resource. Gzip figures assume an encoding-aware server.

To view the already built course without a compiler, use this optional local preview from the kit root. Choose unused paths. The staging script requires the reviewed inputs and copies only the public HTML and JS. Its smoke server sends plain files. It does not supply the measured gzip traces.

    python3 -B stage.py order evidence/build/order /tmp/d13-preview
    python3 -B stage.py order evidence/build/order /tmp/d13-preview/repo
    python3 -m http.server 8099 --bind 127.0.0.1 --directory /tmp/d13-preview

Open http://127.0.0.1:8099/course/1/ or http://127.0.0.1:8099/repo/course/1/ and press Play twice. Look for setM then setZ, then one and two play|Z pairs. Override adds setP between the two installations and must still dispatch Z twice. Its report names player/z.go as the blocker. No writes, account data or private API are included. An authorized backend remains separate.

## What ran and when

C recovers the unfinished d13-002c workspace results. The saved records contain Linux amd64 Go 1.26.12, native comparisons with 1.21.13 and 1.27.3, GoESM v0.0.1-beta.9, GopherJS v1.21.1, Chromium 143.0.7499.0, Python 3.12.16 and Playwright 1.62.0. GopherJS uses a copy with the module directive changed to 1.21. See evidence/versions.txt for build metadata. The two controls have 100 deterministic cue strings from cmd/cues, an indirect import via alpha, two installers and a shared mutable handler. Override adds a third installer in player/z.go. EXP-030 supplied the compiler versions. No repeat of the broader conversion suite.

D and the independent C audit ran on Linux 6.18.64 x86_64 with Python 3.12.16 and Node 24.24.0 as an optional test engine. The Go SDK and Chromium binary were missing in this workspace. The Go command was an unrelated program. No new native or browser run is claimed. The Node flag failed, so the harness masks WebAssembly on the global object before executing each test. That is not engine-level disablement. See audit/environment.txt. The reference build and the original browser reproduction still need those tools.

    sh replay.sh

This optional offline audit uses the pinned Python and Node versions for exact file comparison. It verifies the archive, checks both saved Chromium trial sets against module bytes and server request paths, launches each compiler output in a fresh process, and exercises the emitted ES modules with two stub DOM properties. It also enumerates ordering cases and checks staging on both base paths. The static smoke check requests each public resource explicitly. Its ten loopback GETs are separate from the browser measurements. Five tampered-input checks reject a source change, false native result, changed schedule, damaged action or damaged gzip before staging. Trust the fixed baseline and manifest only after checking the outer ZIP digest. This is regression validation, not signing or access control.

## D13-002C • Callback parity

Hypothesis under test — preserving dependencies is sufficient for a JavaScript build to preserve the winning registration. Falsified on both fixtures. Native Go used M→Z or M→P→Z. Both unmodified JS compiler outputs used Z→M or Z→M→P. Each returned the wrong handler on both calls. The same four mismatches appear in the archived browser captures and this run's JS replay. The observed order is consistent with recursive traversal. No particular internal compiler cause is established.

Adding blank imports between every consecutive package restored four of four outputs but made the otherwise deferrable player eager in the fixture builder. Adding edges only between the effectful packages in their original Go order also restored four of four outputs and kept the automatic assets identical to the unmodified, correctly scheduled reference. The full compilers were tested as whole programs. The following sizes belong only to the restricted Go emitter. Its package-per-file mode prepends imports in the required order. Its dfs mode intentionally omits this. Never ship dfs or unsafe.

| Order fixture | Requests through two clicks | Opening gzip B | First Play gzip B | Total gzip B | CDP encoded B | Decoded B | First click ms, root then repo, two runs |
|---|---:|---:|---:|---:|---:|---:|---|
| Bundle | 2 | 4434 | 0 | 4434 | 4817 | 8159 | 2.4 / 0.3 and 0.6 / 0.3 |
| Per package, ordered | 7 | 5293 | 0 | 5293 | 6646 | 9581 | 0.4 / 1.7 and 1.2 / 0.3 |
| Automatic | 3 | 582 | 3929 | 4511 | 5088 | 8319 | 16.6 / 18.3 and 12.2 / 8.1 |

Automatic deferral saved 3,852 opening bytes and cost 77 more through Play, plus overhead. Override held at 4,439 gzip bytes and two requests. Across two archived 20-visit passes there were 172 GETs with no unexpected, idle (at least 30 s per visit) or second-click requests in the captured scope. In each pass 12/12 intended visits matched, 4/4 traversal controls failed, and unsafe failed 2/4 (override only). CDP totals sum loadingFinished encodedDataLength, not wire costs. Times measure click to output mutation plus re-enabled button on concurrent loopback, not paint or media readiness. No field percentile or service worker coverage. Full compiler console tests used intercepted URLs and are excluded from those totals.

## D13-002D • Empty package counterexample

A dependency with no initializer can still delay when another package is eligible. Add only a blank import from middle to zz and a package declaration in zz. The model yields registry, player, zeta, alpha, zz, middle, course. Z installs first, then M. Dropping zz and its import before scheduling silently flips the winner back to Z. Both automatic openings cost 582 gzip bytes and both action files have the same SHA-256. A size-only or action-only test cannot catch it.

The saved Go builder (SHA-256 in audit/environment.txt) was executed with fixture_metadata.py supplying hand-fixed file and import metadata in a child-only environment. Eight existing directories matched byte for byte before adding the witness. This isolated adapter is not a native SDK. The executable was not redistributed. Rebuild from build.go with the real SDK via reference.sh. witness/model.expected is a predicted transcript derived from the old oracle. All four emitted modes produced it under Node for this witness. The traversal control happens to agree here and still fails for C. Source changes are confined to witness/src/middle/barrier.go and witness/src/zz/empty.go.

graph.py enumerates all 543 directed acyclic graphs on four labeled nodes under an implicit root and all 16 sets of observable packages. The reference picks the first ready path at each step and is independently checked against the first valid permutation. Recursive sorted traversal changed order in 333/8,688 and the final writer in 270. Removing inert vertices first, even preserving reachability, changed 109 orders and 90 final writers. Chaining the observable subsequence after full scheduling produced zero model discrepancies. These are exhaustive counts in this small model with known effects, not estimates for real software. 5,973 cases have two or more writers. The chain's success is a construction check, not proof of correct effect detection.

## Rebuild the earlier controls when equipped

Use an empty absolute scratch path. Run each line from the kit root. Set GO21 and GO27 to the SDK roots for Go 1.21.13 and 1.27.3. Put the two pinned compiler CLIs on PATH along with Go 1.26.12. Preinstall required toolchain sources and modules offline. Set CHROME to Chromium's executable. Use GNU sed and Python with Playwright.

    dest=/tmp/d13-full
    sh build.sh "$dest-regression"
    sh verify.sh "$dest-regression"
    sh matrix.sh "$dest"
    sh compare.sh "$dest"
    sh ordered.sh "$dest" ordered
    sh ordered.sh "$dest" effects
    mkdir "$dest-logs"
    python3 trace.py "$dest" "$dest-logs/replay"
    python3 oracle.py "$dest" "$dest-logs/repeat" || test "$?" = 1
    python3 oracle.py "$dest/ordered" "$dest-logs/full"
    python3 oracle.py "$dest/effects" "$dest-logs/effects"
    python3 check.py "$dest" "$dest-logs"

The unmodified oracle is expected to return 1. check.py requires four precise mismatches and eight corrected matches. Preserve any different failures. Raw controls and repeats live under evidence, including the rejected goroutine and 167 prior checks in the regression record. audit/out.json contains the independent comparisons and full timing vectors. SHA256SUMS pins sources, generated artifacts and evidence.

## Stop conditions and next experiment

Reject one wrong registration, duplicate callback, missing native match or silently unsupported construct. Run the zz witness with the native SDK, both full compilers and minified browser output before promoting the ordering fix. Expand from the small fixture to a whole executable graph with other roots and validate file order, build constraints, package globals and initialization calls. Unknown syntax must stop the build. Never rewrite a user's import graph in place. cmd/sequence is for fresh copies only.

Next run 003 needs real worker initiators, blocked and canceled imports, repeat Play, warm and evicted caches, per-course and full-directory controls at 1/100/10,000, unrelated edits, stale tabs and rollback on both paths. Reject any hidden or unrelated request, stale mix, false ready event or initial growth on the fixed route. Keep ≤50,000 compressed initial JS bytes and ≤150,000 initial non-media bytes. Reassess first-use delay on actual constrained Android and iPhone hardware, including real playable media, memory and field vitals. The measured slowdown prevents declaring a first-use win. Dynamic authorization, data overfetch and actual Pages deployment remain open.

## Primary sources and provenance

- [Go program initialization](https://go.dev/ref/spec#Program_initialization) governs package scheduling. [go/types.Info](https://pkg.go.dev/go/types#Info) concerns variable initializers within a package.
- [ECMAScript InnerModuleEvaluation](https://tc39.es/ecma262/multipage/ecmascript-language-scripts-and-modules.html#sec-innermoduleevaluation) describes recursive evaluation of module requests.
- [GoESM](https://pkg.go.dev/github.com/goesm-dev/goesm@v0.0.1-beta.9) and [GopherJS](https://github.com/gopherjs/gopherjs/tree/v1.21.1) identify the comparator versions. Findings here concern only the saved outputs.
- [Division 13 charter]([private Drive link removed]), [002A/B]([private Drive link removed]), [Platform EXP-030]([private Drive link removed]).
