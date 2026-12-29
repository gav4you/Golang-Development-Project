# C libraries: one of them, and everything gets harder

A Go program is easy to build for every system, until it calls a C library. Then it needs a C compiler on every computer that builds it, one for each system, and it no longer builds for Windows from Linux.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team, and it's working on it | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

Programs with pictures, video, databases or machine learning. 12 of the [50 popular projects](../popular-code) have C in them. 37 of 50 switch C off when they build. For SQLite, 10 use a version that was translated from C to Go, and 6 the one in C.

| [Our program](checks) calls one function of a C library | |
|---|---|
| With a C compiler | It works |
| Without one | `C compiler not found` |
| For Windows, from Linux | `build constraints exclude all Go files`, and not a word about C |
| For a small container, with C switched off | The same |
| A pointer that C mustn't have | The program stops while it runs. `go vet` is silent |
| One call | 31 ns, against 2 ns in Go |

A build [without a C compiler](https://github.com/golang/go/issues/81450) has 116 votes.

## 2. What do they use today, and how good is that?

- **Go 1.28** has [an experiment](https://tip.golang.org/doc/go1.28) that calls C libraries which are built already, without a C compiler.
- **[purego](https://github.com/ebitengine/purego)** does that today, and calls itself beta. 2 of the 50 projects use it.
- **C turned into Go or WebAssembly**, such as `modernc.org/sqlite`. It builds everywhere, and is slower.
- **Faster calls.** They got about [30% faster](https://go.dev/doc/go1.26) in Go 1.26.

## 3. What is the smallest thing that would already help?

A clear message. "This package needs C, and C is switched off because you're building for Windows" would save hours. A tool that reads a project can say which of its packages need C, and through whom.

**First test.** That tool on the 50 projects: is its list the same as what really fails to build?

## 4. Which result would make us stop?

- Go 1.28's experiment builds all 12 projects with C in them.

## What we expected

Written down before the first run: a call takes about 30 ns, and nothing builds without a compiler. That's how it was.

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- We haven't tried the experiment of Go 1.28 or purego.
