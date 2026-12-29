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

Added later that day, also before their first run:

| Question | We expect |
|---|---|
| How often does a function hand out a pointer variable as an `error`, which isn't nil then even if the pointer is? | 30 places in 15 projects |
| How many wrappers around an `http.ResponseWriter` lose the ability to send at once? | Half of 80 |
| How often is a day taken for 24 hours when it's added to a time? | 60 places in 20 projects |
| How many columns does a program read by hand from one row of a database? | 5 |
| How many projects change a variable of another package? | 25 of 50 |
| How many projects make sets out of maps? | All |
| How many projects have a part in TypeScript, Vue or Svelte, and how many use Tailwind? | 25 and 10 of 50 |
| How many projects set up a linter, and how many need a tool such as Make to build? | 35 and 42 of 50 |
| How many projects test with the race detector, and how many change the time limit of tests? | 35 and 25 of 50 |
| How many projects switch C off when they build? | 35 of 50 |

And one more, before its first run:

| Question | We expect |
|---|---|
| How many comments above a function or a type begin with the name of another one in the same package, as after copying it? | 300 in 35 projects, and of 30 that we read, 25 are mistakes |
