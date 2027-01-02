# EXP-025 | A queued write can commit the wrong value exactly once
17 December 2026, 22:25 Israel • ForX Go Web Platform • I1, A1 and R1

## Decision
Capture the absolute destination, method and JSON representation synchronously at the JS call boundary. Keep cancellation live. Budget the UTF-8 body bytes for admitted requests separately from response storage. For ordered writes persist the same immutable request identity and representation before first dispatch, and require explicit recovery. This client prototype captures the request in memory. It does not implement persistent storage or change retry policy.

## Why this matters
EXP-023 asked callers to leave queued objects unchanged. We tested whether an immediately available buffer makes immediate caller reuse safe. The client's await inside arena.use gives control back to the caller even on the fast path. Mutation after invocation changed the write. This is an API contract hazard in the low-level transport. EXP-016's higher-level writer privately constructs its record and its existing test still passed.

## SQLite loopback evidence
Each case starts a private instance of EXP-016's unchanged server.py with predecessor checking. Submit an add of 7, change the same object's add field to 99 on the next synchronous statement, then observe persisted state through /state. Manually resubmit the original 7 with the same identity. Each case committed exactly one effect. The test uses new disposable databases. No external service or real business records were touched.

| Transport | Response storage on entry | Persisted addition | Explicit replay |
| --- | --- | ---: | --- |
| EXP-009 | No queue | 7 | 200, original receipt |
| EXP-023 | Free | 99 | 409, conflict |
| EXP-023 | Held by stalled read | 99 | 409, conflict |
| Snapshot | Free | 7 | 200, original receipt |
| Snapshot | Held by stalled read | 7 | 200, original receipt |

## Counterexamples
A separate HTTP echo compared the exact path and JSON string against the invocation-time representation. Four delayed cases changed a nested field, a URL object, a class with a prototype toJSON method, or a Node Buffer. Every body included Hebrew text and a decimal string above the safe integer range. All bodies used values with deterministic serialization.

| Transport | Exact pairs out of four |
| --- | ---: |
| EXP-023 | 0 |
| Shallow object copy and fixed URL | 1 |
| structuredClone and fixed URL | 2 |
| Snapshot | 4 |

The clone lost the class serializer and represented the Node Buffer as an indexed object. Buffer is a lab-only package interoperability control. Native JS TypedArray serialization is a separate wire format decision. No claim about a specific npm library, Go compiler or browser follows.

## Budget and regression checks
Two 23-byte requests filled the experimental 46-byte allowance. Each used 17 UTF-16 code units. The excess request, cancelled and expired waiters, non-JSON and cyclic inputs, BigInt, and aborts before and during serialization never arrived. Only /one and /two reached the echo. The final pending byte count was zero. The 24 earlier API checks and the ordered writer's store-failure test passed. EXP-023's response, scheduling and cleanup observations matched the saved trace after excluding two added counters and runtime labels. Its synthetic URLs were made absolute to match browser URL resolution.

This allowance covers retained serialized body lengths, not temporary stringify or encoding allocations, original object lifetimes, headers, queue overhead, fetch copies or total memory. Synchronous conversion can stall the main thread. Calling user-defined serializers can have side effects even if admission later fails. The default 64 KiB request budget is experimental. Plain JSON can still lose undefined fields and nonfinite numbers. A typed encoder should reject invalid values before conversion. Cancellation after server acceptance cannot undo a write.

## Reproduce
Run sh replay.sh from exp025 with Node 24.24.0, Undici 7.30.4, Python 3.12.16 and SQLite 3.55.0. Results from three fresh runs matched byte for byte after excluding ephemeral server details from the output. Python independently checks recorded database state, received payloads and accounting. The client modules use standard web primitives. Node and Python are lab tools only. No installation, external network, npm or Wasm required.

Input archives on ForX Drive, SHA-256
- EXP-016-ordered-writes.zip — f9c5f8d27152f102c9f61e58d97f5f5a09ab5a06ef293c3f8a94c9175066cb11
- EXP-023-response-budget.zip — 890dc38579dc6df6706abe4af6578c34cee6906a5841819a51d771b89e37f96a

Next, run the included index.html via a loopback static server in target browsers. It uses a mock echo and was syntax-checked only. Repeat through a pinned Go-to-JS binding with pooled requests, test a durable outbox across restarts and measure encoding time during 3D and media loads. Reject a changed destination or body, a second effect, a lost cancellation, excess retained bytes or input-to-paint p95 above the project's 100 ms target.

## Prior art and primary sources consulted 17 December 2026
- [Go net/http RoundTripper](https://pkg.go.dev/net/http#RoundTripper) documents caller ownership obligations while a transport may still read a request.
- [ECMAScript JSON serialization](https://tc39.es/ecma262/multipage/structured-data.html#sec-serializejsonproperty) invokes toJSON. [HTML structured serialization](https://html.spec.whatwg.org/multipage/structured-data.html#structuredserializeinternal) follows separate copying rules. [Node Buffer](https://nodejs.org/api/buffer.html#buftojson) documents its custom representation.
- [Workbox StorableRequest](https://developer.chrome.com/docs/workbox/modules/workbox-background-sync#storablerequest) is prior art for retaining requests. [RFC 9110 §9.2.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2) limits automatic replay of non-idempotent operations. No originality claim or automatic POST retries.
