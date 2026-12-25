# EXP-052 Does Go Web ever give another answer than Go, without a message?

| | |
|---|---|
| **Question** | Does Go Web ever give another answer than Go, without a message? |
| **Answer** | It did. Random pages showed 16 kinds of mistakes in the version from when this experiment began, and seven of them gave another answer without a message. All are repaired. The last one showed only once in 25,202 pages |
| **Evidence** | Level 2: 25,202 new pages on Linux, and 173 with four versions, each compared with Go 1.27.5 |
| **Decision** | Go Web can't call itself 100% right yet, because another mistake as rare as the last one could still be there. Every new version goes through pages with new numbers |
| **Repeat it** | `go run .` on Linux, Windows and Mac |
| **Date** | 25 December 2026 |
| **Next** | New pages for every version. Which mistakes these pages don't notice, and what they do in Firefox and Safari. All of it is on [Go Web's board](https://github.com/gav4you/go-web/blob/main/lab/QUESTIONS.md) |

## Prediction

Written on 25 December 2026, before the first page.

Go Web's own tests were written by people, so they hold what somebody had thought of. That day,
[reading its code](https://github.com/gav4you/Golang-Development-Project/commit/abb6956f9dafba37f9061b055d7ce28ccc7ce358)
showed 25 kinds of mistakes that no test had reached. So:

- In the version from before that day's repairs, random pages find at least half of the 25 kinds. If they
  find fewer, the pages are too simple, and finding nothing in a newer version would prove little.
- In the newest version, they find between one and five kinds that nobody knows. The likeliest places are
  those where two rules meet: a copy of a struct inside an array, a function that a loop leaves behind,
  JSON that has the wrong type somewhere inside.
- If 30,000 pages find the old mistakes and no new one, reading and hand-written tests were enough, and
  the next thing to try is larger programs that people wrote (Q-03).

## Test

A program writes random pages. Each page runs with Go and, translated by Go Web, with Node.js. Both write
down what they see on the way, and the two lists have to be equal. These may differ:

- Go Web refuses the page with a reason.
- It stops with one of the messages that its guide lists, such as "integer too large for exact arithmetic".

The pages have numbers of all sizes, texts, structs, arrays, lists, maps, pointers, methods, functions as
values, several results, every form of loop, and JSON. They are stranger than what people write, so that
rules meet that nobody would think of putting together. What Go itself leaves open isn't in them, such as the
order of a map's keys, because then no answer is wrong. Half of them are translated with names that people
can read, and half with short ones.

If a page fails, the program can take out one part after the other until nothing more can go.
[testdata](testdata) has the smallest page for every mistake that was found, for four that were known before,
and one that has to stop while it starts.

**The case that has to fail** is Go Web from before that day's repairs, and each small page with the version
that it was found in.

## Result

[result.txt](result.txt) has the small pages and 200 random numbers with four versions of Go Web. Go wouldn't
accept 27 of the 200 pages, so 173 are left:

| Go Web | `20daf8b`, before the repairs of 25 December | `d877678`, when this experiment began | `a400b52`, with all but one repaired | `d8710c3`, with all repaired |
|---|---|---|---|---|
| The same as Go | 130 | 133 | 173 | 173 |
| Refused, or stopped with a listed message | 4 | 4 | 0 | 0 |
| **Another answer** | **4** | **4** | 0 | 0 |
| **Stopped where Go goes on** | **28** | **25** | 0 | 0 |
| **No page, because the translator crashed** | **7** | **7** | 0 | 0 |

**With `a400b52`**, 25,202 new pages ran once more on Linux. 25,060 gave the same answer as Go, 54 were
refused, and 84 stopped with a listed message. On three, Go itself was wrong. **One gave another answer,
without a message.**

About 30 of these 316 batches of 100 numbers gave no result. In eight, a page stopped Go while it started, and
that stopped the others with it. The program handles such a page now. Two or three ran out of time while the
computer was busy with something else, and at the end the disk was full.

**The 16 kinds of mistakes** that `d877678` had:

| | What happened | The smallest page |
|---|---|---|
| **Another answer, without a message** | In `b.cells[1] = b.reset()`, the call replaces `b.cells`. The result went into the old array, and was lost. This is the one that `a400b52` still had | [left-replaced](testdata/left-replaced.go) |
| | `copy`, and `append` where the list has room, gave a pointer's element away: the pointer kept the old one | [copy-pointer](testdata/copy-pointer.go), [append-pointer](testdata/append-pointer.go) |
| | `(*p).look()` went on although `p` is nil | [nil-method](testdata/nil-method.go) |
| | `strconv.Atoi` gave another number next to its error when the text was too large | [atoi-too-big](testdata/atoi-too-big.go) |
| | JSON with a number that a browser isn't exact for was an error | [json-too-big](testdata/json-too-big.go) |
| | JSON with the same array twice lost an element | [json-twice](testdata/json-twice.go) |
| | JSON into a value that contains itself | [json-into-cycle](testdata/json-into-cycle.go) |
| **It stopped, and Go goes on** | A variable of the package that says whether a map has something. This was by far the most common one | [package-ok](testdata/package-ok.go) |
| | A loop that counts with a variable of the package | [package-counter](testdata/package-counter.go) |
| | The length of an array behind a pointer that is nil | [nil-range](testdata/nil-range.go) |
| | The length of a map that is made on the spot | [new-map-length](testdata/new-map-length.go) |
| | JSON of two types that contain each other | [json-two-types](testdata/json-two-types.go) |
| | JSON of a value that contains itself | [json-cycle](testdata/json-cycle.go) |
| | JSON of a list that is 3,000 elements long and linked | [json-deep](testdata/json-deep.go) |
| | JSON into a pointer that is nil | [json-nil-pointer](testdata/json-nil-pointer.go) |
| **The translator crashed** | JSON of a list of itself | [json-recursive-list](testdata/json-recursive-list.go) |

It also refused a function that adds up what it gets from itself, for no good reason
([recursive-sum](testdata/recursive-sum.go)). The repairs are in
[0673984](https://github.com/gav4you/Golang-Development-Project/commit/0673984) and
[6184d8d](https://github.com/gav4you/Golang-Development-Project/commit/6184d8d), and in go-web in
[45f8465](https://github.com/gav4you/go-web/commit/45f8465) and
[4a16643](https://github.com/gav4you/go-web/commit/4a16643).

**A mistake in Go itself.** `g.Kids = append(g.Kids, g)` stores a copy of `g` in its own list. If `g` is a
package variable, the copy has the new length already, and not the one from before
([go-append-itself](testdata/go-append-itself.go)). It's right without optimization, and in Go Web. We
found it in Go 1.21 to 1.27.5, and then that somebody else had
[reported it](https://github.com/golang/go/issues/83501) on 30 November. The next version of Go has
the repair.

**What the prediction was worth**

- *At least half of the 25 old kinds:* wrong. In 1,067 pages, only 29 failed because of one of them, and these
  have three reasons: JSON for an array of arrays or structs, the address of what a nil pointer points to, and
  a left side that is found too late. By my own rule the pages are too simple, and a clean run proves little.
  But reading had missed all 16 kinds that the pages found. Neither can do without the other.
- *Between one and five new kinds:* wrong. There were 16, so Go Web was much further from being right than I
  thought.
- *The likeliest places:* half right. Eight of the 16 are about JSON, and two are where something points to
  what was just replaced. Functions that a loop leaves behind were right every time.
- *30,000 pages that find nothing new:* that didn't happen. `a400b52` had passed about 16,000 pages when the
  last kind showed.
- The generator needed as many repairs as Go Web. Some of its pages grew until the computer had no memory
  left, and one depended on how much room Go gives to a list, which Go doesn't promise.

## What this doesn't show

- That the rest of Go Web is right. One wrong page in 25,202 still allows one in 5,300, and the pages can only
  find what is in them. They reach 88% of the translator's code.
- What they don't have: several packages (that is [EXP-051](../EXP-051-start-up-order)), anything that asks the
  browser for something, more than one event, texts that aren't valid UTF-8, and programs that people wrote.
- Other browsers. Node.js has the same engine as Chrome and Edge. Firefox and Safari have others.
- Speed.

## Other pages

```sh
go run . -goweb DIR -seed 5000 -pages 1000 -shrink   # DIR has the folder platform
```

This tries 1,000 pages that nobody has seen, in about two minutes, and makes those that fail as small as
possible. The program goes on in go-web's own lab, as
[WEB-001](https://github.com/gav4you/go-web/blob/main/lab/QUESTIONS.md#next).
