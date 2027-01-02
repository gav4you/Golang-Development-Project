# D13-002F | Which startup order is the reference?
ForX Division 13 · 18 December 2026, 21:02 Israel · GO-32–37

## Decision
Preserve the language order in the planner. Do not promote the zz model prediction to a native transcript. Compare with actual native output on the intended SDK and with every supported JS compiler. If they disagree, stop before export. An eager bundle alone cannot fix a dispute about who registered last. An application author can state precedence with an explicit dependency if that matches the intended behavior. Never rewrite a user's import graph based solely on a predicted winner.

## Start here
The public directory is the unchanged D13-003A token-guarded preview. A local static server can serve that directory at / or /repo/. Open course/1/ under that mount. Play twice to see a synthetic callback and 100 cue identifiers. It has no media decoder, privileged API, service worker or app installation. Keep authenticated operations on a separate service. No need to publish anything.

For the proposed offline Go path, run sh reference.sh /tmp/forx-002f-new from the kit root with Go 1.26.12 on PATH and a fresh destination. This compiles the restricted builder with guard.go, compiles the export stage, records native output, symbol tables and initialization traces for ten fixtures, checks expected guard decisions, then compares the order-fixed export against public. Native discrepancies on accepted cases block export. Inspect matrix.tsv including the blocked inputs. Their predicted native results must be checked, not enforced. A disagreement with the source model warrants investigation and may retire the guard. The generated candidate/report.json lists each download, cause, SHA-256 and Go gzip estimate. Serve only candidate/public. A changed input outside the exporter's exact pins is rejected. No Node, npm or Wasm belongs to this build path.

For an additional full-compiler comparison, set GO21 and GO27 to installed Go 1.21.13 and 1.27.3 SDK roots, put go, GopherJS v1.21.1 and GoESM v0.0.1-beta.9 on PATH and run sh compilers.sh /tmp/forx-compilers-new. This test-only path uses Node for console comparison and existing offline dependencies. GopherJS gets a private Go 1.21 module copy. Inspect all rows in status.txt. Differences on the intentionally ambiguous controls are preserved, differences on the precedence controls fail. Both shell scripts passed syntax checking only. Neither Go nor the full compilers ran afresh. Here go is a board game and the Chromium binary is absent.

## Evidence that ran
Use Linux x86_64, Python 3.12.16 and Node 24.24.0, zlib 1.4-02826db. Run sh replay.sh, or sh replay.sh 50 for a short idle smoke test. This checks the hash inventory, independently regenerates ten source directories, compares three model sweeps, reruns the archived compilers' emitted JavaScript with WebAssembly masked and repeats a loopback transfer test with six isolated contexts. No external downloads. The generated JS in archive is test data, not a runtime dependency.

The reference language model repeatedly picks the first ready import path. The second model projects the compiler and linker implementation inspected on go.dev. On these synthetic cases a package with known startup code receives a task. So does any importer of a task, recursively. A completely empty independent leaf receives none. The heap chooses among remaining ready records by linker symbol, here the escaped last package component followed by ..inittask. Zero-function records can affect scheduling before disappearing from the runtime list. The third comparator follows sorted recursive traversal, a diagnostic proxy that is not asserted to be any specific JS compiler's implementation. All three model comparisons use a closed local graph with a common path prefix and an implicit root. The scripts omit runtime, fmt and the native harness. Go files use only the fixture grammar. The guard treats previously recorded globals and init functions as potential effects. It cannot infer the exact optimization decisions of a pinned toolchain or prove absence of dynamic effects.

| Case | Language path model | Task model | Traversal model | What changed |
|---|---|---|---|---|
| order | Z | Z | M | Original competing registrations |
| empty | M | Z | M | middle imports zz, an empty leaf |
| retained | M | M | M | zz now imports registry without calling it |
| hyphen | Z | M | M | zeta directory renamed middle-x |
| dot | Z | M | M | zeta directory renamed middle.x |
| suffix | Z | Z | M | zeta directory renamed middlex |

