# Golang R&D — Master index

2026-12-22 | Initial archival pass; incomplete.

2026-12-25 | The [lab](../lab) goes on from here: the [open questions](../lab/QUESTIONS.md), the rules, and new experiments from EXP-050.

## Archived originals
- [Engineering lab v0.2](web-platform/Go_Web_Lab_v0.2.md)
- [Donor register v0.1](web-platform/Go_Web_Platform_Donor_Register_v0.1.md)

## Research lanes and recovery queue
| Lane | Historical status (not independently revalidated) | Next action |
|---|---|---|
| Go-first web platform | Experimental; no compiler or renderer qualified | Reproduce compiler and browser tests |
| Static hosting | Go-authored frontend emitting browser JS; GitHub Pages cannot run native Go servers | Qualify static export and routing |
| JS behavioral compatibility | Reported 633 comparisons, 43 discrepancies, 28 corrected, 15 remaining | Recover original fixtures and raw results |
| Division 13 on-demand delivery | Reported prototype 274 KB full versus 3.13 KB initial on-demand; measurement conditions need recovery | Recover lab archive and reproduce |
| npm-to-Go | Architecture research; native translation, generated helpers and JS bridge are distinct | Recover specifications and test corpus |
| Go pain points | 49 folders since 30 December 2026, 42 of them with checks that can be run again | Start with interactive web pages |
| GC and runtime stability | Early research; no replacement qualified | Compare latency, memory safety and throughput against Go and Rust baselines |
| Implementation handoff | Historical build authorization; execution not verified | Recover sanitized build package and test evidence |

## Evidence policy
Preserve original artifacts and revisions. Record source hashes, commands, environment, raw results, failures and decisions. Do not promote proposals or reported results to verified production capabilities. Keep credentials and private infrastructure out of this public repository. Preserve existing repository license; audit third-party code before adoption.

## Missing artifacts
Go_Pain_Points_Research.pdf; Go_JS_Compatibility_v0.1.zip; Division_13_Delivery_Lab_v0.1.zip; Go_Web_MSI_Claude_Code_v0.1.zip; latest live notebooks and implementation results. This list is not an exhaustive inventory.

## Archival update — 22 December 2026

- [Live notebook](web-platform/live-notebook-2026-12-21.txt)
- [December research log](web-platform/December-2026-research-log.txt)
- [Division 13 charter and experiments](division-13/charter-and-experiment-log.txt)
- [Pain points report, extracted text](pain-points/Go_Pain_Points_Research.extracted.txt)
- [Implementation status](implementation/build-status-2026-12-18.md): historical report, build not started as of 18 December.
- [Public-safe engineering assignment](implementation/CLAUDE-public.md)
- [Archive recovery manifest](ARCHIVE-RECOVERY.md): 27 recorded ZIP checksums; binaries missing.

All ten research files have been retrieved from GitHub. This verifies presence, not experiment correctness. Original PDF, ZIPs and standalone npm/runtime research remain outstanding. Earlier recovery queue above is historical.

## Kits published — 22 December 2026

[Recovered experiment kits](../archives/README.md): 65 of 66 recovered archives, with original and published checksums. This supersedes the "binaries missing" notes above for those archives.

## Pain points ranked — 23 December 2026

[Go's biggest pain points](pain-points/README.md): eight problems in order, with what exists and a first test for each, and the complaints that only the Go team can settle. The [checks](pain-points/checks/README.md) hold the test programs and raw results. The extracted report of 18 December is unchanged. Its [original PDF](pain-points/Go_Pain_Points_Research.pdf) was added on 25 December, which supersedes the notes above that it's missing.

## A folder for each pain point — 30 December 2026

[Go's biggest pain points](pain-points/README.md) now names 49, and each has a folder of its own: 23 that a project can solve, 19 that only the Go team can end, and 7 that the Go team is already working on. `fmt` and interfaces are among the first. This supersedes the list of eight above, whose numbers stay.

The checks moved into these folders, and [the old place](pain-points/checks/README.md) says where. [Popular code](pain-points/popular-code) counts how often each problem turns up in 50 popular projects. The folder about the [garbage collector](pain-points/garbage-collector) has the first measurements for the lane "GC and runtime stability".
