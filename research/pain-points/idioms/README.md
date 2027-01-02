# Idioms: what good Go looks like

This is the loudest complaint about Go: 33% say that following its best practices is among their top three frustrations. Go has few rules and leaves the rest to taste. The official guide to good Go, Effective Go, is from 2009.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team, because people ask for an official answer | Read and counted, not tested | None yet |

## 1. Who has this problem, and what does it cost them?

The [Go team's survey](https://go.dev/blog/survey2025) says that the people who are most frustrated by this look for official guidance, and for tools that enforce it. How to lay out a project comes up every year. One answer: "It's hard to figure out what are good idioms. Especially since the core team doesn't keep Effective Go up-to-date."

The [50 popular projects](../popular-code) don't agree on a layout either:

| Folder | Projects of 50 |
|---|---|
| `cmd` for the programs | 36 |
| `internal` for what others can't use | 33 |
| `pkg` for what they can | 15 |

29 of them have set up a linter, each with rules of its own.

## 2. What do they use today, and how good is that?

- **[Effective Go](https://go.dev/doc/effective_go)** says itself that it hasn't been updated much since 2009. A request to freeze it and start something new has [130 votes](https://github.com/golang/go/issues/28782). It came from Rob Pike, one of Go's makers.
- **[Organizing a Go module](https://go.dev/doc/modules/layout)** is the official page about layout. It recommends `internal` and `cmd`, and doesn't mention `pkg`.
- **[Google's style guide](https://google.github.io/styleguide/go/)** is thorough. It was written for Google, and says nothing about layout.
- **`go fix`** rewrites old code to use newer parts of Go, since Go 1.26.
- **[100 Go Mistakes](https://100go.co)** says what not to do.

## 3. What is the smallest thing that would already help?

What popular projects really do, as numbers: for each question of taste, how many of 50 or 500 projects do it which way, with a link to a good example. Nobody has to believe an opinion then. [Our count](../popular-code) is a start.

**First test.** Take the 20 questions that new Go developers ask most. For how many does the count give a clear answer, 80 of 100 projects or more?

## 4. Which result would make us stop?

- Fewer than 5 of the 20.
- The Go team starts a new guide.

## How sure this is

- The percentages are from people who already use Go. Those who left because of this aren't among them.
- We counted folders by their name, at the top of each project.
