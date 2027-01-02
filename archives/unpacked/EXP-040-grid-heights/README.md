# EXP-040 · Height storage and surface error
ForX Go Web Platform, 20 December 2026, 06:19–06:21 Israel. G1, I1 and GO-57. Decision recorded at 10:05. Extends EXP-017/028/030/038. Input from the original v0.2 kit. Original scene.py, scene.json and the prior EXP-038 Mesa setup and EXP-037 JavaScriptCore harness are included.

Run `sh replay.sh ../results` in the extracted folder. This compares regenerated inputs, traces and decoded geometry against the saved records on the specified stack. Linux x86_64, GCC 14.2.0, Python 3.12.16, NumPy 2.3.5, Node 24.24.0 (V8 13.6.233.17-node.66), JavaScriptCoreGTK 2.54.3, Mesa 25.0.7 llvmpipe LLVM 19.1.7 GLES 3.2. Test tools only. No application Node, npm or Wasm dependency. No Go SDK or compiler output tested. The two JS engines exercised the handwritten bridge with WebAssembly unavailable. Only V8-generated files were passed to the software compute shader. height.wgsl is an uncompiled proposal.

## Decision and controls
Use exact f32 heights for this regular grid. Validate X,Z first and retain packed XYZ for lateral edits. A displaced X at (66,8) failed the grid check. make.py reproduced the original XYZ and index SHA-256. compute.c reconstructed all 1,050,625 positions in row order. score.py compares those f32 bytes and computes the angle between corresponding upward geometric normals on both triangles in every cell using binary64 differences and atan2. No rendered image or human tolerance inferred. See protocol.md for pretest gates. raw/score.json records the first rejection and raw/score2.json the follow-up.

| Input | Bytes | Max height error in cells | Faces over 0.1° | Max degrees |
| --- | ---: | ---: | ---: | ---: |
| XYZ | 12,607,500 | 0 | 0 | 0 |
| f32 height | 4,202,500 | 0 | 0 | 0 |
| binary16 | 2,101,252 | 0.015625 | 1,199,415 | 2.39119 |
| signed 16 at 2^-19 | 2,101,252 | 0.000977 | 5,991 | 0.15532 |
| 32×32 offsets | 2,105,608 | 0.000489 | 0 | 0.07396 or less |

Only input storage is counted. Compute readback also allocates a full XYZ buffer. No claim about resident memory, browser throughput or GPU hardware. Exact f32 is the only smaller layout here with identical coordinates. The preview thresholds are proposed only. Even a near-flat checker at a rounding boundary failed the 16-bit fixed slope test.

## Preview alternative and failure
After both 16-bit controls failed, quantize globally to nearest even multiples of 2^-20. Each nonoverlapping 32×32 vertex block stores the ceiling midpoint of its integer extrema as an i32, then encodes offsets in signed 16 bits. Row-major low lane first, one unused lane then 1,089 anchors. Reject nonfinite values, scaled magnitudes above 2^24 and spans above 65,535. Each edge slope error is bounded by 1024 × 2^-20. Along a straight path between slope pairs the unit-normal derivative has norm at most the slope derivative, since the unnormalized normal has length at least one. The angular error is therefore at most sqrt(2)/1024 radians, about 0.0792°. This bound assumes the stated spacing, exact integer recovery and geometric normals before any nonuniform transform.

Both 16 and 32 vertex block widths gave the same decoded XYZ. Width 64 overflowed 236 of 289 blocks. Changing just the first height to -0.005 rebased its block. Updating only the offset and reference corrupted 1,023 neighbors. Replacing all offsets and the anchor restored agreement with a fresh encode, changing 529 words. Plan one revision per affected block, preserve shared word lanes and reject mixed revisions. No concurrent publication tested.

## Conversion controls
The Python struct half oracle compared five direct f64 paths and a staged f32 path on each engine. Both matched their respective references. Replacing one with the other changed 50 original heights and 63,488 of 190,466 signed midpoint, neighbor and zero probes. These are deliberate boundaries, not prevalence estimates. JavaScriptCore independently reproduced all 2,105,608 preview bytes. Preserve source width in any Go lowering. No compiler approval follows.

Prior art includes [geometry clipmaps](https://developer.nvidia.com/gpugems/gpugems2/part-i-geometric-complexity/chapter-2-terrain-rendering-using-gpu-based-geometry), [meshoptimizer shared exponents and cluster offsets](https://github.com/zeux/meshoptimizer#cluster-position-quantization), [Cesium heights](https://github.com/CesiumGS/quantized-mesh), [ECMAScript double rounding](https://tc39.es/ecma262/multipage/numbers-and-dates.html#sec-math.f16round) and [WGSL extraction](https://www.w3.org/TR/WGSL/#extractBits-builtin). No originality claim. Next use compiled Go typed writes and two WebGPU adapters during edits. Reject any exact byte mismatch, unsupported layout accepted, stale block, lost neighboring lane, missing face or excess angle.
