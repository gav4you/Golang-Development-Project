# Tailwind: a Go project needs Node for its stylesheet

Tailwind reads a project's files and writes the CSS for the classes that it finds. It runs on JavaScript. So a project in Go installs Node for one file, or downloads a program of 104 MB.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project | [Level 2](../../../lab/README.md#3-testing): we ran go4wind's own tests here | [go4wind](https://github.com/gav4you/go-tailwind) |

## 1. Who has this problem, and what does it cost them?

Teams that make their web pages with Go and style them with Tailwind. How many there are isn't known. 11 of [50 popular projects](../popular-code) use Tailwind, but all of these also use a JavaScript framework such as React, so they need Node anyway.

- **A second set of tools.** Node, its packages and their updates, for one step of the build.
- **[Tailwind's own program](https://github.com/tailwindlabs/tailwindcss/releases/tag/v4.3.5)** needs no Node, because it brings one along: 104 MB for Linux.
- **Three programs at once.** A [templ user describes](https://github.com/a-h/templ/issues/982) running Tailwind, templ and a live-reload tool side by side under a task runner.

## 2. What do they use today, and how good is that?

- **[go4wind](https://github.com/gav4you/go-tailwind)** is Tailwind 3 and 4 rewritten in Go. It reads the project's own `tailwind.config.js`, finds the classes in templ, `html/template` and Go files, serves the CSS from a Go web app and needs no Node. Its tests compare its CSS with the real Tailwind's byte for byte, and all of them passed here on 29 December 2026.
- **What's missing.** A first release. Projects that also use Sass still need a second tool.

## 3. What is the smallest thing that would already help?

go4wind's first release, so that `go tool` can install it.

**First test.** A templ project with a typical Tailwind config builds and reloads with only Go installed, and its CSS equals the real Tailwind's.

## 4. Which result would make us stop?

go4wind has a repository and [a board](https://github.com/gav4you/go-tailwind/blob/main/lab/QUESTIONS.md) of its own. This question is still open there.

## How sure this is

- We ran go4wind's tests on one Linux computer. We didn't build a project with it for this page.
- The 11 projects name Tailwind in a `package.json`. A project that uses Tailwind's own program without Node isn't among them.
