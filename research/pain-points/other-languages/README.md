# Other languages: plurals from 2017

"1 file, 2 files" is easy in English. Other languages have up to six forms, and rules for which number takes which. Go's package for that has the rules of September 2017 and is wrong for 26 of 214 locales. A repair is on its way in the Go project.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team, and it's working on it | [Level 2](../../../lab/README.md#3-testing): we ran it here | Not needed |

## 1. Who has this problem, and what does it cost them?

Programs that speak other languages than English. 35 of [50 popular projects](../popular-code) use `golang.org/x/text` somewhere, and 3 use the translation package go-i18n.

[The check](checks/plurals_test.go) asks for the form of 1,000,000. In Spanish, French, Italian and Portuguese that number has a form of its own by now ("1 000 000 **de** fichiers"). Go gives the ordinary one. [The report](https://github.com/golang/go/issues/80753) counts 26 of 214 locales with a wrong answer for some number.

**What else is old or missing.** Texts in formats: [`fmt`](../fmt) has no plurals, and a translated format is a format that no checker sees.

## 2. What do they use today, and how good is that?

- **`golang.org/x/text`** has the numbers, dates and sorting of many languages, with the same old data.
- **[go-i18n](https://github.com/nicksnyder/go-i18n)** brings plural rules of its own. We haven't tested whether they're newer.
- **JavaScript** has all of this built in, and Node 22.24 uses the rules of 2025.

## 3. What is the smallest thing that would already help?

Nothing from outside. The Go team has to finish its repair, and people have to know until then.

**First test.** Ours fails on the day when the repair arrives.

## 4. Which result would make us stop?

We have stopped: a project isn't needed.

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt). They look at four languages. The number of 26 is from the report.
