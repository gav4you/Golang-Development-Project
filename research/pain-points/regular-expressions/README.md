# Regular expressions: safe, slow, and with less in them

Go's `regexp` promises that no pattern can take for ever. That's a real advantage. The price is that it's slow with ordinary patterns, and that it refuses some that work in other languages.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project, and the Go team for a part | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

47 of the [50 popular projects](../popular-code) use patterns, 2,949 in all. Requests to make them faster have [91](https://github.com/golang/go/issues/26623) and [40 votes](https://github.com/golang/go/issues/11646).

**Speed.** Everything that matches in 2 MB of text, with the same number of matches in both:

| Pattern | Go | Node | |
|---|---|---|---|
| A fixed word | 2.1 ms | 0.3 ms | 6 times as long |
| An e-mail address | 73 ms | 13 ms | 6 times |
| Words that end in "ing" | 80 ms | 6.8 ms | 12 times |
| A date | 45 ms | 1.2 ms | 37 times |
| One of five words | 140 ms | 1.5 ms | 94 times |

**What it refuses.** Looking ahead (`(?=…)`), looking behind (`(?<=…)`), "not followed by" (`(?!…)`) and the same text again (`\1`). Rules that a web page and its server share often have them.

**Mistakes** are found when the program starts, and stop it. `go vet` is silent about a missing bracket.

**What Go is good at.** The pattern `(a+)+` with 24 letters takes 29 µs in Go and 588 ms in Node, and twice as long there for every letter more. With Node, a visitor can stop a server that way.

## 2. What do they use today, and how good is that?

- **[regexp2](https://github.com/dlclark/regexp2)** knows all of these patterns and gives up the promise. 4 of the 50 projects use it.
- **[go-re2](https://github.com/wasilibs/go-re2)** brings Google's library in C++ as WebAssembly. Its own numbers say that it's slower than Go with short texts and faster with long ones.
- **[coregex](https://github.com/coregx/coregex)** is new, in plain Go, and says it's much faster. Those numbers are its own.
- **In Go itself**, a change that would make many patterns faster was [sent in](https://github.com/golang/go/issues/11646) on 13 October 2026.

We haven't tested any of them.

## 3. What is the smallest thing that would already help?

In the 50 projects, 89 of 100 patterns stand in the code as they are. A program can turn those into Go code before the build, and that code does just this one search. C# has had this since .NET 7.

**First test.** The five patterns above, as code that such a program writes: the same matches in 1 GB of random text, and how much faster?

## 4. Which result would make us stop?

- Go's own change makes four of the five patterns at most twice as slow as Node.
- One wrong match.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| Go against Node, for ordinary patterns | 3 to 10 times as long | 6 to 94 times |
| A pattern made to take long | Over a second in Node, under 1 ms in Go | The same |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5 and Node 22: [their output](checks/results-2026-12-29.txt). The text was a short page, repeated 7,000 times, which may help one side.
