# EXP-041 | An HLS timing change can live entirely in init.mp4

ForX Go Web Platform · 20 December 2026, 10:24 Israel · V1, T1 and D1. Extends EXP-012, EXP-024, EXP-033 and EXP-036.

## Engineering decision

Use a content-addressed URL for each initialization section in EXT-X-MAP. Retain supported pairs of playlists and initialization sections. During packaging compare actual presentation intervals and known frame identities across every allowed switch. Do not authorize switching from identical segment durations, decode times or media hashes alone. Keep the default player on native playback where supported. This is an offline release check, with no Node, npm or Wasm requirement in the shipped application.

The measured workaround for these zero-origin, video-only encodes was FFmpeg's output-level `-avoid_negative_ts disabled`. It is a test candidate only. Passing the option only inside hls_segment_options did not correct the offset. Do not impose zero origin on live streams. Compare corresponding positions on an independently established presentation timeline. Recheck audio, discontinuities, negative timestamps and client compatibility before changing real packaging.

## Reproduce

From this directory on Linux x86_64 run

    sh replay.sh ../recheck
    sh rebuild.sh ../regenerated

Use fresh paths. Replay verifies SHA-256, re-parses ISO BMFF metadata, decodes all 66 isolated fragments, checks raw reports, computes switches and repeats 24 loopback HLS demux sessions. Rebuild independently regenerates the streams, then compares each byte to the included encodes. Inputs are trusted test artifacts. No external fetch or playback hardware needed. Node 24.24.0 runs the verification driver with WebAssembly masked. The inspect.mjs reader uses only standard JavaScript and BigInt. FFmpeg and FFprobe 7.1.6-0+deb13u1, libx264, Python 3.12.16. See raw/env.txt, protocol.md, per-stream command.json and the generation logs. The supplied 8K30 v0.2 reference is a single synthetic second. This follow-up generates new numbered frames at 30000/1001 fps to reveal frame order and fractional clock offsets.

## Inputs and checks

Each of 22 encodes has three 30-frame closed GOPs in three fMP4 media segments and its own init. Three encodes are 7680×4320, the other 19 are 1920×1080. All playlists are byte-identical. The common name init.mp4 resolves within each stream folder. Those folders already separate rendition URLs. The upgrade test intentionally reuses one route over time. These are separate media playlists, not a deployed adaptive master playlist.

Each frame carries a seven-bit ordinal, complementary cells and white/black references. The detector reads a 16×16 interior patch from each cell after decoding. Luma must be below 64 or above 192, and all pairs must complement. No expected ID enters extraction. The 90-frame reference has no wrap. The negative control repeats 44 instead of 45, with endpoints intact. It tests marker identity, not content authentication.

The independent box reader handles only the generated single-track layouts. It reads movie and media timescales, rate-one edit lists, tfdt, constant duration and trun composition offsets. For this subset, presentation ticks equal decode ticks plus composition offset plus any initial empty-edit delay converted to track ticks minus the media start. Sort into display order. score.py compares this with decoded frame timestamps, converts across timescales with exact fractions, and computes destination start minus source exclusive end at cuts 30 and 60 in both directions. A positive difference is a gap in this model, a negative one an overlap. The checker also requires every selected ID to match the separate expected timeline. Comparing each stream after independently subtracting its first timestamp would erase the failure. Do not parse arbitrary media with this prototype.

## Results and counterexamples

| 8K source and 1080p destination | Signed boundary difference | Interpretation |
| --- | ---: | --- |
| high0 → low0 | 0 ms | Both disable B frames |
| high0 → low2 | +66 ms | Timestamps diverge despite identical decode boundaries and correct IDs |
| high2 → low0 | −66 ms | Overlap |
| high2 → noPyramid | −33 ms | Setting the same maximum B count did not suffice |
| high2 → movie | +11/15 ms | A different movie timescale retained fractional delay |
| high2 → clock | 0 ms | Different track clocks represented the same time |
| fixed8 → fixed90 or fixed1 | 0 ms | Corrected all four directed cuts per pair |
| fixed8 → wrong at 30 | 0 ms | Repeated ID 44 in place of 45 |

Across 52 modeled cuts in 13 selected pairs, 30 aligned, 18 were rejected and four withheld. These are correlated probes, not a population estimate. The signed-offset candidate is withheld. Its frame timestamps were 1,001 ticks later than the limited box calculation at 30,000 ticks per second. The discrepancy is unresolved. Do not infer a demuxer bug. The remaining 21 encodes agreed on all 1,890 timestamps. The W3C MSE requirement covers a single rate-one edit. It does not guarantee equivalent handling of this two-edit baseline in every browser.

The default low2 first raw composition offset was 2,002 ticks. Its initialization section included 66 empty movie ticks at 1,000 Hz followed by media start 2,002 at 30,000 Hz. The FFmpeg timeline thus started at 1,980 track ticks. With the top-level output option, only a single media edit remained, putting the first presentation at zero. Decode timestamps can be negative. This is a source measurement, not a measured stall or an A/V offset.

## Cache challenge

cache.py uses real FFprobe HLS packet demux through a loopback server with a deliberately simplified URL-keyed cache. Each sequence loads the old archive, upgrades, then rolls back. Playlists are always refreshed. The cache retains initialization and fragment bytes by URL. Across four pairs (low2/avoid, high2/fixed8, low1/fixed1, clock/fixed90), the three media files per pair and unversioned playlists were byte-identical across the update. Changing init.mp4 alone shifted all 90 timestamps per pair. All four same-URL upgrades replayed the old 33 or 66 ms offset. All four SHA-256-named initialization URLs loaded the corrected zero-origin timing and the original mapping on rollback, retaining the media fragments. Updating EXT-X-MAP changes the published playlist. It must also reach the client. This did not exercise a browser HTTP cache, stale playlist, CDN or service worker. No statement about actual player mitigation or device latency follows.

## Primary sources and prior art

- [RFC 8216 §6.2.4](https://datatracker.ietf.org/doc/html/rfc8216#section-6.2.4) requires corresponding timestamps. [§4.3.2.5](https://datatracker.ietf.org/doc/html/rfc8216#section-4.3.2.5) defines the map. [Apple HLS authoring](https://developer.apple.com/documentation/http-live-streaming/hls-authoring-specification-for-apple-devices) discusses aligned boundaries.
- [ISO BMFF for MSE](https://www.w3.org/TR/mse-byte-stream-format-isobmff/#initialization-segments), [MSE frame intervals](https://www.w3.org/TR/media-source-2/#presentation-interval) and [FFmpeg muxer options](https://ffmpeg.org/ffmpeg-formats.html) guided the experiment. See [FFmpeg 7.1 demuxer](https://ffmpeg.org/doxygen/7.1/mov_8c_source.html) for timestamp handling.
- [RFC 8246](https://www.rfc-editor.org/rfc/rfc8246.html#section-1) describes versioned assets. Numbered visual probes follow [Metiq](https://github.com/chemag/metiq) and the [EXP-033 kit]([private Drive link removed]). No novelty claim.

Next use a shared audio clock, independent frame marks and switched playlists on native HLS and one MSE player under 3D and API load. Check seeks on both sides of both cuts. Reject a missing, wrong or duplicate event, stale init, unexplained clock adjustment or acceptance despite conflicting parsers. Keep physical ±50 ms sync and sustained 8K qualification separate.
