# Program size: one line can add three megabytes

A Go program brings everything that it needs in one file. That makes it easy to install. It also means that the smallest program is more than a megabyte, and that a single page template makes a web server half as large again.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team for the linker, a project for the packages | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

On a server, hardly anybody. It matters where people download the program or where there's little room: in a browser, on small devices, and in command-line tools, which 74% of Go developers write. A request for smaller programs has been open [since 2013](https://github.com/golang/go/issues/6853).

| The program | Size on Linux |
|---|---|
| Prints one line with `println` | 1,188 KiB |
| Answers web requests | 5,712 KiB |
| Answers them with a page from `html/template` | 8,896 KiB |
| Answers them, and calls one method by a name that it reads | 7,304 KiB |
| The second one, without the options that make it small | 8,415 KiB |

The third and fourth are large for the same reason. The linker leaves out methods that nobody calls. If a program can call a method by its name, as templates do, it has to keep them all.

In a browser it's the first of [all pain points](../interactive-web-pages).

## 2. What do they use today, and how good is that?

- **`-ldflags="-s -w"`** leaves out the tables for debuggers: 32% less in the example above.
- **[go-size-analyzer](https://github.com/Zxilly/go-size-analyzer)** shows which package takes how much room. We haven't tested it.
- **[TinyGo](https://tinygo.org)** makes much smaller programs, and isn't [all of Go](https://tinygo.org/docs/reference/lang-support/stdlib/).

## 3. What is the smallest thing that would already help?

Templates that are turned into Go code before the build need no methods by name. The folder about [templates](../templates) has the other reason for that: mistakes are found earlier.

**First test.** The web server with a page, as `html/template` and as generated code: how many of the 3,184 KiB are left?

## 4. Which result would make us stop?

- More than half of them are.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| The smallest program | 1.2 MB | 1.2 MB |
| A web server | 5.7 MB | 5.6 MB |
| What templates add to it | More than 1 MB | 3.1 MB |

## How sure this is

- [The checks](checks) ran with Go 1.27.5 for Linux on amd64: [their output](checks/results-2026-12-29.txt). Other systems differ by some percent.
