# D13-002I | A second course in one document
ForX Division 13 · 20 December 2026, 06:08 Israel · GO-32–39, 48, 53, 56

## Decision
Keep the D13-004A full-page navigation default. An opt-in persistent host must explicitly separate program initialization, per-visit state and cleanup. A successful initial render and two correct taps do not prove that the current course stays on screen when a previous action finishes.

The hypothesis was that disposing obsolete work and restoring only the visit-owned trace string would reproduce fresh-document results for this fixture while keeping one installed Go registry. This is a **new explicit contract**. The original Go program defines no course-switch operation. A Go package variable can be durable. Never infer reset permission from its name, type, location or a successful test. Do not snapshot arbitrary Go heaps, rerun init on navigation, or reset durable changes. Unreviewed startup or ownership changes block this transform.

## Local use
From the extracted D13-002I directory, run

    python3 -m http.server 8765 --bind 127.0.0.1 --directory site/mount/preview

Open http://127.0.0.1:8765/course/1/ and press Play twice. Also try /course/2/. This preview uses ordinary full-page navigation via the address bar. Each page lists 100 lesson titles, then demonstrates cue selection and handler output, with no actual media. Only the selected HTML, one script and the selected course's packed IDs are needed. The static server has no test compression. Serve only the public tree. All content is public. Keep private reads and writes behind a separate service enforcing authorization.

The entry module mounts automatically on first evaluation. For an existing same-document host, retain that module namespace. On leaving call unmount(). After updating the URL, replacing the page metadata, lessons and controls for a trusted route, call mount() exactly once. It also disposes the previous visit if necessary and returns an idempotent disposer. A stale disposer cannot detach the next visit. Loading only a new script tag is insufficient. No generic router, DOM diff or automatic interception of links is included. Use full navigation on an unknown script URL or schema. A router must also serialize HTML commits and discard superseded navigation responses. Only delayed Play results were tested here.

## Reproduce
Run from the kit root on Linux with Python 3.12.16 and Node 24.24.0 for the test harness. No packages or network service needed beyond loopback. Use new output paths.

    sh replay.sh ../checked
    python3 serial.py ../controlled.json
    python3 verify.py raw/a.json ../controlled.json

