# EXP-044 | Writing float32 results over 64-bit inputs
ForX Go Web Platform · 20 December 2026, 16:25 Israel · C1, I1, GO-57

## Use the explicit operation

Keep the original type and conversion path through code generation. For one private fixed ArrayBuffer, compact(buffer, sourceByteOffset, destinationByteOffset, count, signed, mode) behaves as if all inputs had been read before any write. Use 'direct' for float32(x) and 'via' for float32(float64(x)). Both offsets are in bytes and may be unaligned. The operation consumes the overlapping source. Never replace a Go loop whose later reads intentionally see earlier writes, an observable callback sequence or storage with live aliases. Preserve a copy or reject unsupported ownership. No primitive here enforces exclusive application ownership.

Load bridge.js as a classic script in an isolated test page. The function has no imports or dependency on Node, npm, BigInt or Wasm. For example, on a little-endian host

    const b = new ArrayBuffer(32)
    const v = new DataView(b)
    for (let i=0;i<4;i++) v.setUint32(8*i,i+1,true)
    compact(b,0,8,4,false,'direct')
    console.log(Array.from(new Float32Array(b,8,4)))

The result is [1,2,3,4]. Forward processing corrupts the second input. Reverse processing corrupts the third. With this contract, widening, mixed strides, shared memory, resizable storage and user callbacks require separate designs. Only writes within the declared destination are allowed.

## Why the traversal works

Relative to the source start, read i occupies bytes [8i,8i+8) and write i occupies [d+4i,d+4i+4), where d is the destination offset minus the source offset. For nonempty input clamp floor(d/4) to the index range to get p. Read both words before each write. Visit p down through 0, then p+1 up through the last element.

When 0 ≤ d < 4n, write p fits inside read p. For i below p the write starts at or above 8i and ends no later than the end of read p. Thus any touched records above i have already been read. For i above p the write ends at or below 8i+8 and all earlier records are already consumed. Negative d gives the ordinary forward order. With d ≥ 4n the reverse order never reaches an unread lower record. The adapter uses a constant number of scalar temporaries. This is a source-level storage argument. No engine heap, GC or throughput reduction was measured.

## Why direct and staged differ

The high 32-bit word carries the sign for signed inputs. The low word is unsigned. Forming hi × 2^32 + lo performs the intended binary64 rounding for the staged operation. It is also exact for the small direct path. For larger magnitudes, divide into a floor quotient by 2048 and a remainder. Force the quotient odd when the remainder is nonzero, then restore scale. The quotient fits exactly within binary64 precision, including the negative endpoint. The low-word operation never bitwise-truncates the high word.

Above this threshold, float32 halfway points are multiples of 4096. A nonzero remainder replaces the input with the odd multiple of 2048 inside the same 4096-wide interval, preserving its side of every midpoint. Exact ties are unchanged. DataView.setFloat32 performs the final rounding. An ordinary Float32Array.set from BigUint64Array throws for differing content types on both engines.

## Reproduction

From a clean extraction run `sh replay.sh ../run` with a new output directory. Tested on Linux x86-64 using Python 3.12.16, GCC 14.2.0-19 at -O0 and -O2, Node 24.24.0 / V8 13.6.233.17-node.66, bundled Acorn 8.19.0 for whitespace removal only, libjavascriptcoregtk-4.1.so.0 / JavaScriptCore 2.54.3 and GNU sha256sum. No dependency installation or network. Use trusted fixtures only. engine.py uses the JavaScriptCore C API. The lab disables WebAssembly in both engines. Tests use BigInt for the archived expression only. The short file has whitespace and comments removed. No optimizing minifier was run.

generate.py independently computes round-to-nearest, ties-to-even using integer quotients and remainders. Each little-endian row has eight input bytes then four direct and four staged reference bytes. Seed 44122026 generates extrema, midpoint neighbors, shift boundaries and random values. It excludes the 2,016 archived integers. Rates on this targeted set do not estimate prevalence. The two outputs of the archived GoESM v0.0.1-beta.9 excerpt use the same expression. Its invocation uses test shims for the return slot and bit reader. The original full browser build and native Go 1.27.3 observations in seed/ are from [EXP-030]([private Drive link removed]), archive SHA-256 50bdad508757043b8bd94a48315da420e83ff8f75adf2d933e8c78ba4e0b1a86. The generator verifies the archived direct, staged and helper output for every row. No compiler was rebuilt.

## Observations per engine and source form

* Reference and GCC agreed on both conversions for 60,144 integers. The excerpt missed 672 archived and 899 new direct words, with no staged error. Using the direct result for both paths instead broke 1,571 staged words. The prototype missed zero on either path.
* The 23,372 layouts count signedness and mode separately. For lengths 0–30 every integer displacement from −4n−2 through 8n+2 was covered. Six larger lengths through 4,096 used 18 probes each. Address-based direction selection failed 7,050 layouts. Both single directions failed in 6,107. Pivot and snapshot produced zero errors against the independent expected bytes. The V8 run rejected 18 invalid calls and JavaScriptCore rejected 17. SharedArrayBuffer was unavailable in the latter context.
* The EXP-040 grid size was reused with synthetic integer data cycling over 8,192 values per sign. In each of four cases, 1,050,625 words matched and all surrounding bytes survived. The 4,202,500-byte output sits within the original 8,405,000-byte buffer. A full source snapshot allocates an extra 8,405,000 payload bytes. The prototype has no such copy. The backing buffer remains its original size. These are CPU-side tests with no GPU upload, actual scene or browser playback.

raw/results.json records all counters and first discrepancies. raw/pilot.txt preserves the original archive-normalization failure. Next run `GOTOOLCHAIN=local GOPROXY=off go run native.go ../run` on approved Go SDKs, then lower this explicit operation through GoESM before type information disappears. Compare optimized output across browser engines with actual uploads and competing work. Reject one wrong bit, overwritten guard, changed Go evaluation order or an accepted unsafe buffer. Keep ordinary Go loops and shared storage out of this optimization.

## Prior art

[Go runtime split-word conversion](https://go.dev/src/runtime/vlrt.go#L61), [Go conversions](https://go.dev/ref/spec#Conversions), [ECMAScript typed-array copies](https://tc39.es/ecma262/multipage/indexed-collections.html#sec-settypedarrayfromtypedarray), [DataView writes](https://tc39.es/ecma262/multipage/structured-data.html#sec-setviewvalue), [NumPy overlap handling](https://numpy.org/doc/stable/reference/ufuncs.html). Existing techniques include retaining discarded bits and treating overlapping operations as if inputs were independent. No priority or novelty claim.
