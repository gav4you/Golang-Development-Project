# Desktop and mobile apps: no answer from the Go team

Go has nothing for windows, buttons or phones. Volunteers have built three good ways to make desktop programs. For phones there's a tool from the Go team that calls itself experimental.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project, and several exist | Read, not tested | None yet |

## 1. Who has this problem, and what does it cost them?

[12% of Go developers](https://go.dev/blog/survey2025) build programs with windows. How many would like to and chose another language isn't known, because the survey asks people who use Go.

- **A C compiler.** [Fyne](https://docs.fyne.io/started/quick/) needs one "to connect with system graphics drivers". [Gio](https://gioui.org/doc/install) needs none for Windows, and Apple's tools for a Mac. That's [another pain point](../c-libraries).
- **Phones.** The Go team's [gomobile](https://github.com/golang/mobile) "is experimental. Use this at your own risk", and "neither Google nor the Go team can provide end-user support".

## 2. What do they use today, and how good is that?

| | How it works | State |
|---|---|---|
| [Fyne](https://fyne.io) | Draws its own buttons, for desktop and phones | Version 2.8.4 of 6 December 2026, made by volunteers |
| [Gio](https://gioui.org) | Draws everything itself, for desktop, phones and browsers | Version 0.10 of September 2026 |
| [Wails](https://wails.io) | Shows a web page in a window. The page is written with JavaScript | Version 3.2 |

## 3. What is the smallest thing that would already help?

Wails with a page that's written in Go. [Go Web](https://github.com/gav4you/go-web) turns Go into the JavaScript of a page, so the two could fit together: one language for the whole program.

**First test.** Go Web's demo in a window of Wails, on Linux, Windows and Mac.

## 4. Which result would make us stop?

- The page needs JavaScript written by hand to talk to the rest of the program.
- Go Web isn't ready. It comes first.

## How sure this is

- We read the pages of these projects on 29 December 2026 and built nothing with them.
