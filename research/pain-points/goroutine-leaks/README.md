# Goroutine leaks: work that waits for ever

A goroutine that waits for something that never comes stays until the program ends, with everything that it holds. No test fails because of it. Go 1.27 can find such goroutines, and misses a kind that looks just like those that it finds.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team, and it's working on it | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

Programs that run for a long time, such as servers. The [50 popular projects](../popular-code) start goroutines in 6,112 places.

[Our test](checks/leaks_test.go) asks three servers at once and takes the first answer. The two others wait for somebody to take theirs. After 1,000 calls, 2,000 goroutines are left, with 4.3 MB of memory for nothing but waiting. The test passes, and `go vet` is silent.

## 2. What do they use today, and how good is that?

- **[goleak](https://github.com/uber-go/goleak)**, from Uber, makes a test fail if goroutines are left at its end. 5 of the 50 projects use it.
- **The new profile.** Since Go 1.27, a program can [list its goroutines](https://go.dev/blog/goroutine-leak-profiles) that nobody can wake any more. It reports hardly anything that isn't a leak.
- **In tests by itself.** `go test -leakcheck` was [proposed](https://github.com/golang/go/issues/83975) on 11 December 2026.

**What the new profile misses.** That something is still in reach of the program is one reason, and the Go team says so. We found another one:

| The goroutine | Found |
|---|---|
| `go func() { answers <- ask(s) }()` | Yes |
| `go func() { answers <- s }()` | No |

Both wait for ever in the same way. While the second one waits, Go keeps the address of `s`. That address leads to the place where the function keeps its variables, and from there to `answers`, so the channel seems to be in reach.

The cause is in [Go's source](https://github.com/golang/go/blob/go1.27.5/src/runtime/mgc.go#L1236-L1259). Before it looks for leaks, Go hides what a waiting goroutine holds on to. The comment there says that it hides two addresses. For channels, the code hides one. With a line more, `sg.elem.setUntraceable()`, our copy of Go 1.27.5 finds both goroutines. We found no report of this in Go's list of issues on 29 December 2026.

## 3. What is the smallest thing that would already help?

A report to the Go team, with our test and the line.

**First test.** All of Go's own tests for the profile pass with that line, on more than one system. On Linux, the short ones do.

## 4. Which result would make us stop?

- With the repair, the profile reports goroutines that aren't leaks.

## What we expected

Written down before the first run: the test passes, and the profile finds what is out of reach and misses what isn't. The kind that it misses for another reason was a surprise.

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- We tried the line with this test and with Go's own short tests for the profile, once and on one computer. Go's newest source, on 29 December 2026, has the same gap. We read that and didn't run it.
