# EXP-042 | When a fresh join changes the video clock

ForX Go Web Platform · 20 December 2026, 11:23 Israel · V1, T1 and portability

## Decision

Hold the four disputed EXP-041 switches out of the portable profile. Keep their original measurements. A universal one-frame adjustment fails. Check continuous and fresh entry with the actual delivery path. Record both sample identity and stream time. Retain the EXP-041 initialization URL rule.

## Reproduce locally

Extract the zip, enter exp042 and run `sh replay.sh ../check` with a new destination. The script verifies SHA-256, parses the MP4 fields, tests the preflight, demuxes the included inputs in fresh processes, scores every packet, reruns the one-field intervention and compares reports and traces. An exact replay reproduces disagreements. Different versions may change them. Inspect the new output before drawing conclusions.

Use x86-64 Linux LP64, Python 3.12.16 with assertions enabled, FFprobe and FFmpeg 7.1.6-0+deb13u1, GStreamer 1.26.2 (core, app, isomp4, coreelements including libgstapp and qtdemux), Node 24.24.0 for offline tests and standard shell utilities. See raw/versions.txt. The small ctypes probe assumes this ABI. Use only the trusted included cases. No playback, network, npm, Wasm or device is required. inspect.mjs and screen.mjs have no Node dependency. The test driver reads files via Node.

To rebuild the six extra encodes with libx264, run `python3 build.py ../newextra && diff -qr extra ../newextra`. A local rebuild matched every byte. Seven seed directories come from [EXP-041]([private Drive link removed]). Every directory includes its encoder argv. The original 8K30 control had no B frames. We use synthetic numbered 30000/1001 fps H.264, three 30-picture video-only fragments each. high2 and fixed8 are 7680 × 4320. The other eleven are 1920 × 1080, including all six with actual negative composition offsets. control uses a version 1 trun with no negative values.

## Baseline and evidence

Read protocol.md for the hypothesis. In decode order the limited reference uses tfdt + sample index × duration + trun composition offset + edit shift. Only the layouts accepted by inspect.mjs are covered. An initial empty edit adds its duration in track ticks. A following media start is subtracted. Compare the same compressed samples by order and SHA-256 before interpreting timestamps.

For each encode, join init.mp4 to each fragment alone and to all three in order. Compare FFprobe file and stdin, then GStreamer filesrc, filesrc through queue and piped fdsrc, each through qtdemux and appsink. results/*.json stores input hashes and packet arrays. FFprobe fields are PTS, DTS, duration in track ticks, then payload hash. GStreamer fields are PTS, DTS, duration, mapped stream time, running time in ns, then payload hash. Use stream time for source position. Running time can reset on a fresh open.

* FFprobe matched reference + max(0, −minimum composition offset) on 4,680/4,680 packet observations in this matrix. Each encode has a constant minimum across fragments. No extrapolation to changing minima. The FFmpeg 7.1 MOV reader accumulates a shift and includes it in packet PTS.
* Direct GStreamer file reads matched the model within 2 ns. With a queue or pipe, the six negative cases gained that shift on full reads and isolated first fragments. Isolated later fragments lost it. These post hoc rules fit all 7,020 GStreamer observations. In queued full versus separate reads 360/540 paired samples differed in the negative group and 0/630 in controls. These are repeated measurements of 1,170 encoded samples. No statistical independence is assumed.
* In signed, the second fragment starts at 1,100.366666 ms in the queued full read and 1,067 ms on fresh entry. With three B frames the difference reaches 2,002/30,000 seconds. zero and avoid carry identical payloads for all 90 packets and have the same zero model origin. Only zero shows this path divergence. Removing the edit list in bare also fails to eliminate it.
* Follow-up intervention in onset.py changes only the first signed tfdt, from 0 to eight positive values. With 0, the same raw PTS of 33,366,666 ns maps to 66,000,000 ns direct and 99,366,666 ns queued. With 1/30,000 s added, both map to 66,033,334 ns. The pipe follows the queue at all nine points. In onset/0-queue.log the segment precedes the shift diagnostic. In 1-queue.log a later segment changes the mapping. This localizes a dependency on entry state. Do not patch timestamps by adding a tick.

## Scope and next check

screen.mjs conservatively withholds negative values in these fixtures, checks a zero origin and the whole presentation grid. Five candidates remain for player tests. Two nonnegative cases start 66 ms late. test.mjs also rejects missing or repeated pieces and truncated initialization input. A metadata-only screen cannot identify substituted pictures or guarantee a general MP4 is valid.

No standards verdict, actual HLS fetch, browser, physical A/V latency, hardware throughput or playback qualification. Run the matched zero/avoid pair with source-aligned audio and captions via native HLS and MSE, continuous and fresh at each boundary. Check frame markers, audio events and timestamps during concurrent 3D and API work. Reject an unexplained frame displacement, missing or wrong marker or physical skew above 50 ms. Withhold on missing evidence. Extend the FFprobe hypothesis to varying offset minima before reuse.

## Primary references and prior work

* FFmpeg 7.1 MOV [shift](https://ffmpeg.org/doxygen/7.1/mov_8c_source.html#l03628), [track run](https://ffmpeg.org/doxygen/7.1/mov_8c_source.html#l05837), [packet PTS](https://ffmpeg.org/doxygen/7.1/mov_8c_source.html#l10614).
* GStreamer [qtdemux](https://gstreamer.freedesktop.org/documentation/isomp4/qtdemux.html), [stream time conversion](https://gstreamer.freedesktop.org/documentation/gstreamer/gstsegment.html#gst_segment_to_stream_time_full), [queue](https://gstreamer.freedesktop.org/documentation/coreelements/queue.html), [scheduling](https://gstreamer.freedesktop.org/documentation/additional/design/scheduling.html). The observed differences are local tests. No novelty or upstream defect claim.
