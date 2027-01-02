# Read-only values: whoever gets it can change it

Go's constants are numbers, texts, and yes or no. A list, a map or an error can't be constant. A package that hands out its own list hands out the right to change it, and any package can replace a variable of any other, even in the standard library.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team for the language, a project for a checker | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

[Our program](checks/testdata/mistakes/main.go) does four such things. All of them compile, and `go vet` says nothing:

| What it does | What happens |
|---|---|
| Changes the list that a function returned | The package's own list is changed |
| Changes a map that came from a copy of the settings | The settings are changed, because the copy shares the map |
| Sets a time limit on `http.DefaultClient` | Every web request of the program has it |
| Sets `io.EOF`, the sign for "end of file", to nothing | Whoever reads a file to its end waits for ever |

| In [50 popular projects](../popular-code) | |
|---|---|
| Variables that other packages can see | 11,726 |
| Of these, errors that were meant to be fixed | 3,175, or 27% |
| Places that change a variable of another package | 731, in 41 projects |

Many of these places are meant, such as settings and version numbers.

## 2. What do they use today, and how good is that?

- **The language.** A mark for values that can't change had [388 votes](https://github.com/golang/go/issues/27975) and was declined on 8 April 2026: "No change in consensus". [Read-only types](https://github.com/golang/go/issues/22876) is still open (116 for, 14 against).
- **Copies.** `slices.Clone` and `maps.Clone` cost time and memory, and have to be remembered.
- **A function in place of a variable**, `func Weekdays() []string`, makes a new list at each call.
- **Linters.** In [golangci-lint](https://golangci-lint.run/docs/linters/), `reassign` looks for changed variables of other packages, and `gochecknoglobals` forbids such variables. We haven't tested them.

## 3. What is the smallest thing that would already help?

A checker that tells when a function hands out a list or a map that the package keeps for itself.

**First test.** The checker reads the 50 projects. We look at 50 of its finds: could the caller break something?

## 4. Which result would make us stop?

- In fewer than 1 of 10, a caller could.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| Any package can replace `io.EOF`, and `go vet` is silent | Yes | Yes |
| Reading to the end fails after that | With an error | With another error in its place, nothing happens. With nothing in its place, it never ends |
| Projects that change a variable of another package | 25 of 50 | 41 |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- We haven't looked at which of the 731 places are mistakes.
