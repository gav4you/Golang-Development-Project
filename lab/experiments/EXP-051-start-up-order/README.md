# EXP-051 In which order does Go start packages?

| | |
|---|---|
| **Question** | In which order does Go start packages that don't need each other, and does Go Web start them in the same order? |
| **Answer** | Go takes them by the names that its linker uses, which isn't the order in Go's specification. Go Web had a third order, and gave another answer than Go for 9 of 11 small pages, without a message. Since its repair on the same day, it refuses them |
| **Evidence** | Level 3: 12 programs on Linux, Windows and Mac, five of them random with 200 packages each, and five versions of Go |
| **Decision** | Go Web refuses a page if two packages change the same thing when they start and neither imports the other |
| **Repeat it** | `go run .` on Linux, Windows and Mac, every week |
| **Date** | 25 December 2026 |
| **Next** | Random pages, and programs that people wrote. Both are on [Go Web's board](https://github.com/gav4you/go-web/blob/main/lab/QUESTIONS.md) |

Before `main` begins, Go runs the start-up code of every package, such as its `init` functions. A
package starts after the ones that it imports. When two packages don't need each other, something else
decides which one is first, and that matters if both change the same thing: the last one wins.

## Prediction

The notebook's kit [D13-002F](../../../archives/kits/Division_13_002F_Startup_Order.zip) wrote down on
18 December 2026 what two rules say about six programs. It had no Go to try them. Both rules take the
first package by name whose imports have all started, again and again. They differ in this:

- [Go's specification](https://go.dev/ref/spec#Program_initialization) says "sorted by import path",
  and means all packages.
- [Go's linker](https://go.dev/src/cmd/link/internal/ld/inittask.go) sorts the names of the packages'
  start-up tasks. A package has none if [neither it nor an import has something to start](https://go.dev/src/cmd/compile/internal/pkginit/init.go),
  so nobody waits for it. And the names sort a little differently: `middle-x` comes before `middle`,
  because the linker sees `middle-x..inittask` and `middle..inittask`.

## Test

`go run .` writes 12 small programs, runs them with Go, and compares the order with both rules. Six are
the ones with a prediction. The seventh shows that packages of Go's own library count, too. The last
five are random, made after the rules were written down in the code, and have the names on which the
rules disagree.

Then it takes two versions of Go Web from
[pull request 4](https://github.com/gav4you/Golang-Development-Project/pull/4), `20daf8b` from before the
repair and `abb6956` from after it, and lets them translate 11 pages. In each, two packages change the
same thing when they start. Go and Node.js run the pages, and the answers have to be equal. One page is
the control: there, only one order is possible, so it has to come out right. The old version is a
control, too: the test has to notice its mistakes.

It needs Go 1.26 or newer, Git and Node.js, and takes a few seconds.

## Result

| Program | The specification says | The linker's rule says | Go starts |
|---|---|---|---|
| order | middle, zeta | middle, zeta | middle, zeta |
| empty: `middle` imports a package with nothing in it | **zeta, middle** | middle, zeta | middle, zeta |
| retained: that package has something to start | zeta, zz, middle | zeta, zz, middle | zeta, zz, middle |
| hyphen: `zeta` is called `middle-x` | **middle, middle-x** | middle-x, middle | middle-x, middle |
| dot: `zeta` is called `middle.x` | **middle, middle.x** | middle.x, middle | middle.x, middle |
| suffix: `zeta` is called `middlex` | middle, middlex | middle, middlex | middle, middlex |
| library: one of two imports `time` | two, one | two, one | two, one |
| Five random programs | **Wrong in all five**, in 48 to 68 places | Right in all five | 66 to 80 packages with start-up code each |

The linker's rule was right every time, in Go 1.21.13, 1.22.12, 1.24.11, 1.26.12 and 1.27.5. We found no
report of the difference in Go's issue tracker, and haven't made one.

Go Web starts a package's imports first, sorted by import path, and then the package itself. It knew
that this isn't Go's order, and refused a page when it mattered. But it only looked for a variable that
two packages set. When they changed something *inside* a variable, it didn't notice:

| Both packages change | Go says | Go Web said | After the repair |
|---|---|---|---|
| a variable | zeta | Refused, with the reason | Refused |
| a map's key | zeta | **middle** | Refused |
| a map of functions | zeta | **middle** | Refused |
| the first one wins | middle | **zeta** | Refused |
| a slice's element, also with `copy`, or an array's | zeta | **middle** | Refused |
| a struct's field, also through a pointer or by a method | zeta | **middle** | Refused |
| Control: only one order is possible | zeta | zeta | zeta |

[result.txt](result.txt) has the complete output.

The first run on GitHub failed on all three systems. Two parts of the test fetched the old versions of
Go Web at the same time, which Git refuses. On the computer where the test was written, both were there
already. Now one command fetches them, and that was tried in a fresh copy of the repository, too.

## What this doesn't show

- Whether real programs depend on this order. It takes two packages that change the same thing and
  don't know each other, such as two players that register for the same button.
- Other processors than amd64, and other compilers than Go's own.
- Go Web in a browser. The order is fixed when a page is translated, so we expect the same there.

## What follows

Sorting by import path would not have repaired Go Web, because Go doesn't do that. The repair refuses
every change that both start-ups can reach. It also refuses packages that register themselves under
different names, which is common and harmless. An import from one of them to the other settles it.

To see whether a later version of Go Web still gets this right, or what an older Go does:

```sh
go run . -goweb DIR                        # the 11 pages, with the Go Web in this folder
go run . -go go1.21.13                     # the 12 programs, with this version of Go
```
