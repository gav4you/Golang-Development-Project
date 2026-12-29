# Empty containers: one file, and then a few more

A Go program is one file that needs nothing else. That's one of its best sides, and so people put it into a container alone. There, requests over HTTPS fail and time zones are unknown. If Go found a C compiler while it built the program, it may not even start. The messages speak of other things.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project, and good answers exist | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

96% of Go developers [deploy to Linux, including containers](https://go.dev/blog/survey2025), and 39 of the [50 popular projects](../popular-code) come with a file that builds one.

[Our server](checks/server/main.go) does what many servers do. Once it has an ordinary system around it, and once it's the only file:

| What it does | With a system | Alone |
|---|---|---|
| Starts, built with Go's usual options and a C compiler | Yes | `no such file or directory` |
| Starts, built with `CGO_ENABLED=0` | Yes | Yes |
| Fetches a page over HTTPS | Yes | `certificate signed by unknown authority` |
| Tells the time in Berlin | 12:00 | `unknown time zone Europe/Berlin` |
| Makes a temporary file | Yes | `open /tmp/upload84620264: no such file or directory` |
| Asks who runs it | root | `Current requires cgo or $USER, $HOME set in environment` |
| Asks for the type of an `.epub` file | `application/epub+zip` | Nothing |

**The messages mislead.** The first one sounds as if the program weren't there. It is, but the C library that it was built with isn't. The second sounds as if the other server had a bad certificate. In truth, the list of those to trust is missing. Nobody meets this on their own computer, because everything is there.

**What it costs** is mostly a line that everybody has to know. 31 of the 50 projects use Alpine, a small Linux, and 21 of them add the certificates or the time zones by hand.

## 2. What do they use today, and how good is that?

- **[distroless](https://github.com/GoogleContainerTools/distroless/blob/main/base/README.md)**, a nearly empty container from Google, has the certificates, the time zones, a folder for temporary files and a user. It's made for such programs. 3 of the 50 projects use it.
- **In the program itself.** `-tags timetzdata` puts the time zones into it, and that worked in our test. [x509roots/fallback](https://pkg.go.dev/golang.org/x/crypto/x509roots/fallback) does the same for certificates. Both lists are then as old as the program. 8 of the 50 bring the time zones like that.
- **`CGO_ENABLED=0`** builds a program that starts everywhere. 37 of the 50 have that in their scripts.

We haven't tested distroless, Alpine or x509roots.

## 3. What is the smallest thing that would already help?

A test that starts a program alone in an empty folder, as ours does, and says in plain words what it misses there.

**First test.** The images that the 39 projects publish: does each have what its program asks for?

## 4. Which result would make us stop?

- They all do. We read the files of the 8 projects that begin a container with nothing. Six only hand files over in it. Only MinIO and two small helpers of Istio run in one, so few people may still need this.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| A program with `net/http`, built with the usual options, in a container with nothing else in it | Doesn't start: "no such file or directory" | The same |
| The same, built without C | Starts | Starts |
| It asks for a page over HTTPS | "certificate signed by unknown authority", and not that the list of certificates is missing | The same |
| It asks what time it is in Berlin | "unknown time zone Europe/Berlin", and not that the list of zones is missing | The same |
| It makes a temporary file | An error | An error |
| It asks for the type of a `.csv` file | None, and on an ordinary computer there is one | It knows `.csv` by itself, and not `.epub` |
| Projects of 50 with a container that begins with nothing (`FROM scratch`) | 8 | 8 |
| Projects of 50 with one that begins with Google's nearly empty one (`distroless`) | 8 | 3 |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt). They lock the program into a folder. For its files, that's the same as a container, and we didn't build a real one.
