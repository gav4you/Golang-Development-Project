# Editor: large projects make it slow

Go's help in the editor comes from one program, gopls. It knows the whole project: it completes names, finds uses and renames things. In a large project it takes long and needs a lot of memory.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team, which makes gopls | Read, not tested | None yet |

## 1. Who has this problem, and what does it cost them?

10% name a slow editor among their top three frustrations in the [Go team's survey](https://go.dev/blog/survey2025), and 6% missing functions.

The reports are about large projects. In 2022, the Go team called the memory of gopls [a known and difficult problem](https://github.com/golang/go/issues/54268). In 2023, version 0.12 [stopped keeping everything in memory](https://go.dev/blog/gopls-scalability) and made that much better.

## 2. What do they use today, and how good is that?

- **Opening a part** of the project in place of all of it.
- **GoLand** has its own engine for all of this and costs money.
- **gopls** gets new functions with every version. The notes for [0.23](https://go.dev/gopls/release/v0.23.0) say nothing about speed or memory.

## 3. What is the smallest thing that would already help?

Numbers that anybody can repeat: how long do the ten most used functions take in the 50 popular projects, and how much memory does gopls need for each?

**First test.** Those numbers for three of them: a small one, a middle one and Kubernetes.

## 4. Which result would make us stop?

- In the middle project, everything takes less than a tenth of a second. Then only a few very large projects have this problem.

## How sure this is

- This page is made from reading alone. We found no measurements from 2026.
