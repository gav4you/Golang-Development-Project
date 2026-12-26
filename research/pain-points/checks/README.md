# Checks behind the pain-points page

[The page](../README.md)'s own measurements come from here. A test passes while Go behaves as the page says. If one fails, Go has changed and the page needs an update.

    go test -v ./...

This needs Go 1.27. If Node is installed, it confirms the JavaScript answers.

| File | Shows |
|---|---|
| [`javascript_test.go`](javascript_test.go) | Twelve questions that JavaScript and Go answer differently |
| [`request_test.go`](request_test.go) | A timeout that hides whether the request was sent, a retry that pays five times, a body that's read after `Do` returned |
| [`picture_test.go`](picture_test.go) | WebP pictures with wrong colours |
| [`plural_test.go`](plural_test.go) | Plural forms from 2017 |
| [`address_test.go`](address_test.go) | Internal addresses that look public |
| [`html_test.go`](html_test.go) | A template that fails halfway, and link attributes in another order |

## In the browser

    cd browser
    ./build.sh go1.27.5
    node sizes.js out/go1.27.5
    node browser.js out/go1.27.5

`sizes.js` prints what each program weighs. `browser.js` times how long a visitor waits for the button and shows what one panic does. It needs [Playwright](https://playwright.dev) with Chromium. To compare Go versions, build with `./build.sh go1.26.5`; to leave out Go 1.27's new JSON package, use `./build.sh go1.27.5 nojsonv2`.

[The results of 23 December 2026](results-2026-12-23.txt)
