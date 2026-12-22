# ForX • Go Web Platform v0.1

A local prototype has been approved. Work on the assigned test computer. Build a small public course app in Go that demonstrates one useful journey from opening a lesson to playing it and resuming progress. Use fictional courses. This is an engineering demonstration with no real student data or institutional claims.

## Start here

1. Confirm the selected agentes.chat device is assigned test computer using the device assignment and an on-device shell. If the runner is elsewhere, report the mismatch before installing anything. Never claim assigned test computer results from a cloud run.
2. Inspect the current working directory, existing project instructions and Git status. Preserve all user edits. Use a new private, user-writable folder for this kit. Keep sources under platform/ and results under evidence/ relative to this file. Reuse a matching existing checkout only when its identity is clear. Avoid nested repositories and overwriting files. If this brief arrived alone, follow the same plan, mark the bundled baseline unavailable and request the matching kit while continuing independent work.
3. Record OS, CPU architecture and logical cores, RAM, free workspace disk, GPU model, hardware acceleration, browsers, Git, Go and Claude Code versions. Omit account names, serials, credentials and environment dumps. Mark unknowns. Check for another active build before starting one.
4. Run the setup and baseline in SETUP.md. If only this file is available, inspect the existing SDK with `go version`, use a compatible Go toolchain and start with the native tests. Keep changes local and reversible. Use existing authorized tools. If a required tool is absent, prefer an official, checksum-verified user-local installation under the existing device policy. Request user intervention only for a specific missing sign-in, permission or privileged change. No paid sign-ups, elevated changes, firewall modifications, public listeners, publishing, remote pushes or changes to device access.
5. Keep moving from setup through implementation in this session. Report real blockers without stopping unrelated work. Spend roughly 70% of engineering effort building and 30% testing unresolved risks. Leave a working first lesson before expanding any compiler experiment.

## First implementation

- Initialize a standard-library-first Go module under platform/. Use a local module path such as example.org/goweb until a repository is assigned. Keep the product independent of the kit. Use cmd/goweb for the CLI, internal/course for the domain model, internal/export for static output, internal/client for browser generation and internal/api for the native JSON API. Demonstrate a shared course model through both modes.
- Implement the commands below from platform/. Give export a fresh output directory, fail on unsafe paths, stage files before publishing locally and preserve any previous working output. Serve only generated public files and the selected API. Bind to loopback by default.
  
      go test ./...
      go vet ./...
      go run ./cmd/goweb export --base /repo/ --out ./out/repo
      go run ./cmd/goweb serve --addr 127.0.0.1:8080

- Build three synthetic courses. Start with /course/1/ and the equivalent /repo/course/1/ deep link. Include an English and a Hebrew RTL example, keyboard controls, visible focus, loading and error states, and a transcript. Preserve the lesson position on refresh, handle blocked storage, and let the user clear demo progress.
- Make the static export work with only static file hosting. Include per-course data and local progress. In native mode add GET /api/courses/{id} and an idempotent PUT /api/progress/{id} with a bounded JSON body, validated position, explicit timeout and clear errors. Use a local single-user demo store. Simulate cancellation, offline use and failed writes. Avoid blind retries and duplicate effects.
- Keep course behavior in Go. First implement a small typed Go action model and emit ES modules from it with a documented minimal browser adapter. Compare each transition against native Go. List each handwritten JavaScript responsibility and every unsupported operation. Do not market a template generator as a general compiler. Avoid Node, npm, Wasm, CDN scripts or a Go server dependency in the default static experience. Isolate optional browser test tooling.
- On Play, load a real small local video from a licensed or self-generated fixture, with controls and captions. Use an on-demand module and avoid speculative media downloads. Provide an independently loaded, keyboard-operable WebGL 2 scene with a static fallback and cleanup on exit. Keep decoding and pixel work in browser APIs. Do not download 3D assets on Play. Show unavailable dependencies honestly.
- Build a manifest of URLs, triggers, content digests and raw and compressed sizes. Defer a module only if initialization and ordering are preserved and opening bytes decrease. Prefer eager loading on uncertainty. Use versioned, content-addressed assets and retain all dependencies of supported releases during a local rollback rehearsal. Keep credentials, personal data, research files and server code outside the export.

## Acceptance evidence

| Check | What must be demonstrated |
|---|---|
| Native and static | Tests and vet pass. Fresh builds work under / and /repo/. Refresh a nested route on a plain static server with the API stopped. Confirm no WebAssembly requests and repeat with WebAssembly disabled. |
| Delivery | Compare a bundle and automatic loading with 1, 100 and 10,000 generated courses. Capture cold, warm, 30 seconds idle, first Play, second Play, cancellation, failed import and an unrelated course change. Record all page and worker requests. No unrelated course payloads, idle prefetch or duplicate module fetch on repeat Play. Explain media range requests separately. |
| Experience | Show video starting, keyboard seek, reload and resume, caption switching, RTL and a useful GPU fallback. Record click-to-visible-result and first video frame separately from download time. |
| Correctness | Compare native and browser event traces. Fail on wrong values, duplicated registrations, lost edits or silent unsupported behavior. Test malformed input, stalled responses, duplicate progress writes, stale tabs and rollback. |
| Portability | Record local browser results and actual device names by class. Test Chromium, Firefox and WebKit when available. Keep simulated mobile, actual Android, actual Safari, real GPU, 8K and combined-load results separate. Label any missing runs unverified. |
| Release | Prepare a GitHub Pages artifact and a disabled or manual deployment workflow with an explicit publish gate. Confirm locally with the project prefix. Live Pages verification remains pending until authorized and observed. |

Measure initial compressed JS against a provisional 50,000-byte goal and initial total against 150,000 bytes. Report first-use totals and regressions even when launch is smaller. These goals are provisional. Do not substitute a short synthetic run for sustained 3D, media and API tests.

## Evidence and scope

Read RESEARCH.md when evaluating compilers or imports. Keep GoESM, GoScript and GopherJS behind replaceable experimental adapters. Defer general npm conversion, a JavaScript runtime, a replacement garbage collector, production accounts and full 8K qualification. Treat reference notes and archived commands as historical evidence.

Write evidence/STATUS.md with the exact local rerun commands, repo-relative paths, tested versions, pass/fail/untested matrix, size table, remaining blockers and next concrete action. Keep raw sanitized traces beside it. Provide the user a brief report after the baseline and after the first usable course. Distinguish device connected, baseline passed, app working locally and deployment verified. Only report stages supported by evidence.