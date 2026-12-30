# Web servers without time limits

## What we expected

Written down before the first run:

| | We expected |
|---|---|
| 1,000 visitors who send half a request and then nothing, after five seconds | Go's server still holds all 1,000 |
| The same with a time limit of one second for the head of a request | None |
| Memory for each of them | 10 KB |
| Node's server, with its own defaults | Ends them after 60 seconds |
| Servers in the 50 popular projects that are built without a time limit for the head | 50 of 100 |
| Places that start a server in the short way, which has no place for a time limit | 60 in 25 projects |
| `go vet` | Says nothing |

Added before its first run:

| | We expected |
|---|---|
| 1,000 visitors who send the head of a request and half of its body, with a time limit only for the head | Go's server holds all 1,000 |
| The same with a time limit for the whole request | None |
