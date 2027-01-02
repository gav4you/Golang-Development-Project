# What the tests establish

Use the current [Go Web Platform notebook]([private Drive link removed]) and [Division 13 log]([private Drive link removed]) when available. Text snapshots from December 18, 2026 are included for offline reading. Formatting, embedded links and attachments may be missing. Use the dated experiment entries for results. Some earlier summaries predate later tests.

## Choices for v0.1

1. **Keep initialization observable.** Division 13 (reference/d13-002.md) matched native output in 14 automatic visits. Forced deferral failed in 10 of 14. For a synthetic large player, opening fell from 4,314 to 470 compressed bytes, then Play added 3,898. The combined transfer increased by 54 bytes. Test the full journey. The baseline here uses a small Go syntax subset and a text stub. Never put this compiler in the application as a general Go implementation.
2. **Keep compilers replaceable.** EXP-030 (reference/exp030.md) found direct integer-to-float32 rounding mismatches on all three JS targets in 672 of 2,016 deliberately selected inputs. The explicit float64 intermediate is a different operation. Preserve it. A helper matched those cases but needs separate qualification. Trial GoESM first for typed-array writes. Compare exact bytes against native Go with and without minification. Check callbacks, loop versions and rejection of unsupported inputs in multiple engines.
3. **Preserve source behavior.** JBC-001 (reference/jbc-001.md) still had 15 count differences in 633 targeted comparisons, including five disagreements about whether a draft fits. These ratios do not predict field failure rates. Retain the reference behavior for unqualified ports. Add Unicode, URL and boundary tests to browser adapters.
4. **Test release paths.** EXP-026 (reference/exp026.md) exposed wrong-asset selection on nested static routes and stale-tab failures after rollback. Serve under a non-root prefix. Simulate A to B to C to B with old tabs still open. Test missing and modified assets and graceful recovery without replaying writes.
5. **Benchmark on MSI.** EXP-029 (reference/exp029.md) used software rendering. The procedural regular grid took a median of 168.1 ms across run medians. No hardware or real-time guarantee follows. Keep the browser responsive during rendering, media playback and API calls. Report actual viewport, resolution, frame drops, input latency, memory and API completion times together.

## Provenance of the small check

baseline/build.go is the original D13-002 builder. baseline/fixture is the generated large-cue source tree. Expected reports and native stdout are from the pinned Go 1.26.12 build. The new smoke.go harness exercises the large lazy case, a transitive initialization case and an unsupported statement. The full historical matrix is summarized in reference/delivery-results.txt. The larger original archives, executables and third-party toolchains are excluded.
