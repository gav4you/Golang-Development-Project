# Dependency updates

(In work.)

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| A version that was published a minute ago is taken by `go get` | Yes, without a word | |
| A program that imports one package of a module also gets the modules that only other packages of it need | Yes, in `go.sum`, and not in the program | |
| `go get -u` changes modules that nobody asked for | Yes | |
