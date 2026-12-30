# Panics: one mistake ends the whole program

A program asks for the fourth thing in a list of three. In Go, that's a panic, and if nothing catches it, the whole program ends. Go's web server catches the panics of a request, so only one visitor gets no answer. It can't catch those of a goroutine that the request has started. Then everybody's answer is lost.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team, and it has decided against it. A project can find the dangerous places | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

Every server that works for many people at once. In [our test](checks/panics_test.go), 100 visitors wait for a page, and one more opens a page that panics:

| Where it panics | That visitor | The 100 others |
|---|---|---|
| In the function for the request | Gets no answer, not even an error page | Get their page |
| In a goroutine that this function has started | Gets no answer | Get none either, and the server is gone |

- **It happens.** On 18 November 2022, [incident.io was down for 13 minutes](https://incident.io/blog/intermittent-downtime). A library had started the goroutine, and the `recover` around the library didn't help.
- **It's easily done.** Writing into a map that nobody has made, asking for the name of nobody, taking the fourth of three, closing something twice, taking a text for a number: each of the five ends our program, and `go vet` finds none of them.
- **Few are ready for it.** The [50 popular projects](../popular-code) start goroutines in 6,112 places. Where we can see the function, 6 of 100 catch a panic.

There is a good reason for the hard end. After a panic, nobody knows in which state the data is. Ending is the safe choice if something starts the program again.

## 2. What do they use today, and how good is that?

- **`recover` by hand**, in every single goroutine. It doesn't reach those that a library starts.
- **Packages** such as [conc](https://github.com/sourcegraph/conc) start goroutines and hand a panic on to whoever waits for them. None of the 50 projects uses it itself, and we haven't tested it.
- **Go's own `errgroup`** did the same from April to June 2025. The Go team [took it back](https://go.googlesource.com/sync/+/7fad2c9213e0821bd78435a9c106806f2fc383f1). It ["creates more problems than it solves"](https://github.com/golang/go/blob/go1.27.5/src/cmd/vendor/golang.org/x/sync/errgroup/errgroup.go#L81-L91), says a comment there now: the crash comes late or never, and tools that watch for crashes don't see it.
- **One place that hears of every panic** was asked for [in 2019](https://github.com/golang/go/issues/32333), to clean up before the end, and [in 2022](https://github.com/golang/go/issues/55038), to go on. The Go team declined both. In its view, a mistake is handled where it happens, or by another program.
- **[A file for the reason](https://pkg.go.dev/runtime/debug#SetCrashOutput)**, since Go 1.23. It says why a program ended, and doesn't stop that.

## 3. What is the smallest thing that would already help?

A check that lists the goroutines which can end a server: a web request starts them, directly or through other functions of the project, and they catch nothing. After that, each of them is a decision and no longer an accident.

**First test.** 30 of the places on the list, chosen at random. How many can panic because of something that a visitor sends?

## 4. Which result would make us stop?

- Fewer than 3 of the 30.
- People answer most finds with a `recover` that hides the mistake.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| A panic in a goroutine that a web request has started | The whole program ends, and every other visitor loses the answer | The same |
| A panic in the request's own function | The server goes on, and this visitor gets no answer at all, not even an error page | The same |
| Five common ways to panic, and how many `go vet` finds | None | None |
| Goroutines in the 50 popular projects that start with a function which catches a panic | 10 of 100 | 6 of 100 |
| Places in the 50 projects that call `panic` themselves | 4,000 in 48 projects | 5,602 in 48 projects |
| Places that call `recover` | 500 in 40 projects | 616 in 44 projects |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-30.txt).
- In 764 of the 6,112 places, the function is from another package, and the count can't look into it. The 6 of 100 are without those.
- Many of these goroutines can't panic, or belong to programs for the command line, where the end is right. We haven't read them.
