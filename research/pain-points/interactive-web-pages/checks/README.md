# What a Go program weighs in the browser

    ./build.sh go1.27.5
    node sizes.js out/go1.27.5
    node browser.js out/go1.27.5

`sizes.js` prints what each program weighs. `browser.js` times how long a visitor waits for the button, and shows what one panic does. It needs [Playwright](https://playwright.dev) with Chromium. To compare Go versions, build with `./build.sh go1.26.5`. To leave out Go 1.27's new JSON package, use `./build.sh go1.27.5 nojsonv2`.

[The results of 23 December 2026](../../checks/results-2026-12-23.txt)
