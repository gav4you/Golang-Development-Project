# D13-003A | Cancelling Play without recording it
18 December 2026, 20:02 Israel · Division 13 · GO-38–47, 49–52 · preliminary loopback evidence

## Recommendation
Before invoking a synchronous action, confirm it still belongs to the current interaction. Cancel on explicit user request or pagehide. An older completion must not release a newer button or replace its output. Apply this only to a pure import whose evaluation has no user-visible effect. Once an action commits, cancellation cannot undo it. Keep registration eager. This does not cancel server writes.

Start with site/token for this synthetic course. Its small loader passes the two functions from the original course instance to the existing pure action. Use site/data to compare abortable reads of a verified static payload. It moves only the 100 cue IDs into text and keeps the short action body in the entry. No JavaScript is evaluated from fetched text. Both show the original course trace, Cancel and Play. Each public directory is self-contained. Serve that directory at / or /repo/ and visit course/1/ on a local HTTP origin. No media is played, no application install is needed and no dynamic endpoint is included. Authenticate any later writes on a separate service.

## Build and verify
Source inputs from Division_13_002E_Action_Identity.zip, SHA-256 9e3002797c3cfe4076c21458f527725b937074c6e29f50aeb89eb06242105475. The original cue payload, module hashes and archived native transcript are included. The 002E files are fixture transformations. The Go builder still requires native validation. The v0.1 kit supplied the opening/idle/Play distinction. EXP-032 cautions against merging state by code hash. Each visit gets its own module cache.

Run sh reference.sh /tmp/forx-003a-new from this directory with Go 1.26.12 and a fresh output path. This proposed offline path builds build.go and cmd/export, runs native Go on src, compares the transcript and the exact browser files for both modes, and rejects a modified action. Serve only token/public or data/public in the destination. Inspect report.json next to each public directory for hashes and download causes, including Go gzip estimates. The second stage deliberately pins all three original files. It is a proof for this exact fixture, not an automatic classifier of arbitrary strings or code. A different graph must stop for review. There is no mandatory Node, npm or Wasm step. Only shell syntax was checked for this path. The installed go was a board game and Chromium had no executable. Neither a new Go build nor a browser test is claimed. The empty zz dependency and full compiler comparisons remain open.

Run sh replay.sh for a fresh loopback replay, about one minute. Use sh replay.sh 50 for short smoke testing. Linux 6.18.64 x86_64, Node 24.24.0, Undici 7.30.4, zlib 1.4-02826db and Python 3.12.16. Node is optional test instrumentation. generate.py reproduces site/ from the pinned previous files and shared loader templates. run.mjs uses fetch with a real local HTTP server for each visit. SourceTextModule supplies URL-cached dynamic imports. DOM controls, pagehide and return are modeled. Wasm and string compilation are disabled in each VM context. No service worker, speculative fetch, page freeze, real user input, browser cache or network throttling. No deliberate retry timer. The UI message for loading errors does not guarantee a browser can retry a failed import URL.

## Hypothesis and counterexample
A display check after invoking the deferred function should discard a canceled interaction. It failed. The player mutates a registry before rendering. With the display check, no stale text appeared, yet the next accepted result contained two play markers. The previous unguarded 002E page also rendered while away. Instead check the interaction token immediately before calling the function, and in catch/finally. A forced immediate replacement tests two interactions waiting on the same module. Only the latest may commit.

| Variant | Opening gzip B | First Play gzip B | Total B | Normal click to completed handler, ms | Wrong after cancel |
| --- | ---: | ---: | ---: | --- | ---: |
| old, unmodified 002E | 638 | 3882 | 4520 | 43.07–89.71 | 8/8 |
| paint, suppress stale display | 875 | 3882 | 4757 | 42.80–89.36 | 16/16 |
| token, guard before invocation | 866 | 3882 | 4748 | 41.54–83.89 | 0/16 |
| data, guard and abort Fetch | 1108 | 3747 | 4855 | 39.72–79.30 | 0/16 |

Each range covers eight normal clicks under concurrent loopback load. Timed from before handler invocation to updated text and enabled Play. No paint, media, device or speed ranking. Opening includes HTML plus entry. Gzip level 9 body bytes exclude headers and transport. Decoded resource sizes are in hits. Normal visits used two opening requests and one on Play. All normal visits matched opening and both Play transcript lines. No requests occurred during the 30 s idle window or on repeat in this limited harness.

run1–3 used a 256-byte pause. late.json used 3,700 bytes. Each recorded 24 visits across both mounts and 78 GETs. A visit starts with one course and two Play calls for normal use, or a modeled departure during Play followed by return and Play. All but old also test cancel followed immediately by another Play. Data additionally flips one byte before compression. Fetch integrity rejected all eight corrupted attempts. A clean retry matched the first result. verify.py checks hashes and expected failures. The first runs use the default pause, later exposed as an argument for the late test.

## When stopping the transfer costs more
The server wrote the prefix then held the remainder until the response closed or 120 ms elapsed after cancellation. Abort closed all 16 interrupted data responses before release. Imports still completed. These are response bytes offered by the server, not wire observations. A closed response does not demonstrate end-to-end network savings. All canceled cases later retried. The cost at abandonment below counts opening and the first attempt only.

| Pause | Token through first attempt | Data through first attempt | Data minus token | Data including retry | Token including retry |
| --- | ---: | ---: | ---: | ---: | ---: |
| 256 | 4748 | 1364 | −3384 | 5111 | 4748 |
| 3700 | 4748 | 4808 | +60 | 8555 | 4748 |

For this pair of builds, data only saves at abandonment if fewer than 3,640 compressed bytes have been written. It adds 242 bytes if Play is never pressed and 107 bytes on clean first use. The later retry needed another GET. The import reused its module. No production abandonment distribution is assumed. Retain the token guard and choose data extraction only after measuring real transfer sizes, cancellation points, restarts and device responsiveness. Integrity currently relies on trusted entry HTML and the host's Fetch implementation. This small static payload is not an unbounded response reader.

## Next gate and prior work
Use the actual service worker, browser network initiators and page navigation under both mounts. Test stale and missing actions, navigation restoration, shared downloads, interrupted retries and changed unrelated courses. Repeat 1, 100 and 10,000 course growth and mobile input checks. Reject a stale mutation, lost or duplicate accepted action, unrelated transfer, accepted damaged cues or premature ready state. Test for a stranded disabled button. Confirm native output, page lifetime, browser support and release integrity before qualification.

* https://tc39.es/ecma262/multipage/ecmascript-language-expressions.html#sec-evaluateimportcall — dynamic import returns a promise. The guard discards a continuation, without assuming transport cancellation.
* https://fetch.spec.whatwg.org/#abort-fetch — request cancellation. https://fetch.spec.whatwg.org/#main-fetch — integrity check.
* https://html.spec.whatwg.org/multipage/nav-history-apis.html#the-pageshow-and-pagehide-events — navigation lifecycle.
* https://react.dev/reference/react/useEffect#fetching-data-with-effects — prior art for ignoring stale responses. The after-call control is our own test, not a React failure.
