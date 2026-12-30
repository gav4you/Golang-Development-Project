# Goroutine leaks: work that waits for ever

A goroutine that waits for something that never comes stays until the program ends, with everything that it holds. No test fails because of it. Go 1.27 can find such goroutines, and misses some that look just like those that it finds.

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
| `go w.run()`, if it does `w.answers <- w.result` | No |

All three wait for ever in the same way. Meanwhile, Go keeps the address of the value. For `s`, that address leads to the place where the goroutine keeps what it took over from the function around it, and from there to `answers`. For `w.result`, it leads to `w`, and from there to `w.answers`. So the channel seems to be in reach. Of [23 ways to wait like this](checks/sends/main.go), the profile misses 10.

- **One that is missed hides others.** Whatever waits for it seems to be in reach too. [A small model](checks/watcher/main.go) of a function that one of the 50 projects has leaves 300 goroutines behind, and the profile lists none.
- **With the race detector, all 23 are found**, because Go then copies each value before it sends it. So for now, look for leaks in tests with `go test -race`. 29 of the 50 projects test that way anyway. For a server in use it's too slow: a program can [take 2 to 20 times as long](https://go.dev/doc/articles/race_detector#Runtime_Overheads).
- **It's rare.** The [50 projects](../popular-code) send to a channel in 4,480 places, and in 14 of them, in 8 projects, the profile would miss a goroutine that stays. We read all 14. Two functions can leave one behind for good. In the others we saw no way to that.

The cause is in [Go's source](https://github.com/golang/go/blob/go1.27.5/src/runtime/mgc.go#L1236-L1259). Before it looks for leaks, Go hides what a waiting goroutine holds on to. The comment there says that it hides two addresses, and so does [the design](https://go.googlesource.com/proposal/+/master/design/74609-goroutine-leak-detection-gc.md). For channels, the code hides one. With a line more, `sg.elem.setUntraceable()`, our copy of Go 1.27.5 finds all 23. Go's newest source needs a second line that undoes it afterwards. [A change](https://go.dev/cl/848029) that the Go team is reviewing touches the same place and keeps the gap. We found no report of it on 30 December 2026.

## 3. What is the smallest thing that would already help?

A report to the Go team, with a small program that shows it. Their form asks to leave repairs out.

**First test.** All of Go's own tests for the profile pass with the repair, on more than one system. On Linux, the short ones do.

## 4. Which result would make us stop?

- With the repair, the profile reports goroutines that aren't leaks.

## What we expected

Written down before the first run: the test passes, and the profile finds what is out of reach and misses what isn't. The kind that it misses for another reason was a surprise.

For the 23 ways, the model and the count in the 50 projects we wrote down nothing before. Our first count said 13 places. It overlooked one, because it didn't know that Go also takes over the value of a variable that changed before.

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-30.txt), and [the first one](checks/results-2026-12-29.txt).
- On the same computer, Go 1.28rc1, Go's newest source of 29 December 2026 and the change in review miss the same 10 of 23.
- We tried the repair with these checks and with Go's own short tests of the runtime, on that computer only.
- The count only reads the code. It knows two ways to write such a send, so there may be more.
