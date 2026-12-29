# Trusting packages: many answers, and no hint which one is good

(In work.)

## What we expected

Written down before the first run. For 20 ordinary tasks we search on pkg.go.dev and look at the first ten results of each:

| | We expected | It was |
|---|---|---|
| Results that fewer than ten other packages use | 3 of 10 | |
| Results without a new version for two years | 4 of 10 | |
| Results that are marked as given up | 1 of 20 | |
| Searches whose first result is also the most used one | 10 of 20 | |
| Searches with a result that looks like the most used one and isn't, such as a copy of it | 5 of 20 | |
| Results with a known hole that nobody has repaired, added after a first look at two packages | 1 of 50 | |

And before we asked [deps.dev](https://deps.dev), which knows for most modules whether their repository was archived, which means that its owner has closed it:

| | We expected | It was |
|---|---|---|
| Of the modules that the [50 popular projects](../popular-code) name themselves, archived | 5 of 100 | |
| Popular projects with at least one of them | 40 of 50 | |
| Of these archived modules, marked as given up on pkg.go.dev | 1 of 8 | |
