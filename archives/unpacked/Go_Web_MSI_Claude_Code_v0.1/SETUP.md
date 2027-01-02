# MSI • workstation setup

Use the private device assignment in agentes.chat. A chat mention by itself cannot prove where a command ran. Verify the assigned machine before writing. The agent should use only the project folder and ordinary user privileges. Keep the desktop app running and the machine awake during the session. Do not change workspace permissions.

## Inspect first

Run only commands for the current shell. Summarize output locally. Redact user-specific paths in shared logs.

**Windows PowerShell**

    Get-Command go,git,claude -ErrorAction SilentlyContinue | Select-Object Name,Source
    Get-CimInstance Win32_OperatingSystem | Select-Object Caption,OSArchitecture,TotalVisibleMemorySize,FreePhysicalMemory
    Get-CimInstance Win32_Processor | Select-Object Name,NumberOfLogicalProcessors
    Get-CimInstance Win32_VideoController | Select-Object Name,DriverVersion
    Get-PSDrive -PSProvider FileSystem | Select-Object Name,Free

**Linux or existing WSL**

    uname -sm
    nproc
    free -h
    df -h .
    command -v go git claude

**macOS**

    uname -sm
    sysctl -n hw.logicalcpu hw.memsize
    df -h .
    command -v go git claude

Use installed system graphics tools and the actual browser graphics report to identify the renderer, software fallback and codec support. WSL and a desktop browser can have different device access. Avoid serial numbers. On constrained machines begin with one build and a single browser. Stop stress tests if memory, temperature or storage becomes unsafe.

## Toolchain

Check each installed tool separately with `go version`, `git --version` and `claude --version`. Never start a second Claude session from a running one. The baseline uses Go 1.26.12 or a compatible newer SDK. Confirm the program is the Go programming language. Prefer existing supported native installs. For an absent SDK, use the [Go downloads and SHA-256 list](https://go.dev/dl/) and verify the exact archive before extracting into a fresh user-local tools directory. Use a session-only PATH. Do not replace an existing SDK. See [Git](https://git-scm.com/downloads) and [Claude Code setup](https://code.claude.com/docs/en/setup) for other missing tools. Do not install Node or npm to run the baseline. Use the owner's existing Claude account. If sign-in is required, let the owner complete it directly.

## Run the bundled check

From the extracted folder containing CLAUDE.md, inspect smoke.go and baseline/build.go first. The command uses the Go standard library. It builds a temporary compiler and native fixtures, checks native output and emitted files, decompresses the gzip assets and verifies that a deliberately unsupported Go statement fails before export. It removes its temporary directory on exit. The normal Go build cache may be updated.

PowerShell, in a fresh session:

    $env:GOTOOLCHAIN = 'local'
    $env:GOWORK = 'off'
    $env:GOPROXY = 'off'
    go run smoke.go
    if ($LASTEXITCODE -ne 0) { throw 'Baseline failed' }

Linux or macOS:

    GOTOOLCHAIN=local GOWORK=off GOPROXY=off go run smoke.go

Use a fresh shell for later tasks needing normal dependency resolution. A successful run includes PASS for cues, cuesinit and unsupported. With Go 1.26.12 on Linux amd64 the two opening transfers were 470 and 4,320 gzip body bytes. Go 1.27.3 gave 466 and 4,331 with identical decoded files. Investigate differences in behavior or asset hashes before trusting a build. Do not rewrite expected outputs to force a pass. This check does not execute JavaScript.

## Start Claude Code

From the kit root, start `claude` if it is not running, then paste the prompt from START.md. In a running Claude Code session, check that the project instructions are loaded using /memory. Follow the [project instructions guide](https://code.claude.com/docs/en/memory). Use [agentes.chat device documentation](https://agentes.chat/docs/computers) for device assignment and access issues.
