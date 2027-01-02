# EXP-011 | Mesh replica correctness during overload | 17 December 2026

**Decision for a prototype.** Apply each operation in order to one source of truth. When the renderer has capacity, freeze the updated pages into a message and start a fresh change set immediately. Accept a matching acknowledgement to authorize the next send. Clearing the pending pages in that acknowledgement can erase newer edits to the very same region. For example, send A=1, write A=2, then clear A when the reply for A=1 arrives. A remains stale even if later updates elsewhere are delivered.

## Reproduce
Node v24.24.0 ran these tests. There are no npm dependencies. The candidate module replica.mjs uses ECMAScript built-ins and a port with postMessage. Node workers, file reads and SHA-256 are test harness facilities only. No WebAssembly is used.

- Run sha256sum -c SHA256SUMS first.
- Run node run.mjs > replay.json and compare with results.json. Run node fuzz.mjs > check.json and compare with fuzz.json. Do not overwrite the originals. Expected negative controls deliberately disagree with the oracle.
- trace.json comes from EXP-008. Only its simulated list of admitted input indices is reused. scene.json supplies EXP-004's mesh position array size. The content is synthetic. The worker does not render, decode or use actual mesh coordinates. There is no inference from those simulated indices to real delivery timing.

## Results
For a zero-initialized 12,607,500-byte arena, 48 input ticks produce 113 ordered, noncommuting edits in the sparse workload. The producer sends 24 replicas or updates via a real worker thread. It incorporates further edits before consuming each reply. Check the full worker state against an independently maintained byte buffer's SHA-256 at every sent revision. The source alias must stay live. See protocol.md for rejection rules.

| Strategy | Mismatched snapshots / 24 | Payload bytes | Range index bytes | Final state matches |
|---|---:|---:|---:|---|
| Full snapshot | 0 | 302580000 | 192 | Yes |
| Keep only last edit's affected pages | 24 | 102436 | 192 | No |
| Clear sent pages on reply | 14 | 274504 | 560 | No |
| Rotate at dispatch | 0 | 327764 | 632 | Yes |
| Rotate and replace worker once | 0 | 12922976 | 616 | Yes |
| Rotate, dense workload of 48 full-arena edits | 0 | 302580000 | 192 | Yes |

For sparse data the candidate sent 99.89% fewer payload-plus-index bytes than the full snapshot reference. This measures logical typed-array bytes only. It excludes headers, replies, allocator and transport overhead. Dense input erased the savings. A subset of incorrect snapshots can self-heal on later writes, so final-state checks alone are insufficient. Three reruns on the final sources matched the original JSON exactly.

A second local differential harness using structuredClone and transfer lists checked 256 seeded sequences with 29,801 edits, 9,535 intermediate byte-for-byte comparisons, 1,882 worker resets before acknowledgement and 256 exact final matches. It models resets without real threads. The main test actually terminates one worker after receiving its reply, withholds the acknowledgement, starts another and discards the stale reply. A separate check reuses the same revision across epochs. An empty restart path was corrected to avoid sending a redundant revision zero. No in-flight crash or timeout detector was tested.

## Scope and next test
Only use page granularity inside a scene that the worker is authorized to read in full. EXP-010's exact range rule still applies at any narrower boundary. The candidate copies selected pages into a privately owned buffer, never transferring the source arena. Input records, user writes, API commands and intermediate animation events are not interchangeable with absolute state. Keep them ordered with separate durability and idempotency rules. This test includes no persistence, write acknowledgements or server reconciliation. Memory is limited here to one outstanding update per scene plus source state and bookkeeping. There is no global multi-scene quota or measured peak RAM bound. A missing acknowledgement stalls progress until the supervisor intervenes.

Next, exercise a browser worker with an actual generated Go caller, a bounded shared byte budget and an explicit recovery deadline. Terminate the worker during application, then inject stale replies and model concurrent camera reversals and writes. Reject state or ordered-write mismatches, an unbounded queue, stale credit, exposure across ownership boundaries, or recovery exceeding the proposed five seconds. Measure throughput, main-thread pauses and input-to-display latency independently.

## Prior art consulted on 17 December 2026
- [Three.js BufferAttribute](https://threejs.org/docs/pages/BufferAttribute.html) covers changed ranges and clearing them. This experiment does not test Three.js.
- [Linux KVM dirty rings](https://www.kernel.org/doc/html/latest/virt/kvm/api.html) illustrates an analogous need to re-arm tracking before copying changed memory. Here the source has a single synchronous producer, so no edits interleave during capture.
- [RFC 6143 §7.5.3 (March 2011)](https://www.rfc-editor.org/rfc/rfc6143.html#section-7.5.3) describes incremental updates and requesting replacement content when receiver state is lost.
- [HTML messaging](https://html.spec.whatwg.org/multipage/web-messaging.html) is the target browser contract. No originality claim or browser pass.
