# D13-002J | When the same course opens twice
ForX Division 13 · 20 December 2026, 10:10 Israel · 002, 003, 004

## Decision
Keep full-page navigation as the default. For the pinned same-document experiment, validate both the active navigation and the selected page snapshot immediately before changing history, disposing the previous controls or mounting the next course. Reject a changed script before importing it. A current request can still receive an old page. Conversely, a perfectly valid page can arrive after its visit has ended.

A hash can establish agreement with the selected snapshot only. It cannot prove freshness, authorization or release authenticity. A rollback deliberately targets older bytes. Where an independent selection is unavailable, avoid the experimental in-place path. An ordinary full-page visit still needs a cache and release policy. Private data and writes stay behind a separate authorized service.

## Local reference
From this directory run

    python3 -m http.server 8765 --bind 127.0.0.1 --directory site/both/preview

Open http://127.0.0.1:8765/course/1/ and press Play twice. This public two-course fixture displays 100 titles and verifies packed cue IDs. It does not play media. To exercise the optional API in a local browser console after the first page loads, use the following trusted selection from the build report.

    const app = await import(document.querySelector('script[type=module]').src)
    await app.visit(2, '83fbf8e65b07b6e0d0f6a7d456329f67b265838f338142f039e084561cff248b')
    app.playCount()

Press Play again. Repeating the same call with the revision 2 digest while the server still serves revision 1 should return mismatch and leave the current controls intact. Only serve one public tree. The small Python server omits the test compression and caching headers. Manual browser use has not been verified here. The module is specific to this reviewed static HTML layout. It uses text-only replacements, has no router for Back/Forward, and requires a host to handle reload, errors and navigation cancellation. It does not transact arbitrary reentrant DOM changes. Restrict it to trusted, small pages. A production adapter needs a bounded HTML reader.

## Reproduction and ordinary build
Run `sh replay.sh ../lab-J` with Python 3.12.16, Node 24.24.0 and standard Unix tools. Use a new output path. The command checks the archive, rebuilds the four static trees from D13-002I, compares all bytes and predictions, and repeats all eight sessions including idle. It excludes only timing fields from trace equivalence. raw/a.json and raw/b.json keep each incoming request, cause, path, status, gzip level 9 and decoded body sizes, SHA-256, mounted revisions, event digests, control results and latencies. The server's selected flag tests the cue against the mounted page. The independent tap oracle checks which course and revision the user requested. They disagree in the stale-pair control.

The ordinary Go candidate is `sh build.sh ../native-J 10000 1` with a local Go 1.26.12 SDK, shell and standard utilities. It needs no Node, npm, Python or Wasm. It reruns the earlier gates, builds a separate Go lifecycle oracle, compares the five intended openings, six Play results and final session count to raw/expected.txt, records init.trace, compares both two-course exports and generates site/public with sibling site/downloads.jsonl. Pass 2 for the upgraded content. The per-page SHA-256 in that report is the snapshot identifier. Keep the report outside the public site. This code has not compiled here. The go executable rejected version (raw/sdk.log). raw/expected.txt is a prediction checked against JS events. The included D13-002I archive inputs use GoESM v0.0.1-beta.9 and only original course 1 revision 1 has archived native evidence. No compiler was rebuilt. The new Go oracle covers the intended event sequence, not HTTP cancellation. Initialization trace comparison and minified compiler parity remain open.

## Disproof
Start on course 1 and request course 2 revision 1. Hold its already-read HTML after network completion. Visit course 1 revision 2, return to course 2 revision 1 and press Play. Then release the first HTML despite its aborted signal. URL, revision and hash all match. An obsolete mount resets the registry trace and cue cache. The session counter still advances correctly, so that counter alone misses the failure.

Next serve old course 2 HTML with HTTP 200 for a current revision 2 selection. Retry on revision 2, explicitly roll back to 1 and supply a pinned page referencing D13-002I's different module. All paths returned reload on that last probe, with no second script request or loss of the previous controls. No browser reload was attempted. Finally supply both old HTML and its old digest while the independent observer expects revision 2. This deliberate negative control is outside the six-tap sequence and triggered the wrong output in all 16 sessions. It is preserved in every trace.

All variants abort superseded requests, compute a digest and retain the same script check. Each row covers four sessions from two runs at / and /repo/. Each session had a new Node worker, a separate loopback server and one real ESM import in the application worker using the 003C test hook. HTML and cues use real HTTP. DOM, history, delayed completion and stale response selection are simulated.

| Checks after reading HTML | Late remounts | Old HTML accepted with new digest | Extra repeat GETs | Gzip bytes per session including faults |
| --- | ---: | ---: | ---: | ---: |
| Abort only | 4 | 4 | 4 | 43,852 |
| Current request | 0 | 4 | 0 | 40,630 |
| Expected digest | 4 | 0 | 4 | 43,870 |
| Both | 0 | 0 | 0 | 40,646 |

The candidate matched all 20 intended openings and 24 accepted taps, including repeat after a code change was declined. Its process-local counter reached six in every session. It survives in-document visits only. Durable storage across reload or device loss is untested. The counter does not count package initializers. Each erroneous repeat added 3,231 gzip bytes. Across 248 GETs there were no unaccounted requests and none in the 30-second idle windows. The candidate opened in 563 HTML plus 19,411 JS gzip bytes, 876 more than 002I. First Play added 3,231. Sixteen first taps took 4.277–27.146 ms from handler entry to usable simulated controls. No inference about actual paint, decoding, speed ranking or phones. Excludes headers, transport overhead and obtaining trusted action metadata. The tests inject an individual digest from site/pins.json offline. No catalog is fetched. A scalable source of fresh independent selections is unresolved.

Linux x86_64, V8 13.6.233.17-node.66 and Undici 7.30.4. The Node test client initializes on the first HTML request before global WebAssembly is removed for application execution. The local Chromium launcher had no browser executable. No browser, service worker, hardware, combined load or static host qualification.

## Context and next rejection gate
[002I]([private Drive link removed]) covered delayed Play. This experiment tests the HTML that decides which controls exist. Platform EXP-039 covers response reservations, a separate concern. [React Router](https://reactrouter.com/explanation/race-conditions) already discards stale revalidations. [DOM](https://dom.spec.whatwg.org/#dom-abortsignal-throwifaborted) specifies abort checks. [Turbo](https://turbo.hotwired.dev/handbook/building) tracks changed assets and [Go](https://go.dev/ref/spec#Program_initialization_and_execution) specifies package initialization. No originality claim.

Next run the native gate and exercise independent action metadata during an actual mobile worker takeover. Test 1, 100 and 10,000 routes with a changed runtime, independent metadata expiry, rollback, interrupted reads and durable state. Reject one setup replay, lost edit, unintended request, stale commit, page-size growth with unrelated courses or extra repeat GET. Do not treat agreement between two stale inputs as proof of currency.
