# EXP-038 | Which triangle did the user select?
20 December 2026, 01:28 Israel · ForX G1, B1 and S1 · extends EXP-028 and EXP-029

## Decision
Keep the procedural row strip for regular grids. Expose a separate face ID for picking. Never treat a shared vertex ID or an instance-local counter as a global face ID. Carry the row and the tile origin. Where the fragment primitive index is unavailable, generate three vertices per face with the same tag in each corner for the selection pass. This choice still needs WebGPU and performance tests. The visible rendering path need not change.

## Contract
Use the original 1,025 × 1,025 positions, row-major triangle order and diagonal. A tile begins at cell (x0, y0). Each instance starts a new row strip with no restart, inserted connector or omitted cell. Its local primitive number p starts at zero. For a 1,024-cell-wide grid the zero-based face is

    2048 * (y0 + localInstance) + 2 * x0 + p

Reserve zero for no hit. Store face+1 in RGB low byte first, plus opaque alpha for coverage. Decode a hit by subtracting one, dividing by 2048 for the row and taking the low 11 bits for the in-row triangle. The upper ten of those bits select the column. Even triangles use vertices [a,b,a+1], odd [a+1,b,b+1], where a = row*1025+column and b = a+1025. Tags in this fixture fit in 24 bits. Reject larger grids unless the format and bounds change. New topology or reordered faces require a different mapping. Keep stale frame and edit checks separate.

## Test and disproof
Hypothesis under test: a flat per-vertex tag or the primitive number alone identifies the face after splitting the draw. Counterexamples use the exact same positions. An independent indexed list emits IDs in source order. In the top view a 2 × 2 pixel cell gives one strictly interior sample in each triangle. A CPU oracle checks all 2,097,152 interior samples. The full image comparison covers all 4,194,304 pixels, including shared edges, within the same configuration. The second view changes homogeneous w, uses height and clips the grid. The list is its oracle. This is a synthetic selection buffer, with no actual mouse or 3D occlusion test.

| Case | Interior ID errors per top view | Coverage differences |
| --- | ---: | ---: |
| Previous vertex tag interpreted as a face | 2,097,150 | 0 |
| Primitive index without the row | 2,095,104 | 0 |
| Row included but tile origins omitted | 2,097,138 | 0 |
| Strip tag using the wrong end of the triangle | 2,097,152 | 0 |
| Global strip formula, one draw or 20 tiles | 0 | 0 |
| Three matching corner tags, 20 tiles | 0 | 0 |

A vertex tag remains valid for the original vertex diagnostic. This test rejects reusing it as a face key. With no row, IDs 1–2048 repeat in every row. With no tile origin, only 14 interior IDs remain correct. Tile boundaries are x = 0,1,513,917,1023,1024 and y = 0,7,321,1023,1024. That includes one-cell and one-row tiles. The same cuts apply to the second view.

The flat strip tag k worked under desktop GL first-vertex selection. k−2 worked under last-vertex selection and GLES. Swapping them changed every top-view pixel. In the clipped view the last-vertex shortcut under first-vertex selection changed all 3,813,501 covered pixels. With the corrected formulas both candidate methods matched every reference pixel in both views across all three configurations.

## Cost and scope
The one-draw strip requests 2,099,200 vertex inputs. Twenty strips across tiles request 2,107,392. The generated triangle list requests 6,291,456. None needs the 25,165,824-byte reference index buffer. These counts are arithmetic, not shader invocations, timings or process-memory savings. The diagnostic harness retains the list. One software renderer is shared across the desktop GL and ES tests. This does not qualify any adapter or imply a speedup. No Go SDK, WebGPU, real device, real-time video, mobile or assistive input result.

## Reproduce
Run `sh replay.sh` in this folder with about 700 MiB temporary space. Linux x86_64, GCC 14.2.0, Mesa 25.0.7-2+deb13u1 llvmpipe LLVM 19.1.7, desktop GL 4.5 core (GLSL 4.30), GLES 3.2 (GLSL ES 3.20), Python 3.12.16 and NumPy 2.3.5. The script builds locally against libGL.so.1, libGLESv2.so.2 and libEGL.so.1, forces software rendering with four threads and compares all results to results.json. Other versions may produce different hashes. To keep the 39 raw RGBA images, run `sh run.sh ../new-frames` then `python3 check.py ../new-frames`. The checker requires the known failures too. Each raw image has 2,048 × 2,048 RGBA8 pixels starting at bottom left. Coverage uses alpha independently of tag errors. Raw files are regenerated on demand.

## Browser gate
Run `python3 fixture.py` and `python3 -m http.server 8765 --bind 127.0.0.1`. Open http://127.0.0.1:8765/browser.html. The test always exercises the generated list. With the optional primitive-index feature it also compares the corrected tiled strip and an intentionally wrong local-only control with the list, on one device. Top-view interior IDs have an independent CPU check. A skipped strip remains unverified. The browser module passed Node 24.24.0 syntax checking only. Neither WGSL nor browser behavior was tested. No Node, npm or Wasm dependency in the page.

Next run across two WebGPU adapters with different capabilities and X1 simultaneous video and API traffic. For edits, round-trip the returned face through the owner’s versioned grid. Reject any wrong ID, coverage difference, stale edit, undetected negative control, validation error or missed frame budget. Repeat after device loss. Do not generalize to other diagonals, degenerate connectors, multisampling or topology changes without new evidence.

## Primary sources and prior art
- [EXP-028]([private Drive link removed]) supplied the EGL setup, fixture generator and scene hash. ZIP SHA-256 76acff0f6ffef13c04d701336f0ac29299c65c0cacb83b41ba4730da525a931b. [Original v0.2]([private Drive link removed]) supplied the grid. [EXP-029]([private Drive link removed]) keeps concurrent-load timing open.
- [WGSL primitive_index](https://www.w3.org/TR/WGSL/#builtin-values-primitive_index) resets per instance. [WebGPU optional feature](https://www.w3.org/TR/webgpu/#primitive-index) and [WGSL enable extensions](https://www.w3.org/TR/WGSL/#enable-extension) gate its use. [WGSL interpolation](https://www.w3.org/TR/WGSL/#interpolation) defaults flat values to first. The desktop test deliberately changes the convention. It does not claim WebGPU silently changes its default.
- [OpenGL 4.6 core, table 13.2](https://registry.khronos.org/OpenGL/specs/gl/glspec46.core.pdf#page=475) describes strip provoking vertices. [GLSL ES 3.20](https://registry.khronos.org/OpenGL/specs/es/3.2/GLSL_ES_Specification_3.20.pdf#page=137) describes fragment primitive IDs.
- [meshoptimizer](https://github.com/zeux/meshoptimizer#visibility-buffer-rendering) describes provoking-vertex index construction for visibility buffers. This experiment uses fixed grid arithmetic. No novelty claim.
