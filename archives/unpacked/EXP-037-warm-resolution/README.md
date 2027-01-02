# EXP-037 | When can a warm build reuse a package?
ForX Go Web Platform · 20 December 2026, 00:27 Israel · D1 and I1 · extends EXP-032

## Build decision
A cached result needs evidence of how the loader selected each file. Save the earlier candidates that failed, the lookup policy and each file identity the policy uses. Bump the cache schema whenever that evidence changes. Compare the resolved graph with the approved graph before releasing. Reject any unapproved change. An inventory of source hashes alone cannot establish the edges.

This is a test of a proposed rule. Go implementation, live watchers and browser qualification remain open.

## Reproduce offline
From this directory run `sh replay.sh` on Linux with symlinks, sha256sum, diff, Python 3.12.16, Node 24.24.0 (V8 13.6.233.17-node.66) and libjavascriptcoregtk-4.1.so.0 2.54.3. Tested Linux 6.18.64 x86_64. The script checks input and output hashes, builds in temporary directories and compares every recorded file. For a separate run use `python3 -B test.py /path/to/new-directory`. Keep assertions enabled. No installation, network or lifecycle scripts. Node is the independent test oracle. The JS outputs use a private module table with separate factories by resolved identity and run in JavaScriptCore with WebAssembly disabled. No Node, npm or Wasm dependency is proposed for ordinary builds or runtime.

The vendor directories contain the actual ms 2.1.3 files from EXP-032 (npm 11.21.3 tree) and ms 2.0.0 from the local debug 2.6.9 dependency tree. Each includes index.js, package.json and its MIT notice. Hashes identify these inputs locally. Registry provenance was not verified. Use only these reviewed fixtures.

## Hypothesis and controls
Can rechecking the observations made during resolution match a clean build while ignoring unrelated edits? A and B point to the same plugin by symlink. C keeps a legacy copy of ms. Run 16 layouts with default real paths and preserved symlinks. Each cold graph must match a separate Node process in resolved paths, plugin and child identity, and results for 2000, '1w' and -2000. The probe maps undefined to JSON null. Repeat the build in another root. The full layout generator and assertions are in test.py.

The 992 ordered pairs cover every distinct start and end among the 32 configurations. On a cache hit compare the prior result with the clean destination. On a miss use the precomputed clean result. Costs are counts, not timings. A separate 14-step run replaces one tree in place, actually rebuilds on misses and executes the selected JS after every step. All steps matched, four reused output, six would have been refused against the frozen base/logical graph. This local decision never publishes anything.

| Warm rule | Hits | Wrong graph | Wrong behavior including identity | Rebuilt unchanged graph |
| --- | ---: | ---: | ---: | ---: |
| Selected file and manifest bytes | 396 | 310 | 308 | 28 |
| Also check symlink policy | 182 | 96 | 96 | 28 |
| Also check failed candidates and file kind | 88 | 14 | 14 | 40 |
| Also check every selected real path | 62 | 0 | 0 | 52 |
| Check just the observations used here | 114 | 0 | 0 | 0 |

The last rule tests file vs nonfile, rechecks child candidates separately, compares parsed manifests in field order and checks JS real paths under default resolution only. It retains file hashes and the policy. This experiment uses fixed valid manifests. Neither manifest normalization nor omission of physical paths under logical resolution is approved for general packages. Filesystem containment and provenance remain separate obligations.

## Counterexamples
- base/logical to older-B/logical keeps the set of selected JS digests unchanged. B alone switches to ms 2.0.0 and loses the one-week conversion from 604800000 milliseconds. A stays on 2.1.3.
- same-B/logical changes child identity with all values unchanged. retarget/real redirects B to byte-identical plugin code with a different child. Adding 100 unrelated directories in noise changes neither edge nor value.
- After the first matrix, a nearer ms/index.json exposed an omitted search path. In each of three added cases, Node loaded an object while the old rule reused the function. The original failure is replayed with legacy=True. Schema 2 tracks index.json and index.node and refuses unsupported winners before emission. The JSON cases now invalidate and stop in all three locations. The new gate also invalidates schema 1 records. Native binary loading was never attempted. The holdouts are separate from the matrix.

## Inspect the evidence
raw/graphs.json contains policy, ordered caller edges, file digests, observations, oracle output and bundle hash. The seven distinct JS files are named by SHA-256. raw/transitions.json records each rule as [first reason to rebuild or null, wrong graph, wrong behavior, wrong JS]. raw/chain.json records the live sequence. raw/holdout.json records the disproof and refusals. raw/summary.json aggregates the matrix. No random sampling or production frequency estimate.

## Scope and next rejection test
Synthetic Linux layouts and two real library versions. The hand-built Python resolver covers these fixtures only. The installed go command was not a Go SDK. No actual Go build, esbuild or webpack measurement, ESM, general package exports, race test, minification, browser or performance claim. No upstream defect or novelty claimed.

Port the observation log to the Go resolver and replay ordered exports from EXP-013. Change conditions and symlink targets between lookup and emission. Compare against immutable cold snapshots. Reject any stale edge, unexpected sharing, wrong value, mixed generation, silent fallback or accepted unapproved graph. Preserve the EXP-032 tagged-template tests through minification.

## Sources and prior art
- [EXP-032 kit]([private Drive link removed]) established the cold identity baseline.
- [Node CommonJS lookup](https://nodejs.org/api/modules.html#all-together) and [symlink policy](https://nodejs.org/api/cli.html#--preserve-symlinks) describe lookup, cache identity and path selection.
- [esbuild plugin watches](https://esbuild.github.io/plugins/#on-resolve-results) explicitly include failed existence checks. [webpack missing dependencies](https://webpack.js.org/api/loaders/#thisaddmissingdependency) offer another prior implementation.
- [npm v11 lockfile packages](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/#packages) describe installed package locations. The test graph is a separate local record of selected edges.
