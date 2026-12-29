# Interactive web pages: Go in the browser is a large download

Go is good at making pages on the server. To react to a visitor inside the browser, a page needs JavaScript, or a Go program compiled to WebAssembly. That program is one file with Go's runtime in it, and nothing works until all of it has arrived. One button is 435 KiB in Go and 0.1 KiB in JavaScript.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project | [Level 2](../../../lab/README.md#3-testing): we ran it here | [Go Web](https://github.com/gav4you/go-web), first in our order |

## 1. Who has this problem, and what does it cost them?

[46% of Go developers](https://go.dev/blog/survey2025) build websites. Most teams use a second language for the browser. [JetBrains found](https://blog.jetbrains.com/go/2026/11/10/state-of-golang-2026/) TypeScript in the same project with 43% of Go developers, up from 24% two years before, and 22 of [50 popular projects](../popular-code) have TypeScript, Vue or Svelte next to their Go code.

| Page | Download, compressed |
|---|---|
| One button, in JavaScript | 0.1 KiB |
| One button, in Go | 435 KiB |
| A Go program that reads JSON | 879 KiB |
| A Go program that makes a web request with `net/http` | 1,998 KiB |

- **Time.** On a simulated phone, the JavaScript button appears after 0.38 seconds and the Go button after 1.10.
- **One mistake stops everything.** If the code behind one button panics and nothing recovers it, the whole program ends, and every other button fails from then on.
- **It grew this year.** Go 1.27's new JSON package took the JSON program from 668 to 879 KiB. Without that package, it's 645. [Others report it too](https://github.com/golang/go/issues/81067).

## 2. What do they use today, and how good is that?

- **Two languages.** That's what nearly everybody does. Every rule that both sides need is [written twice](../javascript-and-go).
- **Go all the way.** [5% deploy to WebAssembly](https://go.dev/blog/survey2025) at all. Dagger rebuilt its web interface in Go, a [4.6 MB download](https://dagger.io/blog/replaced-react-with-go/), and says it is "not generally recommending making front-ends in Go".
- **TinyGo.** Its programs are smaller, but it isn't all of Go. One that formats text is [a sixth of the size](https://github.com/xgo-dev/llgo/issues/2480). Packages such as `encoding/json` and `regexp` [don't pass Go's tests](https://tinygo.org/docs/reference/lang-support/stdlib/) on it.
- **From Go to JavaScript.** [GopherJS](https://github.com/gopherjs/gopherjs) follows Go 1.21, and [GoESM](https://pkg.go.dev/github.com/goesm-dev/goesm) calls itself experimental. [GoScript](https://github.com/s4wave/goscript) is another.
- **A program in parts.** NSGo [added it](https://github.com/nsgo-dev/nsgo/pull/3732) for Go on 10 December 2026. In Rust, [Leptos](https://book.leptos.dev/deployment/binary_size.html) has had it since 2025. We found no plan for it in Go itself. An experiment in [Go 1.28](https://tip.golang.org/doc/go1.28) makes programs about 7% smaller.

## 3. What is the smallest thing that would already help?

One real page whose code is written in Go and which downloads only what it needs. [Go Web](https://github.com/gav4you/go-web) does that for its own demo: the code of one page is 6,829 bytes there, against 1,254,796 with Go's own WebAssembly. Whether it holds for pages that others make is a question on [its board](https://github.com/gav4you/go-web/blob/main/lab/QUESTIONS.md).

**First test.** An app with two screens, written only in Go. The first screen downloads less than 50 KiB, the second is fetched when it's opened, and both work with WebAssembly switched off.

## 4. Which result would make us stop?

Go Web's board asks this as its question Q-05: the same page in the other ways that need no WebAssembly, compared in bytes, time and lines of code.

## What we expected

We didn't write down a prediction for the sizes. For the 50 projects we expected 25 with TypeScript, and it's 22.

## How sure this is

- [The checks](checks) ran on one Linux computer and a simulated phone, with Go 1.27.5 and 1.26.5: [their output](checks/results-2026-12-29.txt). [An earlier run](../checks/results-2026-12-23.txt), on 23 December 2026, gave nearly the same.
- The surveys reached people who already use Go. They miss everybody who chose another language because of this problem.
