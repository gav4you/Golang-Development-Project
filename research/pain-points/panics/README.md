# Panics

## What we expected

Written down before the first run:

| | We expected |
|---|---|
| A panic in a goroutine that a web request has started | The whole program ends, and every other visitor loses the answer |
| A panic in the request's own function | The server goes on, and this visitor gets no answer at all, not even an error page |
| Five common ways to panic, and how many `go vet` finds | None |
| Goroutines in the 50 popular projects that start with a function which catches a panic | 10 of 100 |
| Places in the 50 projects that call `panic` themselves | 4,000 in 48 projects |
| Places that call `recover` | 500 in 40 projects |
