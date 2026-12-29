# Generics: what generic code still can't say

Since Go 1.18, one function can work for many types. It may only do what all of those types can do in the same way, and there is no way to treat one of them differently. Popular code hardly uses it: 0.5% of the functions in 50 projects are generic.

| Who can end it | How sure we are | Project |
|---|---|---|
| The Go team | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

People who write packages for others, more than those who use them. Go 1.27 brought [methods with type parameters](https://github.com/golang/go/issues/77273), the request with the most votes of all (965). This is what the compiler still refuses:

| What the code wants | Where the request stands |
|---|---|
| Treat texts in one way and everything else in another | [497 votes](https://github.com/golang/go/issues/45380), on hold |
| Read a field that all allowed types have | [163 votes](https://github.com/golang/go/issues/51259), on hold since 2022 |
| Allow "a text, or anything that can print itself" | Refused by the rules for constraints |
| Put a generic method into an interface | ["We don't know how to implement"](https://github.com/golang/go/issues/77273) that efficiently |
| Return `nil` for "nothing found" | Needs a variable of that type first |
| Compare two values with `==` | Only if the constraint says `comparable` |
| Leave out a type that is clear from the left side | It has to be written |
| Let the caller choose the size of a grid | Not possible |

**It can be slower.** Finding the least of 1,000 values takes 2.4 to 2.9 µs if the method is called through a type parameter, and 0.4 to 0.9 µs if the type is known. The compiler makes one version for all pointers, and that one has to look the method up at every call.

## 2. What do they use today, and how good is that?

- **`any(v).(type)`** treats one type differently. It works, and the compiler no longer checks it.
- **A function as an argument** in place of a method: `slices.SortFunc` does that, and it's fast.
- **Generated code** for each type.

## 3. What is the smallest thing that would already help?

For speed: a list of the generic functions in a program that spend time looking up methods. For everything else, only a change to the language helps.

**First test.** The benchmarks of the 50 projects: how much of their time goes into such calls?

## 4. Which result would make us stop?

- Less than 1% of the time. With 0.5% of all functions being generic, that's what we expect today.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| Functions that are generic | 3 of 100 | 0.5 |
| Calling a method through a type parameter | Twice as slow | 3 to 6 times |

## How sure this is

- [The checks](checks) ran on one Linux computer with Go 1.27.5: [their output](checks/results-2026-12-29.txt).
- The benchmark is a bad case: the method does next to nothing, so the call itself is most of the work.
