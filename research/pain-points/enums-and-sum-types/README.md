# Enums and sum types: Go can't say "one of these"

Many languages have a type for "red, green or blue, and nothing else". In Go, that is a row of constants, and every other number fits, too. When a new value is added, no `switch` that forgets it is reported. In 50 popular projects, 36 of 100 switches over such constants neither handle every value nor say what happens with the rest.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team for the language, a project for tools | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

[Sum types](https://github.com/golang/go/issues/19412) have been asked for since 2017 and have 1,048 votes, more than any other open request that we found. [Typed enums](https://github.com/golang/go/issues/19814) have 840.

| In [50 popular projects](../popular-code) | |
|---|---|
| Rows of constants that are enums | 3,187, in all 50 |
| Switches over one of them | 5,367 |
| With a `default` | 51% |
| With every value | 13% |
| With neither | 36%: 1,939 switches in 42 projects |

Some of the last ones are meant that way. Go can't tell, and neither can the next reader.

In [our test](checks/testdata/mistakes/main.go), Go accepts a colour with the number 99, the sum of two colours, a switch that forgets blue, a colour that nobody has chosen (it's red, the first one) and the colour 42 from a JSON file. `go vet` reports none of the five.

## 2. What do they use today, and how good is that?

- **Linters.** [golangci-lint](https://golangci-lint.run/docs/linters/) has `exhaustive` for switches over constants and `gochecksumtype` for switches over types. We haven't tested them.
- **An interface with a hidden method.** Only types of the same package can have it, so the set is closed. The compiler still doesn't check a switch over it.
- **Generated code.** Go's own `stringer` gives the constants names. Reading them from JSON and refusing unknown ones takes another generator, or code by hand.
- **The language.** [Go's FAQ](https://go.dev/doc/faq#variant_types) says that such types "overlap in confusing ways with interfaces".

## 3. What is the smallest thing that would already help?

One comment above the type, and one tool that does the four things together: names, a list of all values, reading that refuses anything else, and a check of every switch.

**First test.** Read 50 of the 1,939 switches, chosen at random. How many of them forget a value by mistake?

## 4. Which result would make us stop?

- Fewer than 1 in 20 is a mistake.
- The Go team accepts one of the two requests.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| Switches with neither a `default` nor every value | 25 of 100 | 36 |
| Mistakes that `go vet` finds | None | None of 5 |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- The count takes a type with at least two constants of its own for an enum. Flags that can be added up are in it, too.
