# EXP-028 • Generate grid triangles directly in the vertex shader
18 December 2026, 05:18 Israel | G1, B1, S1

## Decision
Offer a procedural path only for a declared rectangular grid with matching winding, diagonal and row order. Keep explicit lists for arbitrary connectivity. Reuse EXP-017's packed positions. For W columns and H rows, start both counters at zero and draw a non-indexed triangle strip of 2W vertices with H−1 instances. Given vertex number k and instance r, read global point (r + (k & 1)) × W + (k >> 1). Use this ID consistently for attribute reads, edit lookup and picking. Validate bounds and row order before selecting this path. Regenerate topology locally after worker replacement when the grid contract is unchanged.

Hypothesis. A single instanced draw without any bound index buffer can reproduce the original kit's triangle order and software raster output. Challenge it with incorrect identity, a 16-bit restart collision and a one-row reusable template. The original list contains 6,291,456 uint32 indices. The procedural path supplies 2,099,200 logical vertex inputs. Index count does not predict shader invocations or speed.

| Main grid | Required index payload | Draws | Missing triangle samples | Wrong ID samples |
|---|---:|---:|---:|---:|
| Full list | 25,165,824 B | 1 | 0 | 0 |
| 62 rows per band, local IDs | 254,322 B | 17 | 0 | 1,970,176 |
| Same bands with global ID offset | 254,322 B | 17 | 0 | 0 |
| One indexed row, instanced | 4,100 B | 1 | 0 | 0 |
| Procedural rows, instanced | 0 B | 1 | 0 | 0 |

These are required payloads, not measured process memory. The comparison harness keeps reference data. Every main case still needs the same 12,607,500 position bytes. Storage reads, shader math, repeated shared vertices, host staging and browser allocations may affect performance. No speed claim.

## Checks and negative results
Python reconstructed alternating strip triangles with corrected winding. The ordered triangle bytes following the packed positions reproduced the original scene SHA-256. Mesa llvmpipe rasterized top-down XZ with clockwise front faces, back-face culling and no dithering. RGB encodes the flat vertex ID plus one, with zero reserved for uncovered pixels. Alpha holds the low byte of that vertex's float32 height. Each cell occupies two by two pixels. One strictly interior sample per triangle avoids diagonal ambiguity. Full comparison includes all 4,194,304 pixels. It is a diagnostic view, not a shaded scene or an all-attributes proof.

Moving a vertex attribute pointer without rebasing the ID preserved coverage and the sampled height bytes while changing IDs after the first band. Separately a 256 × 256 vertex grid fits 65,536 addresses, but 0xFFFF in a uint16 strip with restart enabled ends the strip. The final triangle was absent, with three uncovered pixels and no GL error. Splitting off the final row pair and rebasing it restored all 130,050 samples. This control uses procedural XY positions and the first 65,536 source heights. The restart finding is for strips. WebGPU list rules differ.

## Reproduce
Run sh replay.sh on Linux with GCC 14.2.0, Python 3.12.16, NumPy 2.3.5, Mesa 25.0.7 and OpenGL ES 3.2. It checks file hashes, regenerates the fixture and compares three independent software runs against results.json and env.txt. Adapted EGL setup and fixture from EXP-017-mesh-layout.zip (ead5cd6687588593a3bdaac8b456d7e7af63f413c726518b2d9fff23e1169aa9). Scene reference from Go_Web_Lab_Kit_v0.2.zip (a95c033a919522d537aaa616bc3bd47c752c07342d3b4b2b4028f4e1fb3dc76d). No external modules, Node or Wasm are required by the browser prototype.

## Next disproof
Run python3 fixture.py and python3 -m http.server 8080 --bind 127.0.0.1 from the extracted folder, then open http://127.0.0.1:8080/browser.html on two WebGPU adapters. Only JavaScript syntax was checked with Node 24.24.0. WGSL has not been compiled. Compare within each backend. Flat interpolation can use different provoking vertices across graphics APIs. Require full coverage, zero list versus procedural differences, a detectable wrongTag control and no errors. Reject even one mismatched ID or height. If flat IDs differ, test per-primitive metadata independently before promotion. Then measure allocations and frame tails under X1 alongside indexed rows. No hardware, browser, Go compiler or real-time qualification.

## Primary sources and prior art checked 18 December 2026
- [GPU Gems 2, chapter 2](https://developer.nvidia.com/gpugems/gpugems2/part-i-geometric-complexity/chapter-2-terrain-rendering-using-gpu-based-geometry) describes terrain grids using reusable footprints and 16-bit strips. The repeated-template baseline follows that idea. No novelty claim.
- [WebGPU](https://www.w3.org/TR/webgpu/#primitive-state) covers strip restart and draw state. [WGSL](https://www.w3.org/TR/WGSL/#builtin-values) defines vertex and instance indices. [Interpolation](https://www.w3.org/TR/WGSL/#interpolation) determines flat values. [WebGL 2](https://registry.khronos.org/webgl/specs/latest/2.0/) enables fixed restart. The software test explicitly enables it in GLES for the relevant cases.
