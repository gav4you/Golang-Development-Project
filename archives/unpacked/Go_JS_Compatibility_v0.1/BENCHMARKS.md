# Specialization charter and benchmark register

**Mission.** Preserve what a user can observe when a JavaScript feature is translated to Go. Track two separate questions for each discrepancy. Does the replacement match the source? Does that source meet the intended product rule? Where a rule is uncertain, record the disagreement and keep a working fallback.

## Scope and responsibilities

The compatibility lab owns paired inputs, the executable reference, the Go comparison and the decision to accept or defer a port. The npm conversion effort supplies locked package resolution, dependency behavior and generated translations. The browser lab tests Go-authored browser modules and browser API access. Division 13 measures what reaches the phone at startup, during idle and on first use. Runtime research measures memory retention and pauses. No score in one discipline overrides a correctness failure in another.

Use OpenPost and Postiz separately. Do not treat the public Postiz checkout as interchangeable with the migration project's local source. Preserve the embedded frontend in the initial Postiz migration. For the default Go Web target, test Go-authored code emitted as JavaScript modules on a static host with neither a running Go server nor mandatory Wasm. Keep standard Go/Wasm as a labeled control. A native server test cannot qualify browser delivery.

## Ordered experiments

| ID | Workload | Observable result and decision | State |
|---|---|---|---|
| JBC-001 | Count Hebrew, emoji, combining marks, whitespace, mentions and links in both products | Exact values and limit outcomes. Preserve every disagreement as a regression. | Measured, strict parity failed |
| JBC-002 | Compare URL spans on X and Mastodon. Replay Devanagari clusters with and without Intl.Segmenter. | Log spans in UTF-16 and byte offsets, Unicode version, weights and final count. Require agreement on held-out inputs before retiring either parser. | Next |
| JBC-003 | Translate pure helpers using the npm converter | Test missing fields, null, undefined, sparse arrays, object enumeration, negative zero, NaN, integers beyond 2^53, regex and lone surrogates. Compare tagged values, exceptions, mutations and exact serialized bytes. | Planned |
| JBC-004 | Type, paste, select, undo, switch accounts, cancel uploads and resolve overlapping saves | Compare event traces, focus, caret, DOM and visible state after each interaction. Repeat with right-to-left text, slow requests, failures and offline recovery. A stale save, lost draft or duplicate action blocks promotion. | Planned |
| JBC-005 | Preview, drag to reschedule, change zones and retry scheduled work with simulated providers | Match local time and persisted UTC instant across daylight transitions. Inject a lost acknowledgement and a worker restart. Inspect duplicate effects and recovery without sending posts. | Planned |
| JBC-006 | Scrub and export a local synthetic OpenPost clip, then compare the Postiz attachment flow where supported | Compare timestamps, frame order, color and audio sync, playback gaps, permissions, fallback and device-local data flow. Test GPU and CPU paths separately. | Planned |
| JBC-007 | Build and load the same composer from both implementations | Capture actual transferred and decoded bytes before interaction, during idle and on first action. Check that unopened editors stay unloaded. Record cold and warm startup, p50/p95 input delay, frame drops, peak memory and post-close retention. | Planned |

## Acceptance and next run

For JBC-002, start from the five short OpenPost failures, their boundary reproductions and the five Postiz X differences. Add unseen punctuation, internationalized host names, right-to-left text, nested delimiters, keycaps and Indic sequences. Hold out new cases before tuning. A special case for a literal sample is a failure. Compare both browser modes. A provider-policy correction needs its own evidence and a separate change record.

For application trials, pin both builds, browser versions, device, fonts, viewport, locale, timezone, network profile, clock and fixture IDs. Reuse the same action sequence and synthetic account data within each pair. Record screenshots, accessibility trees, network traces, side effects, errors and cancellation order. Mask only documented nondeterministic areas. Compare pixel differences and inspect unexplained changes. No live posts, account changes or credentialed requests are needed.

Proposed measurement protocol for review — use a physical midrange phone and desktop, Chromium, Firefox and WebKit where available, at least 30 paired runs per device and cache condition in randomized order. Keep raw samples and compare distributions with uncertainty. Apply the current platform and Division 13 budgets before making a performance claim. Unavailable hardware remains untested. Do not substitute a desktop simulation for mobile or 8K qualification.

For every change, keep the last working implementation reachable. Attach the source hashes, environment, reproducer, raw results and decision. Rerun on source, browser, Unicode, dependency or compiler changes. Promote only tested paths with matching required behavior, approved intentional deviations and verified delivery budgets. Never infer a full application pass from helper tests.
