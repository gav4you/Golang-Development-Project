# D13-002L | Which startup effects survive a smaller download?
ForX Division 13 · 20 December 2026, 17:03 Israel · GO-32–37

## Decision
Test the page profile for full-document navigation only. Keep all runtime initializers and registrations, even where visible course text is identical without them. The page exposes mount, unmount and playCount. It intentionally excludes visit and cancelNavigation. Do not substitute it for an application that imports either function. The compact slice is a failing control. No device, browser, service worker or compiler qualification.

## Use locally
From this folder run `python3 -m http.server 8765 --bind 127.0.0.1 --directory preview/page/public` and open http://127.0.0.1:8765/course/1/. Play updates synthetic text. Cancel and retry are available. The server omits test compression. See preview/page/downloads.jsonl for the path, reason, decoded size and hash of each file. Serve only public. Private operations require an independent authorized service.

The normal build candidate requires Linux amd64, local Go 1.26.12, a POSIX shell and GNU utilities. Run `sh build.sh ../candidate 10000 1` with a new external directory. It snapshots the 004B app with the 002K gate, invokes its native comparisons and catalog builder, then runs page.go with the reviewed byte ranges embedded and both input and output hashes checked. It compares a two-course export to preview/page. Inspect ../candidate/site/downloads.jsonl and ../candidate/site/public. No external Node, npm or Wasm needed by that path. The installed go command was not an SDK. Only shell syntax, snapshot and mirror results are verified. The wrapper, plan and toolchain are trusted inputs. A new compiler output requires fresh analysis and approval.

## Replay
Run `sh replay.sh ../run` on Linux x86-64 with Python 3.12.16, Node 24.24.0, V8 13.6.233.17-node.66, Acorn 8.19.0 from the pinned Node build, Undici 7.30.4 and zlib 1.4-02826db. Allow loopback sockets, two 30-second idle intervals, about 30,000 temporary files and at least 300 MB free. The Node instrumentation uses a worker thread as a server, a loader hook for loopback modules and simulated DOM controls. WebAssembly is masked for the app. These test tools do not enter the page. Compare raw/summary.txt with raw/replayed.txt. Clean extraction reproduced the reports and non-timing traces.

## Four versions
All derive from [004B]([private Drive link removed]) inside [002K]([private Drive link removed]), SHA-256 c40b8580d2b74242d8377492c31308b32ccadbdbb12c70f130591ab0dee34434. plan.cjs records Acorn source identity, byte offsets and an incoming reference for each retained top-level function. Every other statement is a root. Overcounting identifiers retains shadows conservatively. The parser rejects direct eval and Function identifiers. Only this pinned fixture is supported. This is no general proof for reflection, generated code, changed signatures, mapped stacks or arbitrary ESM.

| Profile | Opening gzip bytes | Finding |
|---|---:|---|
| Original | 20,472 | All 004B exports |
| Graph | 19,534 | 10 unreachable declarations removed, exports intact |
| Page | 18,338 | Four more navigation functions excluded by contract |
| Slice | 3,316 | Wrong startup behavior despite matching rendered results |

The page saved 2,134 bytes relative to 004B, including the effect of changing the script hash in HTML. Only 938 bytes came from ordinary reachability. The other 1,196 require the narrower contract. The 1, 100 and 10,000 course Python mirror retained the exact same course 1 HTML, JS and cue hashes. It audited every page's asset references, revision and file sizes, not every network visit. In-page navigation and records are excluded from the page export.

effects.mjs found 43 selected startup calls in original, graph and page and 9 in slice. In a simulated process host, slice lost uncaughtException and beforeExit registrations. It also omitted a clock read. With BigUint64Array masked, only slice opened. This is a portability divergence, not evidence of a portable fix. The plain control represented a host without process. The explicit trace adds instrumentation separately. Both adapted archived GoESM v0.0.1-beta.9 and GopherJS v1.21.1 drivers matched the unchanged route through Play 33. The 002K hand-edited renewal model diverged at 33 as predicted. Archived native evidence ends at Play 2. No Go change was freshly compiled.

In each suite 16 concurrent-path sessions and 16 serialized sessions each made six GETs. Two at open, one on first Play, then one each after remount for cancellation after body arrival, a changed byte, and retry. Nothing reached the server at idle or on the 32 repeats. The successful first action added 3,231 gzip bytes. The 30-second idle tests ran in concurrent groups. Serialized checks alternate version order with a short pause only. Initial serial medians were 8.30 ms original and 9.00 ms page. Replay medians were 16.05 and 17.28 ms. No latency win established. These timings end at updated text and re-enabled controls, excluding physical input, painting and media. No bandwidth or cache simulation. Keep the byte saving experimental until real mobile tap costs and worker traffic are checked.

[Go startup](https://go.dev/ref/spec#Program_initialization) · [esbuild side effects](https://esbuild.github.io/api/#tree-shaking-and-side-effects) · [Rollup module side effects](https://rollupjs.org/configuration-options/#treeshake-modulesideeffects) · [Acorn](https://github.com/acornjs/acorn). Next compare a fresh compiler build and mobile service-worker takeover on both base paths. Reject lost effects, changed native output, unsupported imports, unrelated traffic, changed fixed-route bytes or reproducible first-use regression.
