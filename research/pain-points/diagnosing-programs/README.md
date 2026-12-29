# Diagnosing programs

(In work.)

## What we expected

Written down before the first run. A request takes 100 ms: 95 of them it waits for a lock, 5 it calculates.

| | We expected | It was |
|---|---|---|
| The CPU profile names the function that waits | No | |
| The profiles for waiting are on without a setting | No, both are empty | |
| With the setting, the block profile names it | Yes | |
| The trace shows it | Yes, but only somebody who opens it in a browser sees that | |
