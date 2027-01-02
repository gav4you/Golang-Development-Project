# Templates: mistakes are found by the visitor

Go's `html/template` puts values into a page and makes sure that no visitor can smuggle code into it. It's very good at that. It doesn't know which values a page gets until the page is being made, so a misspelled name breaks the page in the middle, after its first half was sent.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

46% of Go developers build websites. 18 of the [50 popular projects](../popular-code) use `html/template`, and 30 `text/template`.

| The mistake | What the visitor gets |
|---|---|
| None | The page |
| A misspelled name | Status 200 and half a page |
| A text where a list was meant | The same |
| A function with too many values | The same |

With all three mistakes, the program starts without a complaint, and `go vet` is silent. The status 200 says that everything is fine, so counting failed answers doesn't show it either.

A server with templates is also [3.1 MB larger](../program-size).

## 2. What do they use today, and how good is that?

- **A page is made in memory first** and sent when it's whole. Then the visitor gets a clean error. The mistake is still there.
- **[templ](https://templ.guide)** has a language of its own for pages and turns it into Go code before the build. The compiler finds these mistakes then. 1 of the 50 projects uses it. All pages have to be written anew.
- **The Go team** has an open request for [templates that can be checked](https://github.com/golang/go/issues/64543).

## 3. What is the smallest thing that would already help?

A checker for the templates that exist: it finds the call that makes a page, takes the type of the value, and looks up every name in the template. No page has to change.

**First test.** The checker reads the 18 projects. For how many pages does it find the type, and do the names fit?

## 4. Which result would make us stop?

- It finds the type for fewer than half of the pages.
- The Go team builds the same into `go vet`.

## What we expected

Written down before the first run: `go vet` finds none of the three, and the error comes after a part of the page has gone out. That's how it was. We also expected that a value of a wrong type is printed. The text in place of a list wasn't, and ended the page.

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- We haven't tested templ.
