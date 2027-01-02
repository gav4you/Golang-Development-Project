# JavaScript and Go: the same rule, two answers

A rule that applies in the browser and on the server, such as a text limit or a price, is often written in both languages. So is everything in a product that moves from Node to Go. The obvious ways to write a rule give different answers.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet. [Q-22](../../../lab/QUESTIONS.md#the-next-projects) on the board |

## 1. Who has this problem, and what does it cost them?

43% of Go developers have TypeScript [in the same project](https://blog.jetbrains.com/go/2026/11/10/state-of-golang-2026/).

| Question | JavaScript | Go |
|---|---|---|
| Length of 👍 | 2 | 4 |
| −2.5 rounded | −2 | −3 |
| 0.125 with two decimals | 0.13 | 0.12 |
| 30 February 2026 | 2 March | An error |
| "straße" in capitals | STRASSE | STRAßE |
| 123456789 from JSON, as text | 123456789 | 1.23456789e+08 |
| `{"zeta":1,"alpha":2}`, read and written again | Unchanged | Keys sorted |

[The check](checks/javascript_test.go) has twelve such cases. Neither side is wrong. A text of 280 letters that the browser accepts and the server refuses is still a mistake for the person who typed it.

**It takes real work.** Microsoft's Go version of the TypeScript compiler has [a package of its own](https://github.com/microsoft/typescript-go/tree/main/internal/jsnum) for "JS-like number handling". The [text-counter kit](../../../archives/kits/Go_JS_Compatibility_v0.1.zip) in this repository reported 43 differences in 633 comparisons, and 15 of them are left.

## 2. What do they use today, and how good is that?

- **[goja](https://github.com/dop251/goja)** runs JavaScript inside Go, so the same code can answer on both sides. 3 of [50 popular projects](../popular-code) use it. The rule is then written in JavaScript.
- **[regexp2](https://pkg.go.dev/github.com/dlclark/regexp2)** reads [patterns that Go's own package refuses](../regular-expressions).
- **The order of JSON keys** is [an open request](https://github.com/golang/go/issues/27179) with 104 votes.
- **[Go Web](https://github.com/gav4you/go-web)** turns Go into JavaScript, so a rule is written once, in Go.

We tested none of them for this page.

## 3. What is the smallest thing that would already help?

A small package with JavaScript's answers in Go: the length of a text, rounding, a number as text, dates, sorting, and JSON that keeps its order.

**First test.** One shared list of inputs for text length, rounding, dates, sorting, web addresses and JSON, with equal answers from Node and Go.

## 4. Which result would make us stop?

- Go Web can use the same rule on both sides without a difference. Then nobody has to write it twice.

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5 and Node 22.24: [their output](checks/results-2026-12-29.txt).
- The twelve cases were chosen because they differ. How many rules of a real product are affected isn't known.
