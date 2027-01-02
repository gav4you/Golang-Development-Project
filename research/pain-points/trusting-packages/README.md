# Trusting packages: nobody says that the owner has left

For most tasks there are many Go packages, and Go's own site doesn't say which of them somebody still looks after. The first result for YAML was given up by its author in April 2025. 44,731 packages use it, and its page doesn't mention that. 36 of 50 popular projects build on a package whose owner has closed it.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project | [Level 2](../../../lab/README.md#3-testing): we asked Go's site and deps.dev | None yet |

## 1. Who has this problem, and what does it cost them?

26% of Go developers name finding trustworthy packages [among their three largest frustrations](https://go.dev/blog/survey2025). It's the most common one that isn't about the language. The Go team hears two sides of it: so many packages are mediocre that good ones don't stand out, and it's hard to see which ones are widely used.

**What a search shows.** We searched [pkg.go.dev](https://pkg.go.dev) for [20 ordinary tasks](checks/search_test.go), from "uuid" to "cli", and looked at the first ten results of each:

| Of these 200 results | |
|---|---|
| Fewer than ten other packages use it | 0 |
| No new version for two years | 86 |
| Marked as given up | 7 |
| A known hole that nobody has repaired | 9 |
| The first result is also the most used one | 13 of 20 searches |

So the site puts used packages first, and that isn't the same as good ones:

| Result | Used by | What the results don't say |
|---|---|---|
| [`gopkg.in/yaml.v2`](https://pkg.go.dev/gopkg.in/yaml.v2) and [`yaml.v3`](https://pkg.go.dev/gopkg.in/yaml.v3), first for "yaml" | 60,161 and 44,731 packages | [Their page on GitHub](https://github.com/go-yaml/yaml): "THIS PROJECT IS UNMAINTAINED" |
| [`dgrijalva/jwt-go`](https://pkg.go.dev/github.com/dgrijalva/jwt-go), third for "jwt" | 29,217 packages | [Closed in 2022](https://github.com/dgrijalva/jwt-go), with [a hole](https://pkg.go.dev/vuln/GO-2020-0017) in its check of whom a token is for. The first result continues it |

Age alone doesn't tell. The most used package for "uuid" had no new version for more than two years, and it isn't closed.

**What projects build on.** [deps.dev](https://deps.dev) knows for most packages whether their repository was closed. 36 of the [50 popular projects](../popular-code) name [at least one such package](checks/archived_test.go), and 23 of them name `yaml.v3`. Go marks a package as given up only if the owner writes that into a last version. Of the 39 closed packages, 5 have that mark.

## 2. What do they use today, and how good is that?

- **`go list -m -u all`** shows newer versions and the marks. It misses 34 of these 39.
- **[govulncheck](https://pkg.go.dev/golang.org/x/vuln/cmd/govulncheck)** knows holes, and nothing about owners who left.
- **[deps.dev](https://deps.dev)** and the [Scorecard](https://github.com/ossf/scorecard) behind it know most of this. One has to look up each package.
- **"Quality signals" on pkg.go.dev** were an idea of the Go team after its survey. We found no sign of them on 29 December 2026.

## 3. What is the smallest thing that would already help?

A command that reads a `go.mod` and lists the packages whose owner has left, with the one that continues each. Our check does the first half in 11 seconds for 50 projects.

**First test.** We look up all 39 by hand. Has the owner really left, and is there one that continues it?

## 4. Which result would make us stop?

- More than 1 of 10 of the packages on the list still has an active owner.
- pkg.go.dev shows it.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| Results that fewer than ten other packages use | 3 of 10 | None |
| Results without a new version for two years | 4 of 10 | 4.3 of 10 |
| Results that are marked as given up | 1 of 20 | 1 of 29 |
| Results with a known hole that nobody has repaired | 1 of 50 | 1 of 22 |
| Searches whose first result is also the most used one | 10 of 20 | 13 |
| Closed packages among those that the 50 projects name | 5 of 100 | 3 of 100 |
| Popular projects with at least one of them | 40 of 50 | 36 |
| Closed packages that Go marks | 1 of 8 | 1 of 8 |

We also expected 5 searches with a copy of the most used package. There was one, of Amazon's package for its services.

## How sure this is

- [The checks](checks) ask two websites whose answers change every day: [what they said on 29 December 2026](checks/results-2026-12-29.txt). They run with `ASK_THE_INTERNET=1`.
- deps.dev had no answer for 1 of 5 packages, so there may be more closed ones.
- "Closed" means that the owner has archived the repository. Some owners do that and still answer, and others leave without doing it.
- The check sees what a program sees. The website shows several versions of a package as one result. We looked at its page for "yaml", and no result had a mark there either.
