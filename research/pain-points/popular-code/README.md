# How often do Go's pain points turn up in popular code?

This program reads the code of 50 popular Go projects, 7.9 million lines, and counts. How much of it checks an error? How many files use `fmt`? How many projects ask the web for something without a time limit? The [folders about the pain points](..) quote its numbers. It only reads the code and never runs it.

## Run it

You need Go 1.27. The first run downloads 1.1 GB, and then it takes about a minute and a half.

```
go run .                        the 50 projects in projects.txt
go run . ~/my-project           a project of your own
go run . -show "pointers returned as an error" ~/my-project
                                also says in which lines they are
go test .                       checks the program with code that we wrote for it
```

[What it found on 30 December 2026](results-2026-12-30.txt) is the whole output.

## What we expected, and what it was

Written down on 29 December 2026, before the first run on any of the projects. "Of 50" means projects:

| Question | We expected | It was |
|---|---|---|
| How much of the code checks an error? | 12 of 100 lines, and half of the checks hand the error on as it is | 10 of 100 lines, and 45 of 100 checks hand the error on as it is |
| How often is an error dropped without a word? | 4 times in 1,000 lines | 6 times. 30 of 100 of these print something, and 32 of 100 can't fail |
| How many files import `fmt`? | 45 of 100 | 44 of 100 |
| How many formats use only `%s`, `%d`, `%v`, `%q` and `%w`, without a width or a flag? | 85 of 100 | 82 of 100 |
| How many interfaces have at most three methods? | 60 of 100 | 70 of 100 |
| How many type assertions can panic? | 40 of 100 | 30 of 100 |
| How many switches over an enum have no `default` and forget a value? | 25 of 100 | 36 of 100 |
| How many functions are generic? | 3 of 100 | 0.5 of 100 |
| How many projects have a struct tag with a mistake? | 5 of 50 | 1, with 4 mistakes |
| How many projects keep money in a float? | 5 of 50 | 8 |
| How many projects have a time layout with month and day mixed up, or another strange one? | 3 of 50 | None |
| How many projects make web requests without a time limit? | 25 of 50 | 23 |
| How many other modules does the middle project need? | 60 of its own choice, and 200 with those that they need | 52 of its own choice, and 150 with those that they need |
| How many exported functions and types have no comment? | 35 of 100 | 37 of 100 |

Added later that day, also before their first run:

| Question | We expected | It was |
|---|---|---|
| How often does a function hand out a pointer variable as an `error`, which isn't nil then even if the pointer is? | 30 places in 15 projects | 711 places in 36 projects |
| How many wrappers around an `http.ResponseWriter` lose the ability to send at once? | Half of 80 | 24 of 64 |
| How often is a day taken for 24 hours when it's added to a time? | 60 places in 20 projects | 203 places in 24 projects |
| How many columns does a program read by hand from one row of a database? | 5 | 3 |
| How many projects change a variable of another package? | 25 of 50 | 41 |
| How many projects make sets out of maps? | All | 49 |
| How many projects have a part in TypeScript, Vue or Svelte, and how many use Tailwind? | 25 and 10 of 50 | 22 and 11 |
| How many projects set up a linter, and how many need a tool such as Make to build? | 35 and 42 of 50 | 29 and 35 |
| How many projects test with the race detector, and how many change the time limit of tests? | 35 and 25 of 50 | 29 and 22 |
| How many projects switch C off when they build? | 35 of 50 | 37 |

And one more, before its first run:

| Question | We expected | It was |
|---|---|---|
| How many comments above a function or a type begin with the name of another one in the same package, as after copying it? | 300 in 35 projects, and of 30 that we read, 25 are mistakes | 359 in 29 projects, and 24 of the 30 that we read were mistakes |

More questions were predicted in the folders that they belong to: [garbage collector](../garbage-collector), [empty containers](../empty-containers), [generated code](../generated-code), [cancelling work](../cancelling-work), [panics](../panics) and [servers without time limits](../server-time-limits). For what isn't in these tables, such as single functions of `fmt` or which packages the projects use, we wrote down nothing before.

## Which projects

The first 50 of the [100 Go repositories with the most stars on GitHub](https://github.com/EvanLi/Github-Ranking/blob/master/Top100/Go.md), as they stood on 29 December 2026, that

- Go's public server has in a version from 2026,
- have a `go.mod` at their top, and
- hold at least 10,000 lines of Go.

Tests don't count, nor do files that a program wrote and files that aren't for Linux. A line that holds only a comment or nothing doesn't count either.

## How sure this is

- **Counted twice.** [A second program](second.py) searches the text for patterns, where the first one reads it with Go's own parser. For nine things, such as files, error checks and goroutines, the two are [within 6 of 100 of each other](results-2026-12-30-second.txt). For files that a program wrote, they aren't: the second one finds 1,719 in place of 1,264. 352 of them are only for Windows, and say so inside the file, where the second program doesn't look.
- **Many numbers are too low.** The program knows the types of the project and of the standard library, and none from other modules. Whatever needs one of those isn't counted.
- **It counts places, not mistakes.** A type assertion that can panic may be safe where it stands. We read only 94 of the places by hand: 30 comments with another name, [30 new contexts](../cancelling-work), [20 servers without a time limit](../server-time-limits) and all [14 sends that Go's list of leaks would miss](../goroutine-leaks).
- **Popular isn't usual.** These are large programs that many people work on. Small ones, and what companies keep to themselves, may look different.
