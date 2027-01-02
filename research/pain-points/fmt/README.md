# fmt: a wrong format is found by the reader of the text

`fmt` is the package with which nearly every Go program prints and puts texts together. It reads a format such as `"%d items"` while the program runs. So a mistake in a format is no error. It becomes part of the text: `%!d(string=three) items`. Go's own checker finds 5 of the 12 mistakes that we tried.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet. [Q-40](../../../lab/QUESTIONS.md#the-next-projects) on the board |

## 1. Who has this problem, and what does it cost them?

Nearly every Go program. In [50 popular projects](../popular-code), 44 of 100 files import `fmt`, and it's called 18 times in 1,000 lines. 63 of 100 calls make an error and 26 make a text.

**Mistakes that nobody is told about.** Twelve small mistakes all compile and all run. `go vet` finds a wrong type, a missing value, a surplus value and `Println` with a format, and it also sees through a function that hands its format on. It doesn't find these seven:

| Mistake | What comes out |
|---|---|
| A value whose type is known only when the program runs | `%!d(string=three) items` |
| A format that is known only then, such as a translated one | `%!s(int=3) Teile` |
| `Printf` called through a variable | `%!d(string=three) items` |
| `%d` with a pointer. Go 1.28's `go vet` [will find it](https://tip.golang.org/doc/go1.28) | The address of the number |
| `%v` with a struct that holds a password | `{ana hunter2}` |
| A `String` method for the pointer, and a value is printed | `21` where `21.0 °C` was meant |
| `%v` where `%w` was meant | The same text, but nobody can ask any more which error it was |

**A program that waits for ever.** Printing a value calls its `String` method. If that needs a lock which the caller holds, both wait. In the same way, printing a value reads what other goroutines may be changing: [etcd had such a data race](https://github.com/etcd-io/etcd/pull/7816).

**Time.** `fmt.Sprintf("%d items", n)` takes 109 to 118 ns and 3 allocations, the same with `strconv` 48 to 50 ns and 2.

**Size.** 204 KiB in a small program for Linux, which is 16% more. A web server doesn't get any larger, because `net/http` needs `fmt` itself, like 87 of the 180 packages in the standard library. In a browser `fmt` is 115 of 528 KiB, compressed.

**No values inside the text.** Go has nothing like `` `${n} items` ``. A request with 438 votes was [declined](https://github.com/golang/go/issues/34174), and so was [a simpler one](https://github.com/golang/go/issues/57616): it "doesn't pull its weight in the language, compared to what is already available in the standard library".

## 2. What do they use today, and how good is that?

- **`go vet`** runs with every `go test` and finds 5 of our 12.
- **Linters.** In [golangci-lint](https://golangci-lint.run/docs/linters/), `errorlint` looks for errors that are printed instead of wrapped, and `perfsprint` for calls that something faster could replace. 29 of the 50 projects have set up a linter. We haven't tested these two.
- **`strconv` and `+`** are faster, and wordier.
- **`log/slog`** takes names and values in place of a format, for logs.

## 3. What is the smallest thing that would already help?

Formats are simpler than `fmt` allows. In the 50 projects, 98.7% of them stand in the code as they are, 82% use only plain `%s`, `%d`, `%v`, `%q` and `%w`, and these five are 97% of all verbs. So a program can read nearly every format before the build.

1. **A checker** for the mistakes in the table. From Go 1.28 on, a package may [bring checks of its own](https://tip.golang.org/doc/go1.28) that `go test` runs for everybody who uses it. That is still an experiment there.
2. **Direct code** for formats that are known before the build, with the same bytes as `fmt` for random values.

**First test.** The checker reads the 50 projects, and we look at everything that it finds.

## 4. Which result would make us stop?

- **The checker:** more than 1 of 10 finds is a false alarm, or it finds fewer than 10 real mistakes in all 50 projects.
- **Direct code:** no program gets faster in a benchmark of its own. Size alone is no reason, because most programs have `fmt` anyway.

## In Go Web

This part isn't about a shortcoming of Go. [Go Web](https://github.com/gav4you/go-web) turns Go into JavaScript, and can't do that with `fmt` yet. Its [coverage page](https://github.com/gav4you/go-web/pull/2) lists that as gap 21:

- None of 930 examples from Go's documentation works as it stands, because all of them print with `fmt`. With `println` in its place, 35 work. With `fmt.Print`, `Println` and `Printf`, it would be 81.
- `fmt.Sprintf` is among the seven functions that popular modules use most and a page can't.

That work happens in Go Web's own repository. The numbers in part 3 say what it needs first: five verbs without a width or a flag.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| Mistakes that `go vet` finds | 5 of 8 | 5 of 12 |
| What `fmt` adds to a small program | 50% | 16% |
| Packages of the standard library that need it | More than half | 87 of 180, just under half |
| `Sprintf` against `strconv` | 4 times as slow | 2.3 times |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5. [Their output](checks/results-2026-12-29.txt) is kept with them. The size in the browser is from [the folder about web pages](../interactive-web-pages/checks/results-2026-12-29.txt).
- We made the twelve mistakes up. How often each of them happens in real code isn't known, and is the next thing to find out.
