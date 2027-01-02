# EXP-018 | Distinguishing two Go conversions in JavaScript
ForX • 17 December 2026 • C1 and I1 remain open

## Decision
Keep the source conversion sequence in the compiler. For a runtime int64 or uint64 still held exactly, test the helper in lower.js for a direct float32 conversion. Preserve ordinary Number conversion followed by Math.fround for an explicit float64 intermediate. Never store a large integer in a JS Number and expect this helper to recover discarded bits. Retain string IDs on API boundaries. Keep world coordinates and clock ticks exact until a local origin is subtracted where the application allows it. This test does not measure visual or playback quality.

## Reproduced
The original lab kit's 22-case manifest included signed and unsigned rollover but no paired 64-bit to float32 casts. baseline.json is its unchanged manifest. The added qualification directory is independent. The Python reference uses integer division, remainders and ties to even, with no floating conversion to compute expected bits. Compiled C on x86-64 matched this reference on both paths. V8 and JavaScriptCore agreed with each other on all results and both rejected six invalid inputs in the guarded helper.

| Distinct inputs | Cases | Number first errors against direct | Drop low bits without sticky flag | Sticky helper errors | Number first errors against staged |
|---|---:|---:|---:|---:|---:|
| Original anchors and power-of-two neighbors | 620 | 0 | 0 | 0 | 0 |
| Selected midpoint neighborhoods | 1,720 | 456 | 384 | 0 | 0 |
| Disjoint seeded random sample | 20,000 | 0 | 0 | 0 | 0 |

For 9007199791611905, the binary32 midpoint is 9007199791611904. Going through a JS Number loses the last unit, landing exactly on the tie. Direct rounding selects 0x5a000001, while going through binary64 selects 0x5a000000. The 456 discrepancies were each one adjacent binary32 step. Treating both expressions as direct would fail the explicit intermediate cases. These are differences between lowering strategies. Neither engine is alleged to violate ECMAScript.

## Why it works within this input domain
Below 2^53 the integer is exactly representable as a Number. Otherwise take the magnitude and shift right 11 bits to leave at most 53 bits. OR its low bit with 1 if any discarded bit was set. Convert that exactly representable integer to Number, multiply by 2048 and round once with Math.fround. Restore the sign. Binary32 midpoints at these magnitudes are multiples of at least 2^29. The reduced units are only 2^11 wide, and every midpoint has an even reduced index. A discarded nonzero tail therefore cannot create a false tie or cross a midpoint. Exact ties remain exact. The shortcut is specific to these widths.

The follow-up C sweep took one deliberately failing neighbor per binary32 midpoint for exponents 53 through 63 inclusive. Across 92,274,688 constructed unsigned probes the volatile binary64 route always differed, and direct and sticky reductions matched the predicted endpoint. This is a separate C test. It does not exhaust the integer domain, execute that many JS cases or estimate frequency. The original Python reference, two JS results and C controls reproduced across three runs. vectors.csv contains decimal integers as text and binary32 bit patterns as unsigned decimal words. Read x as text to avoid spreadsheet rounding.

## Replay
Run sh verify.sh with Python 3.12.16, JavaScriptCoreGTK 2.54.3 (libjavascriptcoregtk-4.1.so.0), Node 24.24.0 / V8 13.6.233.17-node.66 and GCC 14.2.0 on x86-64 Linux. Exact archive comparison includes versions. To investigate a different engine, run the individual commands in verify.sh and compare the vectors. No network or npm packages are used. Node, Python and GCC are laboratory tools only. The helper uses ordinary JavaScript BigInt without Wasm.

## Next disproof
The original native runner found no Go SDK. No Go fixture, browser or donor compiler was run. With a trusted SDK on PATH run python3 qualify.py on amd64 and arm64, then compile the same module with each pinned donor, retaining diagnostics, target version and raw output. The manifest's expected output is a prediction. Inspect any native difference before scoring. Reject silent loss of a bit, collapse of a direct and staged pair that should differ, or acceptance of an already rounded Number as an exact integer. Unsupported paths need an explicit diagnostic. Test typed-array writes separately.

## Primary references and prior art checked 17 December 2026
- [Go language specification go1.27, nonconstant numeric conversions](https://go.dev/ref/spec#Conversions_between_numeric_types). Destination precision is part of the conversion.
- [Go compiler SSA, uint64Tofloat](https://go.dev/src/cmd/compile/internal/ssagen/ssa.go#L5932). One lowering path preserves the low bit when reducing an unsigned integer. This fixture uses a different 11-bit reduction to accommodate the JS Number boundary.
- [ECMAScript draft §21.3.2.17](https://tc39.es/ecma262/multipage/numbers-and-dates.html#sec-math.fround) specifies round-to-nearest, ties-to-even for Math.fround. [JavaScriptCore evaluation](https://webkitgtk.org/reference/jsc-glib/stable/method.Context.evaluate.html) provided the second engine.
- [Boldo and Melquiond, round-to-odd work](https://guillaume.melquiond.fr/doc/08-tc.pdf) addresses double rounding. No novelty claim.
