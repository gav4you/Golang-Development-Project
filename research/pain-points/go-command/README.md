# The go command: 65 flags on three pages

`go build`, `go test` and `go mod` do a lot with few words, and there's much to remember. `go test` has 65 flags. `go test -help` shows none of them and names two of the three pages where they are.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team, and it has begun | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

15 to 25% of Go developers told [the Go team's survey](https://go.dev/blog/survey2025) that they often have to look up how a command such as `build` or `run` works. One of them:

> I just lack time to dig into this rabbit hole.

[We counted](checks/help_test.go) what there is to read in Go 1.27:

| | |
|---|---|
| Pages of help | 52 |
| Words on them | 22,680 |
| Flags of `go test` | 65: 5 in `go help test`, 33 in `go help testflag`, 27 in `go help build` |

**Every project needs more than the go command.** It builds and tests, and leaves the rest to others: styles, pictures, several systems, a release. 35 of the [50 popular projects](../popular-code) have a tool for that, and 29 have set up a linter.

## 2. What do they use today, and how good is that?

- **`make`**, in 34 of the 50. Windows doesn't bring it along. [Task](https://taskfile.dev), [Mage](https://magefile.org) and [just](https://just.systems) work on every system. One of the 50 uses Task, one just, and none Mage.
- **`go tool`** runs tools that `go.mod` names, in the same version for everybody, since Go 1.24.
- **The Go team.** From [Go 1.28](https://tip.golang.org/doc/go1.28) on, `-help` prints the flags of a command and what they do.

## 3. What is the smallest thing that would already help?

The first half comes with Go 1.28. For the second half, one page that says what a project needs and which tool does it: tests, linter, pictures, release.

**First test.** Three people who don't know the answer look up how to run one test 100 times without the cache, in Go 1.27 and in 1.28.

## 4. Which result would make us stop?

- With Go 1.28, all three find it in a minute.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| Pages of help | 45 | 52 |
| Words on them | 30,000 | 22,680 |
| Flags of `go test` | 80 | 65 |
| Pages for all of these flags | 3 | 3 |
| `go test -help` shows them, in Go 1.27 | No | No |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- The number of words says how much there is, and not how hard it is to find something.
