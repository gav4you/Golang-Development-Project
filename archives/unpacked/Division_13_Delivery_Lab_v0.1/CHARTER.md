# Automatic, On-Demand Application Delivery

Golang R&D   /   Division 13   /   Established 18 December 2026

A student who opens one course should pay the download cost of that course. Adding 99 other courses, an editor or a 3D engine should leave that first visit essentially unchanged.

Status — Active research. The first controlled transfer test passed. Go compiler integration, browser behavior, device performance and GitHub Pages deployment remain open.

[Go Web Platform notebook]([private Drive link removed])   |   [Division folder]([private Drive link removed])

## What the division owns

The division owns the path from a Go application to the files a visitor actually receives. It will produce a build tool, a small loader and a per-page report that explains which dependency caused each download. The Go Web Platform team retains responsibility for language correctness, rendering quality and final deployment qualification.

One application, two deployment paths. Generate static pages and JavaScript for public content, including the D2 GitHub Pages demo. For personalized data and writes, use a separately hosted service that enforces access. Hiding a module never substitutes for permission checks.

## First design decision

Start with a course page that works before the player loads. Make playback an explicit action. Allow automatic splitting only when the build can show that moving code preserves Go behavior. Otherwise keep it in the initial build and identify the exact import or initialization step that prevents deferral.

Use the same course and device for every comparison. Count everything requested through 30 seconds of idle time, including workers and speculative downloads. Then measure the first tap and time until the feature is usable. A fast opening screen must not conceal a long wait for playback.

## Research responsibilities

### Compiler and packaging   /   GO-32–37

Map imports, globals, initialization order, shared libraries and public entry points. Compare one bundle, one file per package and files grouped by user action. Include an init function that registers a handler as a negative test. Reject any split that changes output, order or the number of initializations.

### Caching and updates   /   GO-38–39, 48, 53, 56

Cache the minimum needed for first use. Offer larger offline downloads only by choice, with a size estimate. Test a warm return, eviction, a new release, a stale tab and rollback. Updating one course should leave unrelated immutable assets reusable.

### Mobile responsiveness   /   GO-40–47

Measure first paint of useful content, time to usable controls, slow interactions, memory after leaving the page and idle network traffic. Check a low-end Android phone and an iPhone under constrained network conditions. Exercise navigation, repeated playback, cancellation and backgrounding.

### Data and deployment   /   GO-49–52, 54–55

With the backend team, trace excess queries, repeated API calls, connection waits and response sizes. For static export, test direct nested URLs, relative assets, delayed imports, workers and offline API behavior under both / and /repo/. Preserve the existing D1 and D2 requirements.

## Scorecard for the first release

Provisional budgets — At most 50,000 compressed bytes of initial JavaScript and 150,000 compressed bytes of initial non-media resources on the reference course page. Count inline code and embedded data. Report media, network overhead, decoded bytes and device memory separately.

Required behavior — No unrelated feature downloads during opening or idle, no mandatory WebAssembly, no application install and no Node or npm requirement for the developer’s default build. Compare behavior with native Go. A failure of any required behavior blocks qualification regardless of size.

Field targets — At the 75th percentile on mobile, aim for largest contentful paint within 2.5 seconds, interaction to next paint within 200 milliseconds and cumulative layout shift at or below 0.1. Measure tap-to-ready separately, since a rendered spinner can precede a usable player.

Growth test — Grow the synthetic catalog from 1 to 100 to 10,000 courses while holding the selected course fixed. Require zero unrelated course downloads and identify any bytes that scale with catalog size. Report total first-use time and requests so hundreds of small files cannot earn a pass on size alone.

## Experiment 001   /   Hidden background downloads

18 December 2026. Does loading one course initially still save data if the app later caches the entire catalog? A local HTTP fixture served 10,000 synthetic lesson records in 100 courses. Three strategies ran on courses 1, 50 and 100. All nine cases returned the expected records and selected the correct lesson.

Course 1, gzip response bodies before the play action

Whole catalog     274,130 bytes at opening     + 0 idle     = 274,130 bytes

Cache all courses     3,125 at opening     + 280,530 idle     = 283,655 bytes

On demand     3,125 at opening     + 0 idle     = 3,125 bytes

The detector flagged one whole-catalog file and 99 unnecessary background requests in the two controls. All three on-demand runs had zero unrelated requests. The 54-byte player stub arrived only on the simulated play action. Two full runs produced identical result files.

Decision — Evaluate the full visit, including idle traffic. Keep the cache-all control in regression tests. Initial bytes alone produced a false tie between the last two strategies.

Limits — Node 24.24.0 ran JavaScript modules over loopback with a simulated document and explicit background fetches. The fixture excludes HTTP headers, real media and an actual service worker. The partition was supplied manually. These results establish the measurement method only.

## Work queue

002   Compiler feasibility. Build a minimal Go course page and a second fixture with visible init side effects. Compare native and generated output. Preserve eager behavior or explain the blocked split. Record exact tooling versions, input hashes and generated files.

003   Real browser. Repeat the three delivery strategies with a real service worker. Capture request initiators in the main page and workers, cold and warm visits, idle, first play and cancellation. Repeat after an unrelated course changes. Keep the full network trace and timing data.

004   Release rehearsal. Repeat the growth test on real phones and a Pages project path with WebAssembly disabled. Test stale tabs, interrupted downloads, rollback and limited storage. Reopen the design if the first tap regresses or unrelated assets arrive.

Review rule — Each entry records the question, counterexample, baseline, environment, source revision, raw trace, decision and next unresolved risk. Distinguish simulation, browser evidence, device evidence and production measurements. Keep failed runs.

## Technical references

[Go package initialization](https://go.dev/ref/spec#Package_initialization)   |   [Script evaluation and long tasks](https://web.dev/articles/script-evaluation-and-long-tasks)

[Workbox precaching](https://developer.chrome.com/docs/workbox/modules/workbox-precaching)   |   [Core Web Vitals](https://web.dev/articles/vitals)
