# Live reload of go-tailwind in real browsers

A small Go app that serves its stylesheet with `gotwdev` of [go-tailwind](https://github.com/gav4you/go-tailwind), and a script that drives a browser through its WebDriver: it saves stylesheets and templates, breaks and repairs them, restarts the app, goes back, opens eight tabs and sends a form. It runs in Firefox, Safari, Edge and Chrome on GitHub's computers, with [this workflow](../.github/workflows/tailwind-live-reload.yml).

To run it here, with a copy of go-tailwind in the folder `go-tailwind`:

    cd app && go mod tidy && go build -o ../live . && cd ..
    node live.mjs firefox ./live
