# EXP-036 · When the same caption belongs in two places
ForX Go Web Platform · 19 December 2026, 05:24 Israel · U1 and V1 · follow-up to EXP-024

## Decision
Keep the authored WebVTT sidecar as the source for packaging. Preserve the original ordered blocks, including line, position, size and alignment. Use the video segment clock from the media tool. Do not reconstruct the caption inventory from a whole-file FFprobe packet list or pass these captions through FFmpeg subtitle stream copy. Require agreement with an independently retained source inventory before release.

Use stable authoring IDs within one track revision for overlapping segment copies in this fixture. Only merge copies whose full records agree. Reject a conflicting repeat and reset on a track or revision change. WebVTT requires identifier uniqueness within a file. It does not supply a global cross-file ID guarantee. A general packager must assign source occurrence identities before cutting segments, including for ID-less input. Never jitter a timestamp or edit text to make cues unequal.

## Reproduce offline
From this directory run `sh replay.sh` on Linux with Python 3.12.16, FFmpeg and FFprobe 7.1.6-0+deb13u1, sha256sum and diff. Exact versions are in versions.txt. This verifies file hashes, reruns the experiment, and compares reports and generated captions. The expected losses are asserted. Only unstable FFmpeg log addresses are normalized. No dependency installation or network access. The lab imposes no external Node, npm or Wasm requirement.

For a minimal reproduction, run
```sh
ffmpeg -nostdin -loglevel warning -i input/twin.vtt -map 0:s:0 -c:s copy -f webvtt -
ffprobe -v warning -show_packets -show_data_hash sha256 -of json input/twin.vtt
```
The tested build warns about a duplicate and retains only left. Both input cues say שלום from 100 to 2,500 ms. One is at line 10%, position 25%, the other at line 80%, position 75%. The settings distinguish two speaker positions. The cues use different IDs. Separate probe files retain both identities and settings when read individually.

## Experiment
Hypothesis: byte-preserving subtitle stream copy and unique IDs suffice to keep both placements. The baseline demuxes each complete sidecar with FFprobe and separately stream-copies it to WebVTT with FFmpeg. The candidate copies matching source blocks directly, using measured video timestamps to map time and retaining the complete interval on each overlap. A separate isolated single-cue probe checks the ID, payload, timing and settings hashes for each source occurrence. This is a diagnostic, not one subprocess per cue in a shipping player.

The original seven EXP-024 cues plus the two position probes and one different center caption form the input. Six permutations of the simultaneous three probes cover both orders and adjacent versus separated pairs. Three 8K30 segment layouts use 1+1+1 seconds, the same intervals across a 33-bit timestamp rollover, and 2+1 seconds. The script checks keyframes and every frame timestamp on the archived MPEG-TS inputs. It checks the selected raw records, exact mapped timestamps and active cue records every millisecond, both for independent joins and a continuous model. Tag lrc means left, right, center. Files named *-copy.vtt are negative or baseline controls. The model assumes correct time alignment for copies even if a map was stripped, to isolate cue loss.

| Observation | Result |
|---|---:|
| Required appearances across 48 segment files | 330 |
| FFmpeg stream copy | 298 |
| Original blocks retained | 330 |
| Copies missing a cue when the pair was adjacent | 32 / 32 |
| Copies missing a cue with center between the pair | 0 / 16 |
| Wrong active-set samples after copy | 28,800 / 54,000 |
| Wrong active-set samples using source blocks | 0 / 54,000 |

FFprobe and FFmpeg agreed on the surviving records in every segment. They share demux logic, so agreement cannot establish completeness. Reversing the two adjacent occurrences reversed which placement survived. A 1 ms change in one start or end time or a change in text preserved both in the controls. The test measures selected adversarial cases, not field frequency. FFmpeg 7.1 compares neighboring packet time, duration, stream and payload. Its duplicate test omits the WebVTT side data used for IDs and settings.

A separate verifier experiment changed only settings, removed settings, removed a cue, added a duplicate or changed text in each segment. Comparing ID, text and timing accepted all 96 placement changes and rejected the remaining 144 changes. Exact ordered source records rejected all 240. This weak comparison models the earlier fields, rather than rerunning EXP-024 on unsupported grammar. The new comparison is intentionally conservative. Equivalent rewrites may be rejected.

## Evidence and limits
See evidence/summary.json, observations.json, single.json, the six source permutations, all paired sidecars and representative mutations. The narrowly scoped parser requires a unique ID, one timing line and one payload line. It does not support arbitrary WebVTT, CSS, regions, markup, discontinuities, ID-less cues or live revision reconciliation. The model compares source settings, not pixels or assistive output. The caption fixtures are synthetic. No browser, HLS player, hardware decode, real-time 8K or accessibility pass is claimed.

The video, timestamps and original captions come from the [EXP-024 kit]([private Drive link removed]), SHA-256 2c36d4d92b519fdfaf2cd9332e4b41e942b777036967479fe4c4c16a57cbfe0b. The aligned control from EXP-012 extends the [original lab kit]([private Drive link removed]) with timed audio. The [register]([private Drive link removed]) calls for browser and manual accessibility checks. LAB-001 adds Shaka and hls.js as research references.

## Next test
Run `python3 -m http.server 8036 --bind 127.0.0.1` here and open http://127.0.0.1:8036/browser.html. Keep audio muted. The supplied, unexecuted browser fixture switches native sidecars on a paused MP4. Check the two instances at 1.05 s and compare their IDs, actual positions, visibility and readability. The swapped placement control seeks to 0.6 s. Record screenshots and active cue reports. Repeat with native HLS, hls.js and Shaka, including fresh joins, seeks, track replacement and a screen reader. Reject a missing, duplicated, stale or misplaced cue. A missing decoder or unsupported player is inconclusive.

## Primary sources and precedent
- [FFmpeg 7.1 subtitles.c, drop_dups](https://ffmpeg.org/doxygen/7.1/subtitles_8c_source.html#l00185) explains the comparison. Results concern the installed build only.
- [WebVTT cue settings](https://www.w3.org/TR/webvtt1/#webvtt-cue-settings) and [HTML TextTrackCueList](https://html.spec.whatwg.org/multipage/media.html#texttrackcuelist) define placement and lookup behavior.
- [RFC 8216 §3.5](https://www.rfc-editor.org/rfc/rfc8216.html#section-3.5) requires all overlapping cues with full intervals.
- [Shaka Cue.equal](https://shaka-project.github.io/shaka-player/docs/api/lib_text_cue.js.html) checks additional cue properties after payload and timing. This is prior art for considering more than text and time. No player comparison or novelty claim.
