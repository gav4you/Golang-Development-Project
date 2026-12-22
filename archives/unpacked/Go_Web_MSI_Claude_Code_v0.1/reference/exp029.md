# EXP-029 • Regular-grid rendering during 8K decoding and API reads
18 December 2026, 06:21 Israel | G1, S1, X1

**Decision.** Prioritize the procedural grid for browser testing. Keep the full list for arbitrary meshes and as a control. Do not subtract 24 MiB from a process memory budget solely because an index allocation disappeared. Retain EXP-019's separate render worker for the next comparison.

## Observed on software
The procedural median was lower than the list in all three initial blocks and all three subsequent order checks. Block differences ranged from 5.262 to 35.340 ms. Excluding final readback preserved the direction in every block. In a separate image audit, each alternative matched the list on 132,710,400 RGBA pixels across 16 distinct poses. This does not test bitwise identity on hardware or every orientation.

| Layout | Median of six per-run medians | Missed 250 ms periods | Peak process RSS range | Completed reads |
|---|---:|---:|---:|---:|
| Full list | 193.5 ms | 4/96 | 416.6–597.6 MiB | 240/240 |
| Indexed row | 194.6 ms | 8/96 | 343.7–416.4 MiB | 240/240 |
| Procedural | 168.1 ms | 2/96 | 380.2–458.5 MiB | 240/240 |

**Counterexamples.** In the first block, procedural peak RSS exceeded the list by 33.5 MiB. In reverse block 2 the first procedural draw ended at 290.3 ms and the next ended at 533.6 ms. Both missed their deadlines even though the second took under 250 ms. All API requests completed inside the planned windows. Scheduled-start-to-result p95 ranged from 4.214 to 9.279 ms across 18 runs. Neither read counts nor a median should certify the visual tier.

**Next.** Repeat on two WebGPU adapters with separate cold and warm phases, GPU timestamps where available, displayed-frame counters, 8K playback and scripted input. Reject promotion on any changed coverage or IDs, missing reads, lost timing advantage, exceeded memory budget or failed G1, V1 or X1 threshold. The 4 Hz offscreen workload is far below the 60 Hz target.
## Method
Each block has three fresh Node processes on the same host. One renders the full triangle list using attributes and a 24 MiB index buffer. Another uses a 4,100-byte reusable row of 16-bit indices. The third computes IDs directly. The latter two use instanced triangle strips with packed XYZ storage reads. Each process uses a single layout. This changes both topology and fetch strategy relative to the list. It is a comparison of implementations, not a causal estimate of one instruction. All three use the same 1,050,625 positions, 2,097,152 triangles, depth testing and 16 camera poses.

We used EXP-019's split workers and paced a silent one-second H.264 clip in a loop with FFmpeg 7.1.6 and three software decoder threads. We logged showinfo arrival times on the coordinator and decoded to a null sink. This measures decode activity. Frame arrivals in the four-second window can exceed 120 due to burst timing. They cannot establish presented frame rate, A/V sync or dropped frames.

One warm-up draw precedes the measured 16 offscreen 3840 × 2160 draws at 250 ms intervals. Service time runs from dispatch through glFinish on the render worker. The last draw includes readback and a coverage check. The reported sensitivity check omits that draw. A missed drawing period means completion after planned start plus 250 ms. At 16 draws the nearest-rank p95 is the maximum. None of these are GPU timestamps. API results use planned launch to validated body completion, with 40 planned local requests per process. A separate audit reads all 16 images on each layout outside the timed workloads. It checks every RGBA byte. This view checks smooth color and depth, complementing EXP-028's flat IDs.

Only the Node process, including workers and Mesa software rendering, contributes to peak RSS. FFmpeg is separate. Memory figures include startup and allocation effects. The release budget must use measured high-water marks in addition to buffer sizes. Six orders balance ordinal positions. They do not remove scheduling noise, thermal effects or correlations. The last three comparisons were added after inspecting the first three. See protocol.md.

## Reproduction
Linux x86-64, nine available CPUs reported by nproc, no exclusive access. Node 24.24.0, Python 3.12.16, NumPy 2.3.5, GCC 14.2.0, Mesa llvmpipe 25.0.7 with LLVM 19.1.7, GLES 3.2 and four llvmpipe threads. These are laboratory dependencies only. No change to the ordinary build or browser runtime.

1. Run sh verify.sh to check SHA-256 and independently recompute the summaries from the saved traces. Per-run event times are in milliseconds. Each raw or reverse file is named by block and layout. See run.sh and reverse.sh for execution order.
2. Run python3 pixels.py > new-pixels.json then cmp pixels.json new-pixels.json to check the software image result on the matching stack. Allow about 600 MB temporary disk. Different drivers may round differently.
3. For a fresh run, unzip synthetic-8k30.mp4 from the [original kit]([private Drive link removed]) into this extracted folder. Run sh run.sh forward2 and sh reverse.sh reverse2 sequentially. Use fresh directories. Timing is expected to vary. Both commands check the clip hash. Source scripts and image results are included. The .node binary is built locally and removed.

Inputs verified against Drive, SHA-256
- Go_Web_Lab_Kit_v0.2.zip a95c033a919522d537aaa616bc3bd47c752c07342d3b4b2b4028f4e1fb3dc76d
- EXP-019-simultaneous-load.zip 8d26573f2faf3a250cc37fabf4aa367af44a47465b58c2b357ead4fbc7747cc7
- EXP-028-procedural-grid.zip 76acff0f6ffef13c04d701336f0ac29299c65c0cacb83b41ba4730da525a931b

## Prior art and limitations
Checked 18 December 2026. [meshoptimizer](https://github.com/zeux/meshoptimizer#triangle-strip-conversion) discusses list versus strip tradeoffs. [NIST blocking](https://www.itl.nist.gov/div898/handbook/pri/section3/pri332.htm) informs within-block comparisons. [Mesa](https://docs.mesa3d.org/drivers/llvmpipe.html) describes software rasterization, [Node](https://nodejs.org/api/process.html#processresourceusage) defines the peak RSS counter and [WebGPU](https://www.w3.org/TR/webgpu/) specifies the hardware follow-up. No originality claim. No native Go, browser, WebGPU, hardware decode, sustained playback, input-to-paint or X1 qualification.
