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
