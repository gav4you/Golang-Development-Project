# Wordiness: Go has the long form only

Go has one way to write most things, and it's the long one. That's meant to keep code easy to read, and many people like Go for it. It also means that a function of three letters needs its types spelled out, and that "one of two values" takes four lines.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

The [Go team's survey](https://go.dev/blog/survey2025) lists "general expressivity / verbosity" among the things that people miss from other languages. A [short form for functions](https://github.com/golang/go/issues/21498) has 674 votes.

[Our check](checks/wordiness_test.go) gives the compiler five things in the short form that JavaScript, C#, Kotlin or Swift have. It refuses all five:

| | Go | The short form |
|---|---|---|
| A function for one line | `func(a, b int) int { return b - a }` | `(a, b) => b - a` |
| The same without its types | | `func(a, b) { return b - a }` |
| One of two values | `s := "many"; if n == 1 { s = "one" }` | `if n == 1 { "one" } else { "many" }` |
| A value for whoever gives none | Every caller writes it, or there are two functions | `tries int = 3` |
| An error handed on | `if err != nil { return err }` | `?` |

In [50 popular projects](../popular-code), 23 of 100 function literals do nothing but return something: 18,916 places for the first form. The last one would touch 98,981 places. Their cost is in [error handling](../error-handling).

**Tests** have no short form for "this has to be that" either, and Go's list of questions [says why](https://go.dev/doc/faq#testing_framework). 39 of the 50 projects use a package for it, most of them testify.

## 2. What do they use today, and how good is that?

- **The standard library.** `slices`, `maps`, `cmp.Or`, `min` and `max` replace many loops and conditions. `go fix` rewrites old code to use them.
- **Go 1.28** lets people [leave out types in lists and structs](https://tip.golang.org/doc/go1.28) when they are clear.
- **Editors and AI assistants** write the long form for you. You still have to read it.

Short functions are open, but the Go team wrote: "We don't have the bandwidth to actively pursue this at the moment."

## 3. What is the smallest thing that would already help?

Nothing that a separate project makes can shorten Go itself. A tool that turns a shorter language into Go would be a new language. An editor that only shows the short form changes nobody's files.

**First test.** Ten people read the same code in both forms and answer questions about it. Are they faster, and as often right?

## 4. Which result would make us stop?

- They are no faster, or make more mistakes.

## What we expected

Written down before the first run: all five short forms are refused. That's how it was.

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- Whether shorter code is easier to read is an opinion until somebody tests it.
