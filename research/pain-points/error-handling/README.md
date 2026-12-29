# Error handling: every tenth line, and a forgotten one is silent

Go hands errors back as ordinary values, and the program checks each one itself. That makes errors easy to see, and it fills the code: in 50 popular projects, 1 line in 10 checks an error. A check that is missing or wrong still compiles. Of the 8 mistakes that we tried, `go vet` finds 2.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team for the language, a project for tools | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

"A feature I value from another language isn't part of Go" is the second most common frustration in the [Go team's survey](https://go.dev/blog/survey2025) (28%), and error handling comes first among the features that people name there.

| In [50 popular projects](../popular-code) | |
|---|---|
| Lines that check an error | 787,499 of 7.9 million, or 9.9% |
| Checks that hand the error on without a word added | 45% |
| Functions that can return an error | 30% |
| Errors that nobody looks at | 45,630, or 6 in 1,000 lines. Two thirds don't matter much: printing, or writing to memory, which never fails |
| The rest of them, without `Close` | 9,590, in 49 projects |

What goes wrong without a message: an error that nobody looks at, one that the next error overwrites, one that disappears because an inner block has its own `err`, `==` where `!=` was meant, a program that reports the error and goes on, and an error made from none. `go vet` finds an error that is made and dropped, and a wrong target for `errors.As`.

**An error doesn't say where it comes from.** `open missing: no such file or directory` can be from any line. A request to give errors a trace has [53 votes](https://github.com/golang/go/issues/63358).

## 2. What do they use today, and how good is that?

- **The language stays as it is.** After several designs, the Go team ["will stop pursuing"](https://go.dev/blog/error-syntax) new syntax for errors for the foreseeable future.
- **Results that must be used.** The compiler could refuse a dropped error. That request has [126 votes](https://github.com/golang/go/issues/20803), and the answer is that it "would invalidate too much existing, working, Go code".
- **Linters.** [golangci-lint](https://golangci-lint.run/docs/linters/) brings `errcheck` for errors that nobody looks at, and `nilerr`, `errorlint` and `wrapcheck` for other mistakes. 29 of the 50 projects have set up a linter. We haven't tested them.
- **Packages that add a trace.** 10 of the 50 projects use [pkg/errors](https://github.com/pkg/errors), which is in maintenance mode. [cockroachdb/errors](https://github.com/cockroachdb/errors) takes its place.

## 3. What is the smallest thing that would already help?

Errors that know their line, without a change to the code. Go's `-overlay` option lets a tool hand the compiler changed copies of the files. In those copies, every `return err` can note its line. That's for development and for a program that's being watched.

**First test.** One popular project, built that way: all of its own tests still pass, and every error in its log names its line.

## 4. Which result would make us stop?

- Tests fail because errors aren't the same values any more.
- The program gets more than 5% slower.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| Lines that check an error | 12 of 100 | 10 |
| Checks that hand it on as it is | Half | 45% |
| Errors dropped without a word | 4 in 1,000 lines | 6 |
| Mistakes that `go vet` finds | 2 | 2 of 8 |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- The count can't see the errors of other modules, so it's a lower limit. Whether a dropped error matters, it can't know.
