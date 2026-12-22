# D13-004A | Two revisions without two copies of the runtime per course
ForX Division 13 · 20 December 2026, 05:10 Israel · GO-32–39, 48, 53, 56

## Decision
In this full-document course fixture, keep one immutable JavaScript file across all pages. Pin course number, content revision and the selected payload hash in the individual HTML. Capture them once at startup. Keep both supported payloads on the host, but request only the selected one on Play. A fresh document initializes a fresh registry even when it reuses the script bytes. Do not assume a second script tag reinitializes the same module in a persistent document.

A hash verifies bytes. It cannot tell a player that the build selected another course's valid file. The packed data now starts with two unsigned big-endian 32-bit words for the course and revision, followed by 100 32-byte IDs. Check route, payload digest, length, course and revision before invoking CountPlay and Dispatch on the original owner. Keep the cancel guard from 003A. The independent export audit also checks the exact selected file before hosting. These checks assume trusted HTML and code. They do not sign releases, ensure freshness, prevent a mismatched request by themselves or authorize private data. All fixture data is public. Keep personalized reads and writes on a separate service enforcing authorization.

## Try locally
Run `python3 -m http.server 8765 --bind 127.0.0.1 --directory preview` from here, open http://127.0.0.1:8765/course/1/ and press Play twice. The first accepted Play adds one play|Z pair to the registry output, followed by the cue IDs. Course 2 has a separate page. For a stale-tab check leave a new tab open before Play, stop the preview server and start it on the same port with --directory upgrade. The old tab should still deliver its original cues. Newly opened pages get revision 2. Reverse the switch to try rollback. Serve only one public tree. The simple server omits test compression and cache policy. The fixture expects a trailing slash.

## Storage experiment
The baseline scales the packed 003C export by embedding a course number and digest in each module. Its course 1, revision 1 files match the pinned originals. The candidate shares the code and changes only HTML and cue data. For course c and cue j, the ID is SHA-256 of decimal 100*(c−1)+j. Revision 2 appends the text edit to the input for j=0 in every course. This is a deliberately broad content update, with constant runtime and schema. One live HTML per route, both generations of immutable dependencies, each exact path counted once.

| Courses | Baseline A only | Baseline A+B | Shared A only | Shared A+B |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 78,924 | 154,534 | 79,482 | 82,690 |
| 100 | 7,901,876 | 15,462,968 | 746,219 | 1,067,019 |
| 10,000 | 792,216,082 | 1,548,344,976 | 69,438,925 | 101,518,925 |

Bytes before HTTP compression, excluding reports, filesystem overhead and media. Python generated the bytes for every record and counted distinct paths. The 1.55 GB baseline is a sum, never deployed. It exceeds GitHub Pages' 1 GB published-site ceiling. The 10,000-course shared rollback tree was also written and read back in full. Its 30,001 files comprise 10,000 pages, 20,000 cue files and one 72,843-byte runtime. Keeping the second revision costs 32,080,000 bytes. This 93.44% reduction applies to the two-version static site. It is not a network speedup or a hosting qualification.

## Loopback results
Node 24.24.0, Undici 7.30.4, V8 13.6.233.17-node.66, zlib 1.4-02826db, Python 3.12.16, Linux x86_64. Two repetitions, each with 24 concurrent sessions and 48 document contexts, 132 GETs. A session opens A at / or /repo/ and waits at least 30 s before switching to B and pressing Play in A. Retention and pruning tests then open B, roll back to A and press Play in B. The larger retained cases also open the last course. All pages enter fresh JS VM contexts. Fetch and gzip use real loopback HTTP. The server serves the selected fixture bodies, switching asset availability by policy. A map caches immutable script bytes by full URL only. HTML and data use no-store. No browser cache, deployment, service worker, speculative browser requests, painted UI, physical device or playback measurement.

