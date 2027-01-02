# Web servers without time limits: idle visitors stay for ever

Somebody sends half a request to a Go web server, and then nothing more. The server waits, with a connection and some memory, for as long as they like. Go has limits against that. By default, all of them are off.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team, with limits by default. Until then, a linter finds it | [Level 2](../../../lab/README.md#3-testing): we ran it here | Not needed |

## 1. Who has this problem, and what does it cost them?

[73% of Go developers](https://go.dev/blog/survey2025) build API services. In [our test](checks/slow_test.go), 1,000 visitors send half a request and then nothing. The server still holds:

| | Half of the head | The head and half of the body |
|---|---|---|
| Go, as it comes, after 5 seconds | 1,000 | 1,000 |
| With one second for the head, `ReadHeaderTimeout` | None | 1,000 |
| With one second for the whole request, `ReadTimeout` | None | None |
| Node, as it comes, after 90 seconds | None | Not tested |

Each of them takes 15 KB of memory, or 26 KB with half a body. [Cloudflare's guide](https://blog.cloudflare.com/the-complete-guide-to-golang-net-http-timeouts) describes how it ends: the server runs out of connections and lets nobody in.

| In [50 popular projects](../popular-code) | |
|---|---|
| Servers that they build | 221 in 40 projects |
| Without a time limit for the head | 108 in 23 projects |
| Places that start one in the short way, such as `http.ListenAndServe`, which takes no limit | 82 in 18 projects |

8 of the 108 are in a file that sets a limit somewhere else. Of the other 100, we read 20, chosen at random. 5 are services for other computers, and 8 are for tests. The last 7 only serve the same computer, or numbers about the program itself.

## 2. What do they use today, and how good is that?

- **A few lines by hand.** One second for the head isn't enough, as the table shows. A limit for the whole request also ends large uploads that are only slow.
- **A linter.** `gosec` [reports both](https://github.com/securego/gosec/blob/master/RULES.md): a server without a limit for the head, and the short way. It's in golangci-lint, and 9 of the 50 projects have switched it on. They build 32 servers, and every one has the limit. In the other 41 projects, 108 of 189 don't. We didn't run the linter ourselves.
- **Another server in front** that only hands on whole requests.
- **Node** has [limits by default](https://nodejs.org/docs/latest-v22.x/api/http.html): one minute for the head and, since version 18, five for the whole request.

In 2018, the Go team [talked about limits by default](https://github.com/golang/go/issues/23459) and chose something smaller. It notices when the other computer is gone, and not when it's idle.

## 3. What is the smallest thing that would already help?

No new program. `go vet` could report what `gosec` reports, or the short way could have limits. Both are for the Go team to decide.

**First test.** `gosec` reads the 50 projects. It has to find the 108, and nothing that has a limit.

## 4. Which result would make us stop?

We have stopped: a project isn't needed.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| 1,000 visitors who send half a request and then nothing, after five seconds | Go's server still holds all 1,000 | The same |
| The same with a time limit of one second for the head of a request | None | None |
| The head and half of the body, with a time limit only for the head | Go's server holds all 1,000 | The same |
| The same with a time limit for the whole request | None | None |
| Memory for each of them | 10 KB | 15 and 26 KB |
| Node's server, with its own defaults | Ends them after 60 seconds | They were gone after 90 seconds. It has 60 seconds as its limit |
| Servers in the 50 popular projects that are built without a time limit for the head | 50 of 100 | 49 of 100 |
| Places that start a server in the short way, which has no place for a time limit | 60 in 25 projects | 82 in 18 projects |
| `go vet` | Says nothing | The same |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-30.txt), and [that of Node](checks/results-2026-12-30-node.txt). The visitors were on the same computer.
- A server may stand behind another one, and the code doesn't say so.
- The 9 projects with the linter are frp, Caddy, act, Moby, headscale, Trivy, Fiber, PhotoPrism and GORM. They may be careful in other ways, too.
