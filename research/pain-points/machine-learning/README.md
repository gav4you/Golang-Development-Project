# Machine learning: Go serves the models, and others run them

A model spends most of its time multiplying large tables of numbers. The libraries that Python uses do that with the vector instructions of the processor, or on a graphics card. Ordinary Go code uses neither, and took 14 to 34 times as long in our test.

| Who can end it | How sure we are | Project |
|---|---|---|
| A project, and one exists | [Level 2](../../../lab/README.md#3-testing): we ran it here | None yet |

## 1. Who has this problem, and what does it cost them?

[11% of Go developers](https://go.dev/blog/survey2025) build models, agents or tools for them, and 9% name AI systems among their three largest frustrations. 66% don't use such functions in their programs at all.

| [Two tables of 1,024 by 1,024 numbers](checks/multiply_test.go) | Ordinary Go | Python with NumPy |
|---|---|---|
| One core | 389 to 493 ms | 12 to 18 ms |
| Four cores | 123 to 182 ms | 4.5 to 8.8 ms |

A program that only asks a model over the network doesn't have this problem. A program that runs one itself does.

## 2. What do they use today, and how good is that?

- **C++ does the numbers.** [Ollama](https://github.com/ollama/ollama), which runs models on people's own computers, is written in Go and leaves the calculating to llama.cpp and MLX.
- **[GoMLX](https://gomlx.github.io/docs/backends/)** builds and trains models in Go. It can calculate in plain Go, with vector instructions, and with a C++ library on graphics cards.
- **[onnxruntime_go](https://github.com/yalue/onnxruntime_go)** runs finished models with a C++ library, which has to be there.
- **Vector instructions in Go itself** come with [Go 1.28](https://tip.golang.org/doc/go1.28), which is planned for February 2027.

We haven't tested any of them.

## 3. What is the smallest thing that would already help?

A small model that a Go server runs itself, without C and without a graphics card, such as one that finds similar texts.

**First test.** The same two tables with GoMLX in plain Go, and with the new package of Go 1.28.

## 4. Which result would make us stop?

- GoMLX comes within 3 times of NumPy. Then it's the answer, and another project isn't needed.

## What we expected

Written down before the first run:

| | We expected | It was |
|---|---|---|
| Ordinary Go against NumPy, on one core | 20 times as slow | 22 to 34 times |
| The same with all cores | 20 times as slow | 14 to 28 times |

## How sure this is

- [The checks](checks) ran five times on one Linux computer with four cores, Go 1.27.5 and NumPy 2.5.3: [their output](checks/results-2026-12-29.txt).
- We multiplied tables. We didn't run a model.
