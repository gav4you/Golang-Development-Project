# Recovery and baseline — 22 December 2026

Evidence status: agent-reported, not independently rerun by the repository archivist.

- 64 original ZIPs recovered; all reportedly passed ZIP integrity checks. All 27 previously indexed hashes matched. Prototype kit hash also matched.
- 27 unchanged, 36 modified for staging, one withheld for private notes. No archives published yet.
- 91 private links removed; missing notices added to 18 kits. Pattern-based secret scan found none; this is not a guarantee.
- 59 internal checksum entries across 33 archives invalidated by edits. Regenerate staged checksums while retaining original provenance and rerun affected tests before publication.
- Native baseline on Go 1.27.4 offline: two native checks passed; unsupported case rejected; opening sizes 466 and 4331 bytes matched reference. No browser, video or prototype app validation.
- JS compatibility kit located but not recovered. EXP-001–006 not separately located. Larger lab kit not downloaded due to connector size limit.
- GitHub read access reported; write access not established on test machine. Existing MPL-2.0 repository license does not establish rights to all third-party content.
