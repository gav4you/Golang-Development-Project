# Modules

## What we expected

Written down before the first run:

| | We expected |
|---|---|
| `go get` without a version, when the module has a version 2 | The newest version 1, and not a word about 2 |
| `go list -m -u all` tells about version 2 | No |
| `go install` of a program whose `go.mod` replaces a module | Refused |
| Two packages that need each other | Refused |
| The name of a private module reaches the public server | Yes, unless a setting forbids it |
| Modules that the 50 projects name themselves and that have a newer main version | 10 of 100 |
