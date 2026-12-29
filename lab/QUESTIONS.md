# The board

What the lab wants to know. The question that could stop a project comes first, and of these the one
with the cheapest test. The [handbook](README.md) says how a question becomes an experiment.

- [The projects](#the-projects), each with a board of its own
- [Next: the lab itself](#next-the-lab-itself)
- [The next projects](#the-next-projects)
- [Answered](#answered), and [what comes from the notebook](#what-comes-from-the-notebook)
- [Add a question](#add-a-question)

## The projects

Each has a repository of its own, and its board is there. It says where the project stands and what comes
next.

| | What it does | Its board |
|---|---|---|
| **[go-web](https://github.com/gav4you/go-web)** | Turns Go into the JavaScript of a website | [QUESTIONS.md](https://github.com/gav4you/go-web/blob/main/lab/QUESTIONS.md), which comes with [pull request 1](https://github.com/gav4you/go-web/pull/1) |
| [go-tailwind](https://github.com/gav4you/go-tailwind) | Tailwind in Go, without Node | [QUESTIONS.md](https://github.com/gav4you/go-tailwind/blob/main/lab/QUESTIONS.md) |
| [npmgo](https://github.com/gav4you/npmgo) | npm packages in Go | [QUESTIONS.md](https://github.com/gav4you/npmgo/blob/main/lab/QUESTIONS.md), which comes with [pull request 2](https://github.com/gav4you/npmgo/pull/2) |
| [Image-Engine](https://github.com/gav4you/Image-Engine) | From a picture of a web page to its code | [QUESTIONS.md](https://github.com/gav4you/Image-Engine/blob/main/lab/QUESTIONS.md), which comes with [pull request 6](https://github.com/gav4you/Image-Engine/pull/6) |

go-web comes first. Its questions began here as Q-01 to Q-10 and Q-12 to Q-19, and keep these numbers there.

## Next: the lab itself

Go Web doesn't wait for this one.

| | Question | How we find out | What it needs |
|---|---|---|---|
| Q-11 | What do the browser pages of the notebook show? 17 of its experiments have one, and no browser has opened them yet | Open each in Chromium, Firefox and WebKit, and compare with what its kit expects | Nothing |

## The next projects

They start when Go Web [is ready](https://github.com/gav4you/go-web/blob/main/lab/QUESTIONS.md#where-it-stands), or when the owner says so. Each begins at gate
1, and this is its first experiment:

| | Question | What we trust | What has to fail | First test |
|---|---|---|---|---|
| Q-20 | **Pictures and video:** can Go read and write WebP and AVIF without C, exactly and fast enough? | The formats' own libraries, libwebp and libavif | Go's extra package for WebP, which reads white as grey | 1,000 public pictures, with every pixel compared |
| Q-21 | **Requests that fail:** can a program always tell "not sent", "may have arrived" and "answered" apart? | The server's own list of what arrived | A client that sends every failed request again: one payment became five | A server that breaks the connection at every stage. No payment is taken twice |
| Q-22 | **JavaScript and Go:** can a rule get the same answer in both? | JavaScript, as the browser runs it | Ordinary Go, which counts 4 letters in 👍 where JavaScript counts 2 | One list of inputs for text length, rounding, dates, sorting, addresses and JSON |
| Q-23 | **Slow tests:** can tests share one database server and still find the same mistakes? | The same tests with a server each | A test that leaves its data behind | The tests of a real project both ways: the same results, and the time saved |
| Q-40 | **fmt:** can a program find wrong formats before the build, without false alarms? | Go itself, which shows what a format really prints | `go vet`, which finds 5 of our 12 mistakes | It reads 50 popular projects, and we look at everything that it finds. At most 1 of 10 may be a false alarm |
| Q-41 | **Interfaces:** can a program find the types that stopped fitting? | A small program for each find, which shows the mistake when it runs | `go vet`, which finds 1 of our 6 mistakes | It reads the same 50 projects, beginning with 24 wrappers around a web answer that can't send at once |

The numbers are from the page on [pain points](../research/pain-points). It has 45 of them, each with a
folder of its own, and the folders say what the first test of the others would be. The question numbers
after Q-23 are on Go Web's board.

## Answered

| Question | Answer | Experiment |
|---|---|---|
| Does Go Web ever give another answer than Go, without a message? | It did. Random pages showed 16 kinds of mistakes, and seven of them had no message. All are repaired. The last one showed only once in 25,202 pages, so there may be more | [EXP-052](experiments/EXP-052-random-pages) |
| How much ordinary Go does Go Web accept, and is all of that right? | 223 of 1,054 of Go's own test programs, and about 6 of 100 functions of popular modules. Three kinds of code gave another answer than Go, and all are repaired since | [EXP-053](experiments/EXP-053-ordinary-go) |
| Can a page made with Go Web do what ordinary websites do? | Not yet. Known test apps nearly all work, but of 42 small things that looked doubtful, 30 failed and 3 were refused. Go Web's own [coverage page](https://github.com/gav4you/go-web/blob/main/lab/COVERAGE.md) has all gaps and their order | [EXP-054](experiments/EXP-054-ordinary-pages) |
| Do Go Web's own tests notice a mistake? | Mostly: 817 of 967 small ones. Of the others, 37 could make a page wrong, and nobody would have noticed | [EXP-055](experiments/EXP-055-deliberate-mistakes) |
| In which order does Go start packages that don't need each other? | In the order of its linker, which isn't the order in Go's specification | [EXP-051](experiments/EXP-051-start-up-order) |
| Do the results of the notebook still come out? | Yes, all but a prediction about Go's start-up order. And whether one of two 3D grids is faster depends on the computer | [EXP-050](experiments/EXP-050-repeat-the-archive) |

The answers from before the lab are in the
[notebook](../research/web-platform/live-notebook-2026-12-21.txt) and in the
[log of Division 13](../research/division-13/charter-and-experiment-log.txt).

## What comes from the notebook

The lab goes on with the [notebook](../research/web-platform/live-notebook-2026-12-21.txt) of
December 2026 and with [Division 13](../research/division-13/charter-and-experiment-log.txt).

**Kept**

- The numbers. The lab starts at EXP-050, after the notebook's last experiment.
- The release tests [G1 to D1](../research/web-platform/Go_Web_Lab_v0.2.md#proposed-release-tests) and D2, and
  Division 13's budgets. They are the targets for gates 3 to 6.
- "Each research cycle starts from an unresolved decision", with a look at what exists, a search for
  a counterexample, and a test that could disprove the idea.
- "A high score cannot override a failed required test."
- The [evidence policy](../research/INDEX.md#evidence-policy). Original files stay as they are, and other
  people's code is checked before we use it, and so is its licence.
- Measurements, claims of others, proposals and failed attempts are kept apart, and corrections get
  a date instead of replacing the old text.

**New**

- Go and browsers. The notebook's computers had neither for most of its experiments, so much of it
  rests on models. EXP-050 repeated all 66 kits, now with both.
- One command repeats an experiment, and GitHub does it on Linux, Windows and Mac.
- The levels of evidence, and a number of runs that fits the claim instead of always three.
- The board, and the gates that say what comes next.

## Add a question

Open an issue with [Ask the lab](https://github.com/gav4you/Golang-Development-Project/issues/new/choose),
or add a line here. A good question can have an answer that you won't like, and says what would
settle it. Numbers are never used again.
