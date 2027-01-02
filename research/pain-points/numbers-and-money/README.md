# Numbers and money: wrong results without a word

A number in Go that gets too large starts again from the other end. One that doesn't fit into a smaller type loses its front part. And there's no type for money: 0.10 added ten times isn't 1.00. The program goes on with all of these results.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project for money, the Go team for the rest | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

Everybody who counts something that can grow, and everybody who handles money.

| [What the program does](checks/testdata/mistakes/main.go) | Go's answer |
|---|---|
| Puts 5,000,000,000 followers into 32 bits | 705,032,704 |
| Takes 4 from 3, in a type without negative numbers | A number with 20 digits |
| Turns the lowest number around | The same number, still negative |
| Adds one to the highest number | A negative number |
| Adds 0.10 ten times | Not 1.00 |
| Rounds 2.675 to two places | 2.67 |

`go vet` is silent about all of them.

| In [50 popular projects](../popular-code) | |
|---|---|
| Conversions that can change a number | 12,646, in all 50 |
| Fields that keep money in a float, by their name | 150, in 8 projects |

## 2. What do they use today, and how good is that?

- **Cents.** Many programs keep money as a whole number of cents. That works until somebody needs a rate, a share or another currency: the yen has no cents, and the dinar has a thousand.
- **[shopspring/decimal](https://github.com/shopspring/decimal)** is the usual package, and 1 of the 50 projects uses it. [govalues/decimal](https://github.com/govalues/decimal) says that it's faster, and has 19 digits at most.
- **`big.Rat`** in the standard library is exact, and shows 1.10 as `11/10`.
- **The language.** Requests for [numbers with 128 bits](https://github.com/golang/go/issues/9455) (279 votes) and for [decimal numbers](https://github.com/golang/go/issues/19787) (174) are open. A Go maintainer on the second: "I really don't know what is going to happen."
- **Linters.** `gosec` in [golangci-lint](https://golangci-lint.run/docs/linters/) reports conversions that can overflow.

## 3. What is the smallest thing that would already help?

A type for an amount with its currency, which refuses to add euros to dollars, knows how many places each currency has, and shares 10.00 among three people without losing a cent. It could be built on one of the two packages.

**First test.** Its results against Python's `decimal` for a million random sums, rates and shares, and against the [ISO list](https://www.six-group.com/en/products-services/financial-information/data-standards.html) of currencies.

## 4. Which result would make us stop?

- One of the packages that exist passes the same test.
- One wrong cent that we can't explain.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| Wrong results without a message | All | All six |
| Projects that keep money in a float | 5 of 50 | 8 |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- We found the fields for money by names such as "price" and "cost". Some of them are estimates, for which a float is fine.
- We haven't tested the packages.
