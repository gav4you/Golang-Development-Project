# Empty containers

## What we expected

Written down before the first run:

| | We expected |
|---|---|
| A program with `net/http`, built with the usual options, in a container with nothing else in it | Doesn't start: "no such file or directory" |
| The same, built without C | Starts |
| It asks for a page over HTTPS | "certificate signed by unknown authority", and not that the list of certificates is missing |
| It asks what time it is in Berlin | "unknown time zone Europe/Berlin", and not that the list of zones is missing |
| It makes a temporary file | An error |
| It asks for the type of a `.csv` file | None, and on an ordinary computer there is one |
| Projects of 50 with a container that begins with nothing (`FROM scratch`) | 8 |
| Projects of 50 with one that begins with Google's nearly empty one (`distroless`) | 8 |
