# Go's biggest pain points

23 December 2026, for Go 1.27.5. What it says about go4wind is from 29 December 2026.

The loudest complaints about Go are about the language, and only the Go team can settle those. Among the problems that a separate project can solve, the biggest is building interactive web pages: a team needs a second language, or its visitors download a whole Go program before one button works.

| | Pain point | Who meets it | Is there a good answer today? | Project |
|---|---|---|---|---|
| 1 | [Interactive web pages need another language](#1-interactive-web-pages-need-another-language) | 46% build websites, 43% have TypeScript in the same project | No | [Go Web Platform](https://github.com/gav4you/go-web) |
| 2 | [Tailwind needs Node](#2-tailwind-needs-node) | Teams that style Go pages with Tailwind | Nearly | [go4wind](https://github.com/gav4you/go-tailwind) |
| 3 | [Pictures and video need C](#3-pictures-and-video-need-c) | Programs that take in people's pictures | In parts | None yet |
| 4 | [A failed request may have worked](#4-a-failed-request-may-have-worked) | 73% build API services | In parts | None yet |
| 5 | [JavaScript and Go disagree](#5-javascript-and-go-disagree) | 43% have TypeScript in the same project | In parts | None yet |
| 6 | [It's hard to tell which packages to trust](#6-its-hard-to-tell-which-packages-to-trust) | 26% name it in their top three frustrations | In parts | None yet |
| 7 | [Tests are slow, and one can hang them all](#7-tests-are-slow-and-one-can-hang-them-all) | 15% name thorough testing in their top three | In parts | None yet |
| 8 | [Some languages get wrong plurals](#8-some-languages-get-wrong-plurals) | Programs in Spanish, French, Italian, Portuguese and others | On its way | Not needed |

The order is a judgement. It weighs how many developers meet a problem, what it costs them, whether a good answer exists, and whether a project outside the Go team can give one. The numbers come from two surveys, the Go issue tracker and [small programs that anyone can run again](checks/README.md).

## 1. Interactive web pages need another language

Go is good at making pages on the server. To react to a visitor inside the browser, a page needs JavaScript, or a Go program compiled to WebAssembly. That program is one file with Go's runtime in it, and nothing works until all of it has arrived.

| Page | Download, compressed |
|---|---|
| One button, in JavaScript | 0.1 KiB |
| One button, in Go | 435 KiB |
| A Go program that reads JSON | 877 KiB |
| A Go program that makes a web request with `net/http` | 2,000 KiB |

On a simulated phone, the JavaScript button appears after 0.37 seconds and the Go button after 1.09. One mistake can also stop everything: if the code behind one button panics and nothing recovers it, the whole program ends and every other button fails from then on.

- **It grew this year.** Go 1.27's new JSON package took the JSON program from 668 to 877 KiB. [Others report it too](https://github.com/golang/go/issues/81067).
- **Teams use two languages instead.** [JetBrains found](https://blog.jetbrains.com/go/2026/11/10/state-of-golang-2026/) that full-stack work among Go developers grew from 30% to 40% in a year, and TypeScript in the same project from 24% to 43% in two.
- **Few go all the way in Go.** [5% deploy to WebAssembly](https://go.dev/blog/survey2025) at all. Dagger rebuilt its web interface in Go, a [4.6 MB download](https://dagger.io/blog/replaced-react-with-go/), and says it is "not generally recommending making front-ends in Go".
- **TinyGo's programs are smaller, but it isn't all of Go.** One that formats text is [a sixth of the size](https://github.com/xgo-dev/llgo/issues/2480). Packages such as `encoding/json` and `regexp` [don't pass Go's tests](https://tinygo.org/docs/reference/lang-support/stdlib/) on it.
- **Compilers from Go to JavaScript are behind or young.** [GopherJS](https://github.com/gopherjs/gopherjs) follows Go 1.21, and [GoESM](https://pkg.go.dev/github.com/goesm-dev/goesm) calls itself experimental. [GoScript](https://github.com/s4wave/goscript) is another.
- **Loading a program in parts is just starting.** NSGo [added it](https://github.com/nsgo-dev/nsgo/pull/3732) for Go on 10 December 2026. In Rust, [Leptos](https://book.leptos.dev/deployment/binary_size.html) has had it since 2025. We found no plan for it in Go itself, where an experiment in the coming [Go 1.28](https://tip.golang.org/doc/go1.28) makes programs about 7% smaller.

**First test.** An app with two screens, written only in Go. The first screen downloads less than 50 KiB, the second is fetched when it's opened, and both work with WebAssembly switched off.

## 2. Tailwind needs Node

Tailwind reads a project's files and writes the CSS for the classes it finds. It runs on JavaScript, so a Go project installs Node or downloads [Tailwind's own program](https://github.com/tailwindlabs/tailwindcss/releases/tag/v4.3.5), which is 104 MB for Linux. A [templ user describes](https://github.com/a-h/templ/issues/982) running Tailwind, templ and a live-reload tool side by side under a task runner.

- **What exists.** [go4wind](https://github.com/gav4you/go-tailwind) is Tailwind 3 and 4 rewritten in Go. It reads the project's own `tailwind.config.js`, finds the classes in templ, `html/template` and Go files, serves the CSS from a Go web app and needs no Node. Its tests compare its CSS with the real Tailwind's byte for byte, and all of them passed here on 29 December 2026.
- **What's missing.** A first release. Projects that also use Sass still need a second tool.

**First test.** A templ project with a typical Tailwind config builds and reloads with only Go installed, and its CSS equals the real Tailwind's.

## 3. Pictures and video need C

Go reads and writes JPEG, PNG and GIF. Its extra package for WebP gets [the colours](https://github.com/golang/go/issues/40173) of ordinary, lossy pictures wrong: pure white (255, 255, 255) comes back as grey (235, 235, 235). That was reported in 2020 and is still open.

The package can't write WebP. On 9 December 2026 the Go team [declined to add it](https://github.com/golang/go/issues/45121), a request with 251 votes, because it lacks the resources to maintain a good encoder. AVIF, HEIC from phones and video have no package from the Go team at all.

- **What exists.** The C libraries, called through cgo or run as a second program. Several WebP encoders in pure Go, named in the declined request. [AVIF](https://pkg.go.dev/github.com/gen2brain/avif), as C code compiled to WebAssembly that runs inside the Go program. We haven't tested these.

**First test.** 1,000 public WebP and AVIF pictures, read in Go and by the reference libraries, with every pixel compared.

## 4. A failed request may have worked

When a request times out, Go's client gives the same message whether the request never left or the server received it and acted on it. A payment, an e-mail or a post can safely be sent again only in the first case.

In our test both cases say `context deadline exceeded (Client.Timeout exceeded while awaiting headers)`. Only the low-level package [`net/http/httptrace`](https://pkg.go.dev/net/http/httptrace) tells them apart. A widely used retry library makes it worse: by default, [go-retryablehttp](https://pkg.go.dev/github.com/hashicorp/go-retryablehttp) turned one POST into five payments when the connection broke before each answer.

- **It happens.** Until October 2026, one Go SDK [could repeat commands and file changes](https://github.com/opensandbox-group/OpenSandbox/issues/2340).
- **There is a limit.** Once a request has left, nobody can be sure that it arrived. A Go maintainer called it ["impossible to know precisely"](https://github.com/golang/go/issues/22158). But the client does know when it never connected, and its error doesn't say so.
- **What exists.** Some services accept an `Idempotency-Key` and ignore repeats. At least [one client library](https://httpclient.go.phpboyscout.uk/explanation/limitations/) repeats a POST only when it provably never arrived.

**First test.** A client that marks every failure as "not sent", "may have arrived" or "answered", against a server that breaks the connection at each stage. No payment is taken twice.

## 5. JavaScript and Go disagree

A rule that applies in the browser and on the server, such as a text limit or a price, is often written in both languages. So is everything in a product that moves from Node to Go. The obvious ways to write a rule give different answers:

| Question | JavaScript | Go |
|---|---|---|
| Length of 👍 | 2 | 4 |
| −2.5 rounded | −2 | −3 |
| 0.125 with two decimals | 0.13 | 0.12 |
| 30 February 2026 | 2 March | An error |
| "straße" in capitals | STRASSE | STRAßE |
| 123456789 from JSON, as text | 123456789 | 1.23456789e+08 |
| `{"zeta":1,"alpha":2}`, read and written again | Unchanged | Keys sorted |

[The check](checks/javascript_test.go) has twelve such cases.

- **It takes real work.** Microsoft's Go version of the TypeScript compiler has [a package of its own](https://github.com/microsoft/typescript-go/tree/main/internal/jsnum) for "JS-like number handling". The [text-counter kit](../../archives/kits/Go_JS_Compatibility_v0.1.zip) in this repository reported 43 differences in 633 comparisons, and 15 of them are left.
- **What exists.** Pieces: [goja](https://github.com/dop251/goja) runs JavaScript inside Go, and [regexp2](https://pkg.go.dev/github.com/dlclark/regexp2) reads patterns that Go's own package refuses. Keeping the order of JSON keys is [an open request](https://github.com/golang/go/issues/27179) with 104 votes.

**First test.** One shared list of inputs for text length, rounding, dates, sorting, web addresses and JSON, with equal answers from Node and Go.

## 6. It's hard to tell which packages to trust

This is the most common frustration that isn't about the language itself. The [Go team's survey](https://go.dev/blog/survey2025) describes two sides of it: so many packages are mediocre that good ones don't stand out, and it's hard to see which ones are widely used. The Go team suggests "quality signals" on pkg.go.dev. We found no sign of them there yet.

It ranks sixth because pkg.go.dev is where developers look. A separate list would first have to earn trust of its own.

**First test.** A score made from public signals, checked against packages that were later abandoned or reported unsafe.

## 7. Tests are slow, and one can hang them all

Go's race detector, which finds unsafe sharing between goroutines, makes tests [2 to 20 times slower](https://go.dev/doc/articles/race_detector). All tests of a package share one time limit, 10 minutes by default, so one test that hangs ends the rest. A limit for each test was [accepted](https://github.com/golang/go/issues/48157), with 151 votes, and isn't built yet.

**First test.** The tests of a project with a real database, with one shared database server instead of one for each test: the same results, and the time saved.

## 8. Some languages get wrong plurals

`golang.org/x/text` picks plural forms with data from September 2017, and is wrong for [26 of 214 locales](https://github.com/golang/go/issues/80753). In Spanish, French, Italian and Portuguese, for example, 1,000,000 has a form of its own that Go doesn't know. A fix is under way in the Go project.

## Only the Go team can settle these

| Complaint | Evidence | Where it stands |
|---|---|---|
| It's hard to know what good Go looks like | 33%, the most common frustration | Developers ask for more official guidance |
| Features of other languages are missing, mostly error handling, enums, sum types and nil safety | 28% | The Go team ["will stop pursuing"](https://go.dev/blog/error-syntax) new error syntax for the foreseeable future. [Sum types](https://github.com/golang/go/issues/19412), with 1,048 votes, have been open since 2017 |
| Plugins don't work on Windows | [470 votes](https://github.com/golang/go/issues/19282) | Open. A Go maintainer: "They barely work anywhere" |
| The standard library has no HTTP/3 | [382 votes](https://github.com/golang/go/issues/32204) | Open |
| Calling a C library takes a C compiler | [116 votes](https://github.com/golang/go/issues/81450) | An experiment in Go 1.28 |

## Smaller traps

Each has a [check](checks/README.md).

- **Internal addresses.** A server that fetches an address typed by a user has to refuse its own network. The tests in `net/netip` miss six of the ten kinds of address we tried, such as 100.64.0.0/10. IANA's [IPv4](https://www.iana.org/assignments/iana-ipv4-special-registry/iana-ipv4-special-registry.xhtml) and [IPv6](https://www.iana.org/assignments/iana-ipv6-special-registry/iana-ipv6-special-registry.xhtml) lists mark all ten as not reachable from the internet. Go's documentation says that `IsPrivate` "should not be used for access control".
- **Templates.** `html/template` finds a misspelled field only when it makes the page, after part of the page has been sent.
- **Request bodies.** Go's client may still be reading a request's body after `Do` has returned. The documentation says so, and a program that uses the body again too early has a data race.
- **HTML attributes.** `golang.org/x/net/html` writes a link's attributes in another order than it read them.

## What rebuilding Postiz in Go ran into

[Postiz](https://github.com/gitroomhq/postiz-app) is an open-source scheduler for social media posts, written in TypeScript. We're rebuilding it in Go. The figures are from that project's own notes, on Go 1.26.5.

| Pain point | What happened |
|---|---|
| 1. Interactive web pages | A comment box is a 742 KiB download in Go and 2.5 KiB in JavaScript. On a processor slowed four times, its first comment appears after 434 ms, against 75. Go does better against heavy JavaScript: a prototype of the image editor started in 105 ms and the library it replaces in 274, though its download was larger (696 KiB against 576). |
| 2. Tailwind | React's build made the stylesheet, so a class used only in a Go template had no style. A test now looks for such classes. |
| 3. Pictures | Go can't write WebP, so a WebP picture that has to be made smaller goes out as JPEG or PNG. The wrong WebP colours had to be corrected in the app's own code. |
| 4. Failed requests | Two scheduled posts were lost. The connection had failed, and nothing told the program that trying again was safe. |
| 5. JavaScript and Go | It took 4,500 lines of Go to check input with the same messages as the original. Go's maps gave those messages in a random order and sorted the keys of JSON answers. |
| 7. Tests | The whole suite takes 23 minutes with the race detector. For 70 tests, one shared database server instead of one each cut 9 min 13 s to 1 min 23 s. |

It also met a problem that isn't in the ranking: time zones. Go, the server's system and the browser each have their own copy of the world's time zone rules. Where the copies differ, a post is shown an hour off for part of the year.

## The report of 18 December

[That report](Go_Pain_Points_Research.pdf), also here [as text](Go_Pain_Points_Research.extracted.txt), describes 31 situations and what to test in each. It ranks none of them and says nothing about Tailwind. Its scenarios that go with this page:

| Here | In the report |
|---|---|
| 1 | 19, 20 and 31 |
| 3 | 16 and 24 |
| 4 | 10 |
| 5 | 4 and 21 |
| 6 | 13 |
| 7 | 8 |

## How sure this is

- The percentages are from the [Go team's 2025 survey](https://go.dev/blog/survey2025) (5,379 people) and, for TypeScript and full-stack work, [JetBrains' 2026 survey](https://blog.jetbrains.com/go/2026/11/10/state-of-golang-2026/) (about 1,500 Go developers). Both reached people who already use Go, so they miss anyone a problem kept away.
- Votes are thumbs-up on the Go issue tracker on 23 December 2026.
- The measurements are from one Linux computer and a simulated phone.
- We tested go4wind and go-retryablehttp for this page. The other tools it names we only read about.
- The tests under "First test" are proposals. None had been run on 23 December 2026. Those for 3, 4, 5 and 7 are on the [lab's board](../../lab/QUESTIONS.md#the-next-projects).
