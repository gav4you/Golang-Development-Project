# EXP-030 • Which Go semantics survive a browser build?

18 December 2026, 09:20 Israel. ForX Go Web Platform • C1 and I1. Follows EXP-006 and EXP-018.

## Decision

Keep all three compilers experimental. Require separate direct and staged integer conversions and per-module loop behavior before selecting one. Start the next bounded interop test with GoESM because it handled both loop profiles and exposed ES modules in this test. No speed or broad compatibility ranking is implied.

## What changed

The original 22 inputs are from Go_Web_Lab_Kit_v0.2.zip (Drive MD5 af558cf15d3adef311003264eb22d239). Its unmodified runner matched all 22 on Go 1.26.12 linux/amd64. EXP-018's eight-pair native prediction matched with optimization on and off. The new matrix repeated both tests with Go 1.27.3 native, standard Go js/wasm as a lab control, and three actual JavaScript builds in Chromium 143.0.7499.0. No application Node/npm runtime was used. GoScript TypeScript was bundled via the standalone Go esbuild CLI. Page WebAssembly was masked and checked on JS paths. The browser used synthetic localhost responses through Playwright with unexpected requests rejected. No Pages, workers, performance or hardware qualification.

| Target | Common | Go 1.22 | Same loop declared 1.21 | Wrong direct casts, first set | Wrong direct casts, fresh set |
|---|---:|---:|---|---:|---:|
| Native and standard Wasm, each | 20/20 | 2/2 | 333 | 0 | 0 |
| GoESM v0.0.1-beta.9 | 20/20 | 2/2 | 333 | 456 | 672 |
| GoScript v0.6.9 | 20/20 | 2/2 | 012 | 456 | 672 |
| GopherJS v1.21.1 with Go 1.21.13 | 20/20 | 2 blocked | 333 | 456 | 672 |

The compiler executable for GopherJS was built with Go 1.26.12, then pointed to Go 1.21.13. The two Go 1.22 modules were rejected by the SDK during package listing, so no language test ran there. GoESM and GoScript required the newer Go SDK, preserved in the failed initial metadata probes and successful version records. Same source bytes under 1.21 and 1.22 differ in captured loop variable lifetime. GoScript's emitted loop used let even for the 1.21 fixture. Observed console fragments were concatenated without separators. This tests normalized output, not byte-exact I/O or scheduling. The harness allowed 250 ms after script evaluation and records page errors. Input and output fixtures are trusted local research data.

## Why a clean common suite was insufficient

Hypothesis: matching the manifest's integer cases preserves the distinction between float32(x) and float32(float64(x)). For x = 9007199791611905 the expected raw binary32 words are 5a000001 and 5a000000. Each JS build returned the latter twice. See excerpts and raw/*-f32_narrow.json. In total five of eight direct words differed on each compiler. The explicit intermediate remained correct.

The first sweep uses EXP-018's exact 22,340 integers, including 1,720 targeted midpoint probes. The programs return counts in order of total, distinct expected paths, direct errors, staged errors and repaired errors. The handwritten browser control writes a Number and an EXP-018 BigInt round-to-odd reduction into a Float32Array. All 456 control differences were at targeted midpoints. None appeared in 20,000 random controls. This is not a prevalence estimate.

The follow-up uses 2,016 disjoint inputs generated with seed 301218. Each of 32 midpoints per exponent 53–63 is probed one unit below, on and above the tie, with negative mirrors where representable. The programs receive magnitudes and signs only. Python checks all three output words per input against an integer quotient/remainder oracle outside the compiled program. Two builds produced identical observed words per target. The helper and explicit intermediate each had zero errors on both sets. The holdout deliberately includes one failing direction at each midpoint.

The portable Go helper in extra/hold/main.go adapts the existing EXP-018 technique. Preserve an exact integer, reduce magnitudes at least 2^53 to at most 53 bits by shifting 11 places and set the retained low bit if any discarded bit was nonzero. Restore scale by multiplying by 2048 before the float32 conversion. This keeps discarded information from creating a false halfway tie. Use only for direct casts from exact 64-bit integers. Never change an intentional float64 intermediate. No novelty claim. A compiler rewrite, cost, minification and other engines remain untested.

## Reproduce

Linux amd64, Go 1.26.12 as bootstrap with toolchain downloads enabled, Python 3.12.16, Playwright 1.62.0, a local Chromium executable matching host.txt. Use a fresh parent folder and an isolated lab. Compiler installs require Go module proxy and checksum database access. The ordinary product has no dependency on this lab. Run from the extracted exp030 folder.

    sha256sum -c SHA256SUMS
    python verify.py .
    python hold.py hold
    sh install.sh
    export CHROME=/absolute/path/to/chromium
    sh replay.sh ../fresh030

To repeat the initial native probes separately with Go 1.26.12 first on PATH, run GOFLAGS=-buildvcs=false python native.py and GOFLAGS=-buildvcs=false python qualify.py. The latter uses the original EXP-018 fixture. The experiment scripts regenerate the large input sources. Build paths, timings and generated hashes can vary. The comparison checks behavior. A successful verify.py reproduces known failures, not a passing compiler. Compiler output hashes, diagnostics and browser messages are in raw, wide, hold and repeatHold. Complete binaries and installed dependencies are not redistributed. versions.txt records compiler module sums and dependencies. The top-level module JSON files record source commits. The source excerpts are retained for diagnosis.

## Prior art and next disproof

GoESM's TestGolden already compares native and generated code. Berkeley SoftFloat documents round-to-odd and EXP-018 supplied the integer oracle and JS helper. This experiment applies those checks to emitted browser programs.

- https://go.dev/ref/spec#Conversions_between_numeric_types
- https://go.dev/blog/loopvar-preview
- https://www.jhauser.us/arithmetic/SoftFloat-3/doc/SoftFloat.html
- https://github.com/goesm-dev/goesm/tree/a509ac75df4ebc9d95ac3a9a611730229f0bc2b0
- https://github.com/s4wave/goscript/tree/0b9b0787847be1168b113087d3f1bd252352fdd6
- https://github.com/gopherjs/gopherjs/tree/c60e599cb24a9b47c5a11ada704aa1e573a869f2
- [private Drive link removed]
- [private Drive link removed]

Next test exported GoESM typed-array writes before and after minification on Chromium, Firefox and WebKit. Compare native bytes and a manual JS control. Reject a single wrong bit, collapsed staged cast, hidden Wasm dependency, changed callback or unreported unsupported case. Keep combined rendering, media, API and full dependency review open.
