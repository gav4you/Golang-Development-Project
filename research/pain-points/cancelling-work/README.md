# Cancelling work: it only stops where every function helps

A visitor closes the page, and the server should stop working for them. In Go, a `context` says so. Each function has to take one, hand it on and listen to it. Where one doesn't, the work goes on for nobody, and neither the compiler nor `go vet` says a word. A sleep, a lock and a pipe can't listen at all.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team for the language, a project for a checker | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

Every server, and every program that asks one. In [our test](checks/cancel_test.go), the caller gives up after 50 milliseconds. What the function waits for takes 500.

| A function that gets a context and | Comes back after |
|---|---|
| hands it on | 50 ms |
| begins a new one | 500 ms |
| sleeps | 500 ms |
| waits for a lock | 500 ms |
| reads from a pipe | 500 ms |
| starts another program with `exec.Command` | 500 ms |

| In [50 popular projects](../popular-code) | |
|---|---|
| Functions that take a context | 14 of 100 |
| Places where such a function begins a new one | 665 in 35 projects |
| Places where such a function sleeps | 359 in 28 projects |

A new context isn't always wrong. We read [30 of the 665 places](places.txt), chosen at random:

| | |
|---|---|
| Right: it cleans up or saves something, also when the caller has left | 14 |
| The caller's context is at hand and isn't used, and nothing says why | 9 |
| Only a line for the log | 6 |
| We can't tell | 1 |

## 2. What do they use today, and how good is that?

- **By hand.** `exec.CommandContext` in place of `exec.Command`, and a `select` with a timer in place of a sleep. A lock and a file have nothing of the kind.
- **Linters.** [contextcheck](https://github.com/kkHAIKE/contextcheck) looks for new contexts. 3 of the 50 projects use it. Traefik has switched it off and notes "too many false-positive". [gosec](https://github.com/securego/gosec/blob/master/RULES.md) looks for some of them. We haven't tested either.
- **C#** has the same idea, and [its own tools](https://learn.microsoft.com/en-us/dotnet/fundamentals/code-analysis/quality-rules/ca2016) name each call that could take the caller's signal and doesn't get it.
- **In the language.** Go's developers don't agree on a cure. That reading and writing should take a context, too, was [asked for in 2017](https://github.com/golang/go/issues/20280). 62 votes are for it and 161 against. The same for locks was [closed in 2020](https://github.com/golang/go/issues/40026).

## 3. What is the smallest thing that would already help?

A check that asks one question at each new context: stop with the caller, or go on? For the second, Go has had [`context.WithoutCancel`](https://pkg.go.dev/context#WithoutCancel) since version 1.21, which says it in the code. The check leaves out what cleans up.

**First test.** The 30 places that we read. It has to name the 9 and none of the 14.

## 4. Which result would make us stop?

- `contextcheck` does that already.
- It names more than 2 of the 14.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| Functions in the 50 popular projects that take a context | 20 of 100 | 14 of 100 |
| Places where a function has a context and begins a new one anyway | 2,000 in 45 projects | 665 in 35 projects |
| How many of 30 such places that we read are mistakes | 10 | 9 |
| Places where a function with a context sleeps, which can't be cancelled | 500 | 359 |
| A function with a context that sleeps, waits for a lock or reads from a pipe, after its caller has given up | It goes on, and `go vet` is silent | The same |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-30.txt).
- Which of the 30 places are mistakes is our own judgement, from the code around them. Nobody from these projects has said so.
- A function that takes no context at all isn't in the count, though it can't be stopped either.
