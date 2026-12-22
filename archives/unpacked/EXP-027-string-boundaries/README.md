# EXP-027 • Go strings at the browser boundary
18 December 2026, 04:24 Israel | C1, I1, A1

## Decision
Keep arbitrary Go strings byte-addressable. Use separate operations for range, Unicode field conversion and whole-document decoding. For a text field that must round-trip losslessly, preserve leading U+FEFF, reject invalid UTF-8 before dispatch and flush the streaming decoder exactly once at the end of each field. Never share decoder state between fields. For opaque identifiers use a schema-defined byte representation. If invisible characters are forbidden, reject explicitly. Display escaping and accessible labels remain separate EXP-014 concerns.

## Disproof
Hypothesis. A strict UTF-8 decoder followed by the EXP-025 request snapshot preserves each valid key. We deliberately used a synthetic API accepting all Unicode scalar strings as distinct IDs. In each trial, a fresh in-memory map on loopback started with three zero counters. The test asked for one increment per key and tried a fourth malformed byte sequence. Every sent POST returned HTTP 200.

| Conversion before URLSearchParams.set | ASCII 7 | U+FEFF then 7 | U+FFFD then 7 | Requests |
|---|---:|---:|---:|---:|
| Default TextDecoder | 2 | 0 | 2 | 4 |
| fatal only | 2 | 0 | 1 | 3 |
| fatal and ignoreBOM with streaming and flush | 1 | 1 | 1 | 3 |

The bytes EF BB BF 37 became 37 in both baseline paths. In replacement mode E2 82 37 also became EF BF BD 37. The corrected URL contained %EF%BB%BF7. The unchanged client captured precisely what it received. The loss occurred in the experimental adapter before capture. No existing compiler or production service was implicated. The whole-document decoder in arena.mjs is intentionally unchanged.

## Compiler control
The original kit's é雪a anchor gave byte length 6, three runes and first byte 195. check.py enumerates every zero-, one- and two-byte input plus targeted three- and four-byte boundaries, Hebrew, emoji and malformed suffixes. Python UTF-8 surrogateescape supplies an independent model that maps each invalid byte to one replacement rune while preserving the original byte index. Replacing E2 82 as a unit would be wrong for Go range. The prototype delays up to three pending bytes between chunks, then emits one replacement per malformed byte.

Across 67,401 inputs, the default decoder disagreed with the model on 1,591 rune sequences. Preserving the BOM alone left 1,588 differences. The byte iterator matched all rune values and offsets in V8 and JavaScriptCore, including 272,254 partition checks per engine. Partitions include both empty ends and a byte-at-a-time check, with repeats. This is a targeted corpus, not a prevalence estimate.

Among 18,561 valid inputs, strict decoding stripped a leading character in three. Independent decoding with BOM preservation changed 2,231 of 55,785 valid two-part splits. The streaming field adapter matched all valid cases and rejected all 48,840 invalid inputs at every tested split. Only Node ran the Web APIs. JavaScriptCore tested the pure iterator.

## Replay
Run sh replay.sh in a clean copy with Python 3.12.16, Node 24.24.0 (V8 13.6.233.17-node.66) and libjavascriptcoregtk-4.1.so.0 version 2.54.3. The script compares three independent traces to result.txt, including versions. No npm installation or external traffic. These are lab tools. bridge.mjs has no imports, Wasm or Node dependency. api.mjs and arena.mjs are unchanged from EXP-025-write-capture.zip (SHA-256 b9af8d17a114f942e7ee31f38423df042482c6f108d21d113efbb391e061db63). The anchor comes from Go_Web_Lab_Kit_v0.2.zip (a95c033a919522d537aaa616bc3bd47c752c07342d3b4b2b4028f4e1fb3dc76d). SHA256SUMS pins the replay sources and trace.

Next run GOTOOLCHAIN=local GOPROXY=off python3 check.py --native with a verified Go SDK. Then compare candidate compiler output and browser bindings, including field-to-field isolation, malformed final fragments and pooled input lifetimes. Reject any changed byte index, merged identifier, malformed dispatch or accepted truncation. A single mismatch with native Go reopens the model. No native Go, donor compiler, browser or performance qualification here.

## Primary sources and prior art consulted 18 December 2026
- [Go strings](https://go.dev/blog/strings), [range semantics](https://go.dev/ref/spec#For_statements), [unicode/utf8](https://pkg.go.dev/unicode/utf8) and [x/text UTF8BOM](https://pkg.go.dev/golang.org/x/text/encoding/unicode#UTF8BOM) distinguish byte iteration and document transforms.
- [WHATWG Encoding](https://encoding.spec.whatwg.org/#interface-textdecoder), [Web IDL USVString](https://webidl.spec.whatwg.org/#es-USVString) and [URLSearchParams](https://url.spec.whatwg.org/#interface-urlsearchparams) define the browser conversions. The ignoreBOM option disables special removal of the leading character.
- [Python surrogateescape](https://docs.python.org/3/library/codecs.html#codec-base-classes) informs the oracle. No novelty claim.
