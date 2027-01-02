# EXP-017 | One position buffer for compute and vertex input
17 December 2026 · ForX · G1, B1 and I1 remain open

## Decision for the prototype
For contiguous, uncompressed XYZ positions, emit three f32 fields at offsets 0, 4 and 8 in a storage record and bind float32x3 at vertex stride 12. Compile both views from one explicit byte layout. Do not infer shader layout from a vector name or cast a Go struct blindly. Reject unverified interleaving, offset, stride or format. Keep padded 16-byte vectors as a reference for performance comparisons. No speed advantage has been established.

EXP-015 moved arbitrary bytes correctly and did not run a per-chunk shader. Preserve that transport if reconstructing the original byte positions before dispatch. When each range starts a new record index at zero, align every interior boundary to both the record and the binding, including a page quantum where required. For a 256 KiB slot without headers, 4 KiB pages, 12-byte records and a 256-byte binding alignment, the least common multiple is 12,288. The largest aligned interior chunk is 258,048 bytes (63 pages). Consume the remaining complete records in the last chunk. Subtract packet headers from capacity before planning. Binding offsets are relative to a buffer beginning at zero here. The tests do not cover arbitrary glTF accessors, compressed data or uniforms.

## Reproduced on software
The kit's 1,050,625 positions were regenerated. The combined position and index SHA-256 matched scene.json. The compute shader rotates axes from XYZ to YZX in place. Transform feedback records each actual vertex fetch, without rasterization. A separate NumPy permutation compares all 32-bit words, including signed zeros. A second model predicted the erroneous outputs exactly. Results matched on three reruns.

| Input and compute interpretation | Position bytes | Uploads | Dispatches | Wrong vertices |
|---|---:|---:|---:|---:|
| Packed input viewed as a vector array | 12,607,500 | 1 | 1 | 787,969 |
| Padded vector, matching vertex stride | 16,810,000 | 65 | 65 | 0 |
| Three scalar fields, whole buffer | 12,607,500 | 1 | 1 | 0 |
| Three fields, restart every 262,144 bytes | 12,607,500 | 49 | 49 | 699,056 |
| Three fields, restart every 258,048 bytes | 12,607,500 | 49 | 49 | 0 |
| Three fields, reassemble then dispatch | 12,607,500 | 49 | 1 | 0 |

All six arms completed without GL errors. A 16-byte array stride sees only 787,968 complete records in the packed input. A 262,144-byte step moves the start by four bytes modulo 12 and returns to alignment every third chunk. Only 16 record operations were missing in the latter case, yet the first wrong vertex was zero-based index 21,845. These negative controls never intentionally read outside the bound range. The difference of 4,202,500 bytes is 25% of the padded position allocation. Total memory, bandwidth, actual worker transfers and frame time were not measured. All chunks were uploaded before dispatch, without concurrent draws.

## Counterexample and follow-up
A rigid 258,048-byte ceiling first costs another chunk at 21,505 vertices. The follow-up planner lets the last range use up to the full capacity and first costs another chunk at 43,350. At 1,050,625 both schemes still take 49. Node 24.24.0 checked 5,088 plans and 96 expected reassembly fallbacks across 5,184 cases, plus invalid inputs. The browser module uses only standard JavaScript and WebGPU. No new product dependency.

## Reproduce
Extract into a clean directory. Run sh replay.sh using GCC 14.2.0, Mesa llvmpipe 25.0.7-2+deb13u1 (LLVM 19.1.7, GLES 3.2, observed storage offset alignment 16), Python 3.12.16, NumPy 2.3.5 and Node 24.24.0 on little-endian Linux. The script builds in temporary storage, uses software rendering, and compares the three result sets against results.json. probe.c adapts setup from EXP-008. scene.py and scene.json are the original v0.2 fixtures. fixture.py also writes the position data and verifies the combined digest.

For the pending browser experiment, run python3 fixture.py in the extracted directory and serve it locally with python3 -m http.server 8080 --bind 127.0.0.1. Open http://127.0.0.1:8080/browser.html and select positions.bin. The probe requests compute and vertex stages on the same buffer, draws one point per position into an integer texture and checks both vertex identity and fetched coordinates. JS syntax checked only. WGSL has not been compiled here. Reject validation errors, missing pixels, changed coordinates, any undisclosed signed-zero difference or ineffective negative controls. Record adapter, driver and browser separately. Repeat with animated data and simultaneous 8K playback before drawing any performance conclusion.

## Published evidence and prior art
- [WGSL CR draft, 28 November 2026](https://www.w3.org/TR/2026/CRD-WGSL-20261128/#alignment-and-size) specifies vec3f alignment 16 and size 12, giving array stride 16. A plain struct of three f32 fields has 4-byte alignment and size 12 in storage.
- [WebGPU CR draft, 16 November 2026](https://www.w3.org/TR/2026/CRD-webgpu-20261116/#vertex-formats) lists a 12-byte float32x3 attribute. Check the actual device's minStorageBufferOffsetAlignment separately.
- [GPUWeb layout proposal 1393](https://github.com/gpuweb/gpuweb/issues/1393) and [Khronos glTF 2.0](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#data-alignment) establish layout and stride prior art. No originality claim.
- [OpenGL ES 3.2, 5 May 2022](https://registry.khronos.org/OpenGL/specs/es/3.2/es_spec_3.2.pdf) defines the std430 model and transform feedback used for this separate GLES test. The observations cannot certify WebGPU behavior.
