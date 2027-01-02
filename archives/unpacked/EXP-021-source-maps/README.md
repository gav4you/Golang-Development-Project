# EXP-021 | Which source file gets blamed for a JavaScript helper?
17 December 2026, 15:23 Israel • ForX Go Web Platform • Developer tooling, C1 and I1

## Decision
For the Go emitter, retain physical byte offsets and the exact source revision. Convert the prefix of each original line to zero-based UTF-16 units for our editor profile. Measure generated JS in UTF-16 independently. Place mappings directly at fault sites. Start every compiler-only region with a generated-column-only segment, including a line prefix following mapped code. Restore the Go mapping when user code resumes. Keep generated coordinates available. Treat nonpositive, out-of-range or unverified positions as unknown. Check the final bundled file and its matching map together.

## Experiment
Hypothesis: correct columns and a new generated line suffice to prevent a runtime helper inheriting a Go location. A competing strategy explicitly marks unmapped regions. We captured the first frame of new Error() from synthetic ES modules with and without Node stack remapping. No Go source was executed. Results measure our emitter model and these consumers only.

Inputs are the 22 unmodified main.go files from Go_Web_Lab_Kit_v0.2.zip (SHA-256 a95c033a919522d537aaa616bc3bd47c752c07342d3b4b2b4028f4e1fb3dc76d), renamed after fixture directories. Six extra copies of utf8.go substitute ASCII, Hebrew, combining, astral, joined and mixed strings. Each example runs in two layouts. A generated prefix precedes a probe assigned to the first fmt.Print token on the QUAL line. A generated helper on the same or following line precedes a probe assigned to the first fmt.Print token on the next line. Each map sees the identical JS and 224 top frames. Half must stay in JS. The other half must name the exact Go file, line and column. Python converts original byte positions and encodes VLQ. JS independently searches the actual source text and checks raw V8 positions. All stored coordinates are one-based.

## Observed mismatches
Each cell counts failures within its column. The last column measures uncompressed external map bytes. The source code is identical across rows.

| Map | Node stack wrong target /112 | Node stack false Go /112 | Mozilla false Go /112 | Node findOrigin wrong target /112 | Map bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| bytes | 12 | 111 | 28 | 112 | 1,231 |
| runes | 6 | 111 | 28 | 112 | 1,227 |
| units | 0 | 111 | 28 | 112 | 1,227 |
| guard | 0 | 55 | 0 | 112 | 1,367 |
| precise | 0 | 55 | 0 | 0 | 1,339 |
| bounded | 0 | 0 | 0 | 0 | 1,451 |

The first three use statement starts and vary only the original columns. Units uses UTF-16. Guard adds a one-field segment for the middle helper. Precise also moves mapped positions from the wrapper start to new Error(). Bounded adds the prefix guard. Node findEntry agreed with the stack. Mozilla source-map 0.5.7 stayed on the requested line, exposing only the 28 inline mistakes in the first three maps. Node also attributed 28 next-line helpers and 55 of 56 prefixes to Go. The first prefix had no preceding mapped position. In 27 cases the preceding mapping belonged to another fixture. The negative control was added after the intermediate design appeared sufficient without prefixes.

For array_copy.go/inline/prefix, bundle.mjs line 5 column 48, the precise map gave arithmetic.go line 11 column 14 on the stack. The separate findOrigin API reported arithmetic.go line 12 column −23. It produced 43 columns below one for this map when applying generated offsets to older mappings. This is an observation of Node 24.24.0. No general browser behavior or specification violation is inferred. The bounded map matched at all 224 probe positions across all four paths. Untested intermediate characters may still inherit mappings.

## Replay
Run from this directory with Python 3.12.16 and Node 24.24.0 (V8 13.6.233.17-node.66) as lab tools only. The proposed Go emitter requires no external Node, npm or Wasm. No network is used.

1. Run `sha256sum -c SHA256SUMS` and `python3 verify.py`. This regenerates all six maps and checks three runs with built-in Node readers against results.json.
2. To include the optional historical reader, run `python3 verify.py /absolute/path/to/source-map` with an already trusted source-map 0.5.7 package directory. Our environment resolved it from the Node installation. Its lib/source-map-consumer.js SHA-256 was 602ed548acb88f250fdc0e7b1573de5737d01085ed467d09d94945742186b9cc. The package is not redistributed. repeat.txt records three full replays.
3. For visual inspection use `python3 generate.py scratch` and `node --enable-source-maps scratch/units/bundle.mjs`, then repeat with bounded. The example directory contains the bounded variant. Only the locations are meaningful. The Go programs are independent compiler fixtures.

## Prior art and next disproof
- [Go token.Position](https://go.dev/src/go/token/position.go) counts columns in bytes from one. [gopls Mapper](https://go.googlesource.com/tools.git/+/master/gopls/internal/protocol/mapper.go) blob c7977cff2b73b2f97c105b454b454779f2884bdf converts byte positions for UTF-16 clients.
- [ECMA-426 draft, 14 December 2026](https://tc39.es/ecma426/) defines JS generated columns and one-field unmapped segments. Section 12.1 describes lookup using the last eligible position. Annex B.1 leaves language-neutral stack mapping outside scope. The original Go editor convention is a project choice.
- [Node source map API](https://nodejs.org/api/module.html#class-modulesourcemap) documentation v26.15.0 distinguishes zero-based entries from one-based origins. [Mozilla source-map 0.5.7](https://www.npmjs.com/package/source-map/v/0.5.7) supplied an independent historical reader. No novelty claim.
- [esbuild source maps](https://esbuild.github.io/api/#sourcemap) are the next composition test. Pin a compiler and bundler, compare direct output with a minified bundle, and capture real panic and helper locations in browser developer tools. Include async resumption, CRLF and Go line directives. Reject any wrong-file attribution, unmarked generated helper, invalid column or lost user target. No browser, donor compiler or bundler ran here.