The first command checks all hashes, regenerates both designs, byte-compares them to the supplied trees, then repeats 24 sessions and compares every non-timing field with two recorded runs. The optional second scheduler overlaps the idle windows and serializes subsequent activity. site/downloads.json attributes every emitted file. raw/*.json includes request reasons, hashes, decoded and gzip level 9 body bytes, event order, expected line indices, control state checks and timing. The tag “selected” compares a cue path to trusted page metadata. The trace harness independently derives the expected complete output from the course and release and checks the actual display digest. SHA256SUMS pins the inputs and outputs.

The separate, **uncompiled** ordinary Go candidate uses a local Go 1.26.12 SDK, shell and standard utilities. It needs no Node, npm, Python, WebAssembly or app installation.

    sh build.sh ../native-check 10000 1
    python3 native/compare.py ../native-check

The Go command checks the original archive, runs the inherited twelve native cases and four new visit sequences, compares both small public trees, and targets ../native-check/site/public with a sibling downloads.jsonl. The optional Python parity check compares each native output line and project init order with the JS evidence. Use revision 2 as the last build argument for the content upgrade. This run did not build that 10,000-course candidate. The reviewed stage in base/cmd/catalog/visit.go allows only the pinned 004A input and the approved output. The measured Python mirror rejected changed bytes, changed handler assignment and changed init call. These are digest checks, not a general proof of safety.

## Controls and test scope
A session opens course 1 revision 1, waits at least 30 seconds, then visits course 2 revision 1, course 1 revision 2 and course 1 revision 1 again. Each successful visit has Play and repeat. Two runs use both / and /repo/ and three scenarios per mode. Reuse keeps the buttons, replace creates fresh controls, and late holds the already downloaded first result until after the next course's first tap on retained controls. The hold simulates non-cooperative completion and does not measure transport abort. Each visit imports the URL parsed from its HTML in the same Node worker. A separate worker serves real HTTP with an asynchronous Node loader for loopback ESM. Node module identity is real, the DOM and navigation are simulated. There is no app worker or prefetch in this fixture. No browser or service-worker traffic can be inferred.

| Strategy | Wrong or inactive openings out of 48 | Stale writes in 4 delayed cases | GETs per sequence | Gzip bytes per sequence |
| --- | ---: | ---: | ---: | ---: |
| Unchanged shared URL | 36 | 4 | 6 | 23,860 |
| New query per visit | 0 | 4 | 12 | 88,684 |
| Rebind and dispose, keep old trace | 32 | 0 | 9 | 33,703 |
| Rebind, dispose and restore trace | 0 | 0 | 9 | 33,715 |

The cheapest control failed every transition. Query versions left four namespaces and four pagehide listeners per sequence. Rebinding alone carried prior Play markers into subsequent courses. The candidate retained one namespace and one listener while mounted and zero listeners after disposal. Its saved handlers produced no new output after exit. All 48 candidate openings and 88 completed tap outputs matched predictions. Four superseded taps were intentionally held and discarded. This says nothing about garbage collection. Neither the namespace count nor marker order proves the exact number of every Go initializer.

The two concurrent runs logged 432 GETs across 48 sessions. No extra GETs appeared at the test server during idle, repeats, release, exit or tail. The candidate's first course used 562 HTML plus 18,536 JS gzip bytes, 160 more than 004A. That is under the provisional 50,000 JS and 150,000 non-media opening budgets. Play added 3,231 bytes per visit, including a repeat visit to unchanged content. The four visit sequence used 54,969 fewer body bytes than the per-visit query control. Counts exclude headers and transport overhead. These are two-course exports with content changes and rollback, not code upgrades.

## Timing and failed attempts
The candidate's first accepted Play per visit took 11.28–943.02 ms over 44 observations with concurrent clients. A separate serialized control reproduced the non-timing fields in 216 GETs and measured 5.56–34.59 ms over 22 observations. This range is sensitive to scheduling. Timing begins before invoking onclick and ends when the promise resolves with the simulated controls usable. No input dispatch, paint, decoding of media or mobile timing is included. Do not rank strategies by these numbers.

The available go command rejected version (raw/native-attempt.log). No new Go executable or compiler parity result exists. The archived GoESM v0.0.1-beta.9 output was adapted, not recompiled. Only course 1 revision 1 has archived native outputs, identical across Go 1.26.12, 1.27.3 and 1.21.13. The reset policy and other outputs are predictions. The local display server failed to open a listening socket. No real browser, handset, service worker, public deployment, painted UI or device memory measurement was available.

Node 24.24.0, V8 13.6.233.17-node.66, Undici 7.30.4, zlib 1.4-02826db and Linux x86_64. Disabling WebAssembly before the test client's first HTTP request broke its internal parser (raw/disabled-wasm.log). A subsequent pilot stalled importing from a server in the same worker and was interrupted. The final runner puts the server in a separate worker and initializes Node Fetch on HTML before disabling global WebAssembly for all application evaluation, navigation and taps. The test client still uses its own parser. This does not qualify browser operation with Wasm disabled.

## Prior work and rejection gate
[004A archive]([private Drive link removed]) shared bytes across fresh pages. 002E changed URL identity across imports. 003A guarded cancellation. [Platform EXP-039]([private Drive link removed]) studied response slots, which this test does not attempt to size. Here the test changes the visit while keeping the JavaScript document alive.

[Go initialization](https://go.dev/ref/spec#Program_initialization_and_execution) describes once-per-program package initialization. [HTML module maps](https://html.spec.whatwg.org/multipage/webappapis.html#module-map) describe per-document identity. [Node ESM](https://nodejs.org/api/esm.html#urls) documents distinct query identities and [Node hooks](https://nodejs.org/api/module.html#customization-hooks) enable the test transport. [Turbo](https://turbo.hotwired.dev/handbook/building) discusses persistent pages and [single-spa](https://single-spa.js.org/docs/building-applications/) separates bootstrap, mount and unmount. This is an application of existing lifecycle ideas. No originality claim.

Next run the Go native gate, regenerate from source with both compiler candidates and replay in a mobile browser through worker takeover and a changed script. Include a durable counter that must survive navigation, a late HTML response and two rapid departures. Reject one changed init or handler, durable state loss, obsolete commit, unrelated request, stranded action or regression against full-page mobile controls. Keep unknown lifetimes on full-page navigation.
