# Documentation: it's there, and hard to find your way in

Every Go package gets a page of documentation from its comments, for free. What's missing is the way into it. More than a third of these comments in popular code were never written, and people get lost in the help of the `go` command.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team for its own pages, a project for the rest | Read and counted, not tested | None yet |

## 1. Who has this problem, and what does it cost them?

15% name documentation among their top three frustrations in the [Go team's survey](https://go.dev/blog/survey2025).

- **The `go` command.** 15 to 25% often have to look up commands as common as `go build` and `go run`. One answer: "Accessing the help is painful." `go test --help` sends you to `go help test`, and that one to `go help testflag`.
- **Missing comments.** In [50 popular projects](../popular-code), 37% of the functions and types that others can use have no comment: 43,378 of 116,459.
- **Private code.** The website for packages, pkg.go.dev, shows public ones only. Pages that a team can put on a server of its own have [152 votes](https://github.com/golang/go/issues/2381).

## 2. What do they use today, and how good is that?

- **`go doc`** shows the comments of a package in the terminal, and with `-http` in the browser.
- **AI assistants** answer many of these questions. In the same survey, 53% of those who use them say that code which doesn't work is the main problem.
- **Go by Example** and **A Tour of Go** show the first steps.

## 3. What is the smallest thing that would already help?

One page for each `go` command that starts with the five things people do with it, and has all its options in one place, also those of `testflag`.

**First test.** Ten people solve ten tasks with `go help`, and ten others with the new page. Who is faster?

## 4. Which result would make us stop?

- The new page saves less than a third of the time.
- The Go team rebuilds the help. Since the survey, it knows that it should.

## How sure this is

- 37% is an average. In the middle project it's 31%, and 10 of the 50 have a comment everywhere or export nothing.
- We didn't judge whether the comments that are there are any good.
