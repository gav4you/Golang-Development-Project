// Command programs turns pages of the Go Web Platform into programs for Node.js. Two are its own
// comparisons with Go: "conform" uses each part of the language once, and stops in every way that it
// knows, and "grid" tries every operation with the values that are most likely to go wrong. "places" is
// the page in _places. What Go says to it is written down, too.
package main

import (
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"

	"PLATFORM/emit"
	"PLATFORM/internal/conform/stops"
	"PLATFORM/out/places"
)

// conform writes down what each action of the page did, and what its state was afterwards. Only later
// versions of Go Web have start, which starts the page's packages.
const conform = `export default (page) => {
	const { state, browser, actions, event, take, start } = page;
	start?.();
	const show = (v) => typeof v == "bigint" ? v + "n" : typeof v == "number" ? (Object.is(v, -0) ? "-0" : Number.isFinite(v) ? v : String(v)) : typeof v == "function" ? "func" : !v || typeof v != "object" ? v : Array.isArray(v) ? v.map(show) : v instanceof Map ? ["map", ...[...v].map(([k, x]) => [show(k), show(x)])] : v.toJSON ? (v.toJSON()?.map(show) ?? null) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, show(x)]));
	const out = [];
	page.open(state, browser, { Data: "null", Saved: "", Blocked: false, Visit: "visit" });
	const step = (action) => {
		let why = "";
		try { action[1](state, browser, Object.assign(event(), { Name: action[0], OK: true })); } catch { why = "stopped"; }
		out.push([action[0], why, show(take()), why ? "" : show(state)]);
	};
	const stop = actions.find((a) => a[0] == "stop");
	for (const a of actions) if (a != stop && typeof a[1] == "function") step(a);
	for (let n = 1; n <= CASES; n++) { state.Count = n; step(stop); }
	process.stdout.write(JSON.stringify(out));
};`

// show writes down what page places says. An action that stops is the last line.
const show = `export default ({ state, browser, actions, event, start }) => {
	start?.();
	for (const [name, run] of actions)
		try { run(state, browser, Object.assign(event(), { Name: name })); } catch { state.Out += name + ": stopped\n"; }
	process.stdout.write(state.Out);
};`

func main() {
	if err := write(os.Args[1]); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

// write runs in the directory of the platform, where its command grid has left its page.
func write(dir string) error {
	grid, err := os.ReadFile("internal/grid/grid.js")
	if err != nil {
		return err
	}
	// The first difference is enough.
	const add = "found.different++;"
	if !strings.Contains(string(grid), add) {
		return fmt.Errorf("grid.js doesn't count differences any more as it did")
	}
	first := strings.Replace(string(grid), add, add+" throw Error(\"a difference\");", 1)
	for _, p := range []struct{ name, path, driver string }{
		{"conform", "PLATFORM/internal/conform/page", strings.Replace(conform, "CASES", strconv.Itoa(stops.Cases), 1)},
		{"grid", "PLATFORM/out/_grid", first},
		{"places", "PLATFORM/out/places", show},
	} {
		pattern := p.path
		if p.name == "grid" {
			pattern = "./out/_grid" // not a package that others can import
		}
		prog, err := emit.Load(".", pattern)
		if err != nil {
			return err
		}
		out, err := prog.Page(p.path, "Page", emit.Options{Mode: emit.Bundle, Readable: true, Browser: p.driver})
		if err != nil {
			return err
		}
		if err := os.WriteFile(filepath.Join(dir, p.name+".mjs"), []byte(out.Modules[0].Code), 0o644); err != nil {
			return err
		}
	}
	return os.WriteFile(filepath.Join(dir, "places.txt"), []byte(places.All()+"a float far below zero: stopped\n"), 0o644)
}
