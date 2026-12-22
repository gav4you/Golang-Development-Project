# EXP-012 | 8K source timing controls | 17 December 2026

## Decision
Require in-stream markers when qualifying a synchronized reference. Inspect maximum absolute audio minus video onset offset, preserve the sign of each error and retain missing evidence as inconclusive. Compare the source, the browser's internal signals and an independent capture of physical output separately. A source check cannot certify device sync.

## Reproduce
Use Python 3.12.16, FFmpeg and FFprobe 7.1.6-0+deb13u1 with libx264 and AAC, and a POSIX shell. Run sh replay.sh from the extracted kit. It checks SHA-256 and remeasures the supplied clips in a temporary directory. The original and repeat decode returned identical JSON. To regenerate in a separate writable copy use python3 build.py, python3 measure.py, then python3 verify.py. Regeneration replaces fixtures and can change encoded hashes across builds. The replay script compares the delivered version exactly.

The controls extend EXP-003's silent file with a separate 3-second 7680 × 4320, 30 fps, SDR H.264 Constrained Baseline level 6.0 video stream and 48 kHz mono AAC-LC. The video stream hash matches across all eight clips. A small two-frame patch starts at 500, 1500 and 2500 ms. Each 1 kHz tone lasts 30 ms. Set playback volume low. The scenes are intentionally easy to compress. They cannot demonstrate sustained bandwidth, complex decoding, display resolution, 60 fps or simultaneous 3D load.

## Results
All tracks started at zero and reported three seconds. The endpoint baseline compared the first and last events. The signed mean baseline allowed cancellation. The proposed detector consumed decoded frame timestamps and brightness in a 64 × 64 patch, then compared them with RMS threshold crossings in 1 ms PCM windows after checking timestamp continuity. The detector had no injection table. The scorer used injections.json separately. The original 720 decoded frames span eight clips with the same video content. No independent statistical error rate follows.

| File stem | Measured audio minus video (ms) | Marker decision |
|---|---|---|
| aligned | 0, 0, 0 | Within |
| within | 0, +40, 0 | Within |
| late | 0, +80, 0 | Outside |
| early | 0, −80, 0 | Outside |
| cancel | +80, 0, −80 | Outside |
| boundary | 0, +50, 0 | Inconclusive |
| missing | Two tones | Inconclusive |
| extra | Four tones | Inconclusive |

All three out-of-budget cases passed metadata and signed-mean checks. Two passed endpoint checks. None passed the marker check. Measured tones matched their injected times to the 1 ms bin. The 48–52 ms guard band is a conservative lab choice around the 50 ms target, not a measured device uncertainty. Sampled markers cannot rule out drift between them. This detector assumes a continuous zero-based reference, known timing, fixed ROI and clean synthetic tones. Ordinal matching can be fooled by simultaneous loss and replacement of a marker. The detector is unsuitable for arbitrary program material.

## Browser diagnostic supplied for follow-up
The trace.js script passed Node syntax checking only. No browser or GPU was exercised. Open index.html in a supported browser from a trusted local test directory. If local media access is unavailable, use a loopback-only static server. The page uses built-in browser APIs with no npm, Node or Wasm requirement. Save one JSON per run. Keep traces private because the browser version is included. Report unsupported codec, missing counters, hidden tabs or callback gaps explicitly. A compositor submission is not proof of visible display. Compare frame callback gaps against independent playback quality counters. Do not equate missed JavaScript callbacks with dropped frames. The page does not measure sound output.

Next, calibrate a common-clock light and audio capture rig against aligned, early, late and cancelling clips. Recheck under concurrent GPU and API load with a longer reference, uniquely numbered markers and 30/60 fps tracks. Reject a method that accepts either known ±80 ms excursion, scores missing data as pass or cannot characterize the capture system's uncertainty. Leave V1, X1, X2 and T1 open.

## Prior art and primary documentation reviewed 17 December 2026
FFmpeg avsynctest already provides synchronized flash and tone signals with adjustable delay. This kit applies that established pattern to fixed video with deliberately varied audio. No originality claim.
- https://ffmpeg.org/ffmpeg-filters.html#avsynctest
- https://ffmpeg.org/ffprobe.html#Main-options
- https://wicg.github.io/video-rvfc/
- https://www.w3.org/TR/webaudio/#dom-audiocontext-getoutputtimestamp
