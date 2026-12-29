# The garbage collector

## What we expected

Written down before the first run:

| | We expected |
|---|---|
| The longest time in which the whole program stands still | Under 1 ms |
| Share of the processor that the collector takes, with 5 million small things in memory | 25% |
| The same data in one piece, without pointers | 3% |
| The slowest of 1,000 requests against the middle one, with the 5 million | 10 times as long |
| Memory that the program takes against what it needs | 2 times |
| Projects of 50 that set the collector by hand (`SetGCPercent`, `SetMemoryLimit`) | 15 |
| Projects of 50 that start it by hand (`runtime.GC`, `FreeOSMemory`) | 20 |
