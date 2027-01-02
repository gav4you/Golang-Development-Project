# D13-004B | Remember the selected course before its page arrives

ForX Division 13 · 20 December 2026, 11:11 Israel · GO-32–39, 48, 53, 56

Keep full-page static delivery as default. For optional in-document visits, read one small record for the chosen course. Associate the navigation ticket with that read as well as the page and check it after each asynchronous stage. Keep a separate publication number per course. After a well-formed record from a trusted publisher passes the ticket, time and consistency checks, remember it before fetching the page. A stale page must not silently undo an already observed update. Recheck expiry immediately before changing history. Preserve the previous controls on rejection.

This narrows the stale selection problem from D13-002J. **It cannot establish that the record itself is current.** If a newer release has never been seen, the previous record and matching page can still produce the wrong cues within the acceptance window. Every deliberate unseen-update trial reproduced this failure. A five-minute test window is unsuitable as an always-on static release rule. It requires ongoing renewal, reliable clocks and timely publication. Do not deploy this configuration.

## Local reference

From the extracted directory with Python 3.12.16, generate a fresh two-course preview and serve just its public folder.

    python3 -B export.py ../demo 2 1 1 "$(date +%s)"
    python3 -m http.server 8765 --bind 127.0.0.1 --directory ../demo/public

Open http://127.0.0.1:8765/course/1/ and press Play twice. To try the optional visit within five minutes, a browser console can use

    const app = await import(document.querySelector('script[type=module]').src)
    await app.visit(2)
    app.playCount()

The intended result is committed, course 2 titles and an unchanged session count until Play. No browser result is claimed. The local server omits the harness compression. The archived preview and upgrade trees deliberately contain historical records for reproducibility. Their full-page paths work without the optional record read. This is a two-revision public catalog with 100 titles and 100 cue IDs per course, simulated player output and no real media. No history traversal router, authorization, personalized data or private operations are included. Use a separate authorized service for those operations.

## Reproduce the evidence

Run `sh replay.sh ../verification` with a new output path, room for over 40,000 small files and loopback HTTP. The command verifies checksums, recreates the two small trees and the 1, 100 and 10,000 course exports, checks every record against its page, repeats the main suite and the independent traversal of the largest tree, and compares all non-timing fields. No packages or external network are needed. Test tools were Linux x86_64, Python 3.12.16, Node 24.24.0, V8 13.6.233.17-node.66, Undici 7.30.4, zlib 1.4-02826db. The Node HTTP client starts before WebAssembly is masked for the application. No Wasm payload is emitted.

The uncompiled Go candidate uses a local Go 1.26.12 SDK, shell and standard utilities. No Node/npm, Python or Wasm is required by this build path.

    sh build.sh ../go-check 10000 1 1 "$(date +%s)"

The arguments select output directory, course count, content revision, publication number and Unix issue time. The build runs the earlier Go gates, checks both reference public trees and emits site/public with sibling site/downloads.jsonl. j/prior/base/cmd/catalog/record.go adapts only the pinned 002J module. The tested exporter is the Python mirror. The go executable here rejected version (raw/go.log). The inherited native traces cover the archived seed, not this navigation logic. No fresh SDK, compiler or browser result. Rebuild native and minified GoESM and GopherJS before approving the transformation. The scripts retain D13-002J inputs and its startup and Play semantics. Only original course 1 revision 1 has archived native evidence.

## Growth results

Two main runs each used 16 concurrent sessions. At both / and /repo/, a session opens course 1, waits at least 30 seconds, presses Play twice, reselects course 1, then presses Play twice again. All selector costs below are for that later navigation. Initial direct opening does not fetch a selection record. The application modules are imported over real loopback HTTP through the inherited Node hooks. Each visit stays in one module namespace with simulated controls, history and clock. HTTP traces include paths, request reasons, status, SHA-256, decoded and gzip level 9 body bytes. Metadata for unrelated courses counts as overfetch even if unused.

| Courses | All records, gzip bytes | Selected record, gzip bytes | Candidate public bytes | Files |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 79 | 79 | 86,913 | 5 |
| 100 | 3,742 | 79 | 1,079,155 | 401 |
| 10,000 | 390,923 | 79 | 102,341,963 | 40,001 |

