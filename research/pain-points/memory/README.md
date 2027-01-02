# Memory: Go decides, and you find out later

Go frees memory by itself. What it keeps, and for how long, is easy to get wrong without noticing: one byte can hold a megabyte, and a map that was large once stays large. Go doesn't know either how much memory its container allows.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team for the runtime, a project for the rest | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

14% name the use of resources among their top three frustrations in the [Go team's survey](https://go.dev/blog/survey2025), and 8% their use at a large scale.

| What we did | Memory |
|---|---|
| A map with a million entries | 101 MB |
| The same map, all entries deleted | 101 MB |
| The same after `clear` | 101 MB |
| A new map | 0 MB |
| One byte of each of 100 files | 101 MB |
| A copy of each of these bytes | 0 MB |
| Three fields in one order | 24 bytes |
| The same fields in another order | 16 bytes |

**In a container,** Go's own limit is 9,223,372,036,854,775,807 bytes unless somebody sets `GOMEMLIMIT`. If the container allows less than the program takes, the system ends it without a word from Go. Go has read the container's limit for processors [since version 1.25](https://go.dev/doc/go1.25), and not the one for memory. [That request](https://github.com/golang/go/issues/75164) is open, with 38 votes.

## 2. What do they use today, and how good is that?

- **[automemlimit](https://github.com/KimMachineGun/automemlimit)** reads the container's limit. 4 of the [50 popular projects](../popular-code) use it.
- **Profiles.** `pprof` shows who made what is in memory. Half of the 50 projects have it built in. Go 1.28 adds a [profile of the whole process](https://tip.golang.org/doc/go1.28).
- **Pools.** `sync.Pool` uses memory again. There are 218 of them in 29 projects.
- **Freeing by hand.** An experiment with [arenas](https://github.com/golang/go/issues/51317) (396 votes) is "on hold indefinitely due to serious API concerns".
- **Maps that shrink** have [86 votes](https://github.com/golang/go/issues/20135), and a change for them is being reviewed.

## 3. What is the smallest thing that would already help?

A package, or one line in the program's start, that sets the limit from the container and warns when a program comes near it. automemlimit does the first half.

**First test.** A program that needs 400 MB for a moment, in a container with 512 MB: how often is it ended, with and without the limit?

## 4. Which result would make us stop?

- With automemlimit it's never ended. Then a page that says so is enough.

## What we expected

Written down before the first run: the map keeps more than 90%, one byte keeps its megabyte, and Go sets no limit. All of that is how it was.

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- We haven't tested automemlimit, and no container was ended for this page.
