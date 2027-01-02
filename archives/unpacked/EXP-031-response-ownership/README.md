# EXP-031 | Direct response reads and ownership
18 December 2026, 14:23 Israel. GO-57, A1, I1. Local HTTP only. Node v24.24.0, bundled Undici 7.30.4, Linux. No npm packages. Test harness only.

Run sh replay.sh from this directory. Requires node, timeout, sha256sum, cmp and a loopback socket. kit/ contains the unmodified v0.2 API pair and results. api.mjs and arena.mjs are EXP-023's unmodified baseline. Test data are synthetic. Assertions include expected failures of proposed optimizations.

## What changed
Could four 256 KiB reservations share one 1 MiB ArrayBuffer while Fetch fills a single view directly? No. The Streams pull-into algorithm transfers the entire backing store. Node also warns against pooled buffers. This test applies that known constraint to our moving allocator. No novelty or speed claim.

* Baseline array in the trace records three verified HTTP bodies, abort of the stalled fourth call, rejection of one excess byte and a clean arena. Peak is reserved response bytes only.
* In the direct arms a real Fetch response sends headers and stalls. Before stopping the pending BYOB read, test three other slots with synchronous sentinel writes. These are storage probes, not three additional HTTP calls. All three failed in the shared arm. All succeeded with independent buffers. Cancelling returned no view. Aborting rejected. Never count a missing buffer as reusable. The test does not bound memory retained by the host after loss.
* A valid 262144-byte JSON string followed by one space fooled an early return at capacity. With isolated storage, read into the final byte again when full. Any new byte invalidates the whole payload. Only parse on confirmed EOF with a returned view. Rebuild the array from each returned buffer. For trusted Fetch only. This assumes a source that does not alter the destination on an empty read.
* Boundary results per cap are exact length, one extra space, and explicit cancellation during a stalled final probe. The latter sends a complete valid prefix without ending the response. Nine limits, three outcomes each. Enforce an independent deadline in a real client. No retry or slot replacement strategy tested here.

Keep default reader and bounded copies for shared storage. Independent buffers for direct reads remain experimental. Repeat in browsers with compressed bodies, cancellation churn and deadlines. Reject wrong values, lost siblings, false EOF, stranded reservations or a response staging overrun. No browser, Go, Rust, GC, process memory or throughput measurement.
 
https://streams.spec.whatwg.org/#readable-byte-stream-controller-pull-into
https://streams.spec.whatwg.org/#read-into-request
https://nodejs.org/api/webstreams.html#class-readablestreambyobreader
