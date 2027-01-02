# Interfaces: when a type doesn't fit, nobody is told

An interface in Go works with every type that has the right methods, and no type has to say that it was made for it. That keeps packages apart, and it has a price: if a type stops fitting, or fits only by accident, the program still compiles. `go vet` finds 1 of the 6 mistakes that we tried.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team for the rules, a project for a checker | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet. [Q-41](../../../lab/QUESTIONS.md#the-next-projects) on the board |

## 1. Who has this problem, and what does it cost them?

All 50 of the [popular projects](../popular-code) make interfaces of their own, 6,059 in all. 70 of 100 have at most three methods.

| Mistake | What happens | How often the pattern turns up in the 50 projects |
|---|---|---|
| A pointer that is `nil` is handed out as an `error` | The caller sees an error where there is none. It's the best known question in [Go's FAQ](https://go.dev/doc/faq#nil_error) | 711 places in 36 projects hand out a pointer variable. We read 30 of them, chosen at random, and none was a mistake |
| A wrapper hides what the value inside can do | A page that should arrive piece by piece arrives at the end | 24 of 64 wrappers around an `http.ResponseWriter` have no way to send at once, and none to ask the one inside |
| A method is called `MarshalJson` and not `MarshalJSON` | It's never called | Not counted |
| `MarshalJSON` has a wrong signature | The same. `go vet` finds this one | Not counted |
| A type switch doesn't know a new type | It does nothing | 1,983 of 4,301 type switches have no `default` |
| Two lists are compared as `any` | The program stops | Not counted |

A value taken out of an interface can also be another one than expected. 30 of 100 such type assertions stop the program then.

**What the compiler refuses, and why that hurts:**

- **A new method.** It breaks every type that has the other methods. So packages add a second interface and ask for it while the program runs, and that is how wrappers come to hide something.
- **A list of files where a list of readers is wanted**, though every file is a reader. [The FAQ](https://go.dev/doc/faq#convert_slice_of_interface) says why.
- **A method that returns something more precise** than the interface asks for.
- **A method with a type parameter.** Types may have them since Go 1.27, interfaces may not: ["we don't know how to implement"](https://github.com/golang/go/issues/77273) calls of them efficiently, says the Go team.

**Speed isn't the problem.** A call takes 1.4 ns through an interface and 1.3 ns directly. Putting a number into an `any` takes 13 ns and an allocation.

## 2. What do they use today, and how good is that?

- **A line that makes the compiler check a promise:** `var _ store = memory{}`. There are 4,622 of them, in 40 of the 50 projects. It finds a missing method, and none of the six mistakes in the table.
- **`http.ResponseController`** looks for hidden abilities, if the wrapper has an `Unwrap` method.
- **Linters.** In [golangci-lint](https://golangci-lint.run/docs/linters/), `forcetypeassert` lists assertions that can stop the program, and `gochecksumtype` type switches that forget a type, if a comment names all types. We haven't tested them.

## 3. What is the smallest thing that would already help?

A checker for three of the mistakes: the pointer that is `nil` and becomes an error, the wrapper that hides an ability, and the method whose name is nearly right.

**First test.** The checker reads the 50 projects. We look at all of its finds, starting with the 24 wrappers.

## 4. Which result would make us stop?

- More than 1 of 10 finds is a false alarm.
- It finds fewer than 10 real mistakes in all 50 projects.
- `go vet` learns the same three.

## In Go Web

This part isn't about a shortcoming of Go. [Go Web](https://github.com/gav4you/go-web) turns Go into JavaScript, and can't do that with interfaces yet. Its [coverage page](https://github.com/gav4you/go-web/blob/main/lab/COVERAGE.md) lists that as gap 8: of 100 functions in popular modules, a page could use 6 now, 12 with interfaces, and 33 with generic code, `regexp`, `fmt` and all of `strings` and `strconv` as well.

That work happens in Go Web's own repository. What it can take from here: the cases in [the checks](checks) have to come out in JavaScript as they do in Go, the empty pointer and the stopped program included.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| Interfaces with at most three methods | 60 of 100 | 70 |
| Type assertions that can stop the program | 40 of 100 | 30 |
| Pointer variables handed out as an error | 30 places in 15 projects | 711 in 36 |
| Wrappers that can't send at once | Half of 80 | 24 of 64 |
| Putting a number into an `any` | One allocation | One allocation |
| A call through an interface, against a direct one | 1.5 to 2 ns against 0.3 | 1.4 ns against 1.3 |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- Each pattern in the table can also be right. We counted patterns, not mistakes. After 30 places without a mistake, up to 1 in 10 of the 711 could still be one.
