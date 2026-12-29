# Cancelling work

## What we expected

Written down before the first run:

| | We expected |
|---|---|
| Functions in the 50 popular projects that take a context | 20 of 100 |
| Places where a function has a context and begins a new one anyway | 2,000 in 45 projects |
| How many of 30 such places that we read are mistakes | 10 |
| Places where a function with a context sleeps, which can't be cancelled | 500 |
| A function with a context that sleeps, waits for a lock or reads from a pipe, after its caller has given up | It goes on, and `go vet` is silent |
