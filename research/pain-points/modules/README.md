# Modules: nobody tells you about version 2

In Go, version 2 of a library has another address than version 1 and counts as another library. That keeps old programs working. It also hides the new version, because no Go command says that it exists. 38 of 50 popular projects use a library that has a newer main version.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team, and a project can soften it | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

Everybody who uses other people's modules. The middle one of the [50 popular projects](../popular-code) names 52 of them. 12% of Go developers name learning how modules and packages work [among their three largest frustrations](https://go.dev/blog/survey2025).

| [What we did](checks/modules_test.go) | What Go does |
|---|---|
| Asked for a library that has a version 2 | Takes version 1.0.0, without a word about 2 |
| Asked which modules have a newer version | Doesn't name version 2 either |
| Installed a program that uses a repaired copy of a module | Refuses |
| Asked for a module that isn't public | Sends its name to the public server, unless `GOPRIVATE` is set |
| Wrote two packages that need each other | Refuses to build |

**Behind, perhaps without knowing it.** The 50 projects name 1,579 different modules, and [115 of these](checks/newer_test.go) have a newer main version. The most common are goldmark in 10 projects and backoff in 6. An old version isn't a mistake: some are still repaired, and some projects stay on purpose. But Go doesn't tell anybody that there's something to decide.

**Programs that can't be installed.** `go install` refuses a program if its `go.mod` puts one module in the place of another, or forbids a version. 13 of the 50 projects have such a line. We tried it with three of them, Terraform, Docker Compose and Traefik, and it refused all three.

## 2. What do they use today, and how good is that?

- **[pkg.go.dev](https://pkg.go.dev/github.com/golang-jwt/jwt/v4)** says on the page of an old version which main version is the highest. You have to go there and look.
- **[gomajor](https://github.com/icholy/gomajor)** lists newer main versions and changes the program to use them. We haven't tested it.
- **[Renovate](https://docs.renovatebot.com/golang/)** proposes updates, and with one setting it also changes the program for a new main version.
- **The Go command.** A [proposal](https://github.com/golang/go/issues/40323) to tell people about newer main versions had 90 votes, and was declined in May 2024. Go's documentation says that a new main version [is a new module](https://go.dev/doc/modules/major-version). To install a program from a changed copy is [an open request](https://github.com/golang/go/issues/50278) with 134 votes.

## 3. What is the smallest thing that would already help?

A list for a project: which of its modules have a newer main version, whether the old one still gets repairs, and how many lines would have to change. Our check already finds the first part for 50 projects in 13 seconds.

**First test.** Take ten of the 115 and move a project to the new version. How many still build when nothing but the address changes?

## 4. Which result would make us stop?

- gomajor finds the same 115. Then a page that says so is enough.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| `go get` without a version, when the module has a version 2 | The newest version 1, and not a word about 2 | Yes |
| `go list -m -u all` tells about version 2 | No | No |
| `go install` of a program whose `go.mod` replaces a module | Refused | Refused |
| Two packages that need each other | Refused | Refused |
| The name of a private module reaches the public server | Yes, unless a setting forbids it | Yes |
| Modules that the 50 projects name themselves and that have a newer main version | 10 of 100 | 7 of 100 |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5, with modules that we made for them and a server of our own in the place of the public one: [their output](checks/results-2026-12-29.txt).
- For the 115, we asked the public server on 29 December 2026 for the next two main versions of each module. One that moved to another name isn't among them, so there are at least 115.
- We didn't check whether each new version really replaces the old one.
