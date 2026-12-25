# EXP-052 Does Go Web ever give another answer than Go, without a message?

| | |
|---|---|
| **Question** | Does Go Web ever give another answer than Go, without a message? |
| **Answer** | Open |
| **Evidence** | … Level 0 to 5 as in the lab's README, such as "Level 2: one run on Linux" |
| **Decision** | … What do we keep, change or drop because of it? |
| **Repeat it** | `go run .` on Linux, Windows and Mac |
| **Date** | 25 December 2026 |
| **Next** | … The questions on the board that this leads to, such as Q-01 |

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

The case that has to fail is Go Web from before the repairs.

## Result

… What came out, with the raw output in a file next to this one. Failed runs belong here, too.

## What this doesn't show

… Where was it not tested, and what is a guess?
