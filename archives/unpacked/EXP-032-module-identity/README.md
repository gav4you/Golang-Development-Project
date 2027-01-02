# EXP-032 | Which copies of a package should share state?
18 December 2026, 19:25 Israel · D1 and I1 · ForX

## Decision
Separate storage by digest from execution by resolved module identity. Preserve the dependency edges selected for each instance and the resolver's symlink policy. Keep identical factories separate unless a transformation is known to preserve observable identity. In particular, preserve a distinct tagged-template expression for each original site in each distinct module. Block this optimization on unsupported syntax. There is no claim of novelty, security isolation or general equivalence.

## Replay
Linux 6.18.64 x86_64, Node 24.24.0 (V8 13.6.233.17-node.66, zlib 1.4-02826db), Python 3.12.16, libjavascriptcoregtk-4.1.so.0 version 2.54.3. Use a temporary filesystem supporting local hard and symbolic links. From this directory run sh replay.sh. No network or installation. The scripts are test-only. Generated classic JS uses a private synchronous module table, no external loader, eval, npm or Wasm. Node VM tests disable string and Wasm code generation. JavaScriptCore runs the generated code without a browser. The VM is not a security sandbox. Only reviewed test packages are inputs.

The original v0.2 kit separates language and API fixtures. This adds an independent package test. EXP-013 was replayed against the local npm 11.21.3 tree, including its 215 ordered choices and live file checks. Here the root target is fixed to debug/src/browser.js to isolate identity after resolution. vendor contains debug 4.4.3 and ms 2.1.3 copied from that npm tree, with their MIT notices in debug/LICENSE and ms/license.md. SHA256SUMS covers every input and output. Digests describe local files, not registry authenticity.

## Two consumers
lab.mjs creates seven layouts for two callers using identical package bytes. Compare Node require under default and --preserve-symlinks. The reference explicitly selects the browser file and tests export equality, the child function identity, repeated import stability, ms output and both consumers' namespace filters after A enables course:a and B enables course:b. DEBUG and web storage are disabled. Sharing externally persisted settings is outside scope. No third-party install scripts run.

Shared parent, separate copies, hard links, package symlinks, separate parents with a shared child, aliased parent with local child, and separate parents with an aliased child exercise different sharing. raw/{default,preserve}/results.json contains root-relative reference paths, results, sizes and generated filenames. The prototype independently walks these three known files and two require edges. It does not implement the general Node resolver. It embeds functions once or repeatedly and builds a separate dependency table. Every output is evaluated in V8 and replayed in a fresh JavaScriptCore context (raw/jsc.json).

| Policy for live module instances | Disagreements out of 14 |
| --- | ---: |
| Resolved file, separate code per instance | 0 |
| File SHA-256 | 10 |
| Device and inode | 5 |
| Always follow symlinks | 3 |
| Separate by top-level caller | 7 |
| Resolved file, shared code per digest | 0 |

These are intentionally distinct layouts, not field frequencies. The digest arm caused B to inherit A's filter in the copies case. The caller arm missed intentional sharing. An inode merged two hard links. The correct identity depends on the chosen runtime. A logical build record should use reproducible graph IDs rather than host absolute paths.

For separate copies the duplicate and shared-code arms emitted respectively 32,736 and 16,583 decoded bytes, 5,848 and 5,633 gzip bytes at level 9. Thus 16,153 fewer source bytes saved only 215 compressed bytes. The incorrect single-instance arm used 5,625 gzip bytes. All numbers cover generated JS only, excluding transport, separate license files and build reports.

## Counterexample to sharing the code
tags.mjs writes two actual identical CommonJS modules, each with two strict-mode tagged templates having identical text. The tag checks frozen cooked/raw arrays and substitution values, and remembers the initial owner of each strings array using a WeakMap. Calls visit A0, A1, B0 and B1 twice. Native Node and duplicated code produce four site objects. Separate exports from a shared function produce two. Creating a fresh closure also produces two, so B receives A's labels. A single distinct helper per copy still merges its two internal sites. Keeping one expression per copy per original site restores all eight labels and four identities in V8 and JavaScriptCore. See raw/tags. This is a hand-built transform for two direct tags. It does not cover methods, receiver binding, arbitrary substitutions, minifiers, reflection or source maps.

ECMAScript 2027 draft §13.2.8.4 associates an array with a parse node in a realm. Lit's template cache is related prior art using strings-array identity. No defect in Lit is alleged or tested. Node documents filename caching and the symlink switch. esbuild documents its own symlink setting.
* https://tc39.es/ecma262/multipage/ecmascript-language-expressions.html#sec-gettemplateobject
* https://github.com/lit/lit/blob/main/packages/lit-html/src/lit-html.ts
* https://nodejs.org/api/modules.html#module-caching-caveats
* https://nodejs.org/api/cli.html#--preserve-symlinks
* https://esbuild.github.io/api/#preserve-symlinks
* https://github.com/debug-js/debug/blob/4.4.3/src/common.js

Next compare pinned esbuild output before and after minification with native and generated results. Change symlink policy in a warm build and include receiver-sensitive tags. Reject one unintended state merge or split, changed identity, stale binding or lost receiver. No Go SDK, TypeScript, esbuild, browser or live deployment result here. Retain EXP-013's separate declaration and branch verification.
