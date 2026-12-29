# Plugins: they barely work anywhere

Go can build a piece of a program that another one loads while it runs. It works on 14 of the 47 systems that Go builds for, and Windows isn't one of them. The plugin and the program must have been built with the same version of Go, the same options and the same versions of all packages.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team, and other ways exist | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

Programs that others extend: editors, servers, games. [Plugins for Windows](https://github.com/golang/go/issues/19282) have 470 votes. A Go maintainer answered there: "They barely work anywhere."

- **Systems.** Of the eight that the Go team supports first, the two with Windows refuse to build one.
- **The same options.** We built the same plugin once more with `-trimpath`, and the program refused it: `plugin was built with a different version of package internal/goarch`.
- **No way back.** A plugin [can't be unloaded](https://pkg.go.dev/plugin).

Of the [50 popular projects](../popular-code), one uses this. Eight took another way.

## 2. What do they use today, and how good is that?

- **A second program** that the first one starts and talks to. [go-plugin](https://github.com/hashicorp/go-plugin), from HashiCorp, does that for Terraform and Vault. A plugin that crashes doesn't take the program with it, and each call costs a trip to another process.
- **WebAssembly.** [wazero](https://wazero.io) runs it inside the program, on every system and without C.
- **A scripting language.** [goja](https://github.com/dop251/goja) runs JavaScript, and [yaegi](https://github.com/traefik/yaegi) runs Go itself.

We haven't compared them.

## 3. What is the smallest thing that would already help?

A comparison. The same small plugin in all four ways: how long does a call take, how large does the program get, on which systems does it run, and what happens when the plugin crashes?

**First test.** That comparison, on Linux, Windows and a Mac.

## 4. Which result would make us stop?

- One of them is good enough for each kind of program. Then a page that says which is all that's needed.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| First supported systems that can load plugins | 3 of 7 | 6 of 8 |
| A plugin that was built with other options | Refused | Refused |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt). For the 47 systems, we asked Go whether it would build a plugin. We ran one only on Linux.
