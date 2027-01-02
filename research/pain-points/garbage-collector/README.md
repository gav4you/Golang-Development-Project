# Garbage collector: the pauses are short, and requests still wait

Go looks for memory that nobody needs any more while the program runs. The program stands still only for about a tenth of a millisecond. But the work behind it isn't free: with many small things in memory, it took a third of the processor in our test, and one request in 1,000 took at least 155 times as long as usual.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team for the collector, a project for its settings | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

Programs that keep a lot in memory, such as caches, databases and chats. 6% of Go developers name long answer times [among their three largest frustrations](https://go.dev/blog/survey2025), and 14% the use of memory and processors.

- **Discord** moved a service [from Go to Rust](https://discord.com/blog/why-discord-is-switching-from-go-to-rust) in 2020. Go was slow "roughly every 2 minutes", while it went through "tens of millions" of entries. That was Go 1.9.2, and the collector is better since.
- **Uber** says that a better setting [saved around 70,000 processor cores](https://www.uber.com/blog/how-we-saved-70k-cores-across-30-mission-critical-services/) in 30 services. That was in 2021.

[Our check](checks/collector_test.go) answers small requests for a second, on three processors and without a break:

| In memory | The collector's share of the work | The program stands still, usually and at most | A usual request | The slowest of 1,000 | Memory that the program takes |
|---|---|---|---|---|---|
| 5 million things that point to each other, 287 MB | 32 to 34% | 0.1 ms, 0.3 ms | 0.04 ms | 6.2 to 6.4 ms | 780 MB |
| The same data without pointers, 241 MB | 0 to 1% | 0.1 ms, 1.6 ms | 0.03 ms | 0.3 to 0.4 ms | 516 MB |
| Nothing | 13 to 15% | 0.1 ms, 12.6 ms | 0.03 to 0.04 ms | 1.5 to 2.2 ms | 16 MB |

**Pointers cost.** The collector has to follow each of them, again and again. Without them, it looks at one large piece and is done.

**It isn't the pauses.** Go's guide [names other reasons](https://go.dev/doc/gc-guide): the collector takes a quarter of the processors while it looks, and requests that make new things have to help. We haven't measured which of them it was here.

**With time to spare, it's harmless.** With a break of 0.1 ms after each request, the slowest of 1,000 took 0.9 to 1.4 ms with pointers and 0.5 to 2.3 ms without. We see no difference there.

## 2. What do they use today, and how good is that?

- **Two settings.** `GOGC` says how much garbage may pile up. With 400 in place of 100, the collector took [15 to 17% of the work](checks/results-2026-12-29-gogc-400.txt), the slowest of 1,000 requests 0.6 to 2.3 ms, and the program up to 2 GB. `GOMEMLIMIT` keeps that within a limit. 11 of the [50 popular projects](../popular-code) set one of the two in their program.
- **Starting it by hand.** 20 of the 50 do that somewhere.
- **Fewer pointers.** Caches such as [bigcache](https://github.com/allegro/bigcache) keep their entries in a few large pieces, so that the collector passes them by.
- **A faster collector.** The Go team rewrote it for Go 1.26 and expects [10 to 40% less work](https://go.dev/doc/go1.26) in programs that need it a lot. Our numbers are with the new one.

## 3. What is the smallest thing that would already help?

One line in a program's log that says what the collector costs now, and what another setting would cost: "The collector took 33% of the last minute. With GOGC=400 it'd be about 15%, for 1.2 GB more." Go [has all the numbers](https://pkg.go.dev/runtime/metrics) for that, and hardly anybody reads them.

**First test.** Is the forecast right? By the rule in Go's guide, our 33% should have become 11%, and it was 15 to 17%.

## 4. Which result would make us stop?

- In three different programs, the forecast is off by more than a fifth. Then it's better to try a setting than to forecast it.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| The longest time in which the whole program stands still | Under 1 ms | 0.3 ms with the 5 million things, and 12.6 ms with nothing in memory |
| Share of the work that the collector takes, with 5 million small things in memory | 25% | 32 to 34% |
| The same data in one piece, without pointers | 3% | 0 to 1% |
| The slowest of 1,000 requests against the middle one, with the 5 million | 10 times as long | 155 to 170 times |
| Memory that the program takes against what it needs | 2 times | 2.6 to 2.7 times |
| Projects of 50 that set the collector by hand | 15 | 11 |
| Projects of 50 that start it by hand | 20 | 20 |

## How sure this is

- [The checks](checks) ran on one Linux computer with four processors and Go 1.27.5, one second for each number and five times: [their output](checks/results-2026-12-29.txt).
- The longest pause of all came when there was nothing to collect. A pause also gets longer when the computer gives the processor to another program, and we can't tell the two apart.
- The requests are made up. Each makes about 45 KB of garbage and does nothing else, so that a real program will spend a smaller share.
- Discord's and Uber's numbers are their own, and older than the new collector.
