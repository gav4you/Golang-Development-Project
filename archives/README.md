# Recovered experiment kits

Published 22 December 2026 from originals recovered that day. All 66 kits are in [kits/](kits/).

- [unpacked/](unpacked/): the same kits as folders, one per ZIP, for browsing and search. A ZIP's single top folder is dropped. The ZIPs stay the reference copies. Three files whose names Windows can't store were renamed; see [RENAMED.csv](unpacked/RENAMED.csv).
- [MANIFEST.csv](MANIFEST.csv): original and published size and SHA-256 for all 66 recovered archives, with the reason for every change.
- [EDITS.csv](EDITS.csv): every edited file inside a kit, with before and after SHA-256.
- [baseline-run-2026-12-22.log](baseline-run-2026-12-22.log): native baseline run of the prototype kit.

## What was changed

- 103 private Google Drive and Docs links were removed.
- In the prototype kit (`Go_Web_MSI_Claude_Code_v0.1.zip`), `CLAUDE.md` is the [public assignment](../research/implementation/CLAUDE-public.md). Its notebook and log copies were already public in `research/`.
- `THIRD_PARTY_NOTICES.md` was added to 18 kits that contain compiler-generated JavaScript. The texts are the current upstream licences, not those of the exact pinned versions; detection was heuristic. Vendored packages keep their own licence files. Third-party code stays under its own licence.
- `SHA256SUMS` files made stale by the edits were regenerated in 35 kits. Each previous list is kept beside it as `SHA256SUMS.original`.

Original ZIPs are kept unchanged in private storage.

## Checks

- After the edits, every `SHA256SUMS` / `*.sha256` list in the published kits was checked on a fresh extraction: no mismatches. 12 listed files are absent from their kit, the same 12 as in the untouched originals.
- A pattern scan found no keys, tokens or passwords. Such a scan can miss things. Not every media clip was viewed or played.
- The full experiment replays were **not** rerun. They need Linux x86-64 and pinned Go, Node and Python versions.
- Added 25 December 2026: the lab has now repeated all 66 kits with one command, see [EXP-050](../lab/experiments/EXP-050-repeat-the-archive). Taking out the private links stopped five of them, and the experiment repairs that in its own copies.

## Early experiments (EXP-001 to EXP-006)

No separate kits were found. `Go_Web_Lab_Kit_v0.2.zip` holds the lab notes and the files for this stage (compiler fixtures, API test and results, the synthetic 8K clip with frame hashes, the mesh generator). Its notes record EXP-001 as blocked and EXP-006 as the next run.

## Not here yet

The original pain-points PDF. It was not found on Drive; [its extracted text](../research/pain-points/Go_Pain_Points_Research.extracted.txt) is in `research/`.
