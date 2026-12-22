# EXP-008 | 17 December 2026 | ForX
Two separate tests of graphics overload. No Go runtime, browser, physical GPU, video or network load. Do not extrapolate this to a hardware performance claim.

## Offline rendering
Run sh run.sh on Linux with gcc, Mesa EGL/GLES runtime libraries, the software driver, and Python 3. Run in a fresh copy because it overwrites the CSV and reports. The source declares the EGL/GLES functions used. renderer.txt identifies the backend. The original run used four llvmpipe threads. To replay only, use python3 summarize.py with the supplied frames.csv. Timings depend on the host and driver.

The same mathematical terrain as EXP-004 is generated from 1,025 squared vertices and 2,097,152 triangles. Order is by 64 × 64 cell tiles. A simple vertex shader projects x and z plus height, with z for depth. Simple interpolated color, 960 × 540 RGBA8 target with depth, no textures, lighting or shadows. Each view has a warm-up triplet and 12 camera positions. The order rotates across full mesh, bounded row spans and deliberately unsafe row spans. Timed from clear through glFinish, including CPU culling, ending before readback. All results compare RGBA bytes against the full mesh for the same camera. Tiny timing differences are inconclusive. This is one exploratory trace.

The bounded path pads projected tile limits by maximum height (0.05 plus margin). The negative control ignores that displacement. Renderer bounds must cover animation, deformation and all views that consume geometry, including shadows and reflections where relevant. Never blindly cull an object across all passes based only on the main camera.

## Replay
Read close, medium, wide, then repeat close (48 absolute camera poses arriving at 60 Hz). Each pose costs its corresponding measured bounded render time. Ideal serial server, no preemption, no scheduling costs, no presentation model, no dependence of costs on skipped work. FIFO processes every request. Latest keeps the newest waiting snapshot, with one draw already underway. Final state delay is completion of the last pose minus its arrival. Maximum age is the worst completion age among rendered poses. These are simulated values. Skipped poses reduce motion continuity. Never discard transactions, source input deltas or edits. Apply inputs first, then snapshot. Neither policy met a 16.67 ms deadline in this trace.

## Next experiment
Measure screen-space error on the wide view using several mesh resolutions. Compare to the full mesh at matched cameras. Include motion, edge cracks, thin objects, shadows and a forced camera reversal. Add a fixed-detail comparison before enabling adaptive detail. Verify GPU timings and input-to-display latency separately on hardware. Keep the baseline if the method fails visual or timing requirements.

Related prior art
https://threejs.org/docs/pages/Object3D.html
https://docs.mesa3d.org/drivers/llvmpipe.html
https://www.w3.org/TR/webgpu/
