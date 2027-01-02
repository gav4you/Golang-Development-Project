# Diagnosing programs: the usual tool doesn't see waiting

Go brings many tools for looking into a running program. The best known one can mislead: the CPU profile shows what a program calculates. A slow server often waits, and that isn't in there.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

[Among the three largest frustrations](https://go.dev/blog/survey2025) of Go developers are finding problems (11%), watching services (10%) and long answer times (6%).

In [our test](checks/waiting_test.go), a request takes 100 ms. 95 of them it waits for a lock, and 5 it calculates.

| Tool | Names what waits | Needs |
|---|---|---|
| CPU profile | No, only what calculates | Nothing |
| The profiles for waiting and for locks | Nothing at all, both are empty | |
| The profile for waiting, switched on | Yes | A line in the program, before the problem happens |
| The flight recorder, in Go [since 1.25](https://go.dev/blog/flight-recorder) | Yes | A few lines in the program |

**Errors don't say where they come from.** 45 of 100 errors are [handed on without a note](../error-handling), and Go adds no place. A request for [errors with a trace](https://github.com/golang/go/issues/63358) has 53 votes.

## 2. What do they use today, and how good is that?

- **`net/http/pprof`** opens these profiles to a browser. 25 of the [50 popular projects](../popular-code) have it.
- **Numbers and traces for a separate system.** 23 of the 50 use Prometheus or OpenTelemetry. Each place in the code needs lines of its own.
- **[OpenTelemetry's build tool](https://opentelemetry.io/blog/2026/go-compile-time-instrumentation-v1/)** adds these lines during the build. Version 1 is from July 2026. Go itself has [no such door](https://github.com/golang/go/issues/69887) for tools yet.

- **A debugger.** Go's own pages recommend [Delve](https://go.dev/doc/gdb), which isn't from the Go team. They also say to build the program [without the compiler's optimizations](https://go.dev/doc/diagnostics) for it. In a [survey of 2020](https://go.dev/blog/survey2020-results), a quarter of the developers had never tried a debugger for Go. We found no newer number.

We haven't tested the last two.

## 3. What is the smallest thing that would already help?

One package and one line. It keeps the flight recorder running, and when a request takes too long, it writes one page in plain words: how long it waited, for what, and in which line.

**First test.** Ten slow programs with a known cause: a lock, a full channel, a slow database, a slow server, too much garbage and so on. How often does the page name the right line?

## 4. Which result would make us stop?

- It names fewer than 8 of the 10 causes.
- It makes a server more than 3% slower.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| The CPU profile names what waits | No | No |
| The profiles for waiting without a setting | Empty | Empty |
| With the setting | It's there | It's there |
| The flight recorder | Only for those who open it in a browser | `go tool trace -pprof=sync` shows it without one |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- One lock is an easy case. The ten causes of the first test are harder.
