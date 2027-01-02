# HTTP/3: Go's own web server doesn't speak it

HTTP/3 is the newest version of the web's protocol. Browsers and large websites use it, above all on phones with a weak connection. Go's `net/http` stops at HTTP/2.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team, and it's working on it | Read and counted, not tested | Not needed |

## 1. Who has this problem, and what does it cost them?

Websites with visitors on phones. The [request](https://github.com/golang/go/issues/32204) is from 2019 and has 382 votes. A Go maintainer wrote there in 2020: "I think it's clear that Go must support HTTP/3."

Behind a proxy such as Caddy, nginx or a content delivery network, a Go program doesn't need it. The proxy speaks HTTP/3 with the visitor and HTTP/1.1 or 2 with the program.

## 2. What do they use today, and how good is that?

- **[quic-go](https://github.com/quic-go/quic-go)** has HTTP/3 for servers and clients, and follows the interfaces of `net/http`. 7 of the [50 popular projects](../popular-code) use it, Caddy and Traefik among them.
- **In Go itself**, the work is under way: the code is in `golang.org/x/net`, in a [folder for internal use](https://pkg.go.dev/golang.org/x/net/internal/http3). The [notes for Go 1.28](https://tip.golang.org/doc/go1.28) don't mention it.

## 3. What is the smallest thing that would already help?

Nothing new. quic-go is there, and Go's own version comes.

**First test.** None planned.

## 4. Which result would make us stop?

- We don't start: two good answers are there or on their way.

## How sure this is

- This page is made from reading and from [the count](../popular-code). We measured neither quic-go nor a proxy.
