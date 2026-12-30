# Generated code: nothing says when it's old

Go has no macros. Whoever needs code that follows from other code, such as a name for each value of a list, lets another program write it into a file. After each change, somebody has to run that program again. If nobody does, the old file still compiles, and `go build`, `go vet` and `go test` say nothing.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team for the language, a project for a check | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

| In [50 popular projects](../popular-code) | |
|---|---|
| Projects with files that a program wrote | 35 |
| Their share of all lines of Go | 7 of 100 |
| Projects that name the command for it in a file, with `//go:generate` | 33 |

The command `go generate` runs these programs. [Go's blog](https://go.dev/blog/generate) says that it "contains no dependency analysis and must be run explicitly before running `go build`".

In [our test](checks/generated_test.go), a list of colours gets one more, and nobody runs the command. The program builds, `go vet` and the project's own test are content, and where the new name should be, the program prints an empty line.

It happens to the Go team, too. In December 2024, [two such files](https://github.com/golang/go/issues/70954) were missing from Go's own source. The issue about a check for that is still open.

## 2. What do they use today, and how good is that?

- **Run everything again and compare.** We read the scripts of the 33 projects. 16 do this for their Go files, 4 only for other files such as TypeScript, and in 13 we found nothing like it. It works. It also needs every one of these programs on the computer that checks, in the right version. [Since Go 1.24](https://go.dev/doc/go1.24#go-command), `go.mod` can name them.
- **A guard in the file.** Go's own [stringer](https://pkg.go.dev/golang.org/x/tools/cmd/stringer) adds lines that don't compile any more when a value has changed. In our test, that catches a new colour in the middle of the list. One at the end gets through, and the program prints `Color(2)`.
- **Rust** runs such programs [while it builds](https://doc.rust-lang.org/cargo/reference/build-scripts.html), whenever a file of the package has changed.

## 3. What is the smallest thing that would already help?

A small program around the command. It writes into the new file what the file was made from, as a checksum. A test compares that with the project as it is now. It needs none of the other programs, and it takes no time.

**First test.** Run the commands of the 33 projects again, with the versions that they name. In how many is a file old?

## 4. Which result would make us stop?

- In fewer than 3.
- Most commands read files that they don't name, so the checksum would miss a change.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| Lines of Go in the 50 popular projects that a program wrote | 25 of 100 | 7 of 100 |
| Projects of 50 with such files | 40 | 35 |
| Projects of 50 that name the command for it in a file (`//go:generate`) | 35 | 33 |
| The source changes, and nobody runs the command again | The old file still compiles, and `go build`, `go vet` and `go test` say nothing | The same |

We only thought of the guard later, and wrote down nothing about it before.

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-30.txt).
- The count takes the files that say themselves that a program wrote them, [as Go asks for](https://pkg.go.dev/cmd/go#hdr-Generate_Go_files_by_processing_source). Files for other systems and tests aren't in it.
- We read the scripts by hand, and only what is in the projects. Whether one of the 50 has an old file, we don't know.
