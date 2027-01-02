# Small devices: Go needs an operating system

Go runs on servers, computers and phones. It doesn't run by itself on a chip without an operating system. More people want that each year: 8% of those who answered the [Go team's survey](https://go.dev/blog/survey2025) now run Go on small devices, up from 2% a year before.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team, and it's working on it | Read, not tested | Not needed |

## 1. Who has this problem, and what does it cost them?

Makers of devices: sensors, controllers, machines. They write in C or Rust today. Go without an operating system has been [requested](https://github.com/golang/go/issues/73608) since 2025 and has 255 votes.

A small program is also large for such a chip: [1.2 MB for one line of text](../program-size). Many chips have less than that for everything.

## 2. What do they use today, and how good is that?

- **[TinyGo](https://tinygo.org)** is a second compiler for Go, made for small chips. Its programs are much smaller. Not everything from Go's standard library [works with it](https://tinygo.org/docs/reference/lang-support/stdlib/).
- **TamaGo** runs Go on larger chips without an operating system. The request, from its author, wants to bring that into Go itself. On 16 September 2026 the Go team wrote that it "seems to be in fairly good shape". It's too late for Go 1.28.

## 3. What is the smallest thing that would already help?

Nothing new. Two projects with years of work are there.

**First test.** None planned.

## 4. Which result would make us stop?

- We don't start.

## How sure this is

- This page is made from reading. We ran nothing on a device.
