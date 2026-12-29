# Internal addresses that look public

A server that fetches an address for its users, for a preview or a webhook, must not fetch from its own network. Otherwise a stranger reads what only the server may see. Go has the questions "is this address private?" and a few others. They miss six of the ten kinds of address that we tried.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project, and good ones exist | [Level 2](../../../lab/README.md#3-testing): we ran it here | Not needed |

## 1. Who has this problem, and what does it cost them?

Every server that fetches what a user typed. 21 of the [50 popular projects](../popular-code) ask `IsPrivate`, in 80 places.

| Address | What it is | All of Go's questions together |
|---|---|---|
| 10.0.0.1 | Private | Find it |
| 127.0.0.1 | The computer itself | Find it |
| 169.254.169.254 | Where cloud servers keep their keys | Find it |
| fd00::1 | Private | Find it |
| 0.1.2.3 | This network | Miss it |
| 100.64.0.1 | Shared by a provider, also used by Tailscale | Miss it |
| 192.0.0.1 | Protocols | Miss it |
| 198.18.0.1 | Speed tests of networks | Miss it |
| 240.0.0.1 | Kept free | Miss it |
| 64:ff9b:1::1 | Translation between IPv4 and IPv6 | Miss it |

IANA's lists for [IPv4](https://www.iana.org/assignments/iana-ipv4-special-registry/iana-ipv4-special-registry.xhtml) and [IPv6](https://www.iana.org/assignments/iana-ipv6-special-registry/iana-ipv6-special-registry.xhtml) mark all ten as not reachable from the internet. Go's documentation says that `IsPrivate` "should not be used for access control".

## 2. What do they use today, and how good is that?

- **[ssrf](https://pkg.go.dev/code.dny.dev/ssrf)** follows IANA's lists by itself and looks at the address at the last moment, when the connection is made. That matters, because a name can lead to another address a second later.
- **[safeurl](https://github.com/doyensec/safeurl)**, from a security company, is a web client with the same checks.

We haven't tested them.

## 3. What is the smallest thing that would already help?

People have to know. A checker could point at every `IsPrivate` that decides about a connection, and name a package that does it right.

**First test.** The two packages against our ten addresses, and against a name that changes its address between two questions.

## 4. Which result would make us stop?

- Both pass. Then a page that says so is enough.

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- We haven't looked at what the 80 places decide.
