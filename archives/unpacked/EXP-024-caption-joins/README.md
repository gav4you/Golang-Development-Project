# EXP-024 | Can a viewer join halfway through a caption?
ForX Go Web Platform • 17 December 2026, 18:27 Israel • U1, V1 and R1 remain open

## Decision
Check the text track independently at every segment entry. Keep each overlapping cue in full, including its original times and text. Map the local segment start to the measured 90 kHz video presentation timestamp (PTS). Compare raw text as well as demuxed packets. Continuous playback with previously cached cues is insufficient as a release test.

## Setup
The aligned.mp4 input is the unchanged EXP-012 aligned control, SHA-256 932ddf1410c283ccda216bdda66d383d8e461d75b30f88b4531434b5cd293eb6. It extends the original v0.2 lab kit with a three-second 7680 × 4320 H.264 30 fps stream and AAC test tones. Keep audio muted. The seven diagnostic WebVTT cues include overlapping Hebrew and English probes, three tone onsets at 500, 1500 and 2500 ms, and exact start and end boundaries. They are synthetic tests of timing and byte preservation, not finished captions.

FFmpeg and FFprobe 7.1.6-0+deb13u1, Python 3.12.16, Linux. pack.py uses local stream copy and the HLS muxer. The baseline pairs each emitted VTT file with its playlist period. The candidate uses the original cue list, the subtitle playlist durations and the corresponding video keyframe PTS read by FFprobe. This fixture has equal audio/video playlist and subtitle segment boundaries. Matching segment numbers alone is unsafe for general playlists. Output is a WebVTT sidecar replacement. The video and audio bytes are shared. No production dependency is proposed.

## Results
The hypothesis was that correcting the time base alone would make later segments independently usable. Raw FFmpeg output contained every ID somewhere in each layout. It lacked 14 of the 42 required appearances across 11 files. Without a header the RFC default maps local zero to MPEG-TS zero. Under that rule the default layout's timestamps were 125,940 ticks early relative to the first video frame, about 1,399.33 ms. Zero mux delay reduced the error to 60 ticks late but retained all four omissions. These are file-level offsets. A player may compensate.

| Layout | Required / present | Raw offset in ticks | Mismatch after clock correction alone | Repaired mismatch |
| --- | ---: | ---: | ---: | ---: |
| Default, 1 s | 11 / 7 | −125,940 | 1,750 ms | 0 ms |
| Zero mux delay, 1 s | 11 / 7 | +60 | 1,750 ms | 0 ms |
| Zero delay with rollover, 1 s | 11 / 7 | +28 | 1,750 ms | 0 ms |
| Default, 2 s then 1 s | 9 / 7 | −125,940 | 750 ms | 0 ms |

Mismatch means a millisecond sample with the wrong set of active cue IDs when only the current segment is available. The clock-only model gives every present cue its exact intended timing. Retaining all previously seen cues in that model missed zero samples, hiding the failure. At 1.05 seconds the second one-second segment should contain active long, bridge and start cues. Its raw file supplies only start after clock correction. At 2.05 seconds the required set is long, tone2 and final. A cue ending exactly at a boundary is excluded from the next segment.

Independent verification reads 33-bit PTS fields from actual video PES headers inside the TS files. Segment starts around rollover measured 8,589,844,592 then zero then 90,000 ticks. The builder sets a per-segment X-TIMESTAMP-MAP using the local start and that segment's PTS. The checker compares cue start and end ticks modulo 2^33, ID and UTF-8 payload hashes, and each active set over 12,000 one-millisecond samples. All 42 required copies survived with original timings. Test layouts reuse one source, so these are correlated checks.

## Counterexample to the verifier
The first packet-only test accepted an injected duplicate. FFprobe returned four packets for five blocks. The same timing and text hashes appeared as for the clean file. The revised verifier checks raw block multiplicity and IDs before crediting packet evidence. It rejected a missing carryover, clipped start, duplicate, Hebrew change, one-tick shift and wrong clock origin. IDs are unique within each fixture file. Repetition in separate files is intentional. The parser is restricted to this fixture grammar and does not handle general WebVTT markup.

## Replay
From this directory with the recorded tools, run the following commands. No network, Node, npm or Wasm is needed.

    sha256sum -c SHA256SUMS
    sh replay.sh
    python3 negatives.py

The replay rebuilds all layouts in a temporary directory and compares the output bytes and report.json. Different FFmpeg builds may produce different muxing. Recheck the packets if bytes differ. negatives.txt records the expected negative controls. The evidence folders include raw and repaired master playlists for manual testing. FFmpeg generated the media playlists. The diagnostic master playlists were written by the fixture builder.

## Next disproof
Run python3 serve.py from this folder and open http://127.0.0.1:8080/ in a native HLS browser. The page records track changes and active cues. Only browser script syntax was checked. Trace requests separately to establish whether a previous segment was fetched. A start fragment does not prove a cold join. Compare native playback with pinned hls.js and Shaka versions. Seek back and forth across 1 and 2 seconds, change tracks and cross an explicit discontinuity. Check the visible text, Hebrew order and absence of double rendering. Reject missing, stale, duplicate or clipped active cues. Treat unsupported codecs, hidden tracks or unverified joins as inconclusive. No actual browser, device, assistive technology, WCAG certification or 8K performance result.

## Sources and prior art
- [RFC 8216 §3.5](https://www.rfc-editor.org/rfc/rfc8216.html#section-3.5) specifies full cue coverage and clock mapping. [Apple HLS authoring §5.3](https://developer.apple.com/streaming/hls-authoring-specification-for-apple-devices.html) requires timestamp maps on WebVTT subtitles for that profile.
- [WebVTT draft, 20 May 2026](https://www.w3.org/TR/2026/CRD-webvtt1-20260520/) covers cue IDs and timing. [WCAG 2.2 §1.2.2](https://www.w3.org/TR/WCAG22/#captions-prerecorded) motivates testing caption access.
- [FFmpeg HLS muxer](https://ffmpeg.org/ffmpeg-formats.html#hls-2) documents keyframe cuts. [FFmpeg 7.1 subtitle queue](https://ffmpeg.org/doxygen/7.1/subtitles_8c_source.html) includes duplicate removal. [Apple HLS tools](https://developer.apple.com/streaming/) include subtitle segmentation. This is a regression test of existing mechanisms. No originality claim.
