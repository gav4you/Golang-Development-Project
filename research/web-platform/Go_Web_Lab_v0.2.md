# Go Web Platform | Engineering lab notebook
17 December 2026 • Revision 0.2 • Experimental

**Release decision remains open.** No compiler or renderer has qualified. We have reproducible test inputs and a small API reference implementation. No browser or GPU performance result exists yet.

## What we are building

Developers should be able to build a native Go server and write browser logic in Go. The proposed default build emits JavaScript modules without requiring developers to install Node or npm or requiring browsers to run Wasm. Optional codecs, asset loaders and plugins must disclose any Wasm or native runtime dependency. Check both the dependency tree and actual network requests. A developer using an npm module through a wrapper still runs that module's JavaScript.

The user added demanding 3D, 8K video, interoperability and easy API calls. The first media target assumes playback. Encoding, editing, live ingest, protected content, HDR and 8K rendering each need separate qualification. A decoded 8K stream on a 4K monitor counts only as an 8K decode. Record the actual output separately.

## Proposed design

**Keep media data out of the Go application loop.** Go should send play, seek, camera and scene updates. The renderer owns GPU resources and the browser owns decoding and presentation. Batch scene changes into typed buffers, reuse allocations, limit in-flight work and release frames promptly. Keep per-pixel operations in shaders. Measure CPU copies and GPU uploads before claiming zero-copy operation. One 7680 × 4320 RGBA8 frame occupies 126.56 MiB. A single full-frame copy per frame at 60 fps moves 7.96 GB/s of payload, excluding extra reads, conversions and other buffers.

