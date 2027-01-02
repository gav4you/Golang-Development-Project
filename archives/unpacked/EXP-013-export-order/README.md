# EXP-013 | Package export order and browser profiles
ForX Go Web Platform • 17 December 2026, Israel • D1 and I1 remain open

## Decision
Preserve manifest order when resolving exports. Keep the signed or integrity-checked package bytes separately. Scope cached resolution by artifact digest, manifest digest, resolver revision, requested subpath, import kind, role and effective condition set. Record the selected runtime and declaration paths and verify their contents independently. Reject unsupported or ambiguous manifests before caching. Do not treat an absent declaration as a verified typed binding.

## Evidence
The first existence check failed at @isaacs/fs-minipass 4.0.1. The expanded probe records missing files instead of stopping there. Node 24.24.0 supplied the ESM resolver for every comparison. Of 143 local package directories under npm 11.21.3, 33 specified exports and all 33 had distinct raw manifest SHA-256 hashes. The table counts changed root choices after recursive ASCII key sorting.

| Active conditions besides default | 33 installed manifests | 10 synthetic controls |
|---|---:|---:|
| browser, import, module | 0 | 5 |
| browser, import | 0 | 4 |
| browser, import, types | 25 | 5 |
| node, import, module-sync, node-addons | 2 | 4 |
| node, import, module-sync, node-addons, browser | 1 | 5 |

All 25 changed declaration candidates went from .d.ts to JS or MJS. Those 25 declaration files were absent in this bundle. All original browser runtime paths existed. Presence checks test path existence only. This local distribution says nothing conclusive about separate registry tarballs, actual TypeScript resolution or compatibility.

Two controls with opposite key order sorted to identical bytes but selected different runtime files. A third changed from an unexported root to ./general.js. The tagged array of ordered pairs preserved all 215 original outcomes (including errors) across 43 fixtures and five profiles. Reversing active condition order had no effect. Scope checks exercised condition membership, subpath and the opposite-order controls. This is a prototype of the order-sensitive part of a cache key. Authenticating artifacts and binding content to the key remain open.

For supports-color 10.2.2 the browser profile selected ./browser.js. Both the host and host with browser added chose ./index.js. Two additional direct Node processes without hooks confirmed the host results. With lru-cache 11.5.1, the host target lost its node/ directory on sorting. Three full rechecks matched the saved results byte for byte.

## Replay
Use a trusted offline Node 24.24.0 installation for the lab only. No package installation, network, vendor execution or Wasm is needed. The product has no new runtime or build requirement.

- Run sh verify.sh from this directory on Linux to check file digests and resolve the 33 captured export projections and ten controls. The archive carries recorded presence observations and manifest fingerprints. This mode recomputes branch selection only.
- To independently recheck package files, run sh verify.sh /absolute/path/to/lib/node_modules/npm using the same npm distribution. The script also checks both unhooked host processes. A different bundle or Node version can yield a comparison failure. Run node experiment.mjs /absolute/path/to/lib/node_modules/npm to inspect a new sample separately.
- Run GOTOOLCHAIN=local GOPROXY=off go test manifest_test.go with a trusted Go SDK for the three flat JSON witnesses. This follow-up has not been compiled or run. The file is deliberately limited to objects with import and default.
- results.json contains per-case paths, errors, hashes and observations. vectors.json carries only the metadata needed for replay. Synthetic target files are intentionally never created. Each resolution uses a temporary package manifest with the root export field and no package implementation. The script removes the temporary directory.

## Interpretation and prior art
[Node package conditions](https://nodejs.org/api/packages.html#conditional-exports) specify key priority. [Node hooks](https://nodejs.org/api/module.html#customization-hooks) allow explicit condition profiles. [ESM resolution](https://nodejs.org/api/esm.html#importmetaresolvespecifier) can return a path even if a file is absent. Node reference pages consulted at v26.15.0. The measured resolver was v24.24.0.

[Go encoding/json v1](https://pkg.go.dev/encoding/json#Marshal) sorts map keys. [RFC 8785 §3.2.3](https://www.rfc-editor.org/rfc/rfc8785.html#section-3.2.3) also sorts object properties. The sort arm models that single operation for ASCII keys. Neither Go nor a full JCS implementation ran. The model assumes unique keys and ordinary non-index condition names. Duplicate names can be lost at JSON.parse time.

[esbuild](https://esbuild.github.io/api/#conditions) and [resolve.exports](https://github.com/lukeed/resolve.exports) already address condition selection. The browser profiles approximate condition membership only. No bundler, browser field remapping or browser loading was tested. The types profile stops before [TypeScript extension substitution and fallback](https://www.typescriptlang.org/docs/handbook/modules/reference.html#packagejson-exports). No claim of novelty.

## Next disproof
Run a Go decoder using ordered tokens against these vectors, with pinned esbuild and TypeScript traces on complete integrity-checked packages. Exercise missing files, duplicate keys, wildcard subpaths and ESM versus require. Reject if a supported branch diverges from its corresponding reference, a denied root opens, a missing declaration earns typed status or a warm cache reuses an incompatible artifact.
