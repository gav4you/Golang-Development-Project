# EXP-009 | ForX Go Web Platform | 17 December 2026
## Release review
Hold. The eight baseline qualification tests remain open. Seven additional cross-cutting checks are proposed. gates.csv maps evidence to required closure and suggested disciplines. Six checks have partial results, seven are untested and two are blocked in this environment. No release percentage follows from those counts. Evidence covers one test environment.

Immediate sequence
1. Provision a trusted real Go SDK, pinned donor sources, a WebGPU-capable browser and a physical reference machine. Run the 22 native oracle cases and compare to generated JS before choosing a compiler. Trace startup requests with an empty cache to catch implicit runtime requirements.
2. Feed one real input event stream to the reference and generated clients. Compare the resulting state after reversals, cancellation and overload. Never discard edits, input deltas or writes to make frame rates appear higher.
3. Repeat the holdout on animated scenes with true camera rotation, perspective, thin surfaces, lighting, shadows and textures. Reject any missing coverage or quality regression outside the predeclared tolerance. Measure control latency and flicker as well as throughput.
4. Test the independent rendering, media and API paths on the same physical device before combining them. Record full frame delivery and errors including fallback transitions. Run recovery and soak tests on the combined application.

## Render evidence
This is a CPU software rendering study. OpenGL ES 3.2 via Mesa 25.0.7 llvmpipe (4 threads), one static 2,097,152-triangle terrain, offscreen 960 × 540 and 3840 × 2160. Each arm uses three runs of 12 poses at each size. Four comparisons × three variants × two sizes × three runs × 12 samples = 864 timed draws, excluding warmups. Three repetitions share the same 12 poses. The measured interval includes CPU submission and glFinish, excluding readback, setup, construction of index buffers, browser work and presentation. The shader is synthetic. The full vertex buffer remains allocated in every variant.

| 4K trial | Reference median | Candidate median | Coverage failures | Worst RGB channel error in shared pixels |
|---|---:|---:|---:|---:|
| Preserve outer edges only | 164.06 ms | 25.70 ms | 36/36 | 193 |
| Protect folds for original projection | 155.61 ms | 44.82 ms | 0/36 | 2 |
| Same single mask under changed projection | 140.21 ms | 46.72 ms | 24/36 | 184 |
| Union of masks under changed projection | 140.21 ms | 69.12 ms | 0/36 | 1 |
| Single mask on held-out coefficients | 164.15 ms | 47.33 ms | 24/36 | 201 |
| Union on held-out coefficients | 164.15 ms | 76.95 ms | 0/36 | 1 |

All timings are pooled medians of 36 observations in the matched arm. The nominal 60 Hz frame period is 16.67 ms. No 4K sample met it. The full-resolution and approximate meshes can differ in many pixels even where the largest RGB error is small. The held-out union changed up to 810,163 pixels in one frame. Mask parity means only background versus foreground agreement. Visual identity, temporal quality and 4K60 remain unproven.

graphics/ is a negative control comparing a coarse grid with one that preserves outer edge samples. fold/ additionally retains full-detail cells near projected vertical turning points and fans triangles into finer edges. angles/ compares a single mask at lift 1 with a union across lifts 0.60, 1, 1.40 and 1.80. holdout/ freezes those masks but renders at lifts 0.78, 1.22 and 1.61. Lift scales projected height. This simulates changes in projection, not a rotating camera or a new asset. Bounds, displacement and seam assumptions must be retested per scene. No originality claim. Prior art for border preservation is documented at https://github.com/zeux/meshoptimizer . Software backend documentation is at https://docs.mesa3d.org/drivers/llvmpipe.html .

## API evidence
The earlier EXP-005 client read the complete JSON body. The added optional limit was ignored by that version. api/api.mjs now caps bytes returned by the response stream, checks UTF-8, reacts to cancellation during retry delay and handles empty HEAD/205 replies. Defaults of 1 MiB per response and a maximum configurable 16 MiB are prototype choices. The cap does not bound total memory, the transport's own buffering, decompression costs, object expansion, parallel requests or upload sizes. No production authentication, Go client, browser or load result. Node v24.24.0 ran 12 original scenarios and 12 new cases, including compressed and chunked oversize replies. Evidence for stream semantics at https://streams.spec.whatwg.org/ .

## Reproduction
Run in a fresh copy. Verify with sha256sum -c SHA256SUMS before rerunning.
- python3 check.py reproduces summary.json from raw inputs, rejects ten deliberately invalid data sets and checks that saved API reports exist. It does not execute the API tests.
- node api/api.test.mjs and node api/extra.test.mjs run the two local suites using an ephemeral loopback server. No package install.
- To rerender, run sh graphics/run.sh, sh fold/run.sh, sh angles/run.sh and sh holdout/run.sh on a Linux host with GCC, Mesa EGL, GLES and llvmpipe available. Scripts overwrite each folder's frames and driver logs. Then run python3 summarize.py and python3 check.py. Rerun timings and rendering may vary across machines. Each folder contains its frozen exploratory protocol.
- checks/ includes a rerun of the original video hash list, mesh checksum and frame lifetime model. Optional sh checks/recheck.sh expects the v0.2 kit inside ../lab, EXP-007 inside ../exp007 and EXP-008 inside ../exp008. Original archive names and folders are recorded in the lab notebook. Neither the one-second silent clip nor the lifetime mock qualifies playback.
