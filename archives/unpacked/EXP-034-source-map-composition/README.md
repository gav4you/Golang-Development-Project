# EXP-034 | Can a smaller map pass stack tests and still move the cursor?
ForX Go Web Platform · 19 December 2026, 00:25 Israel · C1, I1 and D1

## Decision
Keep explicit generated-only boundaries from EXP-021. After a second transform, retain even consecutive mappings to the same Go location if consumers can interpolate between anchors. In this fixture we could remove repeated unmapped entries within a line while keeping the first and every transition back to generated-only code. Never infer the matching debug record from the JavaScript digest alone. Bind the final JS, external map and ordered list of original logical paths and exact byte hashes to a release record. If the trusted build key is missing or fails verification, show the generated coordinates and withhold Go attribution.

## Reproduce
Run sh replay.sh from this directory on Linux x86_64, Python 3.12.16 and Node 24.24.0 (V8 13.6.233.17-node.66, Amaro 1.1.11). Node warns that its transform is experimental. No download or package installation. These are lab tools only. No new ordinary build or runtime dependency. All material is synthetic. Keep real source text and debug maps in private build storage.

The 22 original Go fixtures from the v0.2 test kit and generate.py are unchanged from EXP-021-source-maps.zip (SHA-256 934ae13608018cf16215e344339c1382ca03c4b459cead8849d0044ae4236779). That generator adds six text variants including Hebrew, astral and combining characters. The first map assigns synthetic Error probes to two Go print calls or marks helper regions unmapped. No Go program was compiled or executed. lab.mjs adds TypeScript annotations on the generated-only opening line, then calls Node stripTypeScriptTypes in transform mode with source maps. The second layout also uses CRLF and resumes after a top-level await. The second-stage transform and captured V8 stack frames are real. The first stage is a model. The two layouts reuse the same Go inputs.

## Test 1 | Composition
Each layout has 112 intended Go probes and 112 generated helper probes. Locations are one-based in frame reports. At "new Error()" the captured V8 frame points to "new". A second query at "Error", four UTF-16 units later, checks a different operation, SourceMap.findOrigin. This is a programmatic lookup, not a measurement of an IDE. The outer transform supplies both anchor points. Both refer to the same original Go position under the first-stage range rule. The full composed map is the equivalence reference for other columns, not independent ground truth.

| Map strategy | False Go helper frames per layout | Wrong stack targets per layout | Shifted Error-token lookups per layout | Raw map bytes, sync / async |
| --- | ---: | ---: | ---: | ---: |
| drop all generated-only segments | 111 | 0 | 0 | 1907 / 1908 |
| fence, collapse repeated destinations | 0 | 0 | 112 | 1689 / 1691 |
| full second-stage anchors | 0 | 0 | 0 | 3519 / 3527 |
| safe, collapse redundant unmapped entries only | 0 | 0 | 0 | 2249 / 2251 |

For arithmetic.go the synchronous before probe stayed at line 10 column 2 in the captured stack. The fence map returned column 6 instead of 2 at the next token. No stack-only assertion noticed it. The fence map changed 1,008 positions per layout against full. The safe variant preserved original source coordinates from findEntry and the result of findOrigin at all 23,528 tested UTF-16 positions across both layouts. This excludes newlines, end-of-line positions and the map URL trailer. No general proof for other encoders or source-map readers. The safe label applies only to this fixture.

## Test 2 | Same script, different source
Within each layout, A is the initial revision. B inserts a comment line before each Go file, shifting the inner map by one line. C changes B's line endings to CRLF. The emitter model emits the same JS bytes in all three. B with A's map produced 112 wrong lines per layout with no JavaScript hash mismatch. B and C have identical map bytes and valid coordinates, but all 28 source hashes differ. This last case is a byte-provenance discrepancy, not a wrong-line claim.

audit.py uses the externally supplied manifest key and recomputes SHA-256 over the exact script, map and each original source. It is a closed fixture verifier, not a signing protocol. The key must come from a trusted release record, not the artifact being checked. A selector without the key returns no mapping. The matrix covers six target records × six scripts × six maps × six source sets. Direct byte equality defines the oracle. Of 1,296 combinations, 60 have the right content. Checking script only accepts 588 wrong sets, checking script and map accepts 120, checking the complete tuple accepts none and discards no correct sets. Thirty additional swapped manifest tests failed closed. Counts are exhaustive for these six artificial records only.

results/composition.json and comparison.json hold aggregate results. In each revision folder app.mjs.map is the safe map. The A folders retain every competing map and frame list. The stale-frame captures, input TypeScript and original outer maps are under results. selection.json records the separate verifier results. Exact artifact hashes are in SHA256SUMS.

## Prior work and next gate
* https://tc39.es/ecma426/ — one-field unmapped segments and source map lookup. The editor contract here is our test criterion.
* https://nodejs.org/api/module.html#modulestriptypescripttypescode-options — transform and map generation. https://nodejs.org/api/module.html#sourcemapfindoriginlinenumber-columnnumber — consumer API.
* https://docs.sentry.io/platforms/javascript/guides/wasm/sourcemaps/troubleshooting_js/debug-ids/ — prior art for associating scripts and maps. The JS-only comparator is our own control, not a test of Sentry.

Next capture real Go compiler maps before and after pinned esbuild minification and replay fault and neighboring-token lookups in browser developer tools. Reject one changed source coordinate against the uncompressed map, helper attributed to Go, cross-release mismatch or missing target. No esbuild, donor compiler, browser, release service or IDE was exercised. The probe only inspects the top stack frame, not a full asynchronous call chain.
