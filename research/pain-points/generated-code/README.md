# Generated code

## What we expected

Written down before the first run:

| | We expected |
|---|---|
| Lines of Go in the 50 popular projects that a program wrote | 25 of 100 |
| Projects of 50 with such files | 40 |
| Projects of 50 that name the command for it in a file (`//go:generate`) | 35 |
| The source changes, and nobody runs the command again | The old file still compiles, and `go build`, `go vet` and `go test` say nothing |
