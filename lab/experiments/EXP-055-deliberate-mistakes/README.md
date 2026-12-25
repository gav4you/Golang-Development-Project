# EXP-055 Do Go Web's own tests notice a mistake?

| | |
|---|---|
| **Question** | If somebody breaks a small thing in Go Web, do its own tests notice? |
| **Answer** | Mostly. They notice 764 of 899 small mistakes in the part that calculates, and 53 of 68 in the part that connects a page's code with the page. Of the others, 37 could make a page wrong, and nobody would notice. For 26 of these, the missing tests are here |
| **Evidence** | Level 2: every mistake was put in and the tests ran, in Node.js on Linux, Windows and Mac, and in Chromium on Linux |
| **Decision** | Each place below that could be wrong gets a test. The others don't need one, because a page would still give the right answer |
| **Repeat it** | `go run .` on Linux, Windows and Mac |
| **Date** | 25 December 2026 |
| **Next** | Tests for the 37 places, and then this again. It is on [Go Web's board](https://github.com/gav4you/go-web/blob/main/lab/QUESTIONS.md) |

Go Web's tests compare 478,473 cases with Go, and use its demo in real browsers. That they pass only means
something if they fail when something is broken.

## Prediction

Written on 25 December 2026 at 09:12 UTC, when the program was ready and had no results yet:

- In the part that calculates, the tests notice at least 85 of 100 mistakes.
- In the part that connects a page's code with the page, they notice about 70 of 100.
- Most of the others change nothing that anybody can see, or only the text of an error.

## Test

A program goes through the JavaScript that Go Web adds to a page, and lists small mistakes that somebody
could make: a condition that is always true or never, `<` instead of `<=`, `+` instead of `-`, a number that is
one too large, a step that is left out. It puts in one at a time and runs the tests, with Go Web from commit
`52701c2`.

| Part | What it does | The tests |
|---|---|---|
| `emit/runtime.go` and `emit/json.go` | Whole numbers, texts, lists, maps and JSON, as Go has them | Both comparisons with Go. `go run .` repeats this in about eight minutes |
| `web/web.js` | Events, requests, storage, loading a page's code | The checks in Chromium. They take about an hour, so this part was done once, with every third mistake, and with commit `0673984`, which has the same `web.js`. [web.mjs](web.mjs) repeats it |

**Without a mistake, all tests have to pass.** Otherwise the program stops.

A mistake that no test notices isn't always a gap, because some change nothing. So somebody has to look at
each of them. [why.txt](why.txt) says what each one would mean. For that, we called the function with thousands
of values, once as it is and once with the mistake.

For those that could make a page wrong, there is a page of our own, [places.go](_places/places.go). It uses
just these places. It has to say the same as Go today, and something else with each of these mistakes.

## Result

| | Mistakes | Noticed | Not noticed | Of these could make a page wrong |
|---|---|---|---|---|
| The part that calculates | 899 | 764 (85%) | 135 | 26 |
| The part that connects code and page | 68 of 203 | 53 (78%) | 15 | 11 |

[result.txt](result.txt) and [web.txt](web.txt) have all of them. The others make no difference (49), only
make the page slower (45), or only change the text of an error (19).

### Places without a test

In the part that calculates, Go Web gives the right answer in all of these places today, and
[places.go](_places/places.go) notices all 26 mistakes. It can become part of Go Web's own tests as it is.

- **How much room a list has left** (14 mistakes). It decides whether two lists share their elements after an
  `append`. The tests don't ask about a list that gets two or three times as long at once, one that grows
  from more than 255 elements, or one with more than 32 KB.
- **Where a letter stands in a text** after U+0080, U+0800 or U+10000 (6). These are the first letters that need
  one more byte.
- **A float that becomes a whole number** without a sign, such as 0.5, or that is far below zero (3).
- **`append` to a list that was cut** from another one and is full (1), and **JSON that is read into** such a
  list (1).
- **The end of a text** that isn't English, if its length is a multiple of 64 bytes (1).

In the part that connects code and page, all of this could break, and no test would fail:

- A save that fails is reported as one that worked.
- What other pages keep in the same storage counts as the page's own.
- The browser sends a form, although the page's code does that already.
- The last word to the server gets lost when somebody leaves.
- Cancel throws away the wrong waiting actions.
- An action for all keys never runs.
- The event of a video doesn't say its time (2 mistakes).
- An action that another one starts runs in the middle of it.
- A module's code runs before its content was checked, in browsers that don't check it themselves.
- A screen reader says the same text twice.

These are right today, as far as we can see from reading the code. They need a check in a browser each.

### The predictions

| | Predicted | Came out |
|---|---|---|
| The part that calculates | At least 85 of 100 | 85. In the version of that morning, 86: 681 of 789 |
| The part that connects code and page | About 70 of 100 | 78 |
| What the others mean | Most change nothing, or only the text of an error | True for 113 of 150, if slower counts as nothing |

## What this doesn't show

- That Go Web is right where the tests notice a mistake. They only compare what somebody thought of.
  [EXP-052](../EXP-052-random-pages) and [EXP-053](../EXP-053-ordinary-go) look for the rest.
- Mistakes in the translator itself, which is written in Go, and in the adapters for video and 3D.
- Mistakes that are larger than one place, such as a feature that nobody thought of.
- What the tests notice in Firefox and Safari. The browser part ran only in Chromium.
- How likely each mistake is. The program puts them everywhere, and people make them where it's difficult.

## What follows

To ask another version, such as a newer one in a folder of its own:

```sh
go run . -goweb DIR                                  # DIR has the folder platform
node --expose-internals web.mjs DIR,DIR2 3           # clones of it, after "npm ci" in the folder qa
```
