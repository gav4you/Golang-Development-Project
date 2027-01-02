# EXP-048 · Which bytes cross a Go callback?
ForX Go Web Platform · I1 and B1 · 21 December 2026, 02:24 Israel

## Binding decision

Require a live Uint8Array with an independently expected byte count. Before calling Go, take a fixed local snapshot of exactly that view. Reject other inputs before coercion. For a borrowed send, transfer only a fresh snapshot. Use separate adapters for raw buffers, element conversions, optional values and genuinely owned worker messages. Do not automatically treat a public function taking Go any as a byte decoder.

The small plain JS prototype in bytes.js can be included beside a generated private callback. In the pinned runtime, a private dynamic receiver can check for []byte and use that local snapshot directly. Recheck this assumption for every compiler. An explicit []byte receiver remains an option if another copy is acceptable. Keep the application API typed. Neither pattern exposes arbitrary dynamic input to application code.

    const onCue = ForXBytes.bind(privateGoReceiver, 3208)
    onCue(decodedChunk)
    ForXBytes.send(worker, borrowedChunk, 3208)

These are alternative operations. The byte count comes from a trusted descriptor. Content, course ID, digest and revision still need the separate EXP-039/046 checks. This prototype assumes normal built-ins, a trusted dedicated channel and a 16 MiB test ceiling. It does not bound upstream decompression or aggregate memory. There is no dependency on Node, npm, Wasm or package installation in bytes.js.

## Reproduce

From exp048 in a clean extraction run `sh replay.sh ../run048`. Requires Linux x86-64, Python 3.12.16, libjavascriptcoregtk-4.1.so.0 2.54.3, Node 24.24.0 (V8 13.6.233.17-node.66), sha256sum and cmp. Tested on Linux 6.18.64. No network or package install. Use the trusted fixtures only. These are lab tools. Keep assertions enabled. WebAssembly is masked in the tested JS contexts. No new Go compilation occurred.

- generate.py verifies the archived GopherJS v1.21.1 artifact (embedded Go 1.21.13). It replaces only the launch of application main with hook.js after runtime initialization and adds environment shims. The callbacks are JS test bodies using the original runtime's function wrapper, parameter conversion, result conversion, make, subslice and append operations. This tests actual runtime code, without proving which calls the compiler will emit for a new Go source.
- source.js runs the pinned pako 1.0.11 Inflate onData callback and whole-result API on the same 3,219-byte zlib stream. Both reconstruct the same EXP-046 3,208-byte synthetic cue. The wrapper generator loads a closed set of unmodified CommonJS files. This older package is a local test input, with original MIT and zlib notices. No registry provenance, version recommendation or general npm loader claim.
- v8.cjs and jsc.py each use two globals. A direct reference from the other global represents an iframe-style call without cloning. This differs from an actual worker message, which is reconstructed at the destination. See raw/v8.json, raw/jsc.json, raw/workers.json and raw/smoke.json. SHA256SUMS inventories the source and outputs.

## Counterexamples

Hypothesis rejected. Choosing a Go byte parameter does not validate the input representation. Choosing any does not preserve byte semantics across globals. These are mismatches with the proposed ForX contract. No upstream defect or originality claim.

| Input | Explicit []byte | Dynamic any | Snapshot then private any |
|---|---|---|---|
| Local stream, 3,208 bytes | Separate exact copy | Same 16,384-byte store, Go capacity 3,208 | Separate exact copy |
| Local whole result | Separate exact copy | Aliases 3,208 bytes | Separate exact copy |
| Other global, either result | Separate exact copy | map[string]interface {} | Separate exact copy |
| Four-byte ArrayBuffer | Empty non-nil slice | Map | Rejected |
| Uint16Array containing 257 and 65535 | Two bytes, 1 and 255 | Local []uint16 or foreign map | Rejected |

