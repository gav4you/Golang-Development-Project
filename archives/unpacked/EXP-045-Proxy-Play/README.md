# EXP-045 | Can Play get past a busy proxy?

20 December 2026 · ForX Go Web Platform · A1 and GO-57

## Decision

Keep EXP-039's application budget. Also bound the number of queued preview reads **before** submitting them to a transport. Remove a caller's waiting item on disconnect or queue expiry. Forward cancellation of an active, replaceable read. Keep other owners' requests alive. Treat overload as an explicit outcome. Never apply preview replacement to durable writes. A static client cannot enforce an intermediary's scheduling policy. For third-party delivery, test the actual path before promising a deadline.

## Reproduce

Run `sh replay.sh` from this directory on Linux with Node v24.24.0 (V8 13.6.233.17-node.66, Undici 7.30.4), Python 3.12.16 and GNU coreutils. No npm packages, external services or installation. The script checks file hashes and recorded observations, then runs five rotations of twelve cases on ephemeral IPv4 loopback ports in one process and checks new traces in a fresh temporary directory. New timings vary. A nonzero exit or incomplete trace needs investigation. Node hosts the test only. The four unchanged application modules use web APIs. Ordinary builds and runtime gain no Node, npm or Wasm dependency.

- [EXP-039]([private Drive link removed]) supplies arena.mjs, verified.mjs, isolate.mjs, latest.mjs, native.txt and both course fixtures. Its [original API kit]([private Drive link removed]) established the API controls. This test concerns scheduling.
- [Division 13 004A]([private Drive link removed]) supplied the two 3,208-byte cue bodies for course 1, revisions 1 and 2. Check the first against the archived native suffix, then compare any replacement rendered by the callback with revision 2 decoded separately using Buffer. Digests, versions and case definitions are in the first line of observed.jsonl. No new native build.
- Each trial creates a new origin and HTTP/1.1 reverse proxy. Two 262,144-byte JSON reads share one app with the new cue. The single app reserves 3,208 of 1,048,576 bytes for previews. The proxy has two upstream connections total, shared or divided equally between bulk and previews. Same response bytes in each topology. A complete body with the final chunk withheld keeps each blocker live until explicit release. The barrier waits for both JSON requests at the proxy and both at the origin in shared mode, one in split mode. Old preview barriers also require all 3,208 bytes at the client before supersession. There is no simulated network delay.
- Events are [monotonic ms from trial start, event, path, detail]. Tap means invoking show(), shown means verified output reached a synchronous callback. A late start is an origin request for /new after the test has observed timeout and downstream disconnect and then released bulk. Agent pending counts come from its read-only requests queues before release. They count entries, not bytes or active work. The harness checks drain, both bulk completions and client release. check.py requires five full sets, the outcome of every negative control and event ordering. The 350 ms deadline and 80 ms queue limit discriminate cases in this lab only.

## Recorded results

Five observations per row. Medians measure invocation to settlement in ms. A timeout, abortion or 503 never counts as a successful preview. Pending includes only the agent serving previews. In shared mode it serves both classes.

| Case | Result each time | Median ms | Late starts | Pending before release |
|---|---|---:|---:|---:|
| shared | timeout | 352.23 | 5 | 1 |
| socket80 | timeout | 351.50 | 5 | 1 |
| sharedCancel | timeout | 351.35 | 0 | 1 |
| split | shown | 6.93 | 0 | 0 |
| oldIgnored | timeout | 352.05 | 5 | 1 |
| oldCanceled | shown | 5.00 | 0 | 0 |
| otherLive | timeout | 351.43 | 0 | 1 |
| queue80 | HTTP 503 | 84.01 | 0 | 1 |
| agentBurst | timeout | 350.84 | 0 | 13 |
| gateBurst | timeout | 351.79 | 0 | 0 |
| gateRecovery | shown | 8.50 | 0 | 0 |
| gateExpiry | HTTP 503 | 82.59 | 0 | 0 |

**Disproof.** A client reservation alone failed every shared trial. Setting an 80 ms socket timeout did not cover a wait for a socket. Propagating the disconnect alone prevented late origin work while still missing the deadline. Splitting capacity let Play through at the cost of delaying the second bulk read. If a superseded read held the reserved connection, the original caller saw AbortError with either proxy. Only propagating that disconnect freed the occupied path before release.

**What remains in the queue.** A second app's still-live preview occupied the reserved connection. Twelve sequential reads each canceled after proxy arrival, followed by one timeout, left 13 pending agent entries per trial despite zero canceled requests reaching the origin. All drained after release. With a removable one-waiter queue ahead of the agent, zero remained. The continuing user's preview still completed correctly. In gateRecovery a third caller received 503 while the waiter was present. Releasing the incumbent then let the waiter display revision 2 before bulk release. gateExpiry returns 503 after an 80 ms queue budget and never submits the waiting request. The current client reports generic Error:status for both overload cases. Exposing a typed busy result is open. No automatic retries.

## Prior art and transfer limits

- [Node HTTP v24.24.0](https://nodejs.org/docs/latest-v24.x/api/http.html#agentrequests) documents agent queues. [Request timeouts](https://nodejs.org/docs/latest-v24.x/api/http.html#requestsettimeouttimeout-callback) apply to sockets. This kit observes public counters and never alters agent internals.
- [HAProxy Enterprise 3.4r1](https://www.haproxy.com/documentation/haproxy-configuration-manual/latest/#4-timeout%20queue) documents a separate queue timeout and 503. [NGINX](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_ignore_client_abort) documents whether upstream connections close after client abort. These are precedents. Neither product was tested. No novelty claim.
- [Go request context](https://go.dev/src/net/http/request.go#L351) and [Go transport](https://go.dev/src/net/http/transport.go#L1684), source viewed 20 December 2026, show disconnect cancellation and removal of non-waiting entries at the queue head before enqueue. Do not project Node counts onto Go. Test cancellations behind a live waiter as well as at the front.

This is a bounded scheduling experiment with synthetic holds, identity encoding and no rendering, browser, TLS, H2/H3, service worker, media contention, heap or phone measurement. Chromium executable and usable graphical display were missing here. The gate is a local test sketch, with a separate bulk agent, one active preview, one waiting and no fairness guarantee. The gate's 1,200 ms backstop allows the client timer to fire first except in gateExpiry. No claim of robustness to arbitrary races, fairness across many viewers or adequate capacity. Do not ship the harness.

Next compare a Go proxy using request contexts and a removable queue against its transport alone. Test H1 and H2 under playback with a real browser, multiple owners and timed disconnects around slot handoff. Observe starts, terminal states and pending counts directly. Reject stale output, an expired request starting after observed cancellation, stranded capacity, canceled unrelated work or starvation. Measure bulk delay and full tap-to-usable separately.
