# D13-002H · When does a saved player callback run?
ForX Division 13 · 20 December 2026, 00:07 Israel · GO-32–37

## Decision and evidence boundary
Keep the 002G output pins. A check for direct calls alone cannot authorize a split. In the experimental planner, follow every reference to Start. Allow only a private chain of simple, single-use aliases ending at Play's direct return call. Keep any other use eager. When all aliases are mere unobserved copies, emit a direct call in the action and leave the imports, registrations, startup order and application state in the owner. Block unknown or changed compiler output from production export.

Only direct uses unmodified archived GoESM v0.0.1-beta.9 output and archived native results (Go 1.26.12, 1.21.13, 1.27.3). The other 27 **are hand-edited JavaScript models**, paired with Go sources and predicted output, not freshly compiled programs. Every model ran against its bundled counterpart and the predicted full strings. No fresh Go, browser, service worker, device or media result. The unchanged 002G gate already rejects the modified outputs. The failing strategies deliberately bypass that gate to test proposed generalizations.

## Try the page
From the extracted directory run
```sh
python3 -m http.server 8028 --bind 127.0.0.1 --directory sites/pure8/public
```
Visit http://127.0.0.1:8028/course/1/ and press Play twice. This simple local server does not reproduce our compression. The page shows 100 synthetic lesson titles. Registration should end with setM|setP|setZ and each accepted Play should append play|Z plus the cue list. Compare sites/init1/public, which already has a play|Z event when opening, and sites/replace2/public, whose reassigned callback returns just the registry trace. Serve only an individual public folder. Sibling report.json gives the decision, source positions for extra uses, expected request causes, body lengths and hashes. Keep authenticated operations on a separate authorized service.

## Replay
Linux x86_64, Python 3.12.16, Node 24.24.0, V8 13.6.233.17-node.66, built-in Acorn 8.19.0, zlib 1.4-02826db. Use `sh replay.sh` here. It requires a loopback socket, sha256sum, diff, timeout and two concurrent groups of 30-second idle tests run sequentially. It verifies the snapshot, regenerates the Go and JS inputs and both strategies, compares the selected sites and audit, and replays two sets of HTTP traces. Timing values are excluded from exact equality. The test-only parser is read from Node's private built-in source table. Its hash is in sites/audit.json. No external package install. Node is a lab dependency only. The page and proposed Go path require no Node, npm or Wasm.

## Findings
The baseline was the entire synchronous program. The experiment varied alias chains of length 1, 2 and 8 across nine cases, plus the direct control. Cases include a benign comment containing call-like text, reading the alias in a global initializer, init, an init helper, a local callback, or Open, reassignment and export. An early callback adds an event before the user taps. An exported alias is conservative fallback even if no client in this test uses it.

| Arm | Full output matches / 28 | Interpretation |
|---|---:|---|
| Eager bundle | 28 | Baseline |
| Move only Start and Play | 1 | The other 27 opened with an unbound Start reference |
| Forwarding function installed at first Play | 13 | Failed all 15 early invocations before the loader ran |
| Copy approved alias chains into Play, otherwise bundle | 28 | Four distinct action bodies including direct |
| Collapse approved chains, otherwise bundle | 28 | One identical action body for seven split cases, 21 kept eager |

The forwarding arm also requested an unused action in all three reassignment models even though it returned the right text. Full outputs alone miss this. Check requested files too. The conservative fallback includes unreachable player code in those bundles. Proving it dead is a separate optimization.

In pure8, the Node gzip-9 bundle estimate was 23,363 bytes including HTML. Both split arms opened at 18,407. Copying aliases added 3,997 at first Play. Collapsing added 3,922, the same SHA-256 as 002G. Distinct action files fell from four to one. This is byte identity, not a measured warm browser hit. Preserve owner identity as in platform EXP-032. Identical entry modules mounted at one URL in the same document need a separate mount API before supporting multiple concurrent owners. No shared global registry is introduced here.

## Transport and controls
Four 26-session loopback runs covered / and /repo/, two runs per strategy. Eleven scenarios per mount plus cancellation of pure1 and pure8. In total 104 sessions and 256 GETs, no idle GET during the 30-second windows or repeat-click GET. HTML and entry accounted for two opening GETs each. In 16 canceled sessions the action transfer completed, the stale callback did not commit, and retry reused the existing module. All 16 normal cold split taps in the collapsed arm took 1.92–13.64 ms to update the simulated text and restore the button. Concurrent VM scheduling makes this unsuitable for speed comparisons. Browser speculation, network overhead, service workers, paints, usable media and device latency are unmeasured. The harness masks Wasm and uses a per-page module table and stub controls. No provisional 50,000 initial JS or 150,000 opening gzip body limit was exceeded. The registration and transfer invariants, rather than byte limits alone, govern eligibility.

raw/ holds the two selected traces and raw/copied/ the two comparison traces. sites/audit.json contains five outcomes per case with output digests, error phase, download count and sizes. Fixtures generate an independent expected transcript from the archived control. Only the direct transcript is native evidence. A preliminary verification attempted to read the second trace before completion and was rerun after both files closed.

## Native and full compiler gate, pending
Run `sh native.sh ../fresh-native` with Go 1.26.12 on PATH. cmd/check loads the actual fixture graph and uses go/types object identities to audit the use chain. The audit does not prove removal is safe in arbitrary code. It assumes the reviewed closed fixture and does not address reflection, concurrency, dynamic exports, type conversions, general control flow or compiler rewrites. The script records native traces and compares predictions for all 28 cases. It then exercises the prior cmd/split emitter on direct only and verifies a changed twin is blocked. The JavaScript prototype counts identifier occurrences in a fixed syntax subset, without full scope resolution. Never substitute it for compiler-level proof.

For fresh compiler comparisons set GO21 and GO27 to offline Go 1.21.13 and 1.27.3 installations, put GopherJS v1.21.1 and GoESM v0.0.1-beta.9 on PATH with local dependencies and run `sh compilers.sh ../fresh-compilers`. This optional test uses Node to compare full program output. The legacy module directive is changed in a disposable copy. Require all 56 comparisons before adapting the new emitted programs. Shell syntax checked only. The Go SDK and browser executables were unavailable. Reject any differing startup, call count, output, wrong policy, unused action fetch or stale commit. Next add callbacks invoked during suspension, package initializers taking method values and cases with multiple writers. Repeat actual browser and worker traces with the 003B growth matrix. No release qualification.

## Sources and prior work
- [002G kit]([private Drive link removed]), ZIP SHA-256 341483eff19d2924c68cd196e0d2a0aea7a1f88e0dc3d4610c062fa2e82eebb4. seed is its override fixture, omitting GopherJS output. The title projection descends from the [initial kit]([private Drive link removed]) via 003B. [Platform notebook]([private Drive link removed]) EXP-032 separates byte identity from state identity.
- [Go initialization](https://go.dev/ref/spec#Package_initialization) uses lexical references for variable dependencies. [go/types Info.Uses](https://pkg.go.dev/go/types#Info) maps identifiers to declarations. [Go init order implementation](https://go.dev/src/go/types/initorder.go) tracks dependency edges. These explain why references matter but do not confer permission to move a function.
- [Go rapid type analysis](https://pkg.go.dev/golang.org/x/tools/go/callgraph/rta) accounts for functions used as values and indirect calls. The proposed local rule is narrower. No originality claim.
