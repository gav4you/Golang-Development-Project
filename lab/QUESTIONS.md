# The board

What the lab wants to know. The question that could stop a project comes first, and of these the one
with the cheapest test. The [handbook](README.md) says how a question becomes an experiment.

- [Where Go Web stands](#where-go-web-stands)
- [Next: Go Web](#next-go-web)
- [The next projects](#the-next-projects)
- [Answered](#answered)
- [Add a question](#add-a-question)

## Where Go Web stands

The [gates](README.md#6-the-order-of-operations) on 25 December 2026. Its code and evidence are in
[pull request 4](https://github.com/gav4you/Golang-Development-Project/pull/4).

| Gate | Passed? | Known so far | What is missing |
|---|---|---|---|
| 1. The problem is real | Partly | 46% of Go developers build websites, and [no good answer exists](https://github.com/gav4you/Golang-Development-Project/pull/3). The code of one course page is 1,254,796 bytes as Go's own WebAssembly and 6,829 bytes with Go Web | The same page made in the other ways that need no WebAssembly: Q-05 |
| 2. It is right | **Not yet** | Nobody knows a wrong answer without a message any more. But on 25 December [EXP-051](experiments/EXP-051-start-up-order) found one kind, and reading the translator [found 25 more](https://github.com/gav4you/Golang-Development-Project/commit/abb6956f9dafba37f9061b055d7ce28ccc7ce358) that no test had reached | Pages that nobody wrote by hand: Q-01, Q-03 |
| 3. It is reliable | **Not yet** | 76 checks in real browsers, five times each. [On 25 December](https://github.com/gav4you/Golang-Development-Project/actions/runs/51741889166) all of them passed in Chrome, Edge, Chromium and WebKit, and 3 failed in Firefox. After five runs, a check that fails 45 of 100 times can still look good | Q-02 |
| 4. It is better | Partly | Opening a course page takes 17,393 bytes in 4 requests, also with 10,000 courses. The brief allows 150,000 | Q-05 |
| 5. It works on real devices | No | Only GitHub's virtual computers and emulated Android phones | Q-07, Q-08, Q-09 |
| 6. Others can use it | No | Nobody has published it, and there is no release | Q-04, Q-06 |
| 7. It is watched | No | The checks run when its code changes | Q-10 |

It's ready when gates 1 to 4 are passed.

## Next: Go Web

| | Question | How we find out | What it needs |
|---|---|---|---|
| Q-01 | Does Go Web ever give another answer than Go, without a message? | A program writes thousands of random pages, and each one runs with Go and with Go Web. To show that it would notice, it also has to find the mistakes that are known from older versions. [EXP-052](experiments/EXP-052-random-pages) is at it | Nothing |
| Q-02 | How often does one of its checks fail? | All of them 300 times in a row, in every browser | Hours on GitHub |
| Q-03 | How much ordinary Go does it accept, and is all of that right? | Go's own test programs and the examples in its documentation: how many are right, how many are refused, and how many are wrong | Nothing |
| Q-04 | Can a stranger make a page with it? | The [landing page of 24 December](../research/implementation/landing-page-test-2026-12-24.md) again: three examples to switch between and a form with seven questions. The first prototype could make one button of it | Somebody who didn't build Go Web |
| Q-05 | Is it better than the other ways that need no WebAssembly? | The same course page by hand in JavaScript, with a Go server and HTMX, and with GoESM and GopherJS: bytes, time until the first tap works, lines of code | Nothing |
| Q-06 | Does the published demo work without WebAssembly and without a server of ours? This is release test D2 | The workflow publishes it on GitHub Pages and opens the public address | The owner switches GitHub Pages on |
| Q-07 | Does it work on the phones that people have? | Open the demo, play, lock the screen, lose the connection, come back | Q-06, a cheap Android phone and an iPhone |
| Q-08 | Does it work with a real graphics card, and in Safari on a new Mac? | Its browser checks, on both | The Windows test computer, and a Mac |
| Q-09 | Can it keep up with 3D in 4K and film in 8K? These are release tests G1, V1, X1 and X2 | 10 minutes of 3D, 30 minutes of film, then both together | A computer that can play 8K, and a 4K screen |
| Q-10 | What does a new version of Go or of a browser break? | All of its checks every week, with the newest versions | Go Web on the branch `main` |
| Q-11 | What do the browser pages of the notebook show? 17 of its experiments have one, and no browser has opened them yet | Open each in Chromium, Firefox and WebKit, and compare with what its kit expects | Nothing |

## The next projects

They start when Go Web is ready, or when the owner says so. Each begins at gate 1, and this is its
first experiment:

| | Question | What we trust | What has to fail | First test |
|---|---|---|---|---|
| Q-20 | **Pictures and video:** can Go read and write WebP and AVIF without C, exactly and fast enough? | The formats' own libraries, libwebp and libavif | Go's extra package for WebP, which reads white as grey | 1,000 public pictures, with every pixel compared |
| Q-21 | **Requests that fail:** can a program always tell "not sent", "may have arrived" and "answered" apart? | The server's own list of what arrived | A client that sends every failed request again: one payment became five | A server that breaks the connection at every stage. No payment is taken twice |
| Q-22 | **JavaScript and Go:** can a rule get the same answer in both? | JavaScript, as the browser runs it | Ordinary Go, which counts 4 letters in 👍 where JavaScript counts 2 | One list of inputs for text length, rounding, dates, sorting, addresses and JSON |
| Q-23 | **Slow tests:** can tests share one database server and still find the same mistakes? | The same tests with a server each | A test that leaves its data behind | The tests of a real project both ways: the same results, and the time saved |

The numbers are from the page on [pain points](https://github.com/gav4you/Golang-Development-Project/pull/3).
Tailwind isn't on this list, because [go-tailwind](https://github.com/gav4you/go-tailwind) is a
repository of its own.

## Answered

| Question | Answer | Experiment |
|---|---|---|
| In which order does Go start packages that don't need each other? | In the order of its linker, which isn't the order in Go's specification | [EXP-051](experiments/EXP-051-start-up-order) |
| Do the results of the notebook still come out? | Yes, all but a prediction about Go's start-up order. And whether one of two 3D grids is faster depends on the computer | [EXP-050](experiments/EXP-050-repeat-the-archive) |

The answers from before the lab are in the
[notebook](../research/web-platform/live-notebook-2026-12-21.txt) and in the
[log of Division 13](../research/division-13/charter-and-experiment-log.txt).

## Add a question

Open an issue with [Ask the lab](https://github.com/gav4you/Golang-Development-Project/issues/new/choose),
or add a line here. A good question can have an answer that you won't like, and says what would
settle it. Numbers are never used again.
