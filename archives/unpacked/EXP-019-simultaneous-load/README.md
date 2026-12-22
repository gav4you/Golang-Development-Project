# EXP-019 | A rate counter can hide missed reads under graphics load
ForX • 17 December 2026 • X1 and T1 remain open

## Decision
Record the intended slot, client dispatch, server receipt and body completion for each scheduled read. Retain late and missing slots, retry counts and drain time. Monitor launch cadence separately from time spent inside the request. Prototype an independent render worker for workloads that block their caller. Keep comparing draw times as well. The test does not establish that browsers should move all rendering to workers.

## Matched local observations
Three rounds with rotating order. All nine windows recorded 40 launches, 40 server arrivals and 40 validated completions inside four seconds. Each loaded window also completed all 16 full-detail draws. These short trials exercise 4 draws per second, far below the 60 Hz presentation target. All percentile ranges below are minima and maxima of the three within-trial nearest-rank p95 values.

| Schedule | Launches delayed at least 100 ms | Empty 100 ms bins | Call p95, ms | Due-to-result p95, ms | Draw p95, ms |
|---|---:|---:|---:|---:|---:|
| API alone | 0/120 | 0/120 | 2.915–9.543 | 3.266–10.750 | n/a |
| Shared render and API thread | 44/120 | 57/120 | 3.345–232.823 | 167.477–259.999 | 218.068–249.259 |
| Dedicated render thread | 0/120 | 0/120 | 5.190–5.631 | 5.816–8.393 | 229.300–277.130 |

Every late shared-thread request was due during a draw. Up to three calls launched in a single 100 ms bin. The longest shared server arrival gap was 291.550 ms. In trial 3 the shared call p95 was only 3.345 ms but due-to-result p95 reached 167.477 ms. The split reduced lateness and due-to-result p95 in all three pairs. Its draw p95 was higher in all three pairs. With 16 observations the nearest-rank draw p95 is the maximum. Avoid extrapolating a stable effect size. One shared draw and two split draws finished more than 250 ms after their scheduled starts.

The shared and split video logs recorded respectively 121/121, 120/120 and 121/120 frame notifications inside the windows. All observed PTS steps were 512 ticks, with no missing showinfo indices. Every draw interval contained at least one video log timestamp. The maximum observed within-window gap including edges was 69.353 ms. A one-frame count variation at window boundaries is consistent with asynchronous sampling. These are log receipt times from FFmpeg, subject to pipe and observer scheduling. They cannot establish smooth playback, frame presentation or A/V sync.

## What was exercised
- Node 24.24.0 test coordinator on Linux used process.hrtime.bigint across its worker threads. Native module setup, one validated loopback warmup and a warmup draw were outside the window. The 40 reads were scheduled at 25, 125, …, 3925 ms. The 16 draw deadlines were 0, 250, …, 3750 ms. A miss is at least one full period late. Bins start at zero, so bin occupancy is a distinct metric. All scheduled work drains even when late. This is a lab load generator, never a policy to burst production retries.
- EXP-009 api.mjs is unchanged. A separate coordinator served small HTTP JSON bodies containing a string ID above 2^53 and Hebrew text. The API client ran on its own worker or on the same worker as synchronous rendering. No external traffic.
- The EXP-009 held-out terrain uses 2,097,152 triangles and 3840 × 2160 offscreen GLES 3.2 via llvmpipe LLVM 19.1.7, Mesa 25.0.7, LP_NUM_THREADS=4. The included lod.c adds a return to the renamed original main. render.c wraps the full-resolution draw in a local Node-API test module. glFinish blocks the caller. The final draw includes readback and a coverage check in both arms. This models blocking graphics work. It does not model asynchronous WebGPU submission or a production release dependency.
- FFmpeg 7.1.6 software decoded the original v0.2 silent H.264 7680 × 4320, 30 fps, one-second clip in a paced loop with three decoder threads and null output. The coordinator started the measured epoch 250 ms after observing 15 frames. No browser, native Go, hardware GPU, input-to-paint, energy or sustained 30-minute result. The runtime reported nine available CPUs via nproc. No claim of exclusive hardware access.

## Reproduction
1. From the extracted directory run sh verify.sh with Python 3.12.16 and Node 24.24.0. It verifies hashes, regenerates raw/summary.csv in scratch, independently checks client metrics and validates two artificial traces with equal counts and call times plus five invalid controls. raw/ contains the nine recordings. audit.json separates synthetic controls from observations.
2. For a fresh workload, extract synthetic-8k30.mp4 from the [original v0.2 kit]([private Drive link removed]) into this directory. The media is referenced by hash to avoid a duplicate 28 MB upload. On matching Linux with GCC 14.2, libEGL.so.1, libGLESv2.so.2 and FFmpeg run sh run.sh replay then node audit.mjs replay. Choose a fresh output directory. Exact timings will differ. Missing media activity or incomplete traces invalidate the comparison. The test module compiles locally. No external packages or Wasm are required.
3. cadence.mjs is a pure JS schedule checker for complete traces sharing one clock. For a browser, map distinct time origins explicitly and maintain independent visibility and video evidence. Record trusted input and presentation timing separately.

## Prior art and next falsification
[wrk2](https://github.com/giltene/wrk2) timestamps intended starts to address coordinated omission. [k6 open models](https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/) separate arrival rate from response duration. [FFmpeg showinfo](https://ffmpeg.org/ffmpeg-filters.html#showinfo) provides source progress. [Node-API](https://nodejs.org/api/n-api.html) supports the test bridge. [HTML OffscreenCanvas](https://html.spec.whatwg.org/multipage/canvas.html#dom-canvas-transfercontroltooffscreen), [High Resolution Time](https://www.w3.org/TR/hr-time-3/) and [Event Timing](https://www.w3.org/TR/event-timing/) inform the follow-up. Sources checked 17 December 2026. No novelty claim.

Compare asynchronous WebGPU on the main thread and OffscreenCanvas in a worker at identical quality with real 8K playback and the EXP-012 markers. Collect the same scheduled reads plus real input-to-paint. Reject an isolation recommendation if the benefit disappears, draw or playback budgets fail, or a scheduled slot cannot be accounted for. Require X1's full duration and all component thresholds independently.
