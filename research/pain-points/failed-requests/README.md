# Failed requests: nobody says whether it arrived

When a request times out, Go's client gives the same message whether the request never left or the server received it and acted on it. A payment, an e-mail or a post can safely be sent again only in the first case.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet. [Q-21](../../../lab/QUESTIONS.md#the-next-projects) on the board |

## 1. Who has this problem, and what does it cost them?

Every program that asks another one to do something. 73% of Go developers [build API services](https://go.dev/blog/survey2025).

| [What happened](checks/requests_test.go) | What Go says |
|---|---|
| The server was never reached | `context deadline exceeded (Client.Timeout exceeded while awaiting headers)` |
| The server got the request and acted on it | The same |

- **It happens.** Until October 2026, one Go SDK [could repeat commands and file changes](https://github.com/opensandbox-group/OpenSandbox/issues/2340).
- **Waiting for ever.** Go's client has no time limit unless the program sets one. In [50 popular projects](../popular-code), 312 of 724 clients have none, in 38 projects. Some of them may be stopped in another way.
- **The body is still in use.** Go's client may go on reading a request's body after `Do` has returned. The documentation says so. A program that uses the body again too early has [a data race](../data-races).

**There is a limit.** Once a request has left, nobody can be sure that it arrived. A Go maintainer called it ["impossible to know precisely"](https://github.com/golang/go/issues/22158). But the client does know when it never connected, and its error doesn't say so.

## 2. What do they use today, and how good is that?

- **[`net/http/httptrace`](https://pkg.go.dev/net/http/httptrace)** tells the two cases apart, for those who know it and connect it by hand.
- **Packages that try again.** 12 of the 50 projects use one, and 4 of them [go-retryablehttp](https://pkg.go.dev/github.com/hashicorp/go-retryablehttp). By default it repeats a POST, too. When the connection broke before each answer, it turned one payment into five in our test.
- **At least [one client library](https://httpclient.go.phpboyscout.uk/explanation/limitations/)** repeats a POST only if it provably never arrived.
- **An `Idempotency-Key`** lets a server ignore repeats. Only some services have it.

## 3. What is the smallest thing that would already help?

A layer around Go's own client that marks every failure as "not sent", "may have arrived" or "answered". Programs keep their client and get a better error.

**First test.** It runs against a server that breaks the connection at each stage. No payment is taken twice, and nothing that never left is called "may have arrived".

## 4. Which result would make us stop?

- It says "not sent" once for something that arrived.
- More than half of the failures of a real program end as "may have arrived". Then the better error is of little use.

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt). For go-retryablehttp we shortened the waits and changed nothing else.
