# XML and HTML: what Go reads and writes again is different

A program that opens a document, changes one thing and saves it should leave the rest alone. With Go's `encoding/xml` it doesn't: prefixes disappear, and names that nobody wrote turn up. Office files, SOAP services and signed documents don't survive that.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

24 of the [50 popular projects](../popular-code) use `encoding/xml`. It's the format of invoices, banks, public offices, feeds, and Word and Excel files.

| Read | Written again, without a change |
|---|---|
| `<note><to>Ana</to></note>` | The same |
| `<br/>` | `<br></br>` |
| `<s:Body xmlns:s="urn:x">` | `<Body xmlns="urn:x" xmlns:_xmlns="xmlns" _xmlns:s="urn:x">` |
| `<a xmlns:l="urn:l" l:href="b">` | `<a xmlns:_xmlns="xmlns" _xmlns:l="urn:l" xmlns:_="urn:l" _:href="b">` |
| `<![CDATA[1 < 2]]>` | `1 &lt; 2` |
| `<p class='x'>` | `<p class="x">` |

- **It was a security problem.** Signed documents could be changed without breaking the signature: [CVE-2020-29509](https://nvd.nist.gov/vuln/detail/CVE-2020-29509) and two others. A [safe mode](https://github.com/golang/go/issues/43168) for Go's own package was proposed and declined in 2022.
- **Requests** for [short empty elements](https://github.com/golang/go/issues/21399) (54 votes) and for [right prefixes](https://github.com/golang/go/issues/13400) (42) are open. On the second: "Unfortunately we don't have a plan for how to do that without breaking existing working programs."
- **Old documents** that aren't in UTF-8 are refused, unless the program brings a function for that.
- **Speed.** 8 MB with 100,000 books take 254 to 271 ms into Go's structs. Python builds a whole tree from it in 104 to 128 ms.
- **HTML.** Go's `golang.org/x/net/html` reads as browsers do. It writes the attributes of links in another order: `href` moves behind `class`.

## 2. What do they use today, and how good is that?

- **[etree](https://github.com/beevik/etree)** has a document as a tree that can be changed. Its page doesn't say whether prefixes stay.
- **[nbio/xml](https://github.com/nbio/xml)** is Go's own package with prefixes that stay, if the struct names them.
- **libxml2** is the C library that most other languages use. It needs [a C compiler](../c-libraries).

We haven't tested these. 2 of the 50 projects use another package for XML.

## 3. What is the smallest thing that would already help?

A reader and a writer that give back the same bytes, if nothing was changed. Everything else can be built on top of that.

**First test.** The W3C has [a test suite for XML](https://www.w3.org/XML/Test/) with over 2,000 files. Each one is read and written again, and has to come out the same, byte for byte. Those that are broken on purpose have to be refused.

## 4. Which result would make us stop?

- etree or another package passes that test.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| Prefixes | Lost | Lost, and names that nobody wrote |
| Speed against Python | 5 times as slow | 2 to 3 times |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