The selected file is 79 bytes decoded for course 1. Real servers may skip compressing it. Opening stayed at 563 HTML + 19,909 JS = 20,472 compressed bytes, 498 above D13-002J. Play added 3,231. Reselecting course 1 cost 79 + 563 before Play. There were no catalog fetches in the candidate. The global control used a separate module of similar size. Its 828,893 decoded record bytes at 10,000 illustrate the cost of one extra request that does not scale.

The two main runs logged 632 GETs. Twelve candidate cold Play calls took 16.52–158.05 ms and twelve first taps after reselection took 8.73–116.62 ms to resolve with usable simulated controls. The selection itself took 25.31–213.28 ms. Local scheduling makes these unsuitable as mobile estimates. The separate holdout served the actual 10,000-course tree, visited 1, 10,000, 5,000, edited 10,000 and 1 under both paths. The edit overlays only a page and its record because the second cue file was already retained. Each sequence used 15 GETs and 39,225 gzip bytes. All 18 taps matched expected strings. No server requests during idle or repeat taps across either suite. These are body costs, excluding headers, speculative browser traffic, worker traffic and transport overhead. This harness cannot observe a real browser or service worker.

## Failure matrix

The size-one cases run four times per strategy. Delay is injected after a real HTTP read. A simulated client clock checks an inclusive issue time and exclusive issue time plus 300 seconds. The server deliberately mixes controlled generations. Columns count wrong commits in four trials, except the final column which counts successful rollbacks.

| Strategy | Old record after failed page | Older after success | Same number, changed hash | Expired while reading HTML | Unseen update | Rollback as newer publication |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Full catalog or route alone, each | 4 | 4 | 4 | 4 | 4 | 4 |
| Remember after page commit, recheck expiry | 4 | 0 | 0 | 0 | 4 | 4 |
| Remember before page fetch, recheck expiry | 0 | 0 | 0 | 0 | 4 | 4 |

First show publication 1. Issue publication 2 with the new digest while serving old HTML, then replay publication 1. Both memory policies reject the mismatched HTML. Only early recording rejects the replay before another page request. Next repair the page, inject an older record and a conflicting equal number, then send publication 3 selecting revision 1. Hold publication 4 until superseded and verify it cannot poison the floor. Publication 5 expires exactly during the page read. Publication 6 restores service. The route reader also rejects a record over 112 decoded bytes. The candidate kept one active listener at checked taps and released it on exit. The session counter includes the intentionally wrong unseen-update tap. It is not durable across reloads. No proof of Go initialization counts follows from it.

Record syntax is ASCII course, generation, ten-digit issue time and lowercase HTML SHA-256, separated by single spaces. The 112-byte cap applies to the record, not the inherited HTML reader. The stored floor belongs only to the running document. Trusting a bad high publication can block valid pages. Wrong clocks, offline behavior, restart, multiple tabs and compromised sources are unresolved. Consistency checks do not authenticate data. Do not assume no-store overrides a worker response. The fixture generator applies one publication to all courses. The holdout models an incremental release separately. Refreshing all records every five minutes would require at least twelve cycles per hour, with the ordinary Pages soft build limit at ten per hour and an exception for custom Actions. No build, hosting or renewal plan is approved.

## Prior work and next gate

[002J]([private Drive link removed]) supplied expected hashes offline. 003B measured directory growth inside workers. [Platform EXP-041]([private Drive link removed]) showed the separate risk of stale selection metadata. This test measures retrieving and retiring the selection itself. [TUF metadata checks](https://theupdateframework.github.io/specification/latest/) informed version and expiry controls. This fixture implements neither TUF nor signed updates. [Fetch](https://fetch.spec.whatwg.org/#concept-request-cache-mode), [Service Workers](https://www.w3.org/TR/service-workers/#fetch-event-respondwith), [HTTP caching](https://www.rfc-editor.org/rfc/rfc9111.html#section-5.2.2.2) and [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) frame the follow-up.

Next compare a separately revalidated per-course selection against the static path on cold start and worker takeover, including clock skew, expired offline visits and an interrupted publication. Keep stable native links for the static path. Reject a wrong Ready, a lost rollback, a repeated startup, any unrelated metadata, growth in course 1 bytes, or a second cue GET on repeat Play. Retain the 50,000 JS and 150,000 opening gzip-byte gates. No external deployment.
