# EXP-014 | Can distinct request IDs look identical?
17 December 2026 • ForX Go Web Platform • U1 and A1 remain open

## Design decision
Keep the exact identifier in the API error and copy it from the model. Give machine IDs a left-to-right boundary in message templates. For HTML, use a bdi element with dir="ltr" and assign textContent. In plain display text use LRI and PDI (U+2066 and U+2069) around the token. Keep these invisible characters out of clipboard values, telemetry and API lookups. Use localized wording when an ID is absent or unsupported. This experiment's ASCII restriction belongs to one generated field only. Never apply it to personal names or human language. No new build dependencies.

## Observed evidence
The unmodified lab v0.2 api.mjs preserved 104 distinct synthetic X-Request-Id values on loopback HTTP 400 errors. Eleven unsupported inputs returned null in the separate display helper. Node 24.24.0 was a test tool. No external packages were installed.

We ordered the ID characters by their visual positions inside each template. ICU 76.1 provided visual-to-logical indices. Pango 1.56.3 used twice the horizontal center (2x + signed width) per character, from UTF-8 byte offsets, sorted by row then horizontal position. The ASCII sample has no complex graphemes. All text used BMP code points. The two methods agreed on all 936 natural-width identifier sequences. A collision group has at least two distinct IDs with an identical visible character sequence. It does not imply identical pixels or speech.

| Template | Plain IDs reordered /104 | Plain collision groups | IDs reordered with paired LRM | IDs reordered with LRI/PDI |
|---|---:|---:|---:|---:|
| English | 0 | 0 | 0 | 0 |
| Hebrew | 17 | 15 | 0 | 0 |
| Arabic | 24 | 17 | 0 | 0 |

Both 123-abc and abc-123 read left to right as abc-123 inside each plain RTL template. The HTTP values remained distinct. Pango at 160 and 320 layout pixels repeated the same changed counts and reported no width overflow. These measurements use DejaVu Sans Mono 14 with fallback fonts and word/character wrapping. Synthetic stress cases do not estimate incidence. Widths here do not establish CSS reflow compliance.

## Breaking the tie
The follow-up used one ID (123-abc) and five neighboring number/separator patterns per language. Treat the ID as a single neutral object (U+FFFC) for the external-order reference. Replace its visual run with # to compare only surrounding numbers, spaces and separators. Both methods recorded six deviations for unwrapped text, six for paired left-to-right marks and zero for isolates across 15 patterns. In the Hebrew example with a trailing " - 400", marks produced "# - 400" where the object reference produced "400 - #". This is a layout invariant, not a survey of reader preferences. The tie-break test was designed after inspecting the first results.

## Reproduction
Extract and run sh verify.sh on the matching Linux environment. The reference used /usr/bin/python3 3.13.5 with GI Pango and PangoCairo, ICU4C and Node as above. Three reruns reproduced the JSON byte for byte. verify.sh opens a temporary loopback server only. IDs and browser fixtures are synthetic. Different fonts or library versions can change geometry. Results rows use keys 0 (unconstrained), 160 and 320, with arrays of visual ID, layout width and ID row count. outside.json retains all neighboring-order controls.

## Browser and accessibility follow-up
Open browser.html locally with its sibling files. Only syntax was checked here. Measure both widths and save the JSON with browser, OS, zoom and font details. Inspect an actual 320 CSS pixel viewport and 400% zoom separately. Use the keyboard to switch language and activate the button twice. Check focus retention, compare the spoken status to the raw ID, and manually copy each visible ID into the comparison field. Test VoiceOver with Safari and NVDA with Firefox, including punctuation preferences. Repeat the neighboring-number cases from outside.json in HTML before adoption. Reject altered or ambiguous IDs, displaced surrounding fields, overflow, lost focus, an unusable announcement or copy mismatch. Treat unknown geometry as inconclusive. No browser, Go UI, assistive technology or GPU run took place.

## Prior art and references consulted 17 December 2026
- [Unicode UAX #9 revision 52, directional isolates](https://www.unicode.org/reports/tr9/tr9-52.html#Directional_Formatting_Characters). Reference version differs from the installed engines.
- [HTML Living Standard, bdi](https://html.spec.whatwg.org/multipage/text-level-semantics.html#the-bdi-element) and [W3C inline markup guidance](https://www.w3.org/International/articles/inline-bidi-markup/). Directional isolation is established practice.
- [Pango signed positions](https://docs.gtk.org/Pango/method.Layout.index_to_pos.html) and [ICU visual maps](https://unicode-org.github.io/icu-docs/apidoc/released/icu4c/ubidi_8h.html).
- [WCAG 2.2 status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) and [reflow](https://www.w3.org/TR/WCAG22/#reflow). These inform future checks.
