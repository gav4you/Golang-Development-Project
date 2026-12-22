# EXP-023 | Concurrent JSON response storage
17 December 2026, 17:20 Israel • A1, S1, B1 and X1 remain open

## Decision
Use a shared fixed byte buffer for staging decoded response bodies in the next client prototype. Assign each operation a maximum before starting fetch, bound both active and waiting counts, and start its deadline before it queues. Keep the reservation through retries and parsing. Cancelled waiters leave without a network request. For controls with a hard deadline, test a dedicated reservation. No single scheduling policy qualified.

This is a per-client bound on application-owned response accumulators. The host must share one client or explicitly divide a total budget across clients and workers. Fetch, decompression, incoming chunks, queued metadata and request bodies, strings, parsed objects, garbage collection, graphics and media are outside it. There is no process memory, browser, Go, GPU, 8K or endurance result.

## Test 1 • Why counting reservations alone fails
Hypothesis: four 256 KiB limits suffice for a 1 MiB staging budget. We fed eight distinct JSON strings through controlled ReadableStreams. Each body arrived as 262,143 bytes and a final quote. A barrier held all streams in each batch before EOF. An instrumented EXP-009 client counted backing-array capacities at allocation and replacement. It debited the old array after the copy and the last one just before decoding. All contents were checked. These are logical array capacities, not garbage collection or resident-memory samples.

| Arm | Peak bytes | Result |
| --- | ---: | --- |
| Eight simultaneous, individual limits | 2,359,295 | Exceeded |
| Two batches of four, sum of reservations capped | 1,310,719 | Exceeded by 262,143 |
| Four active, four waiting, shared buffer | 1,048,576 | Stayed within staging budget |

In the second arm three complete buffers coexist with the fourth old and new buffers during its last copy. Their sizes sum to 3 × 262,144 + 262,143 + 262,144. The adversarial split demonstrates a possible overlap. Actual network chunk frequencies are unknown. Python recomputed totals and content digests from the traces.

## Test 2 • Fragmentation and cancellation
A real HTTP loopback server paused four responses after 64 KiB each in four 256 KiB reservations. Releasing the first and third left 512 KiB free but no contiguous fit for a 512 KiB call. With compaction off the call waited. With compaction on, copying two live prefixes in place moved 131,072 bytes and admitted it before either remaining response finished. The API resolves each location after each await. No array view is returned. This relies on synchronous access in one JS realm. A seeded 4 KiB stress run verified 2,000 split JSON values through 2,316 relocations. Repeated copies and zeroing can consume main-thread time.

A full queue, an oversized reservation, a cancelled waiter and an expired waiter produced no server hits. Active body cancellation released space. Malformed JSON and a 100-byte gzip stream expanding to 65,538 bytes with a 512-byte limit both failed and left the buffer reusable. All 24 earlier EXP-009 loopback checks passed separately.

## Test 3 • A queue can miss a deadline with room to spare
A synthetic 768 KiB reservation was held until the small control completed or expired. A 512 KiB reservation was already waiting. A 128-byte reservation then arrived. Strict FIFO missed its 250 ms deadline before fetch despite 256 KiB free. Splitting the same total into 768 KiB bulk and 256 KiB interactive clients admitted the control but refused a later 1 MiB bulk reservation. Letting one fitting waiter bypass the blocked head admitted one control, expired the second and allowed a later 1 MiB reservation. This is an intentionally blocked workload, not a latency benchmark. A request's reservation is its declared maximum, not its eventual response size.

## Replay
Node 24.24.0, bundled Undici 7.30.4, Python 3.12.16. The three final trial files matched byte for byte. Run from exp023. No packages or external connections required.

    sha256sum -c SHA256SUMS
    node api.test.mjs
    node extra.test.mjs
    node stress.mjs
    node measure.mjs > replay.json
    python3 verify.py replay.json
    python3 verify.py

The API and allocator modules use web platform primitives only. Node and Python are lab tools. original.mjs matches the v0.2 kit. legacy.mjs and the unchanged test files came from EXP-009-zero-gap-review.zip (SHA-256 36db41e709558203e53e6f787300fbd38966570ed47a8dcd4082c3042b6c1708). measure.mjs checks the legacy digest before inserting capacity counters. A preliminary generation script stopped before producing api.mjs. The corrected build ran the recorded tests.

For the unrun browser control, serve the directory on loopback with python3 -m http.server 8080 --bind 127.0.0.1 and open http://127.0.0.1:8080/browser.html in an isolated tab. Only its script syntax was checked. It exercises the fixed-buffer synthetic burst.

## Limits and next test
The default 1 MiB request reserves the entire default client. Explicit smaller limits are necessary for concurrency. A larger single request needs a deliberately larger client. The prototype holds capacity even during retry delay. Treat queued request bodies as immutable. No new write retry policy is proposed. The caller must separately protect against huge parsed object graphs and unbounded retained results.

Next, repeat with compressed and object-heavy payloads, time compaction, and measure input-to-paint, live heap and retained objects alongside EXP-019's rendering and media workload. Compare hard reservations with limited bypass. Reject any byte overrun, mixed response, expired waiter sent, stranded reservation, lost control or input-to-paint p95 above 100 ms. Keep the two-hour S1 endurance test separate.

## Prior art checked 17 December 2026
- [Go x/sync weighted semaphore v0.25.0](https://pkg.go.dev/golang.org/x/sync@v0.25.0/semaphore) and [queue implementation](https://go.googlesource.com/sync/+/master/semaphore/semaphore.go), blob f2a7d3ff494dfbb2a8b11940c073027fc2168fde. Strict queue order protects large waiters from starvation.
- [WHATWG Streams](https://streams.spec.whatwg.org/#qs) defines queue backpressure. [NGINX proxy buffering](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_buffers) configures buffers per connection. Our budget spans concurrent application calls.
- [Kubernetes API Priority and Fairness](https://kubernetes.io/docs/concepts/cluster-administration/flow-control/) separates capacity by priority. This experiment applies the idea to byte reservations. [ECMAScript typed array copyWithin](https://tc39.es/ecma262/multipage/indexed-collections.html#sec-%typedarray%.prototype.copywithin) supplies the local relocation operation. No novelty claim.
