# Go's biggest pain points

30 December 2026, for Go 1.27.5

The loudest complaints about Go are about the language, and only the Go team can settle those. Among the problems that a separate project can solve, the biggest is building interactive web pages: a team needs a second language, or its visitors download a whole Go program before one button works.

Each pain point has a folder of its own with the research. 42 of the 49 also have small programs that anybody can run again:

- [23 that a project can solve](#a-project-can-solve-these)
- [19 that only the Go team can end](#only-the-go-team-can-end-these), where a project can still help
- [7 that the Go team is already working on](#the-go-team-is-already-on-it)

## A project can solve these

| | Pain point | What hurts | What exists today |
|---|---|---|---|
| 1 | [Interactive web pages](interactive-web-pages) | One button is a download of 435 KiB in Go and 0.1 KiB in JavaScript. 46% of Go developers build websites, and no good answer exists | [Go Web](https://github.com/gav4you/go-web), our project for this |
| 2 | [Tailwind](tailwind) | A Go project installs Node, or a program of 104 MB, to make one stylesheet | [go4wind](https://github.com/gav4you/go-tailwind), our project for this. It has no release yet |
| 3 | [Pictures and video](pictures-and-video) | Go can't write WebP, reads its colours wrong, and has nothing for AVIF or video | C libraries |
| 4 | [Failed requests](failed-requests) | After a time-out, nobody knows whether the payment arrived. One package for retries turned one payment into five | An `Idempotency-Key`, if the other server knows it |
| 5 | [JavaScript and Go](javascript-and-go) | The same rule gives two answers: 👍 has a length of 2 in JavaScript and 4 in Go | JavaScript that runs inside Go |
| 6 | [Trusting packages](trusting-packages) | 36 of 50 popular projects need a package whose owner has closed it, and Go's site doesn't say so | deps.dev knows most of it, package by package |
| 7 | [Slow tests](slow-tests) | One test that hangs stops all the others, and the race detector makes them several times slower | One time limit for a whole package |
| 8 | [Other languages](other-languages) | Plurals are wrong in 26 of 214 locales, Spanish and French among them | A repair in Go is on its way |
| 9 | [fmt](fmt) | A wrong format isn't an error. It becomes part of the text: `%!d(string=three) items` | `go vet` finds 5 of the 12 mistakes that we tried |
| 10 | [Interfaces](interfaces) | A type that stops fitting still compiles, and what it could do before is gone without a word | `go vet` finds 1 of the 6 mistakes that we tried |
| 11 | [Databases](databases) | Nobody checks that the columns of a query and the variables of the program are in the same order | pgx and sqlc, for some databases and queries |
| 12 | [Regular expressions](regular-expressions) | They take 4 to 94 times as long as in Node, and some patterns are refused. In return, none can take for ever | regexp2, without that promise |
| 13 | [Numbers and money](numbers-and-money) | 0.10 added ten times isn't 1.00, and a number that gets too large starts again from the other end | Counting in cents, and packages for decimals |
| 14 | [Dates and time zones](dates-and-time-zones) | 31 January and one month is 3 March, and a day is taken for 24 hours | JavaScript has a good answer. We found none for Go |
| 15 | [XML and HTML](xml) | Go reads a document and writes it again, and 5 of 6 are different then | Other packages, which we haven't tested |
| 16 | [Templates](templates) | A misspelled name breaks a page in the middle, after its first half was sent | templ, if all pages are written anew |
| 17 | [Internal addresses](internal-addresses) | Go's own questions miss 6 of 10 kinds of address that a server must not fetch | Two good packages, for those who know them |
| 18 | [Diagnosing programs](diagnosing-programs) | The usual tool shows what a program calculates, and not what it waits for | Several tools, each for a part |
| 19 | [Dependency updates](dependency-updates) | `go get` takes a version that is a minute old, and doesn't say so | Dependabot waits three days |
| 20 | [Documentation](documentation) | 37 of 100 names have no comment, and by our estimate 290 comments describe the function next door | Nothing that looks for that |
| 21 | [Desktop and mobile apps](desktop-and-mobile-apps) | The Go team has nothing for windows and buttons | Fyne, Gio and Wails, made by volunteers |
| 22 | [Machine learning](machine-learning) | Go takes 14 to 34 times as long as Python's NumPy for the arithmetic of a model | C++ libraries, and GoMLX |
| 23 | [Empty containers](empty-containers) | A Go program is one file. Alone in a container, it can't use HTTPS or time zones | Google's nearly empty container has what's missing |

**The order is a judgement.** It weighs how many developers meet a problem, what it costs them, whether a good answer exists, and whether a project outside the Go team can give one. Numbers 1 to 8 are from 23 December 2026. Numbers 9 to 23 came six days later and are in order among themselves, so 9 doesn't matter less than 8.

**fmt and interfaces** also came up in Go Web, which can't turn them into JavaScript yet. That's a gap of Go Web and no fault of Go. Both folders keep the two apart.

## Only the Go team can end these

| Pain point | What hurts | What a project could still do |
|---|---|---|
| [Idioms](idioms) | What does good Go look like? 33% struggle with that, more than with anything else | Count what popular projects do |
| [Error handling](error-handling) | 1 line in 10 checks an error. A check that is missing still compiles, and `go vet` finds 2 of 8 such mistakes | Errors that know in which line they began |
| [Enums and sum types](enums-and-sum-types) | Go can't say "one of these, and nothing else". 36 of 100 switches leave values out without saying so | One tool that checks them all |
| [nil](nil) | Anything can be empty, and its type doesn't show it. `go vet` finds none of our examples | A checker for the one case that is nearly always wrong |
| [Generics](generics) | Generic code can't treat one type differently from the others. In popular code, 0.5% of the functions are generic | Show which generic calls are slow |
| [Mistakes that compile](mistakes-that-compile) | 12 well-known mistakes all compile, and `go vet` finds 2 | A list of which tool finds which |
| [Read-only values](read-only-values) | A list can't be constant, and any package can replace `io.EOF` | A checker for lists that others can change |
| [Data races](data-races) | Four goroutines counted to 400,000 together, and half of it got lost without a word | A guide for finding them in real traffic |
| [Panics](panics) | One mistake in a goroutine ends a web server for everybody. In popular code, 6 of 100 goroutines catch theirs | List the goroutines that can end a server |
| [Cancelling work](cancelling-work) | The visitor has left, and the work goes on wherever one function doesn't listen. `go vet` finds none of our examples | A check that asks at each place: stop, or go on? |
| [Servers without time limits](server-time-limits) | 1,000 visitors sent half a request, and Go's server kept them all. By default, nothing ends that | Nothing. A linter finds it already |
| [Garbage collector](garbage-collector) | With a lot in memory, it took a third of the work, and 1 request in 1,000 was at least 155 times as slow | Say what it costs, and what another setting would cost |
| [Memory](memory) | A map that was once large keeps its 101 MB, and Go doesn't know the limit of its container | Set that limit, and warn before it's reached |
| [Program size](program-size) | One page template adds 3.1 MB to a web server | Turn templates into Go code |
| [Modules](modules) | No Go command says that a library has a version 2. 38 of 50 projects use one that has | List them, with what would have to change |
| [Wordiness](wordiness) | Go has only the long form for small functions, conditions and errors | Nothing that we know of |
| [Generated code](generated-code) | A file that a program wrote gets old and still compiles, and `go vet` and the tests say nothing | Write into the file what it was made from |
| [Plugins](plugins) | They work on 14 of 47 systems, and Windows isn't one of them | Compare the four other ways |
| [Editor](editor) | In large projects, Go's help in the editor is slow and takes much memory | Measure it, so that everybody can compare |

## The Go team is already on it

| Pain point | What hurts | What the Go team does |
|---|---|---|
| [JSON](json) | `{"isadmin":true}` fills the field `IsAdmin` | A second version of the package came with Go 1.27 |
| [Goroutine leaks](goroutine-leaks) | Work that waits for ever, and no test fails | Go 1.27 can list it, and misses one kind |
| [Collections](collections) | No set, and no map that keeps its order | Accepted in November 2026, and planned for Go 1.29 |
| [C libraries](c-libraries) | With one of them, every computer that builds the program needs a C compiler | An experiment in Go 1.28 |
| [The go command](go-command) | `go test` has 65 flags, on three pages | Go 1.28 prints them with `-help` |
| [HTTP/3](http3) | Go's web server doesn't speak it | It's being written |
| [Small devices](small-devices) | Go needs an operating system | A proposal that is "in fairly good shape" |

## In each folder

A page answers the [lab's](../../lab/README.md#1-the-questions) first four questions: who has the problem and what it costs them, what they use today, what would already help, and which result would make us stop. It also says how sure we are, and most say what we expected before the first run. The folder `checks` holds the small programs and their output, so that a folder can move out and become a project of its own.

    ./test.sh                   runs the checks of all folders
    ./test.sh fmt interfaces    runs those of two

A check passes while Go behaves as its page says. If one fails, Go has changed, and the page needs an update. Most need only Go 1.27, and some Node, Python or a C compiler. [Those for the browser](interactive-web-pages/checks/README.md) are run by hand.

**[Popular code](popular-code)** counts how often all this turns up in 50 popular Go projects with 7.9 million lines. Many pages quote it.

## Looked at, without a folder

- **Misspelled struct tags.** 4 mistakes in 110,631 tags, all of them in one project.
- **WebSockets, compression, logs and command lines.** Packages for them are common: for each, 21 to 26 of the 50 projects use one.
- **Unused variables, and packages that need each other.** Go compiles neither, and the Go team has said why: [for variables](https://go.dev/doc/faq#unused_variables_and_imports) and [for packages](https://github.com/golang/go/issues/30247). Some find that annoying, but nothing is broken.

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

This part is from 24 December 2026. Dates and time zones are in the ranking since, as [number 14](dates-and-time-zones).

## The report of 18 December

[That report](Go_Pain_Points_Research.pdf), also here [as text](Go_Pain_Points_Research.extracted.txt), describes 31 situations and what to test in each. It ranks none of them. This is where each one is now:

| In the report | Here |
|---|---|
| 1 Project structure | [Idioms](idioms) and [modules](modules) |
| 2 Error handling | [Error handling](error-handling) |
| 3 Domain models | [Enums and sum types](enums-and-sum-types) |
| 4 Nil and missing data | [nil](nil), [interfaces](interfaces) and [JSON](json) |
| 5 Reusable libraries | [Generics](generics) |
| 6 Tool use and onboarding | [The go command](go-command) |
| 7 APIs and background jobs | [Goroutine leaks](goroutine-leaks) and [cancelling work](cancelling-work) |
| 8 Shared caches and state | [Data races](data-races) |
| 9 Databases and transactions | [Databases](databases) |
| 10 Remote calls and messages | [Failed requests](failed-requests) |
| 11 Containers and serverless, 12 streaming and large files | [Memory](memory) |
| 13 Package selection | [Trusting packages](trusting-packages) |
| 14 Monorepos and private code | [Modules](modules) and [editor](editor) |
| 15 Security and authentication | [Dependency updates](dependency-updates), for known holes. The rest is up to each program |
| 16 Native libraries | [C libraries](c-libraries) |
| 17 Plugins and extensions | [Plugins](plugins) |
| 18 Command lines and distribution | [Empty containers](empty-containers) and [program size](program-size) |
| 19 Go to JavaScript, 20 WebAssembly, 31 static hosting | [Interactive web pages](interactive-web-pages) |
| 21 npm to Go | [JavaScript and Go](javascript-and-go) |
| 24 8K video and editing | [Pictures and video](pictures-and-video) |
| 25 AI, 26 scientific computing | [Machine learning](machine-learning) |
| 27 Desktop, 28 Android and iOS | [Desktop and mobile apps](desktop-and-mobile-apps) |
| 29 Small devices | [Small devices](small-devices) |
| 30 Audio, robotics and trading | [Garbage collector](garbage-collector) |

Numbers 22 and 23, a browser engine and 3D, are about browsers and graphics cards. They aren't shortcomings of Go.

## How sure this is

- The percentages, here and in the folders, are from the [Go team's 2025 survey](https://go.dev/blog/survey2025) (5,379 people) and, for TypeScript and full-stack work, [JetBrains' 2026 survey](https://blog.jetbrains.com/go/2026/11/10/state-of-golang-2026/) (about 1,500 Go developers). Both reached people who already use Go, so they miss anyone a problem kept away.
- Votes are thumbs-up on the Go issue tracker, on 23 or 29 December 2026.
- The measurements are from one Linux computer and a simulated phone.
- Where a page says what we expected, that was written down before the first run. For [popular code](popular-code) and for 6, 18, 19, 22, 23, panics, cancelling work, servers without time limits, the garbage collector, modules, generated code and the go command, the history of this repository shows it. For the others, [our notes](predictions-2026-12-29.txt) were added afterwards, so there you have only our word.
- Most of the tools that the pages name we only read about. Each page says which ones we tested.
- The tests under "First test" are proposals. Those for 3, 4, 5, 7, 9 and 10 are on the [lab's board](../../lab/QUESTIONS.md#the-next-projects).
