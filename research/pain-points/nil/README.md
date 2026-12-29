# nil: anything can be empty, and nothing says so

A pointer, a map, a function or an interface in Go may be `nil`, and its type doesn't show it. Whoever forgets that finds out when the program stops. `go vet` finds none of our examples.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team for the language, a project for a checker | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

The [Go team's survey](https://go.dev/blog/survey2025) names nil safety among the features that people miss most. One answer there: "There is nothing (in the compiler) that stops me from using a maybe nil pointer, or using a value without checking the err first."

In [50 popular projects](../popular-code) there are 155,181 checks for `nil`, 20 in every 1,000 lines, and those for errors aren't even in that number. Which of them are needed, no tool can say for sure.

| What the program does with something empty | What happens |
|---|---|
| Reads a field of somebody who wasn't found | It stops |
| Reads a value from a map | Fine |
| Writes a value into that map | It stops |
| Adds something to a list | Fine |
| Calls a function that nobody gave | It stops |
| Writes an empty list as JSON | `null` if it was never made, `[]` if it was |

An interface that holds an empty pointer isn't `nil` itself. That case is in the folder about [interfaces](../interfaces).

## 2. What do they use today, and how good is that?

- **[NilAway](https://github.com/uber-go/nilaway)**, from Uber, follows empty pointers through a whole program. It says of itself that it's "under active development: false positives and breaking changes can happen". The Go team looked at it for the editor in September 2025: of 10 finds in one of its own projects, [all 10 were false alarms](https://github.com/golang/go/issues/64623), and it accepts fewer than 1 in 20.
- **The editor.** Go's own `nilness` check runs in gopls and sees only one function at a time.
- **The language.** Requests such as [fewer types that can be nil](https://github.com/golang/go/issues/28133) are open, and [marks for what can be nil](https://github.com/golang/go/issues/49202) was closed.

## 3. What is the smallest thing that would already help?

A checker for one case that is nearly always wrong, in place of all cases that might be: a function returns `nil` and no error, and its caller uses the result without looking.

**First test.** The checker reads the 50 projects, and we look at everything that it finds.

## 4. Which result would make us stop?

- More than 1 of 20 finds is a false alarm. That's the Go team's own limit.
- It finds fewer than 10 real mistakes in all 50 projects.

## What we expected

Written down before the first run: `go vet` finds none of our examples. That's how it was.

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- We haven't run NilAway ourselves.
- We don't know how often popular programs really stop because of this.
