# Mistakes that compile

Go has few surprises, and those few are known by heart: a book and its website, [100 Go Mistakes](https://100go.co), lists them. We wrote 12 of them down in one program. All 12 compile, and `go vet` finds 2.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team for the language, a project for a checker | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

People who come from another language, first of all. The [Go team's survey](https://go.dev/blog/survey2025) says that they have to "first learn the new (to them) idiomatic Go pattern".

| Number there | The mistake | What happens | `go vet` |
|---|---|---|---|
| 1 | A second variable with the same name in an inner block | The outer one doesn't change | Silent |
| 18 | A number grows past its limit | 127 plus 1 is −128 | Silent |
| 24 | A copy into a list without room | Nothing is copied | Silent |
| 25 | `append` to a part of a list | Another list changes | Silent |
| 30 | A loop that changes its values | It changes copies | Silent |
| 34 | `break` inside a `switch` inside a loop | The loop goes on | Silent |
| 35 | `defer` in a loop | Everything stays open until the function ends | Silent |
| 47 | A deferred call with a value | It uses the value from before | Silent |
| 71 | A goroutine that counts itself | Nobody waits for it | Finds it |
| 74 | A lock that is copied | It locks nothing | Finds it |
| 75 | `time.Sleep(10)` | It sleeps for 10 nanoseconds | Silent |
| 80 | No `return` after an error page | The secret page is sent as well | Silent |

In [50 popular projects](../popular-code), we counted two of them. An `append` whose result goes to another variable (25) stands in 221 places in 36 projects, and most of these are fine. A wait of nanoseconds where seconds were meant (75) stands in one, [a test of Kubernetes](https://github.com/kubernetes/kubernetes/blob/v1.38.0/test/e2e/node/taints.go#L310).

## 2. What do they use today, and how good is that?

- **`go vet`** finds 2 of our 12. It only reports what is almost surely wrong.
- **Linters.** 29 of the 50 projects have set one up. [golangci-lint](https://golangci-lint.run/docs/linters/) has more than a hundred. We found no list that says which of them finds which of the 100 mistakes.

## 3. What is the smallest thing that would already help?

That list. For each of the 100 mistakes: a small program that makes it, and the tools that find it. What no tool finds is what a new checker is for. From Go 1.28 on, [a package may bring checks of its own](https://tip.golang.org/doc/go1.28) that `go test` runs. That is still an experiment there.

**First test.** The linters that golangci-lint switches on by itself, against the 12 mistakes here.

## 4. Which result would make us stop?

- They find 10 of the 12. Then a page that says so is enough.

## What we expected

Written down before the first run: `go vet` finds 3 of 12. It finds 2.

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- We chose the 12 because they are easy to show in a few lines, not at random.
