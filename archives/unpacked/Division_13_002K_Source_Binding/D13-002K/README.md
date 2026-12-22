# D13-002K | Two successful Plays do not identify a build

ForX Golang R&D Division 13 · 20 December 2026, 16:02 Israel · GO-32–37

## Decision

Keep the reviewed course split tied to one complete input snapshot. Check a private copy and build that same copy. Keep startup and action comparisons as separate gates. Extending a finite transcript can reveal a mismatch but cannot establish source identity. Do not release an unreviewed change or regenerate the pin automatically.

## Working reference

Serve only app/preview/public, for example with `python3 -m http.server 8765 --bind 127.0.0.1 --directory app/preview/public`. Open http://127.0.0.1:8765/course/1/ and press Play. The first action reads 100 cue IDs for that course. Repeat adds another Play event. The reference displays synthetic text, with no media player or real accounts. Inspect app/preview/downloads.jsonl outside the served tree for each path, reason, hash and length. This simple server omits lab compression. Use full pages. Optional 004B selection records are historical and expire. Dynamic operations belong behind a separately authorized service.

## Build from reviewed inputs

Use a fresh external directory and a trusted, fixed Linux amd64 Go 1.26.12 SDK with GNU coreutils 9.7, findutils 4.10.0 and a POSIX shell. From this kit run

    sh build.sh ../candidate 10000 1 1 "$(date +%s)"

The last arguments are course count, revision, publication number and Unix issue time. No Node, npm, Wasm or client installation is required by the proposed normal path. Inspect ../candidate/packages.json, ../candidate/output/site/downloads.jsonl and the nested native transcripts. Serve only ../candidate/output/site/public after validation. The nested 004B commands are retained for comparison. Use the top-level wrapper to enforce snapshot selection.

The wrapper copies the full 148-file archived application before checking it, rejects links and special files, orders all regular file paths in the C locale and hashes NUL-delimited SHA-256 records. The pin covers names and bytes including the Go tree, go.mod, JS compiler output, embedded resources, adapters, reports and stored oracles. It excludes empty directories, permissions, the wrapper itself and external SDK binaries. The trusted wrapper and immutable SDK must be supplied separately. It deliberately stops even on a comment change. This is a narrow replay gate, not a general cache key, a signature, an atomic snapshot of live edits or a defense against another writer in private staging. Use a trusted working tree. Keep release publication separate.

## Evidence and controls

1. matrix.py executed six archived programs with WebAssembly masked. Both unordered products opened with Z then M and both corrected products with M then Z. Their archived native transcripts have exactly the same SHA-256, a7c9e8db677ad1f55c5d11bd0269622f7e57d8fd52433a4955c26b85175abb09, across Go 1.21.13, 1.26.12 and 1.27.3. A lookup by native output cannot distinguish these two source trees. This reuses 002F evidence. The 004B seed has an additional eager P registration. Both archived override products matched its own three-line native record. See raw/matrix/archived.json.
2. The original CLI prints Open and two Play results. The lab extended only the drivers to 32 calls, preserving each compiler's generated initialization and action functions in the baseline. Both produced the same full 231,988-byte output. The packed page produced 33 matching output hashes in each of four runs. Beyond call two this is agreement between JavaScript implementations and a fixture prediction. Native evidence ends at the second action.
3. Counterexamples in raw/matrix pair changed Go sources with hand-edited JS models in both runtimes. They add a renewal event when the observable trace reaches the chosen visit state. The control at call 2 changed the old prefix. Calls 3, 4, 7, 16 and 32 escaped the prefix and diverged at the expected action. The call 33 model matched the entire 32-action test. A new initializer under js and ecmascript constraints models a P override at startup. Its actual compiler inclusion is unverified. No claim of a fresh compilation or an observed failure of the Go build.
4. guard.py rejected all 16 changed trees. Verifying only the old list accepted both added source files and a same-byte symlink. The control and an edit made after snapshot acceptance retained the original staged bytes. The latter deliberately builds the old accepted snapshot, so a publisher still needs to check that this is the intended revision.
5. Two concurrent path pairs at / and /repo/ recorded 12 loopback GETs for course 1 in the two-course preview. Each visit opened 563 gzip bytes of HTML and 19,909 of JS. First Play fetched 3,231 more. No other requests reached the server through 30 seconds idle or 31 repeats per visit. First simulated click to updated output and re-enabled control ranged from 11.17 to 42.36 ms in the initial runs and 22.97 to 56.59 ms on the clean replay. These are gzip bodies and four local observations per suite. No wire overhead, paints, media, mobile timing or hidden browser traffic were measured. The 004B catalog growth results remain separate.

## Replay and pending tests

Run `sh replay.sh ../trial` from the extracted directory with Linux x86-64, Python 3.12.16, Node 24.24.0, V8 13.6.233.17-node.66 and zlib 1.4-02826db. Allow two 30-second idle intervals. No external packages needed. The replay verifies hashes, regenerates the fixtures, executes actual snapshot checks, and compares all non-timing network fields. Node supplies optional test transport with simulated controls. The server worker is a lab thread. See raw/pilot.txt and raw/gate.log for failures.

The SDK and browser could not run here. On an equipped host first run the wrapper above. Then use `GO21=/path/to/go1.21.13 GO27=/path/to/go1.27.3 sh parity.sh ../parity` with host Go 1.26.12, GoESM v0.0.1-beta.9 and GopherJS v1.21.1, preloaded offline modules and Node for comparison. The parity script is syntax-checked only. It runs each Go source and compares emitted JS against native and target expectations. The js case is a deliberate disagreement and must require review. Keep the terminal case and extend to call 33. Reject a stale artifact, unexpected file selection, repeated registration, altered event or unrelated request. Real browser service-worker control, mobile first use, 10,000-course device tests and live hosting remain open.

## Sources and prior work

[004B application]([private Drive link removed]), [002G compiler fixtures]([private Drive link removed]), [002F initialization]([private Drive link removed]), platform EXP-037 on additions missed by positive-only file checks. Go already includes input names and hashes in its [build action](https://go.dev/src/cmd/go/internal/work/exec.go#L413). See [go list and build constraints](https://pkg.go.dev/cmd/go#hdr-List_packages_or_modules), [Go initialization](https://go.dev/ref/spec#Package_initialization), [GopherJS environment](https://github.com/gopherjs/gopherjs), and [recording build environments](https://reproducible-builds.org/docs/recording/). This applies existing principles to the reviewed cross-compiler adapter.
