# Dependency updates: a version that is one minute old

Among 50 popular projects, the middle one depends on 150 modules. Each of them has new versions. Some repair a hole, and one may bring one. `go get` takes the newest version at once, also if it was published a minute ago, and says nothing about its age.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team for the waiting time, a project for the rest | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

[15% of Go developers](https://go.dev/blog/survey2025) name updates for security among their three largest frustrations, and 8% known holes in what they run.

In the [popular projects](../popular-code), the middle one names 52 modules itself, and these bring the others. 12 of the 50 have put another module in the place of one.

| [What we did](checks/updates_test.go) | What Go does |
|---|---|
| Asked for a module whose newest version is a minute old | Takes it, without a word about its age |
| Asked for a newer app | Also changes a module that the app needs |
| Used one small package of a module | Also lists what its other packages need. The program doesn't get larger |

**Why the age matters.** Sometimes a stranger takes over a package and publishes a bad version. Of [ten such attacks](https://blog.yossarian.net/2025/11/21/We-should-all-be-using-dependency-cooldowns) in several languages, eight were over in less than a week. Whoever had waited a week was safe from these. Go's own [list of versions](https://sum.golang.org) makes sure that everybody gets the same version, and not that it's a good one.

## 2. What do they use today, and how good is that?

- **[govulncheck](https://pkg.go.dev/golang.org/x/vuln/cmd/govulncheck)** reports known holes, and only those that the program can reach. A finding that doesn't matter [can't be silenced](https://github.com/golang/go/issues/61211) (63 votes).
- **Dependabot** proposes updates on GitHub. [Since July 2026](https://github.blog/changelog/2026-07-14-dependabot-version-updates-introduce-default-package-cooldown/) it waits three days, except for repairs of holes.
- **A waiting time in Go itself** is [an open request](https://github.com/golang/go/issues/76485) with 83 votes. It's on hold, because the Go team wants to try it in its server for modules first.

## 3. What is the smallest thing that would already help?

A small server between the go command and the internet that hides versions younger than a few days, unless they repair a known hole. The go command needs one setting for it, `GOPROXY`.

**First test.** The server hides our version from a minute ago, and lets a repair through.

## 4. Which result would make us stop?

- The Go team's own server gets this setting.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| A version from a minute ago is taken | Yes, without a word | Yes |
| What other packages of a module need is listed, and isn't in the program | Yes | Yes |
| `go get -u` changes modules that nobody asked for | Yes | Yes |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5, with modules that we made for them: [their output](checks/results-2026-12-29.txt).
