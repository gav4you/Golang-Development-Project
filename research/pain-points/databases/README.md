# Databases: every column is read by hand

Go's `database/sql` hands over one row at a time, and the program says which column goes into which variable. Nobody checks that the two lists are in the same order. If they aren't, people get each other's data.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

Every program that keeps its data in an SQL database. 17 of the [50 popular projects](../popular-code) read rows by hand, in 1,203 places with 3,445 columns.

| [Our test](checks/databases_test.go) | What happens |
|---|---|
| First and last name are swapped | Everybody has the wrong name. No error |
| The connection breaks after the first of two people | The list has one person. No error |
| Somebody has no city | An error, at the first such person |
| The program may use one connection. A transaction holds it and calls a function that asks for another | It waits until its time is up. The error is `context deadline exceeded`, and nobody says why |

`go vet` finds none of the four. The one that comes with Go 1.28 [will find the second](https://tip.golang.org/doc/go1.28), and [gopls does already](https://go.dev/gopls/release/v0.23.0).

Requests to let `database/sql` [fill a struct by itself](https://github.com/golang/go/issues/61637) have 141 votes. A Go maintainer sees little appetite for that.

## 2. What do they use today, and how good is that?

- **[pgx](https://pkg.go.dev/github.com/jackc/pgx/v5)** fills structs by the names of the columns. It's for PostgreSQL only. 8 of the 50 projects use it.
- **[sqlc](https://sqlc.dev)** reads the queries before the build and writes the Go code for them. A wrong name or type is found then. Queries that are put together while the program runs don't fit in.
- **[GORM](https://gorm.io)** makes the queries itself. 7 of the 50 use it.
- **Linters.** [golangci-lint](https://golangci-lint.run/docs/linters/) has `rowserrcheck` and `sqlclosecheck`.

We haven't tested these. There are many more, and that's a part of the problem.

## 3. What is the smallest thing that would already help?

A checker for code that is there already: it reads a query and the `Scan` below it, and compares the names. `SELECT first, last` with `Scan(&p.Last, &p.First)` is something that a program can see.

**First test.** The checker reads the 1,203 places in the 50 projects. In how many can it read the query, and how many are swapped?

## 4. Which result would make us stop?

- It can read fewer than half of the queries.
- It finds nothing in all of them.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| Swapped columns and a broken connection | No error, and `go vet` is silent | The same |
| Columns that are read by hand from one row | 5 | 3 |
| A program may have one connection, holds a transaction and asks for something outside of it | It waits until its time is up, and the error doesn't say why | The same |

## How sure this is

- [The checks](checks) ran with Go 1.27.5 and a database that we made for them, not a real one: [their output](checks/results-2026-12-29.txt).
