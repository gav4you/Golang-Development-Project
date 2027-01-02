# EXP-010 | Binary ownership across workers | 17 December 2026

## Decision under test
Can we send a typed view to a worker and treat its declared range as the entire transfer? Can length equal to capacity establish sole ownership? Reject either claim if a neighboring marker reaches the receiver or a still-needed alias becomes detached. Real browser and transpiler validation remain open.

## Reproduce
Run node test.mjs with Node 24.24.0. The test uses a real worker thread, with no packages, external service or Wasm. A failure throws. Compare the output with results.json. An initial run plus ten consecutive repeat runs yielded identical JSON. Node is a test tool only. For the pending browser comparison, serve this directory on a trusted local development origin, open index.html with a module-worker-capable browser and save the displayed JSON, browser version and any skipped tests. Never publish this directory. The browser path has not been executed. It uses the native Worker interface. No production build dependency is proposed.

## Measurement
A synthetic Uint8Array has the same 12,607,500-byte extent as the EXP-004 position array. The changed range is 4,096 bytes at offset 6,144. The worker records the received logical extent, offset, accessible backing length, a non-cryptographic payload checksum and the bytes on either side. The sender retains an unrelated 16-byte sibling and checks it after each message. These are logical sizes and alias behavior. No physical memory, copy count, throughput or rendering claim follows.

- Default structured cloning and transferring the backing buffer both delivered a 4,096-byte view with a 12,607,500-byte backing store. Both exposed adjacent markers 171 and 215. Only transfer detached the sender's sibling.
- Exact borrowed copy plus transfer exposed 4,096 bytes, preserved the sibling and matched the checksum. The separate privately filled writer also delivered 4,096 bytes. Its original arena is unused. This is a construction alternative for new output, not a way to avoid copying arbitrary borrowed slices.
- A separate full-width 128-byte view still had an 11-byte alias that became detached on transfer. Shape alone cannot show exclusivity.
- 120 borrowed combinations cover ten sizes, four offsets and three suffixes, including empty and full-width inputs. The sender overwrites the view immediately after posting. The worker must still observe the original checksum. Rejection tests cover use after consumption, a failing port, detached inputs, other element types, shared and resizable storage where available.

## Proposed SDK rule
Treat imported slices as borrowed. Copy just the authorized range into a fixed buffer before handing it to a worker. Expose an optional move operation only on a fresh, privately produced output object. Keep its backing bytes inaccessible and consume it once. A successful post is not a delivery acknowledgement. A failed send consumes the writer. Provide explicit application-level acknowledgements before relying on delivery. The writer is a small semantic example, not a high-throughput encoder. Both paths assume trusted, same-realm, ordinary byte arrays and normal ports. This is not a security sandbox. The test has one message outstanding at a time. Aggregate in-flight byte limits, concurrent pressure and transfer timing remain open.

## Compiler falsification
The uncompiled gopherjs/ fixture targets the documented GopherJS v1.21.1 mapping. With an independently verified pinned toolchain compile main.go in a matching module and load before.js before the output. Record compiler SHA, runtime and browser. The observer logs the logical length, Go capacity, JS backing extent and cloned extent, then mutates the JS view. In the ordinary and cap-limited cases a Go byte of 77 indicates aliasing. A byte of 41 means that mutation did not reach this instance of the parent. For the copied control the parent must remain 41. Copying a Go slice may still leave spare capacity. Verify the worker-visible extent independently. Repeat on other compiler bindings before assuming their representation. If the compiler already returns a private exact copy, investigate removing redundant copying only with a documented lifetime guarantee and evidence. Reject any borrowed path with a detached sibling, visible extra bytes or changed content.

## Prior art and sources consulted 17 December 2026
- Go slice expressions and the capacity restriction https://go.dev/ref/spec#Slice_expressions
- GopherJS js package, v1.21.1, typed conversions https://pkg.go.dev/github.com/gopherjs/gopherjs/js
- HTML structured serialization of ArrayBuffer views https://html.spec.whatwg.org/multipage/structured-data.html#structuredserializeinternal
- Node 24 worker transfer semantics https://nodejs.org/docs/latest-v24.x/api/worker_threads.html
- Comlink explicit transfer lists https://github.com/GoogleChromeLabs/comlink#comlinktransfervalue-transferables-and-comlinkproxyvalue

The primitives and explicit transfer idea have prior art. This experiment applies them to the proposed binding contract. It establishes no compiler defect or originality claim.
