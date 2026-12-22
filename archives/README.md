# Recovered experiment kits

Published 22 December 2026 from originals recovered that day. 63 kits are in [kits/](kits/); one original is not published.

- [MANIFEST.csv](MANIFEST.csv): original and published size and SHA-256 for all 64 recovered archives, with the reason for every change.
- [EDITS.csv](EDITS.csv): every edited file inside a kit, with before and after SHA-256.
- [baseline-run-2026-12-22.log](baseline-run-2026-12-22.log): native baseline run of the prototype kit (that kit itself is not published).

## What was changed

- 91 private Google Drive and Docs links were removed.
- `THIRD_PARTY_NOTICES.md` was added to 18 kits that contain compiler-generated JavaScript. The texts are the current upstream licences, not those of the exact pinned versions; detection was heuristic. Vendored packages keep their own licence files. Third-party code stays under its own licence.
- `SHA256SUMS` files made stale by the edits were regenerated in 33 kits. Each previous list is kept beside it as `SHA256SUMS.original`.

Original ZIPs are kept unchanged in private storage.

## Checks

- After the edits, every `SHA256SUMS` / `*.sha256` list in the published kits was checked on a fresh extraction: no mismatches. 12 listed files are absent from their kit, the same 12 as in the untouched originals.
- A pattern scan found no keys, tokens or passwords. Such a scan can miss things. Not every media clip was viewed or played.
- The full experiment replays were **not** rerun. They need Linux x86-64 and pinned Go, Node and Python versions.

## Not here yet

`Go_JS_Compatibility_v0.1.zip`, `Go_Web_Lab_Kit_v0.2.zip`, the original pain-points PDF, and separate kits for EXP-001 to EXP-006 (none found so far).
