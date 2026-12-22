# EXP-043 | A decoder can hide a 60 ms audio delay
ForX Go Web Platform · V1 / T1 / accessibility · 20 December 2026, 15:21 Israel

## Decision

Before using a reader to grade A/V timing, run known signed audio events against identified video frames through that exact path. Withhold a verdict if a control flips, a marker differs by more than 2 ms, an expected marker is absent or identity is ambiguous. Keep the original decoded samples and timestamps for diagnosis. Do not apply a blanket shift or remove the movie edit. One matching decoder on these cases is insufficient for physical qualification.

## Reproduce

On x86-64 Linux, enter exp043 in the extracted archive and run `sh replay.sh ../check` with a new destination. It checks SHA-256, regenerates all AAC inputs, decodes, compares JSON and media files byte for byte, and reproduces the negative findings. Read summary.txt and markers/markers.json first. The trusted-fixture ctypes probe uses a Linux LP64 GStreamer layout. Use this environment with assertions enabled. Do not feed unknown files. Other builds may give different results. Preserve any divergent reports before changing expectations.

Python 3.12.16, NumPy 2.3.5, FFmpeg and FFprobe 7.1.6-0+deb13u1, GStreamer 1.26.2 (isomp4, audioparsers, faad, coreelements, app), libfaad.so.2.11.2, shell, sha256sum, cmp and diff. No network, device, Node, npm or Wasm needed. These are offline test tools. The initial kit’s synthetic 8K control has no audio. video/ reuses the numbered 1080p avoid case from [EXP-042]([private Drive link removed]). Check the encoded input argv in video/command.json. This run reuses the video bytes and regenerates the audio.

## Can the same decoder validate itself?

The independent follow-up in protocol.md was added after seeing unexplained differences between decoders. markers.py verifies all 90 frame IDs, complement cells and FFprobe presentation times. At frames 15, 30, 45, 60 and 75, place five distinct pseudo-random bursts in the separate 48 kHz stereo source track. Shift them together by a known signed amount, then encode AAC-LC at 128 kb/s in fragmented MP4. Use original source PCM, FFmpeg with -copyts and GStreamer stream time from each sample's segment. Match the left channel against each template within ±150 ms without giving the detector the shift. Score the largest absolute offset, with 48–52 ms inconclusive. Missing middle event is a deliberate negative control. This detector covers the authored windows only.

| Source offset in ms | FFmpeg | GStreamer qtdemux → aacparse → faad |
|---|---|---|
| −40 | −40 | −61.33, false rejection |
| 0 | 0 | −21.33 |
| +40 | +40 | +18.67 |
| +60 | +60 | +38.67, false acceptance |
| +80 | +80 | +58.67 |
| Missing | Unknown | Unknown |

All 29 present markers were 1,024 samples earlier on this GStreamer path than in the source. Removing aacparse or inserting queue before qtdemux reproduced the same offsets. control.py changed only the audio init box name from edts to free in two cases. Both paths moved later by 1,024 samples, retaining the disagreement. For aligned input both reported a start at zero with the edit, yet FFmpeg returned 144,384 stereo frames and GStreamer 143,360. The observed difference belongs to these pipelines. This does not isolate a library defect or establish a general correction.

## Can a small extra read restore a fresh join?

build.py generates three 9.009 s stereo AAC-LC tracks. tone uses a 48 kHz sweep at 128 kb/s, noise uses 48 kHz pink noise at 32 kb/s and mix uses tones with pulses at 44.1 kHz and 96 kb/s. probe.py tests eight cuts per track at multiples of 1.001 s, extending the video cadence mathematically. No nine-second video was played. Compare with each decoder's own continuous output using four 1,024-frame windows beginning at the first sample on or after each cut. Divide the stereo RMS difference by reference RMS. The 1% threshold is an engineering stress test with no perceptual interpretation.

All 24 same-number fragments contained the compressed target unit. Both decoders nevertheless started 1.67–20.66 ms late on isolated reads. Selecting just by timestamp with no history also missed all 24 starts. A small fragment built from the original payloads, with one preceding unit and six units beginning at the target, restored sample coverage in both paths. It added 82–389 bytes relative to the equivalent six-unit fragment. The whole preceding segment cost 4,309–16,909 media bytes. These are local file sizes, excluding HTTP and acquisition of the payloads.

Reject guaranteed equivalence. One prior unit exceeded 1% in two FFmpeg cuts and one GStreamer cut, all at 44.1 kHz. Even the whole previous segment had failures. A deliberately wrong predecessor exceeded the threshold at 20/24 FFmpeg cuts but only 1/24 GStreamer cuts. Bind each prerequisite to its release, track and position. Timing or a waveform threshold alone cannot verify its identity.

pilot/ preserves the original rebased timestamp failure and two buffer alignment failures. The scored FFmpeg run preserves timestamps. All 57 mix reads on GStreamer emitted an extra four-byte initial buffer lasting 1 ns and overlapping the next start to sample precision. final/mix.json records each prefix and following header. Only this sub-sample prefix is excluded from the diagnostic PCM comparisons. Keep 44.1 kHz unqualified. Independent 48 kHz marker tests have no such normalization.

## Prior work and next test

[Apple TN2258](https://developer.apple.com/library/archive/technotes/tn2258/_index.html) describes prior-unit dependence. [RFC 8216 §4.3.3.2](https://www.rfc-editor.org/rfc/rfc8216.html#section-4.3.3.2) cautions against sequence-number matching across playlists. [ISO BMFF byte streams, 9 November 2026](https://www.w3.org/TR/2026/NOTE-mse-byte-stream-format-isobmff-20261109/), [GStreamer faad](https://gstreamer.freedesktop.org/documentation/faad/index.html), [segment mapping](https://gstreamer.freedesktop.org/documentation/gstreamer/gstsegment.html#gst_segment_to_stream_time_full), [FFmpeg timestamp handling](https://ffmpeg.org/ffmpeg.html#Advanced-options) and [MOV edit handling](https://ffmpeg.org/doxygen/7.1/mov_8c_source.html#l04249) provide implementation context. No originality claim.

Repeat calibrated events in actual MSE and native HLS players on the avoid and zero video pair, add captions and independent acoustic and visual capture, then seek and switch under concurrent load. Reject a wrong identity, missing coverage, calibration error over 2 ms or physical skew above 50 ms. Keep the guard band for uncertain measurements. Neither physical playback, caption output, 8K throughput nor browser media support was measured.
