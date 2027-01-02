# EXP-015 | Recovering a mesh while edits continue
17 December 2026 • ForX • R1 and B1 remain open

## Decision
Keep the authoritative scene live. Build an unpublished replica in the replacement worker. Transfer full regions in rotation while accumulating the pages changed since their region was captured. Once every region has arrived, capture the remaining edits together in a single bounded message if they fit. Only expose a complete revision. Keep tracking edits made after that capture. If changes outpace this method, preserve the source and switch to an explicit fallback. A successful transfer never counts as a durable user write.

## Test design
The v0.2 scene metadata supplies the 12,607,500-byte position array length. Two synthetic arrays begin with different fill values. No terrain, GPU, browser rendering or video decoding is involved. The original EXP-011 producer in replica.mjs sent 12,607,508 bytes including the offset pair for one restart. This separate reference uses structuredClone with a transfer list. It is outside the candidate budget.

Two 256 KiB ArrayBuffers are allocated per trial, shared across both scenes. Each worker is trusted for its own scene. Unused tails are zeroed before every dispatch. Worker A copies 131,072 bytes and deliberately pauses without returning its slot. The supervisor terminates it, permanently charges that slot to the budget and starts a new generation. Both scenes then alternate through the one remaining slot. Worker B also dies in the exhaustion control. Check scene, generation, sequence, slot, revision, final marker and buffer length before returning credit. Wrong-generation, wrong-scene, prior-sequence and duplicate metadata are injected into the match predicate. These are simulated replies. A real worker actually dies, at a deterministic barrier between two halves of an update.

This budget measures transport payload capacity, including abandoned storage. It excludes source and replica arrays, test oracles, digests, maps, headers, GC, runtime and GPU allocations. All data messages transfer the entire slot even when the used prefix is short. The test makes no peak RAM, bandwidth savings or frame rate claim. Each case starts a fresh pool. A real supervisor must retain lost-slot charges across retries.

## Three recorded runs • Node 24.24.0 worker threads
| Case | Edit pattern after each nonfinal dispatch | Outcome per run |
|---|---|---|
| sweep | One active region, no repair | Both workers produced a wrong revision |
| repair | One active region requeued after edits | 4/4 exact revisions |
| churn | Two active regions requeued individually | Both stopped after 98 dispatches each |
| packed | Same two regions, final pages together | 4/4 exact revisions |
| limit63 | 63 active pages across two regions | 4/4 exact revisions |
| limit64 | 64 active pages, whole-page packets | Both stopped at 98 |
| spans64 | Same 64 pages, one touched interval per page | 4/4 exact revisions |
| edges64 | Two writes per page at opposite ends of 64 pages | Both stopped at 98 |
| exhaust | Both workers stopped mid-update | No new payload allocated, explicit exhaustion |

Each successful case checks both scenes at initial recovery and again after a new edit made while the final transfer was outstanding. The two-region packed case took 226.69–272.06 ms for the full scenario including worker startup and oracle checks before final teardown. These timings describe this local harness only. The three archived runs produced 48 exact candidate revisions and six intentionally wrong single-sweep revisions. Python 3 independently reconstructed all their expected hashes. No stale predicate test released a slot. Both slot losses and the turn limit are test outcomes, without user-facing fallback UI. Timeout is a test failure.

A fixed page costs 4,096 + 4 bytes. 63 fit, 64 need 262,400 bytes. Range encoding costs 8 bytes plus the distance from first to last touched byte inclusive. The 64-page stream used 256,576 and 256,640 bytes for the two recovery packets. Touching both ends forced 262,656 bytes despite sparse writes. This boundary depends on the encoding and workload. The 98-turn limit is provisional. All cases are deterministic synthetic workloads, without random failure timing or multi-minute stress. The Python replay checks expected state independently of the sender for every sealed revision. No worker digest is produced during partial application.

## Reproduce
1. Run sha256sum -c SHA256SUMS in the extracted directory. Run python3 verify.py for the three final receipts. exploratory.json and intermediate.json document earlier designs only. See protocol.md for changes, initial listener warnings and a corrected implementation error.
2. Run node run.mjs > replay.json then python3 verify.py replay.json. Only the lab uses Node. Production requires no added Node, npm, Wasm or cross-origin isolation. No third-party modules required.
3. For the unrun browser test, serve the extracted directory locally with python3 -m http.server 8080 --bind 127.0.0.1 and open http://127.0.0.1:8080/browser.html in a current module-worker browser. Save the displayed JSON and use python3 verify.py browser.json. Only JS syntax was checked on the HTML launcher here. Node awaits termination. The HTML Worker API gives no equivalent join promise. Slot retirement avoids inferring immediate memory reclamation.

## Next disproof
Test two disjoint ranges per page or a bitmap of changed blocks against the endpoint case, including dense rewrites. Carry the budget across repeated browser replacement attempts. Stop workers at random offsets, keep the displayed scene immutable until the swap, and measure both transfer capacity and process memory under playback. Reject a wrong revision, a partial display, a stale credit, a transport overrun or no recovery or visible lower tier by five seconds. Ordered API writes remain separate.

## Sources consulted 17 December 2026
- [HTML worker termination](https://html.spec.whatwg.org/multipage/workers.html#terminate-a-worker) and [Node worker termination](https://nodejs.org/api/worker_threads.html#workerterminate). Node docs v26.15.0, tested runtime v24.24.0.
- [QEMU live migration](https://www.qemu.org/docs/master/devel/migration/main.html) and [XBZRLE](https://www.qemu.org/docs/master/devel/migration/xbzrle.html). Iterative transfer and sparse dirty-page updates are prior art. This prototype tracks touched intervals and sends absolute bytes. It does not implement QEMU compression.
- [RFC 9000 §4.5](https://www.rfc-editor.org/rfc/rfc9000.html#section-4.5) motivates shared credit accounting on reset. This is a local application rule, with no QUIC implementation or novelty claim.
