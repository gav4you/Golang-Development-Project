# Data races: the program is wrong only sometimes

Two goroutines that use the same variable without a lock are a data race. The program compiles, `go vet` is silent, and the result is wrong only now and then. Go has a very good detector for this. It has to see the race happen, it makes tests several times slower, and it needs a C compiler.

| Who can end it | How sure we are | Project |
|---|---|---|
| Only a language that forbids it, a project can make it easier to find | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

Every program with goroutines, and all of the [50 popular projects](../popular-code) start some: 6,112 places.

- **A lost count.** In [our test](checks), four goroutines add to one number 400,000 times. 225,918 arrived.
- **A program that ends.** Two goroutines that write to one map stop the whole program: `fatal error: concurrent map writes`. `recover` doesn't help against it.
- **A race nobody meets.** The detector finds the first case at once. It says nothing about the same mistake in a part of the program that didn't run.

## 2. What do they use today, and how good is that?

- **The [race detector](https://go.dev/doc/articles/race_detector)**, `go test -race`. 29 of the 50 projects use it in their scripts. It makes programs 2 to 20 times slower and take 5 to 10 times the memory.
- **Without a C compiler** it doesn't start on Linux: `-race requires cgo`. A detector without C is [an open request](https://github.com/golang/go/issues/76786) with 53 votes. In Go 1.28, an [experiment](https://tip.golang.org/doc/go1.28) builds cgo programs without one, and the notes say that this includes the race detector.
- **Rust** finds such mistakes when it compiles. Go can't without another language.

## 3. What is the smallest thing that would already help?

The detector at no cost where it matters: a small share of the real traffic goes to a copy of the server that was built with `-race`. That needs no new program, only a guide with numbers.

**First test.** One of the 50 projects under load: how many races does an hour with 1% of the traffic find that its own tests don't?

## 4. Which result would make us stop?

- None, in five projects.

## What we expected

Written down before the first run: the count is wrong, `go vet` is silent, the detector finds it, `-race` needs C, and `recover` can't stop the end. All of that is how it was.

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- How many of the 50 projects have races, we don't know.
