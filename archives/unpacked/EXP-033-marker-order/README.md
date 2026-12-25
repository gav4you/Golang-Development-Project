# EXP-033 | Synchronized tracks can replay the wrong second
ForX Go Web Platform · V1 and T1 · 18 December 2026, 20:18 Israel

## Decision
Use two independent checks for calibration clips. Compare the decoded markers in each track with an expected event sequence supplied separately from the media. Only then interpret audio minus video onset offsets. A matching pair identifies relative timing. It cannot establish that playback reached the intended event. Keep the original timing detector for that narrower purpose.

## Replay
Use Linux x86_64, FFmpeg and FFprobe 7.1.6-0+deb13u1, Python 3.12.16. Keep audio muted. Run sh replay.sh here to check all hashes, decode the supplied clips again in a temporary directory and compare the raw reports. No network, Node, npm, Wasm or device required. The test uses software decoding. See versions.txt for the exact build. To regenerate in a separate scratch copy, run python3 -B build.py, python3 -B measure.py, python3 -B splice.py and python3 -B verify.py in order. Those commands overwrite fixtures and reports. Encoded hashes may vary with the codec build. The preserved failed first-control.mp4 is required by verify.py.

The original v0.2 kit established silent 8K decoding. EXP-012 added a synchronized source and three timing probes. baseline.py is the unchanged EXP-012 measure.py from archive SHA-256 f21637973102fbec6ff57c34a4eb7e3a30d735f657a262529cb401fdb0b94963. This test generates new synthetic clips and does not claim behavior on the original silent video. EXP-024 covers caption carryover separately.

## Design
Each file is three seconds of 7680 × 4320 H.264 Constrained Baseline level 6.0 at 30 fps and AAC mono 48 kHz. At 0.5, 1.5 and 2.5 seconds a common patch flashes for two frames. A second spatial code lights one of three cells, each 64 × 64. Corresponding 30 ms tones use 600, 1000 or 1400 Hz. The old detector reads frame PTS and 1 ms audio RMS windows. It preserves the existing 48–52 ms guard band around the project's 50 ms budget.

The additional decoder measures luma in all three cells on each frame and estimates the fraction of energy at each frequency in the central 20 ms of a detected tone. See protocol.md for thresholds. It rejects ambiguous IDs. measured.json and spliced.json retain times, luma, energy ratios and verdicts. Injection labels are used only for scoring. The detector knows the reference sequence 1,2,3 and fixed region, frequency and timing format. The video cell scan is reused for identical elementary stream hashes in the first batch.

## Results
Fourteen synthetic encodes include eight cases with incorrect or ambiguous identification. All eight had zero measured onset offsets. The timing test accepted eight, checking only that both sets of IDs agreed accepted two, and comparing both with the expected order accepted zero. The two agreement failures were a repeat (1,1,3) and a reversal (3,2,1). The other six were a swapped tone sequence, a single tone replacement, a single visual replacement, a blank ID cell, an unknown tone and a two-tone mixture.

Clean and +40 ms were inside, ±80 ms outside and +50 ms inconclusive. Maximum onset difference from injected times was zero at 1 ms resolution. A quieter replacement with the correct tone ID and timing also passed. This is a limit of the test. It does not authenticate content or measure amplitude fidelity.

Holdout: splice.py reads the already encoded clean control three times, trims each selected second to 30 frames and 48,000 samples, resets timestamps, concatenates and encodes again at CRF 25 and 64 kb/s AAC. It creates no fresh markers. The correct order passed. Repeating the first second in place of the second and reversing the seconds both preserved zero measured A/V offset and agreement between the tracks. Only the expected-order check rejected both. The first attempt omitted output rate control. FFprobe reported 90 frames over 2.966667 seconds, with average rate 30000000/988889. The original format check rejected it. See first-probe.json and first-control.mp4. The rerun explicitly sets 30 fps CFR. The rejected attempt is excluded from the 17 scored files.

## Limits and next gate
The eight and two counts describe deliberately constructed, correlated controls. These clips do not stress 8K bandwidth or establish real-time decoding, concurrent 3D performance, actual screen or speaker timing. Identical-ID substitution, edits between probes, and repeating a full ID cycle can evade this approach. A production test needs a longer nonrepeating sequence, a trusted expected timeline for each seek and independent physical capture. Do not compare a deliberate seek with the old uninterrupted sequence. Next repeat under adaptive delivery, frame loss and seeks with an independent capture clock. Reject any accepted wrong event, claimed pass on an ambiguous ID, control misclassification or source onset error exceeding 2 ms. Measure capture uncertainty separately.

## Prior art checked 18 December 2026
* https://github.com/chemag/metiq/blob/master/README.md — Metiq relates audio marks to numbered video frames and detects repeats or skips. This experiment adapts established identification methods. No novelty claim.
* https://github.com/cta-wave/device-observation-framework/blob/main/README.md — CTA WAVE's recording and QR observations inform the physical follow-up. Neither framework ran here.
* https://ffmpeg.org/ffmpeg-filters.html#concat — FFmpeg's concat input timestamp requirement informed the holdout.