**Graphics.** Start with [WebGPU](https://www.w3.org/TR/webgpu/) and probe limits at runtime. Compare [Three.js](https://threejs.org/docs/pages/WebGPURenderer.html) and [Babylon.js](https://github.com/BabylonJS/Babylon.js) on identical assets. Test WebGL 2 with reduced effects and offer a static accessible view if GPU access fails. Use [glTF](https://github.com/KhronosGroup/glTF) assets, level of detail, instancing, culling and texture budgets. Evaluate [KTX tooling](https://github.com/KhronosGroup/KTX-Software) for offline texture preparation. Check runtime transcoders for hidden Wasm. Include a textured and animated scene, shadows, transparency and shader warm-up alongside the synthetic mesh.

**Media.** Prefer native video playback for ordinary streams. Query [Media Capabilities](https://www.w3.org/TR/media-capabilities/) for each codec, resolution, bitrate and frame rate. Verify measured playback with [frame counters](https://developer.mozilla.org/en-US/docs/Web/API/HTMLVideoElement/getVideoPlaybackQuality) and timing data. Use [WebCodecs](https://www.w3.org/TR/webcodecs/) only where frame-level access is needed. Compare [Shaka Player](https://github.com/shaka-project/shaka-player) and [hls.js](https://github.com/video-dev/hls.js) for adaptive playback and [MP4Box.js](https://github.com/gpac/mp4box.js) for demuxing. Test AV1, HEVC and VP9 wherever supported, plus an AVC compatibility track. Offer 4K, 1080p and lower renditions. Record any downgrade, seek disruption, muted audio or codec rejection. Avoid claiming hardware decode based on capability hints alone.

**API and interoperability.** Compare [oapi-codegen](https://github.com/oapi-codegen/oapi-codegen) for OpenAPI clients with [Connect](https://connectrpc.com/docs/web/getting-started/) for typed RPC. Confirm emitted clients work with each compiler. Expose one ordinary Go call with context, typed parameters and a typed result. Support cancellation through response-body reads, deadlines, structured errors, request IDs and retry budgets. Never replay a write automatically without a server-enforced idempotency contract. Preserve 64-bit identifiers as strings at JSON boundaries. Test partial responses, rate limits, schema drift, binary uploads, pagination and event streams. Separate browser-safe clients from credentials kept on the Go server. Verify authorization on the server for each resource. Test CORS, CSRF protection and redacted logs.

**Integration boundary.** Support JS modules, promises, callbacks, typed arrays and explicit disposal of handles. Test a plain JS consumer, a Go-generated client and an existing frontend consuming the same component. Verify keyboard and screen-reader access, focus retention, captions, right-to-left text and reduced motion. One owner per canvas or DOM subtree. Version API contracts and prove a rolling upgrade against the previous client.

## Proposed release tests

Targets below are engineering proposals. Freeze the scene, source hashes, hardware, GPU driver, power mode, browser, display refresh rate, codec, bitrate, resolution and network conditions before scoring. Use a foreground tab, record visibility changes, repeat three times and preserve every run. A fallback can pass a recovery test while failing the requested performance tier.

| Test | Workload | Proposed pass condition |
|---|---|---|
| G1 | 4K canvas, 60 Hz, representative textured scene, fixed camera path, 10 minutes after 30 seconds warm-up | At least 59 average fps, p95 presented frame interval ≤18 ms and p99 ≤34 ms. Report CPU and GPU timings separately where available. |
| V1 | 7680 × 4320 at 30 fps for 30 minutes, then separate 60 fps run on supported hardware | After startup, dropped frames below 0.1%, no rebuffering on provisioned link, absolute A/V drift ≤50 ms using a synchronized reference. Record source and display sizes. |
| X1 | G1 plus V1 at 30 fps plus 10 local API reads per second for 30 minutes | Meet both individual budgets concurrently and p95 input-to-next-paint ≤100 ms on scripted controls. Log resolution and asset quality throughout. |
| X2 | Separate video-as-texture and 8K60 composite runs | Repeat X1 thresholds for each declared configuration. Report differences from ordinary video overlay. |
| R1 | GPU loss, decoder failure, bandwidth collapse, offline and reconnect, tab suspend, memory pressure | Recover after resource restoration or clearly offer a lower tier within 5 seconds. Preserve user state, avoid duplicate writes and cap retries. |
| S1 | Two-hour loop with 100 scene mount/unmount cycles and repeated seeks | No crash or unreleased application handles. Compare settled memory after warm-up and at end. Investigate growth over 10% and mark unavailable counters unknown. |
| A1 | Local API simulator, then real browser and Go server | All reference cases pass. Verify authentication expiry, permissions, idempotency, deadlines, bounded queues, cancellation and stream resume independently. |
| D1 | Clean default build and run, locked versions, restricted network | Reproduce bundle hashes or explain differences. No required Node/npm install, Wasm download or leaked server key. Check licenses, SBOM, integrity and rollback. |

Start on a named high-end workstation, integrated-GPU laptop, Android phone and Apple device. Cover Chromium, Firefox and Safari where available. Record unsupported combinations explicitly. Add thermal throttling, battery saver, background tabs, packet loss and long-session memory pressure. Capture cold start, frame interval distribution, stalls, API tail latency, browser errors, device loss and resource counts on one timeline. Report both uncapped diagnostics and fixed-quality results. Do not average across hardware tiers.

## Dated lab record | 17 December 2026

**LAB-001 | Donor survey.** The original 77 candidates cover nine areas. This revision adds nine references in the graphics, media and API workstreams above, counting Three.js, Babylon.js, glTF, KTX, Shaka, hls.js, MP4Box.js, oapi-codegen and Connect Web. Connect Web is the browser counterpart to the original Connect-Go entry. No adoption or license clearance is implied.

**LAB-002 | Compiler shortlist.** [GopherJS releases](https://github.com/gopherjs/gopherjs/releases) show a Go 1.21 line. Verify modern language features separately. [GoESM](https://pkg.go.dev/github.com/goesm-dev/goesm) reports 898 of 961 runnable fixtures matching. This project claim needs reproduction and upstream source access remains unverified. [GoScript](https://github.com/s4wave/goscript/blob/master/docs/explainer.md) warrants checks for integer precision, async signatures and runtime coverage. Use the [Go specification](https://go.dev/ref/spec) and native Go as references. Pin each source tree before testing. Never substitute a fork for an upstream result.

**EXP-001 | Blocked.** The available go command was a board game. The Chromium launcher lacked its executable and repository access failed certificate verification. No compiler was cloned or benchmarked. Use a trusted SDK, browser installation and repository connection. Keep certificate verification enabled.

**EXP-002 | Setup repaired.** The initial generator failed on quoting. The repaired script produced 22 independent Go modules with expected outputs, including two Go 1.22 language cases. Generation succeeded. Compilation and correctness remain unverified.

**EXP-003 | Offline video check passed.** FFmpeg 7.1.6 generated a one-second synthetic H.264 Constrained Baseline 8-bit YUV 4:2:0 clip at 7680 × 4320 and 30 fps. FFprobe counted 30 frames and FFmpeg generated 30 decoded frame hashes. The clip has no audio. No real-time, browser, sustained playback or hardware acceleration claim follows.

**EXP-004 | Mesh input check passed.** Python generated and hashed 1,050,625 positions and 2,097,152 indexed triangles in memory. Index bounds were checked. No GPU rendering or frame timing occurred.

**EXP-005 | Local API reference passed.** Node v24.24.0 executed 12 loopback scenarios covering Unicode and string IDs, successful retry, capped retry, failed POST without replay, forbidden response and request ID, rate limiting, empty response, malformed JSON, unexpected media type, stalled headers, stalled body and user cancellation. The prototype accepts small JSON responses only. Node is a test tool here. Browser, Go, authentication and production load remain untested.

## Selection and next experiment

Require pinned and reviewable source, explicit supported Go semantics, browser interop, a clean default build and the claimed hardware tier before approval. Proposed compiler scoring allocates 30 points for semantics, 20 for browser interop, 15 for developer experience, 15 for performance, 10 for maintenance and 10 for licensing and supply-chain controls. Scores remain blank. A high score cannot override a failed required test.

**Next run, EXP-006.** Run native Go against the manifest, then compare the three pinned compilers with handwritten JavaScript and standard Go/Wasm controls. Carry the same scene, video and API workload across implementations. Measure calls and bytes crossing the Go/JS boundary per frame. Compare per-object calls against one batched update before selecting a compiler or renderer.

Every subsequent entry should preserve the date, hypothesis, source hash, environment, command, baseline, raw output, failures, interpretation and decision. Keep corrections as dated amendments. The appendix preserves the original survey and its historical status.

## Appendix A • Original donor register

# Go-first Web Platform — Open Source Donor Register

Version 0.1 | 2026-12-17 | Research candidates, not approved dependencies.

77 candidate projects, standards data sources, and test suites across 9 groups. P0 = first evaluation; P1 = subsequent integration; P2 = optional/historical. Reuse = candidate dependency, tool or dataset; Adapt = possible extension/fork; Reference = architecture or protocol study; Benchmark = independent testing or workload. Not a source audit, confirmed licensing opinion, exhaustive ecosystem census, or assembled stack.

## Guardrails
- Application logic authored in Go; emit JavaScript/ES modules for ordinary browsers. No mandatory application-side Wasm or external Node/npm installation for the default build and run profile. Optional Wasm and CI tools are separate decisions.
- Native Go backend. Separate client/server/shared modules; never export private code or secrets to the browser.
- Distinguish typed wrappers, JS package interoperability, and actual native Go translations; do not promise universal npm support.
- Select one primary compiler and local rendering engine after testing. Optional server-driven UI has explicit DOM and state ownership.
- Before use, verify license, notices, transitive dependencies, source availability, pinned commit, maintenance, security and independent test results.

## Compiler and language infrastructure

| Donor | Role | Priority | Purpose / limits |
|---|---|---|---|
| [GopherJS](https://github.com/gopherjs/gopherjs) | Adapt | P0 | Established Go-to-JS; documented Go 1.21 target. |
| [GoESM](https://pkg.go.dev/github.com/goesm-dev/goesm) | Adapt | P0 | Experimental modular Go-to-TS; upstream GitHub could not be retrieved, verify availability. |
| [GoScript](https://github.com/s4wave/goscript) | Adapt | P0 | Go-to-TS semantic IR, async lowering, Go runtime. |
| [Webtyp GoESM fork](https://pkg.go.dev/webtyp.com/goesm) | Reference | P1 | Simplified ES module compiler fork; compare removed features. |
| [Joy](https://github.com/matthewmueller/joy) | Reference | P2 | Historical Go-to-JS; suspended and GPL-3.0; no code transplant without license review. |
| [Go toolchain](https://github.com/golang/go) | Reuse | P0 | Official AST, type checker, standard library and native test oracles. |
| [Go x/tools](https://pkg.go.dev/golang.org/x/tools/go/packages) | Reuse | P0 | Package loading and analysis; SSA is analysis-oriented. |
| [TypeScript](https://github.com/microsoft/TypeScript) | Reference | P0 | Native Go TS compiler infrastructure; investigate declarations; internal APIs not guaranteed stable. |

## Browser APIs and interop

| Donor | Role | Priority | Purpose / limits |
|---|---|---|---|
| [WebIDL Bind](https://github.com/gowebapi/webidl-bind) | Adapt | P0 | Generate browser bindings for our no-Wasm compiler. |
| [Go WebAPI](https://github.com/gowebapi/webapi) | Adapt | P0 | Generated browser APIs; upstream targets Wasm. |
| [go-js-dom](https://github.com/dominikh/go-js-dom) | Reuse | P0 | Typed DOM access for GopherJS and Wasm. |
| [W3C Webref](https://github.com/w3c/webref) | Reuse | P0 | Machine-readable browser standards, CSS and IDL. |
| [TypeScript DOM lib generator](https://github.com/microsoft/TypeScript-DOM-lib-generator) | Reference | P1 | Browser API generation and vendor compatibility method. |
| [MDN browser compatibility data](https://github.com/mdn/browser-compat-data) | Reuse | P0 | Browser support metadata. |
| [GopherJS binding catalog](https://github.com/gopherjs/gopherjs/wiki/bindings) | Reference | P1 | Existing bindings; assess individual source and licenses. |
| [DefinitelyTyped](https://github.com/DefinitelyTyped/DefinitelyTyped) | Reuse | P0 | Type declaration corpus; does not cover all npm. |
| [Tygo](https://github.com/gzuidhof/tygo) | Reuse | P1 | Go-to-TS declarations; not a reverse translator. |

## Rendering and reactive UI

| Donor | Role | Priority | Purpose / limits |
|---|---|---|---|
| [templ](https://github.com/a-h/templ) | Reuse | P0 | Go HTML components, SSR and static rendering; hydration separate. |
| [gomponents](https://github.com/maragudk/gomponents) | Reuse | P1 | Alternative HTML components in ordinary Go. |
| [Datastar](https://github.com/starfederation/datastar) | Reuse | P0 | Server-driven reactive UI; check core vs other feature licenses. |
| [HTMX](https://github.com/bigskysoftware/htmx) | Reuse | P1 | HTML over HTTP interactions. |
| [Live](https://github.com/jfyne/live) | Reference | P1 | Interactive server-rendered Go components. |
| [Humble](https://github.com/go-humble/humble) | Reference | P2 | Historical GopherJS hybrid frontend framework. |
| [Vecty](https://github.com/hexops/vecty) | Reference | P2 | Archived Go reactive components; reference only. |
| [Vugu](https://github.com/vugu/vugu) | Reference | P2 | Wasm-based component syntax; not default runtime. |
| [GOX](https://github.com/gox-lang/server) | Reference | P1 | Early Go template/action/client integration. |
| [GoSFC](https://pkg.go.dev/github.com/goesm-dev/gosfc/cmd/gosfc) | Adapt | P1 | Go logic inside Vue SFCs; current workflow uses Vite. |
| [Preact](https://github.com/preactjs/preact) | Reuse | P0 | Lean local rendering and SSR hydration candidate. |
| [Preact Signals](https://github.com/preactjs/signals) | Reuse | P0 | Immediate reactive client state. |
| [Idiomorph](https://github.com/bigskysoftware/idiomorph) | Reuse | P1 | DOM morphing for server-driven update path. |
| [Floating UI](https://github.com/floating-ui/floating-ui) | Reuse | P1 | Popovers, menus and tooltip positioning. |
| [shadcn-templ](https://github.com/axadrn/shadcn-templ) | Adapt | P1 | Go/templ UI library; audit accessibility and licenses. |
| [TanStack Table](https://github.com/TanStack/table) | Benchmark | P2 | Complex JS interoperability fixture. |
| [Tiptap](https://github.com/ueberdosis/tiptap) | Benchmark | P2 | Rich-text interop fixture; distinguish paid from OSS modules. |

## Build pipeline and CSS

| Donor | Role | Priority | Purpose / limits |
|---|---|---|---|
| [esbuild](https://github.com/evanw/esbuild) | Reuse | P0 | Go-native JS/TS/CSS bundling, tree shaking and source maps. |
| [tdewolff/parse](https://github.com/tdewolff/parse) | Reuse | P1 | Go parsers for web formats. |
| [tdewolff/minify](https://github.com/tdewolff/minify) | Reuse | P1 | HTML/CSS/JS/SVG optimizations; avoid duplicate passes. |
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) | Benchmark | P0 | Canonical output oracle; standalone binary optional, not pure Go. |
| [TailwindGo](https://pkg.go.dev/github.com/alexisbchz/tailwindgo) | Adapt | P1 | Reported pure-Go CSS rewrite; independently verify. |
| [Embedded Tailwind](https://pkg.go.dev/github.com/alexisbcz/tailwind) | Reuse | P1 | Runs canonical Tailwind inside Goja; not pure Go compiler. |
| [Hugo](https://github.com/gohugoio/hugo) | Reference | P1 | Static export, asset pipeline and multilingual rendering. |
| [Goldmark](https://github.com/yuin/goldmark) | Reuse | P2 | Markdown rendering and docs. |

## Package resolution and JS execution

| Donor | Role | Priority | Purpose / limits |
|---|---|---|---|
| [esm.sh](https://github.com/esm-dev/esm.sh) | Adapt | P0 | Browser-compatible ESM and Go tooling; verify runtime dependencies. |
| [deps.dev](https://github.com/google/deps.dev) | Reuse | P0 | Go npm dependency resolver; not an installer. |
| [npm registry protocol](https://github.com/npm/registry) | Reference | P0 | Metadata and tarball APIs; integrity and lifecycle policy. |
| [JSPM import-map](https://github.com/jspm/import-map) | Reference | P1 | Import maps, scopes, resolution and integrity. |
| [Goja](https://github.com/dop251/goja) | Reuse | P0 | Embedded JS engine; modern JS coverage incomplete. |
| [Goja Node.js](https://github.com/dop251/goja_nodejs) | Adapt | P1 | Node-style require and selected modules; not full Node. |
| [Sobek](https://github.com/grafana/sobek) | Benchmark | P0 | Goja fork; experimental ESM; compare engines. |
| [moejs](https://github.com/Calcium-Ion/moejs) | Benchmark | P2 | Early Go JS engine; verify conformance and security claims. |

## Full-stack communication and lifecycle

| Donor | Role | Priority | Purpose / limits |
|---|---|---|---|
| [chi](https://github.com/go-chi/chi) | Reuse | P1 | HTTP routing and middleware; standard net/http first. |
| [Coder WebSocket](https://github.com/coder/websocket) | Reuse | P1 | WebSocket transport candidate. |
| [Gorilla WebSocket](https://github.com/gorilla/websocket) | Benchmark | P1 | Mature WebSocket alternative. |
| [Connect-Go](https://github.com/connectrpc/connect-go) | Reuse | P1 | Typed RPC and streaming contracts. |
| [Centrifuge](https://github.com/centrifugal/centrifuge) | Reuse | P2 | Optional realtime messaging/subscriptions. |
| [Dexie](https://github.com/dexie/Dexie.js) | Benchmark | P2 | IndexedDB interop fixture. |
| [Workbox](https://github.com/GoogleChrome/workbox) | Reference | P2 | Optional service worker caching and offline patterns. |

## Developer experience

| Donor | Role | Priority | Purpose / limits |
|---|---|---|---|
| [Cobra](https://github.com/spf13/cobra) | Reuse | P0 | Unified CLI. |
| [fsnotify](https://github.com/fsnotify/fsnotify) | Reuse | P1 | Cross-platform watch service. |
| [Air](https://github.com/air-verse/air) | Reference | P1 | Server reload; not client state-preserving HMR. |
| [Staticcheck](https://github.com/dominikh/go-tools) | Reuse | P1 | Static analysis; compiler-specific lint separate. |
| [GoReleaser](https://github.com/goreleaser/goreleaser) | Reuse | P1 | Binary packaging and release automation. |

## Conformance and performance

| Donor | Role | Priority | Purpose / limits |
|---|---|---|---|
| [chromedp](https://github.com/chromedp/chromedp) | Reuse | P0 | Chromium testing from Go without external Node. |
| [Playwright](https://github.com/microsoft/playwright) | Benchmark | P0 | Chromium, Firefox, WebKit qualification; CI-only dependencies permitted. |
| [Test262](https://github.com/tc39/test262) | Benchmark | P0 | ECMAScript engine conformance; not native Go semantic parity. |
| [Web Platform Tests](https://github.com/web-platform-tests/wpt) | Benchmark | P0 | Browser API conformance fixtures. |
| [JS framework benchmark](https://github.com/krausest/js-framework-benchmark) | Benchmark | P1 | UI operations and memory; add real application workloads. |
| [axe-core](https://github.com/dequelabs/axe-core) | Reuse | P1 | Automated accessibility tests; add manual tests. |
| [Lighthouse](https://github.com/GoogleChrome/lighthouse) | Benchmark | P1 | Lab browser audit. |
| [web-vitals](https://github.com/GoogleChrome/web-vitals) | Reuse | P1 | Optional real-user performance metrics. |

## Security and supply chain

| Donor | Role | Priority | Purpose / limits |
|---|---|---|---|
| [OSV-Scanner](https://github.com/google/osv-scanner) | Reuse | P0 | Go/npm dependency vulnerability scanning. |
| [govulncheck](https://github.com/golang/vuln) | Reuse | P0 | Go vulnerability reachability analysis. |
| [gosec](https://github.com/securego/gosec) | Reuse | P1 | Go source analysis. |
| [Syft](https://github.com/anchore/syft) | Reuse | P0 | SBOM generation. |
| [go-licenses](https://github.com/google/go-licenses) | Reuse | P0 | Go licensing report; JS and data license audits separate. |
| [bluemonday](https://github.com/microcosm-cc/bluemonday) | Reuse | P1 | Server HTML sanitizer. |
| [DOMPurify](https://github.com/cure53/DOMPurify) | Reuse | P1 | Browser HTML sanitizer; supplement contextual escaping and CSP. |

## First qualification sprint

1. Pin GopherJS, GoESM, GoScript; record GoESM as blocked if its upstream is inaccessible. Do not substitute a fork as evidence of upstream behavior.
2. Run identical fixtures in native Go, standard Go/Wasm, each no-Wasm compiler and hand-written JavaScript. Validate semantics for integer precision, pointers, interfaces, nil, panic/recover, generics, callbacks, strings, goroutines, channels, timers, scheduling, and supported stdlib.
3. Build a browser counter, large list, async Fetch and storage fixture; import npm ES modules with typed wrappers. Test errors, exceptions, main-thread latency, focus, accessibility, and cross-browser behavior.
4. Measure compressed bundle size, cold startup, steady execution speed, peak memory, first/incremental build times, source maps, debugging quality and reproducibility. Record hardware, versions and raw results.
5. Select compiler only after audit. Generate a versioned browser SDK from pinned WebIDL + MDN data. Prototype local reactivity and server rendering/hydration, keep server-driven mode distinct.
6. Resolve npm packages reproducibly. Build lockfiles, content hashes, offline cache, safe archive extraction, deny install scripts by default, reject unsupported native addons, record license notices and SBOM. Do not trust an embedded JS VM alone as a security boundary.
7. Build qualification application with SSR, no-JS fallback, client hydration, routing, typed RPC, dynamic import, npm library bridge, realtime update, browser storage and CSP. Verify no mandatory Wasm or Node/npm for the default build/run profile. Run browser and accessibility tests.

## Gaps that need original integration
- Compiler compatibility policy and browser-safe standard library subset.
- TS declaration-to-Go wrapper generator: unions, optionality, promises, callbacks, opaque JS handles, lifetimes; package capability classification.
- Unified Go CLI, routing, rendering and runtime lifecycle; state/DOM ownership, SSR hydration, server/client boundary and framework-independent adapters.
- Deterministic, secure npm package installer and package-level license/provenance; existing resolver and bundler are not complete installers.
- Upstream synchronization, diagnostics, cross-runtime conformance, reproducibility, documentation, releases and user onboarding.

## Evidence notes
Project/package links are documentation sources. GoESM publishes 898/961 runnable native Go compiler fixtures matching; not full conformance. GoScript reports Brotli-compressed bundle sizes, not performance speed. TailwindGo test claims and embedded Tailwind equivalence require reproduction. These are candidates: no repository was cloned, modified, compiled or benchmarked during this pass. No license approval or adoption is implied.