The runtime tests constructors for dynamic inputs. The other global has a distinct Uint8Array constructor. The original EXP-010 instanceof guard also rejected a genuine foreign view. The new helper calls the intrinsic typed-array tag getter and backing-buffer getters. It uses the local Uint8Array constructor to copy the logical range. Fake tags, proxies and detached views fail. A real empty array is valid when expected. The zero-byte detached control uses a zero-byte expectation.

Per engine, 14 inputs × two origins × three modes yielded 84 matching records. The guarded path accepted eight intended inputs (whole, stream, offset view and empty in both globals) and rejected 20 before entering the receiver. Seven size errors were also refused. Shared storage rejection was separately exercised on Node. No speed, peak memory or physical allocation count was measured.

## Outbound ownership

The 4,096-byte EXP-010 update at offset 6,144 over 12,607,500 bytes, with neighboring markers 171 and 215, exposed the full backing store for ordinary and capacity-limited slices. A JS write changed the parent from 41 to 77 on both engines. Appending to nil copied exactly here. Appending into a fresh destination with eight spare bytes exposed 4,104 bytes. Neither copy changed the parent. This narrows the earlier aliasing question to a specific runtime.

workers.mjs sent seven inputs by clone, direct move and exact snapshot in Node. The worker returned every payload for byte comparison. Clone and direct move retained the original backing extent at the receiver. The full-width direct move detached even a live 16-byte sibling. All seven snapshot sends preserved the sender and presented only the intended range. The worker's dynamic receiver aliased its newly received buffer in all 21 cases. Explicit []byte copied again. These observations do not establish ownership for arbitrary messages. A successful send alone does not establish delivery.

## Next release checks

Serve only the generated directory on loopback with `python3 -m http.server 8765 --bind 127.0.0.1 --directory ../run048`. Open http://127.0.0.1:8765/ to exercise an actual same-origin iframe and dedicated worker. The included smoke test uses stand-in page objects and a Node worker. No browser result yet.

In an independently pinned GopherJS v1.21.1 / Go 1.21.13 module with the matching js package, build go-probe/main.go to compiled.js in that output directory and repeat with /?go. Also compile seed/exp010/gopherjs/main.go with its before.js observer. The ?go page replaces the sender callbacks and slices with freshly compiled ones. The worker still uses the archived runtime. Record compiler and browser hashes, exact inputs and the returned reports. Repeat in Chromium, Firefox and Safari. Reject any accepted wrong type, lost nonempty data, mutation of a borrowed parent, extra accessible byte, detached sibling or cross-global mismatch on guarded inputs. If the compiler changes the observed conversions, revisit the private callback optimization.

## Evidence and prior work

Reviewed 21 December 2026. [EXP-010]([private Drive link removed]) supplied the fixture. [Division 13]([private Drive link removed]) supplied archive/order/gopher.js. [EXP-046]([private Drive link removed]) supplied the cue. seed/alias.go preserves the [original kit]([private Drive link removed]) slice control, which does not cover interop.

[GopherJS conversions](https://pkg.go.dev/github.com/gopherjs/gopherjs/js) · [Go CopyBytesToGo](https://go.dev/src/syscall/js/js.go) · [Web IDL buffer sources](https://webidl.spec.whatwg.org/#idl-buffer-source-types) · [Typed array getters and construction](https://tc39.es/ecma262/multipage/indexed-collections.html#sec-get-%typedarray%.prototype-%symbol.tostringtag%) · [HTML deserialization](https://html.spec.whatwg.org/multipage/structured-data.html#structureddeserialize) · [Worker transfer semantics](https://nodejs.org/api/worker_threads.html#considerations-when-transferring-typedarrays-and-buffers) · [Node type checks](https://nodejs.org/api/util.html#utiltypesisuint8arrayvalue). For the exact npm behavior see vendor/lib/inflate.js and vendor/lib/utils/common.js. Go's syscall/js copy interface also permits clamped input. Our narrower contract deliberately excludes it.
