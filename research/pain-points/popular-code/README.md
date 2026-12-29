# How often do Go's pain points turn up in popular code?

## Prediction

Written down on 29 December 2026, before the first run on any of the projects:

| Question | We expect |
|---|---|
| How much of the code checks an error? | 12 of 100 lines, and half of the checks hand the error on as it is |
| How often is an error dropped without a word? | 4 times in 1,000 lines |
| How many files import `fmt`? | 45 of 100 |
| How many formats use only `%s`, `%d`, `%v`, `%q` and `%w`, without a width or a flag? | 85 of 100 |
| How many interfaces have at most three methods? | 60 of 100 |
| How many type assertions can panic? | 40 of 100 |
| How many switches over an enum have no `default` and forget a value? | 25 of 100 |
| How many functions are generic? | 3 of 100 |
| How many projects have a struct tag with a mistake? | 5 of 50 |
| How many projects keep money in a float? | 5 of 50 |
| How many projects have a time layout with month and day mixed up, or another strange one? | 3 of 50 |
| How many projects make web requests without a time limit? | 25 of 50 |
| How many other modules does the middle project need? | 60 of its own choice, and 200 with those that they need |
| How many exported functions and types have no comment? | 35 of 100 |
