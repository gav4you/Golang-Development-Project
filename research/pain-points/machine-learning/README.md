# Machine learning

(In work.)

## What we expected

Written down before the first run. Two tables of 1,024 by 1,024 numbers are multiplied, which is most of what a model does when it answers:

| | We expected | It was |
|---|---|---|
| Ordinary Go against Python with NumPy, on one core | 20 times as slow | |
| The same with all cores | 20 times as slow | |
