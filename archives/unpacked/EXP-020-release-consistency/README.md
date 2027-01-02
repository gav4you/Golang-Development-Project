# EXP-020 | Can an upgrade silently lose the API response limit?
17 December 2026, 14:30 Israel • ForX Go Web Platform • D1 remains open

## Decision
Extend EXP-013's build-time file checks through loading. Bind the entry, every deferred import and each worker to an immutable release. Generate a manifest of resolved URLs and digests from the selected files. Check the bytes delivered to the loader against a trusted manifest wherever the platform supports it. Keep supported versions available while old clients drain. On a missing or mismatched module, preserve edits and offer a clean reload without silently switching versions or retrying writes.

## What failed
Hypothesis under test: a new entry URL and an exact SHA-256 check of the selected transport just before import suffice to preserve its 64-byte response limit. All 11 preflight reads in each configuration matched. Two independent failures falsified the hypothesis.

1. Warm upgrade in one realm. We imported the old transport first. Even though a second read still matched the new hash, a new entry with a different query reused the old module object. In the HTTP trace there was only one module request for that transport. The new caller accepted 65 and 1,024 bytes. Giving the entry its own directory while resolving the transport via ../shared/api.mjs produced the same failure.
2. Late rollback. We loaded the new entry and verified the transport, restored the prior release, then triggered the first import. Both shared URL designs loaded the old bytes. The two files are authentic copies of prior lab fixtures. No hash collisions or modified source code were needed.

| Layout | Cold load | Warm upgrade | Late rollback |
| --- | --- | --- | --- |
| Only entry query changes | Limit held | Lost | Lost |
| Release directory with one shared dependency | Limit held | Lost | Lost |
| Both files under the release digest | Limit held | Held | Held |

The table reports behavior on both oversized inputs. All three layouts accepted 63 and 64 bytes whenever a module loaded. Responses were uncompressed ASCII JSON strings including the two quote bytes. No throughput or memory measurement was attempted.

**Disproof of path naming alone.** Overwriting the content under the supposedly immutable URL after verification lost the limit again. The HTTP loader checking the exact source buffer against its pinned digest rejected that substitution before evaluation. Purging the file caused a load error in every configuration. Neither outcome demonstrates user recovery. The lab enforces digests only on the whole-graph arm. Each digest directory is SHA-256 over the fixture's fixed-order JSON record of entry hash, relative edge and API hash. This lab assumes trusted manifest input and a trusted entry selection. Authenticity, freshness, key rotation and authorization of rollbacks remain untested.

## Replay and receipts
From the extracted exp020 directory run `sha256sum -c SHA256SUMS` and `node verify.mjs`. Node 24.24.0 with V8 13.6.233.17-node.66 served as lab tooling. No packages, Wasm or external requests are needed. No Node dependency is proposed for the product. Each scenario uses its own path, with updates inside that path in the same JS realm.

- `node run.mjs` produces results.json on stdout using native file imports and loopback payloads.
- `node run.mjs --http` produces http.json via an isolated client and a custom Node module hook. Every HTTP response carries Cache-Control no-store. The fetches array lists module requests and source digests, excluding explicit inspection reads and payload requests. A null digest marks a missing file.
- `node run.mjs --check` produces checked.json with load-time checking on the whole-graph arm. The same 27 module requests occurred. Only the overwritten case changed. Three further fresh processes per configuration reproduced each output byte for byte. See repeat.txt and verify.mjs. The HTTP and file trials use the same engine. A preliminary same-process HTTP loader stalled before the first module arrived. We separated server and client and corrected two startup errors before recording results.

Inputs copied verbatim from api.mjs in Go_Web_Lab_Kit_v0.2.zip (legacy.mjs) and exp009/api/api.mjs in EXP-009-zero-gap-review.zip (bounded.mjs). Their two hard-coded checksums in run.mjs are verified before the experiment. Entry modules and upgrade sequences are synthetic. The legacy function ignores maxBytes. These are experimental transports, with no claim of a deployed defect.

## Next disproof
Run `node run.mjs --browser` and open the printed local URL in one tab. Save the JSON and stop with Ctrl+C. Start afresh and append ?integrity to the newly printed URL for the HTML import map variant. Run sequentially. We syntax-checked the page script and verified all 20 generated map entries over loopback. No browser ran. Collect network and console evidence for each failed load. A TypeError alone cannot distinguish a policy block from other load failures. Test module workers separately, then repeat through a service worker and with a stale open tab during rollback. Reject a wrong module, accepted oversize response, rejected in-budget control, silent fallback, lost edit or replayed write. A missing file must lead to visible recovery. Do not infer worker protection from a document import map.

## Primary sources and prior art
Consulted 17 December 2026. This applies established deployment and update techniques to the ForX fixtures.

- [HTML Living Standard, 17 December 2026](https://html.spec.whatwg.org/multipage/webappapis.html#module-map) keys modules by request URL and type. [Integrity resolution](https://html.spec.whatwg.org/multipage/webappapis.html#resolve-a-module-integrity-metadata) looks up metadata by URL.
- [Node ESM URLs](https://nodejs.org/api/esm.html#urls) and [module customization hooks](https://nodejs.org/api/module.html) document the lab mechanisms. ESM documentation v26.15.0, runtime version above.
- [The Update Framework 1.0.37](https://theupdateframework.github.io/specification/latest/) separates snapshot consistency from rollback protection. This fixture implements neither TUF nor a signed updater.
- [webpack caching](https://webpack.js.org/guides/caching/), [Vercel skew protection](https://vercel.com/docs/skew-protection) and [Vite load errors](https://vite.dev/guide/build.html#load-error-handling) describe hashed assets, deployment pinning and deleted chunks respectively.