| Course 1 gzip level 9 bodies | Baseline | Shared |
| --- | ---: | ---: |
| Cold A opening, two GETs | 18,712 | 18,938 |
| A first Play, one GET | 3,223 | 3,231 |
| A through first Play | 21,935 | 22,169 |
| B through first Play, modeled warm return | 21,935 | 3,795 |

The candidate costs 234 more cold bytes through Play. Its 18,377-byte initial JS and 18,938 total are unchanged across all three sizes. The warm saving relies on the HTTP cache retaining the script. The cold Play handler took 12.54–204.83 ms in 12 baseline samples and 37.73–207.48 ms in 12 shared samples. These end when text changes and controls reset. Concurrent local timings cannot establish a mobile ranking. No registered requests during the initial idle windows, tail or successful repeat taps. Raw traces include the reason, decoded size, compressed size, status and hash of every observed request. No transport overhead counted.

Across both runs, all 64 retained pages matched the expected complete strings twice with one handler per document. Pruning broke all 16 stale pages. Swapping another course or revision's valid pointer bypassed integrity alone on all eight unbound pages. Both taps displayed incorrect Ready output. The bound loader rejected all eight bad pointers before commit. Four of these bound visits still downloaded an unrelated course file. Reject that export even if the UI recovers. audit.py rejected all ten injected tree faults, including swapped pointers, damaged data, extra files and omission of a supported file. No unrelated transfer in the retained non-fault cases.

## Reproduction and native gate
Run `sh replay.sh` with the versions above, GNU coreutils and a writable temporary volume with at least 300 MiB free. It checks hashes, regenerates the manifest and both preview directories, writes and audits the full shared snapshot and compares a new HTTP run to both stored non-timing traces. A successful replay requires the negative results. For a persistent build run these commands with fresh directories.

    python3 generate.py ../lab > ../sizes.json
    python3 -B export.py ../lab ../public 10000 1
    python3 audit.py ../public 10000 1

Use 2 as the last argument to both export and audit for the upgrade. The lab report.jsonl records every edge and byte length. The helper scripts are offline instrumentation. The proposed Go-only build from this folder is `sh build.sh ../go-build 10000 1` with the offline Go 1.26.12 SDK. It runs the pinned 003C stage, checks native output, rejects altered JS, generates 12 native cases across six courses and both revisions, compares the two small trees, then writes site/public and a sibling downloads.jsonl. Check the result separately with `python3 audit.py ../go-build/site/public 10000 1`. Do not host the reports or sources.

The current go executable is not the SDK. Only shell syntax was checked for that path. The measured prototype uses Python and adapts the pinned GoESM v0.0.1-beta.9 output. Only original course 1 A has archived native evidence, with Go 1.26.12, 1.21.13 and 1.27.3. Other outputs use independent predictions. No new Go build, general compiler transformation or production pass. The proposed default requires no Node, npm, WebAssembly or app installation.

## Prior work and next rejection test
- [003C input]([private Drive link removed]) SHA-256 e373f435db7fdd548077f356ad01b164889201ca6fac869eb1161869a2ad4b7b. The original delivery kit defines idle accounting. 002E and 002H protect startup and owner identity. [Platform EXP-026 and EXP-037]([private Drive link removed]) established retention and selection risk. Here the question is the cost and route correctness of keeping the supported graph.
- [Pages limit](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), [Vercel Skew Protection](https://vercel.com/docs/skew-protection), [HTML custom data](https://html.spec.whatwg.org/multipage/dom.html#custom-data-attribute), [Fetch integrity](https://fetch.spec.whatwg.org/#main-fetch). Vercel pins deployments at the service level. These local pages require only static paths. No originality claim.
- Next run the native matrix and two compilers, then compare eviction and worker takeover on Android and iPhone, including a changed runtime and schema. Test stale HTML, supported and expired tabs and rollback. Reject any changed initialization, wrong or duplicate commit, missing supported payload, unrelated request, fixed-route growth, validation failure or mobile latency regression. No indefinite retention window is implied.
