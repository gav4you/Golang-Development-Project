# EXP-054 Can page code do what ordinary websites do?

| | |
|---|---|
| **Question** | Can a page made with Go Web do what ordinary websites do, and what happens to it where people really open it? |
| **Answer** | Known test apps nearly all work. But of 42 small things that we suspected, 30 fail and 3 are refused when the page is built. Most of the 30 say nothing to the visitor |
| **Evidence** | Level 2: every page ran in Chrome 159 on Linux, Windows and Mac, and the same page made by hand in JavaScript passed the same check |
| **Decision** | Repair the mistakes first. Then give page code the address, more of each event, every kind of request, and the time |
| **Repeat it** | `go run .` on Linux, Windows and Mac |
| **Date** | 25 December 2026 |
| **Next** | What pages still can't do, Firefox and Safari, and whether a page always says when it can't work. All of it is on [Go Web's board](https://github.com/gav4you/go-web/blob/main/lab/QUESTIONS.md) |

Go Web's own checks use one website, its demo. It has a search, a video, captions, a 3D model and notes,
and all of that works. This asks about the rest.

## Prediction

There are no numbers from before the first run, although the lab's first rule asks for them. The 42 things
were written down on 25 December 2026 while reading Go Web's package `web`, because each of them looked as
if it might fail. So the list isn't a sample of what websites do, and "30 of 42" says nothing about websites
in general.

## Test

`go run .` takes Go Web from commit `52701c2` and makes each page twice, with the same HTML: by hand in
JavaScript, and with page code in Go, as well as package `web` allows. Then it uses both in Chrome as a
visitor does, with real presses of the mouse and of keys, a second tab, Chrome's own autofill, and Back.
The pages are in [scenarios.mjs](scenarios.mjs) and [_pages](_pages).

**The page made by hand has to pass every check.** That shows that a browser can do it, and that the check
notices when it works.

Six test apps come from other people, who also wrote down what they have to do: four of the
[7GUIs](https://7guis.github.io/7guis/tasks/), [TodoMVC](https://todomvc.com/), and seven of the
[W3C's 30 patterns](https://www.w3.org/WAI/ARIA/apg/patterns/) such as tabs, menus and dialogs.

It needs Go 1.26 or newer, Git, Node.js 24 and Chrome, and takes about a minute.

## Result

| | Works | Fails | Refused |
|---|---|---|---|
| What a visitor does | 0 | 15 | |
| What a page shows | 0 | 7 | 3 |
| What a page sends and gets | 3 | 3 | |
| What happens to a page | 6 | 5 | |

| Test app | Checks that pass |
|---|---|
| 7GUIs: temperature converter, flight booker, list of names, spreadsheet with 2,600 cells | 16 of 16 |
| TodoMVC | 9 of 12 |
| 7 of the W3C's patterns | 12 of 13 |

[result.txt](result.txt) has all of them. These are the causes:

| Cause | What fails because of it |
|---|---|
| **Mistakes** in what page code already has | Saving more than 64 KB. A letter as a shortcut takes that letter out of every text field. Enter on a list also stops Enter on the buttons in it. Chrome's autofill, and the Enter that ends a Japanese word, count as Enter. A box that somebody used can't be ticked by the page. The cursor jumps to the end when a page corrects a text. A shape added to an SVG picture stays invisible. Programs that collect errors aren't told |
| **An event says too little** | Where somebody clicked. Which field of a form it was. All choices in a list. What is in a file. Text written in the page. How wide the window is. The address |
| **Page code can't say no** to what the browser does by itself | A menu for the right button. Dropping a card. A question before unsaved text is lost |
| **Nothing for it** in package `web` | Changing the address, so Back leaves the page. A canvas. POST, DELETE and headers, so nobody can sign in. Cookies. More rows at the end of a list. A field that the browser filled in by itself |
| **No clock, numbers or chance** in the library | The date, a stopwatch in a background tab, a price, a dice |
| **The page's code doesn't arrive,** and the page doesn't say so | Opened from the disk. In a frame with `sandbox`. Two clicks before the code is there |
| **One thing at a time** | A long calculation stops everything else |

What works although we doubted it: a page that the browser translated, a page that comes back from the
browser's memory, two tabs, 100,000 clicks without losing memory, a last word to the server when
somebody leaves, and 16 texts from strangers that try to run code.

Whatever is missing can be added today with an adapter, which is JavaScript written by hand. That is what
Go Web is meant to spare people.

To build the pages at all, this experiment needed [a program of its own](_build/main.go). Go Web's command
only builds its demo.

### Older browsers

This part was done once, by hand, with commit `0673984`. Go Web's own comparison pages, its demo and a counter ran in builds of
Chromium and Firefox from 2020 to 2023:

| Browser | |
|---|---|
| Chrome 93, 98 and 111, Firefox 102, 108 and 115 | The same as Go in all 478,473 cases of the comparison, and the demo works |
| Chrome 88, 90 and 92, Firefox 91 | Pages work, but page code can't read JSON, because `Object.hasOwn` and `at` are missing. The demo's search stays off |
| Chrome 83 | Nothing happens, and the visitor isn't told |

By the tables of [caniuse](https://caniuse.com/), about 1 in 100 visitors has a browser that is too old for
pages that read JSON. We didn't try Safari before 27, where the limit should be 15.4.

## What this doesn't show

- Firefox and Safari. Go Web's own checks use them for the demo, and these pages ran only in Chrome.
- Phones: a finger, a screen keyboard, a page that the phone throws out of its memory.
- People. A keyboard for Japanese and a screen reader do more than this test can imitate. The
  accessibility checker axe-core 4.14.1 finds no problem on the demo's pages, and that only covers what a
  program can see.
- The other 23 patterns of the W3C. From reading them, two can't be made for the same reasons as above: a
  splitter that is moved with the mouse, and an endless feed.
- How often websites need each of these. [Go Web's coverage page](https://github.com/gav4you/go-web/blob/main/lab/COVERAGE.md)
  uses Chrome's own statistics for that.

## What follows

To ask another version of Go Web, another browser, or only some of the pages:

```sh
go run . -goweb DIR            # DIR has the folder platform, up to go-web's commit 396d59d
go run . -chrome FILE
go run . -only "3 times 2.50"
```