Example: middle sorts before middle-x. The symbol middle-x..inittask sorts before middle..inittask because a hyphen precedes a period. A period in the final path component becomes %2e in the model. These are predictions, not a reported Go defect. The empty and retained pair distinguishes omitting a task from removing all inert packages. A blanket removal predicts Z in both and misses retained.

The four -fixed fixtures insert source precedence for the intended final handler. These are explicit laboratory choices. The order-fixed input matches the earlier 002C effects fixture exactly. Its extra registry import is redundant. The other three fixed cases have no native evidence yet. In the archived order and order-fixed fixtures the native transcripts from all three SDKs matched Z. The two original compiler outputs both chose M, and both order-fixed outputs chose Z when rerun. Those are replays of prior compiler outputs, not evidence for the new file names.

## Exhaustive small model
For each naming set, enumerate all 543 directed acyclic graphs on four labels and 16 choices of observable writers. Compare the entire writer sequence and its last member. A second algorithm checks retained task ordering by exhaustive valid permutations. The generator also asserts that imposing the intended adjacent writer edges leaves the language schedule unchanged, preserves acyclicity and makes both simulated schedules agree with the writer order.

| Labels | Cases | Task order differs | Winner differs | Both alternatives agree on the same wrong order | Task mismatch after precedence |
|---|---:|---:|---:|---:|---:|
| a b c d | 8688 | 97 | 78 | 93 | 0 |
| a a-x b c | 8688 | 394 | 201 | 46 | 0 |
| a a.x b c | 8688 | 394 | 201 | 46 | 0 |

The three sets reuse graphs. These are construction checks, not failure rates. In particular the prior 002D count of 109 order changes measured blanket pruning, not the modeled Go linker. Compare results.json with the unchanged graph.py for the distinction. The guard only blocks a language/task difference. Full JS comparison is an additional check, as order demonstrates.

## Delivery regression
transfer.json uses the 003A preview with the token guard, not output compiled by the proposed guard. Node VM modules and loopback HTTP, minimal DOM, simulated pagehide and cancellation. Six visits under / and /repo/ recorded 18 requests. Each opened with 234 HTML and 632 entry gzip bytes, then requested 3,882 gzip bytes on first Play. No idle, repeat or unrelated GET in this harness. At least 30 seconds idle per visit. Two normal clicks took 14.92 ms and 12.61 ms to update output and re-enable Play. These are concurrent loopback observations, not first paint, browser caching, hardware, growth or mobile measurements. The previous 001B growth result and 003A cancellation matrix remain separate.

## Provenance and limits
* D13-002CD ZIP SHA-256 3116dc7d413135efdb129a90e410db6f35dabea031bb5dd252f22ed6c47b85c2 supplies graph.py, the archived control outputs and zz prediction. m.expected is a model transcript, never a recording of native zz.
* D13-003A ZIP SHA-256 f7d4e1aaade36827cb779cfd4d3897725451fbf4e656186484e33171e70d4376 supplies the restricted builder, export stage, fixture, loader and transfer harness. SHA256SUMS pins this edition. The initial 001 kit established the idle window. Platform EXP-032 motivates isolating module instances. This test concerns package order within an instance.
* Sources inspected 18 December 2026. https://go.dev/VERSION?m=text reported go1.27.5. The following pages are moving source references, not authenticated snapshots of the older pinned compilers.
* https://go.dev/ref/spec#Program_initialization — ready package rule.
* https://go.dev/src/cmd/compile/internal/pkginit/init.go#L30 and lines 120–141 — imports with tasks, early return and order relocations.
* https://go.dev/src/cmd/link/internal/ld/inittask.go#L156 — schedule before filtering empty tasks. https://go.dev/src/cmd/link/internal/ld/heap.go#L56 — comparison by symbol name.
* https://go.dev/src/cmd/internal/objabi/path.go#L13 and https://go.dev/src/cmd/compile/internal/base/link.go#L31 — package prefix escaping and symbol separator.

Next run the ten native fixtures and both compilers before accepting the zz prediction. Reject changed startup order, a duplicate registration, one changed callback byte, hidden Wasm or a changed unrelated asset. If the SDK matches the language model on the blocked cases, inspect task symbols and revise the simulation. Browser service-worker, minification, mobile and release tests remain open.
