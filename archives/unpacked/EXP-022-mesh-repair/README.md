# EXP-022 | Repairing a scene while one coordinate keeps changing
ForX Go Web Platform • 17 December 2026, 16:28 Israel • R1, B1 and G1 remain open

## Decision
Keep the original scene live while a worker rebuilds a private copy. For the final repair, estimate three encodings on each 4 KiB page. Use a single range, two ranges, or a bitmap plus touched four-byte words, whichever fits in fewer bytes. With no bitmap slot available, send a conservative single range. Preserve explicit fallback. The mask pool is an independent memory cost.

## What we tested
EXP-015 failed on two endpoint writes per page. We asked whether two ranges per page would also handle repeated edits of X alone in EXP-017's packed XYZ layout. Splitting is worthwhile only if the largest untouched gap saves more than the extra eight-byte header. A stride of 12 leaves an eight-byte gap, so splitting offers no savings. The alternative uses 128 mask bytes for 1,024 possible words plus one eight-byte header and four bytes per marked word.

We reused EXP-015's worker loss, revision and payload accounting. Its zero-based byte spans now round outward to whole four-byte words in all arms. The endpoint baseline still requires the original 262,656 bytes. Each of two 12,607,500-byte synthetic scenes uses the position size in the v0.2 kit. Values are test bytes. A dies after copying 131,072 bytes. Its missing 256 KiB buffer remains charged. Both scenes share the other 256 KiB buffer. Each of the first 49 sends per scene is followed by edits, including writes to already copied regions. An edit after the first sealed capture must appear in the next revision. Stop after 98 sends per scene or reject a trial beyond five seconds. In the exhaustion control both workers die.

## Results
Node 24.24.0 on Linux. Each row ran three times. Numbers are the first planned final packet per scene, including binary headers. A successful row produced two exact revisions per scene per run. A fallback published zero revisions. The entire 262,144-byte buffer still transfers, with unused bytes zeroed. These counts establish whether the repair fits. They do not establish bandwidth, memory or frame rate improvements.

| Workload | Plan | Used or required bytes | Outcome |
| --- | --- | ---: | --- |
| 64 pages, first and last byte | One range | 262,656 | Fallback |
| Same | Up to two ranges | 1,536 | Exact |
| 64 pages, low byte of each X word | One or two | 262,140 | Exact, four bytes spare |
| Same | Adaptive | 96,084 | Exact |
| 65 pages, all four bytes of each X word | One or two | 266,232 | Fallback |
| Same | Adaptive | 100,176 | Exact |
| 64 pages, 990 marked words per page | Adaptive | 262,144 | Exact |
| Same with 991 | Adaptive | 262,400 | Fallback |
| 130 pages, endpoint writes | Adaptive, 64 masks | 272,400 | Fallback |
| Same | Adaptive, 128 masks | 11,280 | Exact |

The 65-page trial updated every complete X word whose start lies on a selected page. Pages alternate between two regions, so X offsets follow the global stride. One page lacked a bitmap and used a range. In the density tests one byte changed per marked word, with isolated holes beginning at word one and spaced by 29. The 990/991 boundary is specific to this pattern and encoding. The 130-page control exceeded the metadata pool. Doubling that pool from 8 to 16 KiB per scene restored recovery for that case. This excludes JS object and index costs, source arrays, replicas, test arrays, hash buffers, transport capacity and runtime overhead. No total memory bound is claimed.

A separate Python 3.12.16 calculation reconstructed 84 committed states and 78 final source states across all 39 trials. It reduced repeated byte changes to an affine recurrence and compared SHA-256 values. Per trial set the supervisor rejected 6,766 injected stale or invalid metadata probes. These probes test the local matching predicate. A separate 4,160-case codec check includes every nonempty subset of 12 spaced positions, tail pages and a mixed-format packet. All 569 invalid inputs in the control set were rejected before writing to the replica. No general decoder safety claim follows.

## Replay
From the extracted exp022 folder run the commands below. The built-in Node worker threads and Python are test tools. No product Node, npm, Wasm or additional packages are required.

    sha256sum -c SHA256SUMS
    python3 verify.py
    node controls.mjs
    node run.mjs > replay.json
    python3 verify.py replay.json

The three trial JSON files are the measured evidence. Compare the control output with controls.json. Timing varies. Browser testing is pending. Serve the folder on loopback with python3 -m http.server 8080 --bind 127.0.0.1 and open http://127.0.0.1:8080/browser.html to test module workers. Preserve failed runs. Only launcher syntax was checked here.

## Encoding and limitations
Each record starts with two little-endian uint32 values. A positive end denotes a page-local half-open byte range. Zero end denotes a page-aligned bitmap, with low bits first and values following in ascending word order. Records are sorted. The decoder checks the complete packet before applying it. The tracker stores edits made through its mark function only. Publication here means a sealed digest in the worker protocol. No GPU draw or visible recovery was tested.

Next, compare a byte bitmap on sparse partial-word edits against the word encoding. Test repeated worker loss in a browser while recording peak memory and presentation under video load. Reject any torn scene, stale credit, discarded source edit, transport overrun or failure to show recovery or explicit fallback within five seconds. Keep CPU reassembly separate from independent GPU dispatch alignment.

## Prior art and provenance
- [Three.js BufferAttribute](https://threejs.org/docs/pages/BufferAttribute.html) documents component update ranges. [Roaring format](https://github.com/RoaringBitmap/RoaringFormatSpec/blob/master/README.md) compares bitsets and runs by encoded size. Both were consulted on 17 December 2026. This prototype uses a separate local format. No originality or interoperability claim.
- [WebGPU draft, 16 November 2026](https://www.w3.org/TR/2026/CRD-webgpu-20261116/#dom-gpuqueue-writebuffer) informed the four-byte granularity. [HTML structured data](https://html.spec.whatwg.org/multipage/structured-data.html) describes transferable objects. Browser performance and actual GPU writes remain open.
- Adapted from EXP-015-worker-recovery.zip (SHA-256 7e07257e97ed7744a1d432ff26e4dc55ff3ce5d042a16a6c5699e14bcfd24eea) with scene.json matching the original v0.2 kit. The initial pilot showed 64 low-byte X pages still fit by four bytes, motivating the 65-page full-coordinate test.
