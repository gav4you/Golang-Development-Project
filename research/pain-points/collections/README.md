# Collections: no set, no ordered map

Go has lists and maps. For everything else, people write their own: a set is a map with nothing in it, a map that remembers its order is a map and a list, and a queue by importance takes five methods. More types are on their way into Go.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team, and it's working on it | [Level 2](../../../lab/README.md#3-testing): we ran it here | Not needed |

## 1. Who has this problem, and what does it cost them?

Everybody, a little. In [50 popular projects](../popular-code), 49 make sets out of maps, in 12,959 places. 18 use Go's own queue by importance, `container/heap`, and 15 a package with more types.

| [Our test](checks/collections_test.go) | What happens |
|---|---|
| A text goes into a queue of numbers | It compiles, `go vet` is silent, and the program stops |
| 50 maps with the same four names | They come out in several orders |
| What two sets have in common | A loop by hand |

## 2. What do they use today, and how good is that?

- **`slices` and `maps`** have many functions for the two types that exist.
- **Packages.** `golang-lru` (8 of the 50 projects), `lo` (6), `golang-set` and `go-ordered-map` (2 each).
- **The Go team** accepted [sets, maps that keep an order, and a queue by importance](https://github.com/golang/go/issues/80590) on 4 November 2026 (147 votes). They are planned for Go 1.29.

## 3. What is the smallest thing that would already help?

Waiting. A new package would be out of date in a year.

**First test.** None. When Go 1.29 is there, count again how many projects still have sets made of maps.

## 4. Which result would make us stop?

- We have stopped: the accepted proposal is the answer.

## What we expected

Written down before the first run: a queue takes a value of the wrong type and stops the program, and a map comes out in more than one order. That's how it was.

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
