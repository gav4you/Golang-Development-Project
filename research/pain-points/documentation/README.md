# Documentation: comments that sit above the wrong function

Every Go package gets a page of documentation from the comments in its code, for free. Nobody checks whether a comment is there, or whether it still fits. In 50 popular projects, more than a third of the names have none, and by our estimate about 290 comments describe the function next door.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project, the Go team for its own pages | [Level 2](../../../lab/README.md#3-testing): we counted it | None yet |

## 1. Who has this problem, and what does it cost them?

15% of Go developers name writing documentation and keeping it up to date [among their three largest frustrations](https://go.dev/blog/survey2025).

- **Missing.** In [50 popular projects](../popular-code), 37% of the functions and types that others can use have no comment: 43,378 of 116,459.
- **In the wrong place.** 359 comments, in 29 projects, begin with the name of another function in the same package. We read 30 of them, chosen at random, and 24 were mistakes. Mostly, somebody had put a new function between a comment and its own one. Then the new one shows the old one's text, and the old one has none:

```go
// PrintServiceSummary prints a summary of the relevant services in the config dump
func (c *ConfigWriter) PrintPolicySummary(filter PolicyFilter) error {
```

- **Private code.** The website for packages, pkg.go.dev, shows public ones only. Pages that a team can put on a server of its own have [152 votes](https://github.com/golang/go/issues/2381).

The help of the `go` command is [a pain point of its own](../go-command).

## 2. What do they use today, and how good is that?

- **`go doc`** shows the comments of a package in the terminal, and with `-http` in the browser.
- **`go vet`** says nothing about comments. [staticcheck](https://staticcheck.dev/docs/checks/) has a rule that a comment begins with the name of its function, for names that others can use. It's off unless somebody asks for it.
- **AI assistants** write comments. Whether these fit isn't known.

## 3. What is the smallest thing that would already help?

A checker for one thing: a comment that begins with the name of another function. It's a few lines of code, and the count has them already.

**First test.** 50 other projects. Are 8 of 10 finds mistakes there, too?

## 4. Which result would make us stop?

- Fewer than half of the finds are mistakes there.
- `go vet` gets such a rule.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| Names without a comment | 35 of 100 | 37 |
| Comments that begin with another name | 300 in 35 projects | 359 in 29 |
| Mistakes among 30 that we read | 25 | 24 |

## How sure this is

- [The program that counts](../popular-code) lists all 359 places with `-show`. After reading 30 of them, between 61 and 92 of 100 are mistakes (95% confidence).
- 37% is an average. In the middle project it's 31%, and 10 of the 50 have a comment everywhere or nothing that others can use.
- We didn't judge whether the comments that are there are any good.
