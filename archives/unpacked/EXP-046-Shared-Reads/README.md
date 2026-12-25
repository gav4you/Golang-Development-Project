# EXP-046 | Who owns a shared preview?
ForX Go Web Platform · 20 December 2026, 21:24 Israel · I1 and A1 · EXP-039 and EXP-045

## Decision for the Go binding
Share only active, credential-free public reads of the same immutable cue. Treat each caller as a separate subscription. Its signal controls its wait. Cancel the upstream operation when the last subscriber leaves. Remove the group before aborting and retire it by object identity on completion. Keep any completed-value cache separate. A generic wrapper that simply forwards a caller's signal to an npm cache cannot promise independent cancellation.

Use one instance per application. Import share from share.mjs and isolated from isolate.mjs. A caller passes its own deadline via AbortSignal.timeout or AbortSignal.any. The eventual Go binding must release per-caller callbacks and check ownership again immediately before updating UI state.

    const app = isolated()
    const previews = share(app.cues)
    const signal = AbortSignal.any([view.signal, AbortSignal.timeout(350)])
    const cue = await previews.cues(url, { course, revision, hash, signal })
    signal.throwIfAborted()
    paint(cue)

The trusted descriptor uses an absolute URL string, positive 32-bit course and revision numbers, and an independently supplied lowercase SHA-256 digest. This example assumes a fixed GET policy, 3,208-byte payload, no credentials and a synchronous paint callback. The underlying app checks length, MIME type, digest and header binding. Only immutable strings are shared. Never apply this key to personalized data, writes, access decisions, mutable responses or fetches with differing request policies. No automatic retries. Two unfinished operations at most, including canceled calls awaiting cleanup, 16 subscribers per live group and a 3,000 ms group timeout. These are test limits. A late joiner inherits the remaining group time. Other keys may still queue at the single underlying cue slot. Include canceled but unsettled work in admission counts.

## Results
The null hypothesis was that one cached fetch plus each caller's own signal gives independent cancellation. Open two reads of the same cue with caller A first. Hold the response open after all bytes reach EXP-039's reader. Start B and change ownership before EOF. Both actual lru-cache 11.5.1 browser ESM entry points ran under Node. Each scenario ran three times per entry, six combined per mode. Shared and independent controls were rerun in each batch. The package documents a single underlying fetch per key. The disagreement is with our proposed binding contract, not an upstream defect.

| Scenario | Independent calls | Direct cache.fetch | Cache plus Promise.race per caller | share.mjs |
|---|---|---|---|---|
| Both finish | 2 GETs | 1 GET | 1 GET | 1 GET |
| A leaves | B succeeds on second GET | B also aborts | B succeeds | B succeeds on first GET |
| B leaves or expires | B stops | B still receives value | B stops | B stops |
| Both leave | Disconnect | Disconnect | Still active at inspection | Disconnect |
| Both leave then C retries synchronously | New GET succeeds | C inherits abort | C joins abandoned GET | New GET succeeds |
| B expects revision 2 at same URL | Digest mismatch | Digest mismatch | Digest mismatch | Digest mismatch |
| Damage first body then retry | Only A reads damaged body | A and B reject | A and B reject | A and B reject |

The direct adapter missed 24 of 48 terminal-outcome checks. The race wrapper matched those outcomes but kept the body and slot live after both callers canceled in 6/6 trials. The test allowed 180 ms for the server to see disconnect, waited another 8 ms, then explicitly released the response. This measures retention during a stall. It does not show a permanent leak. The candidate met all 48 outcome checks and closed before release in all six no-owner cases. The damaged-body case always recovered on the subsequent call. No bandwidth saving is claimed for an abort after body arrival.

## Counterexamples
schedules.mjs drives a separate synthetic transport that can resolve after cancellation. All 414 ordered subsets of cancellations for one through five waiting readers were checked, including the empty subset. Every surviving reader must obtain the value, every canceled reader must reject and only the last cancellation may stop a started transfer. Three intentionally weakened implementations failed in different ways.

- Aborting before removal let an upstream abort listener synchronously rejoin the retired group and obtain its old result.
- Deleting by key alone let a late completion evict its replacement. A third subscriber started a third operation instead of joining the second.
- Listening directly on a caller signal allowed an earlier listener using stopImmediatePropagation to suppress cleanup. A private dependent signal handled that case here.

The first diagnostic asserted complete transport cleanup immediately after the caller rejected and saw one pending operation. The revised test checks after a turn of the event loop following late completion. Caller settlement and transport settlement are different events. The harness also checks overload, admission after departure, different URL, course, revision or digest and cancellation before dispatch. No browser or Go signal mapping was run.

## Reproduce
Run `sh replay.sh` in this directory on Linux x86-64 with Python 3.12.16, Node 24.24.0 (V8 13.6.233.17-node.66 and Undici 7.30.4), GNU coreutils and loopback sockets. No installation, lifecycle scripts or network downloads. Raw data contains monotonic event times in ms, per-caller outcomes and slot state at release. The checker verifies 192 cases and 270 GETs by outcome and count. Timing can vary. The 40 ms deadline is an injected test condition. The ordinary app prototype uses web APIs only. Node and the npm fixture are comparative tools. No mandatory Node, npm or Wasm dependency.

- [Original kit 0.2]([private Drive link removed]) supplied kit/ unchanged. All 12 controls were rerun. They exercise the original transport independently.
- [EXP-039]([private Drive link removed]) supplied the three web modules and course 1 revisions 1 and 2 from Division 13. [EXP-045]([private Drive link removed]) tested proxy queues. This run isolates callers sharing a single app. It does not test a proxy.
- vendor/ contains the local npm 11.21.3 distribution's lru-cache 11.5.1 package metadata, Blue Oak 1.0.0 notice and two browser ESM paths selected from its exports plus required siblings. The minified default and raw package code are unchanged. No declaration files or registry provenance verified. No TypeScript, browser or complete resolver qualification.
- Prior work reviewed 20 December 2026 includes [LRUCache fetch](https://isaacs.github.io/node-lru-cache/classes/LRUCache.LRUCache.html#fetch), [Go singleflight v0.25.0 Forget](https://pkg.go.dev/golang.org/x/sync@v0.25.0/singleflight#Group.Forget), [TanStack Query cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation) and [DOM abort propagation](https://dom.spec.whatwg.org/#abortsignal-signal-abort). Coalescing, forgetting and cancellation are established. No novelty claim.

Next generate the Go wrapper and test a real browser with two controls through the EXP-045 proxy. Exercise navigation between delivery and paint, shared signals, timed-out groups and abort during teardown. Reject stale paint, lost live readers, extra upstream starts, an abandoned transfer beyond its cleanup bound or retained Go callbacks.
