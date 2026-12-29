# Slow tests: one test that hangs stops all the others

All tests of a package share one time limit, 10 minutes by default. If one test hangs, Go ends the program after that time, and the tests behind it never run. And Go's race detector, which every program with goroutines should be tested with, makes tests several times slower.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team for the time limit, a project for shared servers | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet. [Q-23](../../../lab/QUESTIONS.md#the-next-projects) on the board |

## 1. Who has this problem, and what does it cost them?

[15% of Go developers](https://go.dev/blog/survey2025) name thorough testing among their three largest frustrations.

- **One test hangs.** In [our example](checks/slow_test.go), the first of three tests passes, the second waits for ever, and the third never starts. The report shows where the second one waits. It doesn't say that the third one is missing.
- **The race detector.** Our test takes RACE times as long with it. The Go team says [2 to 20 times](https://go.dev/doc/articles/race_detector). Of the [50 popular projects](../popular-code), 29 test with it.
- **A database for each test.** That keeps tests apart, and starting a server takes seconds. 6 of the 50 projects use a package that starts servers in containers.
- **Tests that fail now and then** cost a second look each time. [Marking them](https://github.com/golang/go/issues/62244) was accepted, with 88 votes, and isn't built yet.

## 2. What do they use today, and how good is that?

- **`go test -timeout`** changes the limit for the whole package. 22 of the 50 projects set it.
- **A limit for each test** was [accepted](https://github.com/golang/go/issues/48157), with 151 votes, and isn't built yet.
- **`t.Parallel`** runs tests at the same time, if they don't get in each other's way.
- **`testing/synctest`**, in Go since 1.25, lets a test skip waiting times.

## 3. What is the smallest thing that would already help?

A small package that starts one database server for all tests, gives each test a database of its own, and removes it afterwards.

**First test.** The tests of a real project both ways: with a server for each test, and with one for all. The results have to be the same, and a test that leaves its data behind has to be noticed.

## 4. Which result would make us stop?

- The shared server hides a mistake that the separate ones show.
- It saves less than half of the time.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| Tests with the race detector | 5 times as slow | RACE times |
| Projects that test with it | 35 of 50 | 29 |
| Projects that set a time limit | 25 of 50 | 22 |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- The factor for the race detector is from one short test that shares memory all the time. It differs from run to run.
