# JSON: the package that everybody uses guesses

`encoding/json` reads what a program is sent. It accepts a name in the wrong case, takes the last of two values with the same name, and says nothing about a name that it doesn't know. Go 1.27 brought a second version of the package that ends some of this. Hardly anybody uses it yet.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team, and most of it's done | [Level 2](../../../lab/README.md#3-testing): we ran it here | Not needed |

## 1. Who has this problem, and what does it cost them?

46 of the [50 popular projects](../popular-code) use `encoding/json`, in 14 of 100 files. 4 projects have begun with the new `encoding/json/v2`.

| What arrives | `encoding/json` | `encoding/json/v2` |
|---|---|---|
| `{"IsAdmin":false,"isadmin":true}` | An admin | No admin |
| `{"IsAdmin":false,"IsAdmin":true}` | An admin | An error |
| `{"IsAdmn":true}`, misspelled | No admin, and no error | The same |
| No limit, or a limit of 0 | Both are 0 | Both are 0 |
| `9007199254740993` into `any` | …992 | …992 |
| A list that is empty, written | `null` | `[]` |
| A time that isn't set, written with `omitempty` | The year 1 | The year 1 |

The first two matter for security: a program that checks a request with one package and reads it with another sees two different requests.

**No line numbers.** Both name the field that is wrong. Neither says in which line of the file it stands.

**Speed.** On our computer, the old package reads 105 to 107 MB in a second and the new one 113 to 133.

**Size.** In a browser, the new package makes a program larger: from 668 to 879 KiB for one that reads JSON. Since Go 1.27, the old package is built on the new one, so that everybody has this.

## 2. What do they use today, and how good is that?

- **`encoding/json/v2`** is the answer to the first two, and it's there now.
- **Options.** Both packages can refuse names that they don't know, if the program asks for it.
- **Other packages.** 15 of the 50 projects use one. The most common, in 6 of them, is gjson, which reads a single value without a struct.
- **JSON Schema** checks what arrives against a description. It's a second description of what the Go struct says already.

## 3. What is the smallest thing that would already help?

A guide to change from the old package to the new one, with everything that behaves differently. The [package's own documentation](https://pkg.go.dev/encoding/json) has that list. A program that reads a project and says which of its lines are affected would be the next step.

**First test.** Change one of the 50 projects to the new package. How many of its tests fail, and did we know why in advance?

## 4. Which result would make us stop?

- Fewer than 5 tests fail. Then the list is enough.

## What we expected

Written down before the first run: the old package accepts a wrong case and double names, and the new one accepts neither. That's how it was.

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt). The sizes are from [the folder about web pages](../interactive-web-pages/checks/results-2026-12-29.txt).
