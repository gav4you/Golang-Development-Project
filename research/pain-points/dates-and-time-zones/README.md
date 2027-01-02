# Dates and time zones: a day isn't 24 hours

Go has one type for a moment in time, and it's a good one. It has none for a date, a time of day or "one month". So people build these from moments and hours, and that goes wrong at the end of a month and on two nights each year.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

Everybody who plans something for people: appointments, bills, posts, reminders.

| [The question](checks/dates_test.go) | Go's answer | What people mean |
|---|---|---|
| 31 January and a month | 3 March | 28 February |
| 29 February and a year | 1 March | 28 February |
| Tomorrow at noon, as 24 hours, when the clocks change | 13:00 | 12:00 |
| Half past two, in the night without it | 3:30 | An error |
| 30 February | 2 March | An error |
| A birthday, seen from New York | The day before | The same day |
| The layout `YYYY-MM-DD` | `YYYY-MM-DD` | 2026-12-29 |
| "One day" as a duration | An error | One day |
| `"2026-12-29"` from JSON | An error | The date |

In [50 popular projects](../popular-code), 24 add days as 24 hours, in 203 places. For a time limit that's fine, for an appointment it isn't. The layouts are fine: we found no wrong one among 2,526.

**Every computer has its own list of time zones.** Go's list and the one in Node 22.24 differ in 1 of 418 zones for the years 2024 to 2030: Cuba, for 133 days from 1 November 2026. On a computer without a list, as in a small container, Go says `unknown time zone Europe/Berlin`. A program that goes on with UTC then is two hours off in summer.

## 2. What do they use today, and how good is that?

- **`AddDate`** in place of 24 hours. It gets noon right, and 31 January wrong.
- **`time/tzdata`** puts the list into the program, about 450 KB of it. The list is then as old as the program.
- **[civil](https://pkg.go.dev/cloud.google.com/go/civil)**, from Google, has a date and a time of day. It has no months or durations.
- **The language.** Requests for [dates without a time](https://github.com/golang/go/issues/19700) (74 votes, on hold) and [durations in the international form](https://github.com/golang/go/issues/32313) are open.
- **JavaScript** has solved this. [Temporal](https://tc39.es/proposal-temporal/docs/) became part of the language in 2026, and Chrome and Firefox have it. We found no version of it for Go.

## 3. What is the smallest thing that would already help?

Temporal's rules in Go: a date, a time of day, a time in a zone and a duration with months, and an error where people expect one. Its designers have thought about these questions for years, and its [test cases](https://github.com/tc39/test262/tree/main/test/built-ins/Temporal) are public.

**First test.** Temporal's own test cases for dates and durations, in Go.

## 4. Which result would make us stop?

- A package passes them already.
- The Go team accepts a type for dates.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| 31 January and a month | 3 March | 3 March |
| Zones that differ between Go and Node | At least one | One |
| Projects that add days as 24 hours | 20, in 60 places | 24, in 203 places |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- We haven't read the 203 places. Most are probably time limits.
