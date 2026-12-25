# The board

What the lab wants to know. The question that could stop a project comes first, and of these the one
with the cheapest test. The [handbook](README.md) says how a question becomes an experiment.

- [Where Go Web stands](#where-go-web-stands), and [what it covers](COVERAGE.md)
- [Next: Go Web](#next-go-web), and [what only a real device can answer](#what-only-a-real-device-can-answer)
- [Next: the lab itself](#next-the-lab-itself)
- [The next projects](#the-next-projects)
- [Answered](#answered), and [what comes from the notebook](#what-comes-from-the-notebook)
- [Add a question](#add-a-question)

## Where Go Web stands

It is **ready** when it has passed gates 1 to 4, and every question in this table and in the
[next one](#next-go-web) is answered. Then the next projects can start.

The gates and the thirteen questions are those of the [handbook](README.md#6-the-order-of-operations).
On 25 December 2026, **one of the thirteen is answered and five are partly.** The code and the evidence
are in [pull request 4](https://github.com/gav4you/Golang-Development-Project/pull/4).

| Gate | Question | Answered? | Known so far | What is missing |
|---|---|---|---|---|
| 1. The problem is real | 1. Who has this problem, and what does it cost them? | **Yes** | 46% of Go developers build websites, and [no good answer exists](https://github.com/gav4you/Golang-Development-Project/pull/3). The code of one course page is 1,254,796 bytes as Go's own WebAssembly, and 6,829 bytes with Go Web | |
| | 2. What do they use today, and how good is that? | No | | The same page made in the other ways that need no WebAssembly: Q-05 |
| | 3. What is the smallest thing that would already help? | No | Only its own demo uses it. [The coverage page](COVERAGE.md) says what other pages would need first | One real page: Q-04 |
| | 4. Which result would make us stop? | No | Nobody wrote it down before the first test | Q-05 has to say it before it starts |
| 2. It is right | 5. Does it give the same answer as something that we trust? | No | Its own tests compare 478,473 cases with Go. On 25 December [reading its code](https://github.com/gav4you/Golang-Development-Project/commit/abb6956f9dafba37f9061b055d7ce28ccc7ce358) still found 25 kinds of mistakes, [EXP-051](experiments/EXP-051-start-up-order) one more, and [EXP-052](experiments/EXP-052-random-pages) others, which are being repaired. [EXP-053](experiments/EXP-053-ordinary-go) found three more with Go's own tests and other people's modules. Two are repaired, and **one is open**: loops in modules that name no version of Go | Q-01, and that repair |
| | 6. When it can't give the right answer, does it say so? | Partly | It refuses what it can't translate, and 30 cases that can't be exact stop with a message in every browser. Some of the mistakes of question 5 had no message. A page that can't start, such as one opened from the disk or in a too old browser, says nothing at all, see [EXP-054](experiments/EXP-054-ordinary-pages) | Q-01, Q-16 |
| 3. It is reliable | 7. How often does it fail? | No | 76 checks in real browsers, five times each. [On 25 December](https://github.com/gav4you/Golang-Development-Project/actions/runs/51741889166) all of them passed in Chrome, Edge, Chromium and WebKit, 3 failed in Firefox, and Safari didn't get to the end. After five runs, a check that fails 45 of 100 times can still look good | Q-02 |
| | 8. What happens when something around it breaks? | Partly | Its checks break the connection at every stage, damage the data, fill the storage, open two tabs, press twice and publish a new release. No work is lost. But when code never arrives, the page says so only after 20 seconds, and the goal is five. [EXP-054](experiments/EXP-054-ordinary-pages) tried nine more accidents, and four end badly, without a message: clicks before the code is there, no server, a frame with `sandbox`, and a program that collects errors | A shorter wait, and Q-16 |
| 4. It is better | 9. Where is it better, and where is it worse? | Partly | Opening a course page takes 17,393 bytes in 4 requests, where the brief allows 150,000 | Q-05 |
| | 10. How far does it go? | Partly | With 10,000 courses a page opens with the same 17,393 bytes. 5,000 calls inside each other always work. It accepts 223 of 1,054 of Go's own test programs ([EXP-053](experiments/EXP-053-ordinary-go)), and 10,000 rows are there in 0.6 seconds | Q-09, Q-12, Q-14, Q-18 |
| 5. It works on real devices | | No | Only GitHub's virtual computers and emulated Android phones | Q-07, Q-08, Q-09 |
| 6. Others can use it | 11. Can a stranger use it? | No | Nobody has published it, and there is no release. Its command builds only its own demo, so everybody else has to write a program first | A command for any website, Q-04, Q-06 |
| | 12. Can a stranger repeat our results? | Partly | The experiments of the lab take one command. Its own checks in the browsers take three | One command for those, too |
| 7. It is watched | 13. What will break it next year? | No | The checks run when its code changes | Q-10 |

## Next: Go Web

| | Question | How we find out | What it needs |
|---|---|---|---|
| Q-01 | Does Go Web ever give another answer than Go, without a message? | A program writes thousands of random pages, and each one runs with Go and with Go Web. To show that it would notice, it also has to find the mistakes that are known from older versions. [EXP-052](experiments/EXP-052-random-pages) is at it | Nothing |
| Q-02 | How often does one of its checks fail? | All of them 300 times in a row, in every browser | Hours on GitHub |
| Q-03 | How much ordinary Go does it accept, and is all of that right? | [EXP-053](experiments/EXP-053-ordinary-go) has a first answer: 223 of 1,054 of Go's own test programs, and one kind of code still gives another answer. It has to run again after the repair. The examples in Go's documentation come next, because nobody has tried them | The repair |
| Q-04 | Can a stranger make a page with it? | The [landing page of 24 December](../research/implementation/landing-page-test-2026-12-24.md) again: three examples to switch between and a form with seven questions. The first prototype could make one button of it | A command that builds any website, and **a person** who didn't build Go Web |
| Q-05 | Is it better than the other ways that need no WebAssembly, and which result would make us stop? | The same course page by hand in JavaScript, with a Go server and HTMX, and with GoESM and GopherJS: bytes, time until the first tap works, lines of code | Nothing |
| Q-06 | Does the published demo work without WebAssembly and without a server of ours? This is release test D2 | The workflow publishes it on GitHub Pages and opens the public address | **The owner** switches GitHub Pages on |
| Q-07 | Does it work on the phones that people have? | [By hand](#what-only-a-real-device-can-answer), with the published demo | **Real devices:** a cheap Android phone and an iPhone. Q-06 comes first |
| Q-08 | Does it work with a real graphics card, and in Safari on a new Mac? | Its browser checks, [on both](#what-only-a-real-device-can-answer) | **Real devices:** the Windows test computer, and a Mac |
| Q-09 | Can it keep up with 3D in 4K and film in 8K? These are release tests G1, V1, X1 and X2 | 10 minutes of 3D, 30 minutes of film, then both together | **A real device:** a computer that can play 8K, with a 4K screen. Somebody has to build the test page first |
| Q-10 | What does a new version of Go or of a browser break? | All of its checks every week, with the newest versions | Go Web on the branch `main` |
| Q-12 | Does ordinary Go work: interfaces, generic code, own error types, `fmt`? | [EXP-053](experiments/EXP-053-ordinary-go) again after each of them. The 223 of 1,054 programs become more, and none is wrong | The features, in the order that [the coverage page](COVERAGE.md#what-to-close-first) gives |
| Q-13 | Can page code use modules that ask for a Go before 1.22? | The 37 modules that EXP-053 lists, with loops that keep their old meaning, and Go's own tests for such loops | Nothing |
| Q-14 | Can a page do what ordinary websites do? | [EXP-054](experiments/EXP-054-ordinary-pages) again: the 42 scenarios, all of TodoMVC, and all 19 requests of the [RealWorld app](https://docs.realworld.show/) | The address, more kinds of requests, a clock, and more about each event |
| Q-15 | Do the same pages work in Firefox and Safari? | EXP-054 in both | Nothing |
| Q-16 | Does a page always say when it can't work? | Every way in which its code can fail to arrive or to start, in every browser, and how long it takes until the visitor is told | Nothing |
| Q-17 | Can people use its pages with a screen reader, a finger or a Japanese keyboard? | Search, play, write a note and open the 3D model with each | **People** who use them every day, and Q-06 |
| Q-18 | How large can a website get? | 10, 100 and 1,000 pages with as many functions: how long it takes to build, and the bytes of one page | Nothing |
| Q-19 | Would its tests notice a mistake? | [EXP-055](experiments/EXP-055-deliberate-mistakes) again, when the 37 places that it found without a test have one | Tests for these places. Those for 26 of them are ready |

### What only a real device can answer

| Device | Answers | What to do | What the lab needs |
|---|---|---|---|
| The Windows test computer, with Git, Go 1.26 and Node.js 22 or newer | Q-08 | In Go Web's folder `qa`: `npm ci`, then `npx playwright install firefox`, then `node run.mjs --browser chrome`, and the same with `msedge` and `firefox`. Leave the computer alone until it's done | `chrome.json`, `msedge.json` and `firefox.json` from the folder `platform/out/qa`. They also name the graphics card |
| A Mac with an Apple chip, with the same programs | Q-08 | In the same folder: `npm ci`, then `sudo safaridriver --enable`, then `node run.mjs --browser safari` | `safari.json` from the same place |
| A cheap Android phone and an iPhone | Q-07 | When the demo is published (Q-06): open it and press Play. Lock the screen and unlock it. Switch flight mode on, wait a minute, and switch it off. Load the page again. Choose captions. Open the course in Hebrew. Open the 3D model and turn it | The model, the versions of system and browser, and for each step what happened |

The question about 4K and 8K (Q-09) will get its steps when its test page exists.

## Next: the lab itself

Go Web doesn't wait for this one.

| | Question | How we find out | What it needs |
|---|---|---|---|
| Q-11 | What do the browser pages of the notebook show? 17 of its experiments have one, and no browser has opened them yet | Open each in Chromium, Firefox and WebKit, and compare with what its kit expects | Nothing |

## The next projects

They start when Go Web [is ready](#where-go-web-stands), or when the owner says so. Each begins at gate
1, and this is its first experiment:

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
| Can a page made with Go Web do what ordinary websites do? | Not yet. Known test apps nearly all work, but of 42 small things that looked doubtful, 30 fail and 3 are refused. [The coverage page](COVERAGE.md) has all gaps and their order | [EXP-054](experiments/EXP-054-ordinary-pages) |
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
