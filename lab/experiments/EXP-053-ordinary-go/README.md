# EXP-053 How much ordinary Go does Go Web accept, and is all of that right?

| | |
|---|---|
| **Question** | How much ordinary Go does Go Web accept, and does all of that give the same results as Go? |
| **Answer** | It accepts 223 of 1,054 of Go's own test programs, and about 6 of 100 functions of popular modules. Nearly all of that is right. The first run found three kinds of code that give another answer than Go, without a message. Two are repaired, and one is still open |
| **Evidence** | Level 3: programs that others wrote ran on Linux, Windows and Mac, with Go and with Go Web's JavaScript in Node.js |
| **Decision** | Repair the last wrong answer first. After that, interfaces are the feature that opens the most Go code, then generic code and the missing standard functions |
| **Repeat it** | `go run .` on Linux, Windows and Mac |
| **Date** | 25 December 2026 |
| **Next** | The features that are missing, modules that ask for an older Go, and the examples in Go's documentation. All of it is on [Go Web's board](https://github.com/gav4you/go-web/blob/main/lab/QUESTIONS.md) |

Page code for Go Web is written in a part of Go. Its guide lists what is missing, but a list doesn't
say how much that matters. So this asks programs that know nothing of Go Web.

## Prediction

Written on 25 December 2026, after a few small programs of our own, and before any of Go's tests or of
the modules went through the translator:

- Fewer than 1 in 10 of Go's own test programs are accepted as they are, and 1 to 2 in 10 without what
  they print.
- Of those, more than 95 in 100 give the same result as Go, and at least one doesn't.
- Page code can use fewer than 1 in 20 of the functions of popular modules.
- Interfaces are the missing feature that opens the most, then `fmt`, then generic code.

## Test

`go run .` takes Go Web from commit `52701c2` and asks it for four things:

1. **The language:** a small program for each of 96 features, following the chapters of
   [Go's specification](https://go.dev/ref/spec). They are in [language.txt](language.txt).
2. **The library:** a call of each of the 150 standard functions that most of the 64 modules below
   call. They are in [library.txt](library.txt).
3. **Go's own tests:** all programs in the folder `test` of Go's source that start with `// run`. They
   check themselves and stop with an error if Go does something wrong. Page code can't print, so the
   statements that print are taken out. What they would have printed is still calculated.
4. **Popular modules:** 64 modules that a page could want, for dates, texts, money, Markdown, colours,
   geometry and so on, in fixed versions. For each exported function and method, a page that only
   names it says whether page code could use it.

Programs that are accepted run twice, with Go and with Node.js, and have to give the same result. If one
is refused, the reasons say which features it needs. From those the program works out in which order the
missing features help most.

**The case that has to come out worse** is the older version `0673984`, whose mistakes we know. The program
asks it about the language again, every time.

It needs Go 1.26 or newer, Git, Node.js and the network, and takes about five minutes.

## Result

| | How many | Right | Refused | Stops at a known limit | **Wrong** | Crashes the translator |
|---|---|---|---|---|---|---|
| Features of the language | 96 | 50 | 40 | 5 | **1** | 0 |
| The same, with the older version | 96 | 49 | 38 | 5 | **3** | 1 |
| Go's own tests that a browser could run | 1,054 | 223 | 829 | 2 | 0 | 0 |
| The same, with the older version | 1,054 | 221 | 816 | 2 | **2** | 13 |

Of the 150 most used standard functions, page code can use 21. The first that are missing are
`fmt.Sprintf`, `fmt.Errorf`, `regexp.MustCompile`, `strconv.ParseUint`, `time.Now`, `fmt.Fprintf` and
`strconv.ParseFloat`. So a page can't read or show a price like 2.50.

Of 6,222 functions of popular modules, it could use 285. Before that, 37 of the 64 modules are refused
as a whole, because they ask for Go 1.21 or older, where loops had another meaning.

[result.txt](result.txt) has everything, with the names.

### Three kinds of wrong answers

The first run was with the older version. None of these had a message:

| Code | Go says | Go Web said | Now |
|---|---|---|---|
| A variable of a package, set from a map with ok: `var greeting, found = texts["hello"]` | Guten Tag, true | G, and not found | Right |
| `append(two())`, where `two` gives a list and a number | A list with 2 numbers | A list that doesn't know its length | Refused with a reason |
| A loop in a module whose `go.mod` names no version of Go. Go reads that as 1.16, where all rounds of a loop share one variable | 9 | 3 | **Still wrong** |

Go's own tests found the first one, twice. The third is not rare: 11 of the 64 modules name no version.

The older translator also crashed on 13 of Go's tests, at a type switch for example. Now it refuses them with
a reason.

### What this test can't find

Earlier that day, reading the code had found
[25 kinds of mistakes](https://github.com/gav4you/Golang-Development-Project/commit/abb6956f9dafba37f9061b055d7ce28ccc7ce358)
in a still older version, `20daf8b`. Asked about that one, this test finds none of the 25. So programs from
elsewhere show well what is missing, and hardly show what is rarely wrong. That needs the random pages of
[EXP-052](../EXP-052-random-pages).

### What would open the most

The numbers are the share that is accepted when a feature is there, together with those before it. In
the modules, every module counts the same.

| Go's own tests, 21% now | | Popular modules, 6% now | |
|---|---|---|---|
| Interfaces, with type switches and own error types | 28% | Interfaces, with type switches and own error types | 12% |
| Generic types and functions | 35% | The rest of `strings`, `strconv`, `unicode`, `bytes`, `sort`, `slices` | 17% |
| `defer` and `recover` | 41% | `regexp` | 23% |
| Pointers to other things than structs | 46% | Generic types and functions | 28% |
| Goroutines and channels | 50% | `fmt` | 33% |
| Files, network and system | 55% | Other packages, such as `net/url`, `html`, `image` | 37% |
| `unsafe` and assembly | 60% | Files, network and system | 41% |
| `fmt` | 66% | `time` | 46% |

Go's tests are about the language and hardly use the library. The modules show what people call. Both
say interfaces first: 45% of the modules' functions need them. Goroutines matter for Go's tests, and only
for 2% of the modules' functions.

### The predictions

| | Predicted | Came out |
|---|---|---|
| Go's tests as they are | Fewer than 1 in 10 | 112 of 1,082 (10%), with a version from that morning |
| Without what they print | 1 to 2 in 10 | 21% |
| Of those, right | More than 95 in 100, and at least one wrong | 221 of 225 in the first run, and two wrong. Now 223 of 225, and none wrong |
| Functions of modules | Fewer than 1 in 20 | 285 of 6,222 (5%). If every module counts the same, 6% |
| What opens the most | Interfaces, `fmt`, generic code | Interfaces, then generic code and other standard functions |

## What this doesn't show

- That a function works, if page code can use it. For the modules, the program only asks Go Web, and
  doesn't call them.
- How often people write each of these things in the code of a page. No list of such code exists, so
  Go's tests and popular modules stand in for it.
- The modules that people didn't write for pages, such as servers and databases. They are left out.
- Browsers. The JavaScript runs in Node.js, and Go Web's own checks compare that with browsers.
- The same shares on a slower computer. The translator gets 20 seconds for each package of a module, and
  the lines that depend on that start with `~`.

## What follows

A module without a version has to be refused like one that asks for Go 1.16, or its loops have to keep
their old meaning. If they keep it, nothing stands in the way of the 37 refused modules as a whole.

To ask another version, such as a newer one in a folder of its own:

```sh
go run . -goweb DIR                  # DIR has the folder platform
go run . -goweb DIR -only tests -v   # name every program and what is in its way
```
