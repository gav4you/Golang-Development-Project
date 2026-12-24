# Landing page test — 24 December 2026

Evidence status: run on Linux amd64 with Go 1.27.5 and Chromium 159, at commit 205ec32. Nothing in this repository was changed for it.

The question: how much of a real landing page, with three switchable examples and a seven-question form, can the engine in `archives/kits/Go_Web_MSI_Claude_Code_v0.1.zip` (`baseline/build.go`) build today?

**Answer: one button.** The rest was built with ordinary Go on the server and no browser script.

## What worked

- `go run smoke.go` passes on Go 1.27.5: `cues`, `cuesinit` and the rejected `go` statement, with opening sizes of 466 and 4,331 bytes, the same as recorded for Go 1.27.3 and 1.27.4.
- A small package with `Open` and `Play` compiled in `bundle` mode to 363 bytes of JavaScript. **It ran in a real browser**, which the kit's own check leaves open: `Open` ran on load, `Play` ran on the click, and its text appeared. There were no script errors, also under `script-src 'self'`, and with the script inside the page.
- In `auto` mode the compiler kept one file when splitting saved nothing (217 bytes split, 213 bundled).

## Where it stopped

Each line is a separate small program. All failed before anything was written, with the message shown.

| Go code | Message |
|---|---|
| A function with a parameter, `func Show(task string) string` | `unsupported *ast.FuncDecl` |
| `if plan == ""` | `unsupported *ast.IfStmt` |
| `plan = "50"`, a plain assignment (`+=` works) | `unsupported *ast.AssignStmt` |
| `import "strings"` | `only local Go packages` |

Reading the code shows more limits:

- The only type is `string`.
- The page is fixed: the script takes the first `<button>` and the first `<output>` of the document. A page can have one action, and Go code can't read a field or send a request.
- The module must be called `example.org/div13`, and the page's package `course`.

So the form's checks, switching between examples and sending the answers can't be written for it yet.

## Using it from another project

The repository has no `go.mod` and the engine is inside a zip, so it can't be imported. This worked: `go mod download` of a fixed commit, then take `build.go` out of the zip, build it and run it from `go generate`. Go's public proxy answered 404 for the module, so the download needed `GONOSUMDB` and `GONOPROXY` for this path.

## What a page like this needs next, in order

1. `if`, plain assignment, `bool`, and functions with parameters.
2. Handlers bound to an element by its id, more than one per page.
3. Reading and setting a form field.
4. A request to the server with a result and an error.
5. The engine as an ordinary Go package in the repository, so that a project can import it at a version.

With 1 to 3, the form's checks could be the same Go code in the browser and on the server.

## Not tested

Other kits in `archives/`, `auto` mode with a real split in a browser, other browsers, phones, and speed.
