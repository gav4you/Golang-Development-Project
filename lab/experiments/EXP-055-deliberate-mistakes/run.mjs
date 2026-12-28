// Puts each mistake into the JavaScript that the Go Web Platform adds to pages for Go's own operations,
// one at a time, and sees whether the platform's comparisons with Go notice. If they don't, and a page
// could be wrong, it also asks the page in _places.
//
//	node --expose-internals run.mjs PLATFORM FOLDER
import { execFile } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { mistakes } from "./mistakes.mjs";

const [, , platform, folder] = process.argv;
const own = ["conform", "grid"];
const programs = Object.fromEntries([...own, "places"].map((name) => [name, readFileSync(join(folder, name + ".mjs"), "utf8")]));

// run returns what a program says, or how it ended. A program that needs more than ten times as long as
// without a mistake counts as one that never ends, and is stopped. A mistake that only makes something
// slower needs up to four times as long. One that fills the memory ends at 1.5 GB.
const limit = {};
const run = (name, file) => {
	const args = name == "grid" ? [fileURLToPath(new URL("grid.mjs", import.meta.url)), file, join(folder, "go.json")] : [file];
	return new Promise((yes) => execFile(process.execPath, ["--max-old-space-size=1500", ...args], { timeout: limit[name], killSignal: "SIGKILL", maxBuffer: 1 << 27 }, (e, out) => yes(e?.killed ? "hangs" : e && !out ? "fails" : out)));
};

// Without a mistake first, as many at the same time as later.
const workers = availableParallelism();
const right = {};
for (const name in programs) {
	const began = performance.now();
	const [out] = await Promise.all(Array.from({ length: workers }, () => run(name, join(folder, name + ".mjs"))));
	limit[name] = 10 * Math.ceil(performance.now() - began);
	right[name] = out;
}
if (right.conform.length < 1e6 || !right.grid.startsWith("the same")) throw Error("the comparisons fail without a mistake");
const go = readFileSync(join(folder, "places.txt"), "utf8");

const jobs = [];
let pieces = 0;
for (const file of ["runtime.go", "json.go"])
	for (const [, name, code] of readFileSync(join(platform, "emit", file), "utf8").matchAll(/^\s*"(\$\w+)":\s*`([^`]*)`,?$/gm)) {
		const where = own.filter((name) => programs[name].includes(code));
		if (!where.length) throw Error(`no comparison uses ${name}`);
		pieces++;
		for (const [from, to, now, kind] of mistakes(code)) jobs.push({ name, code, where, from, to, now, kind });
	}

// Each worker takes the next job, changes the program for it, and asks whether anything else comes out.
const ask = async (jobs, names, answer) => {
	let next = 0;
	const worker = async (_, w) => {
		for (let j; (j = jobs[next++]); )
			for (const name of names(j)) {
				const file = join(folder, `${name}-${w}.mjs`);
				writeFileSync(file, programs[name].replace(j.code, () => j.code.slice(0, j.from) + j.now + j.code.slice(j.to)));
				const out = await run(name, file);
				j[answer] = out !== right[name];
				j.endless = out == "hangs";
				if (j[answer]) break;
			}
	};
	await Promise.all(Array.from({ length: workers }, worker));
};
await ask(jobs, (j) => j.where, "noticed");
const endless = jobs.filter((j) => j.endless).length;

// why.txt says by hand what each mistake that nobody noticed would mean.
const why = new Map(readFileSync(new URL("why.txt", import.meta.url), "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith("#")).map((l) => l.split(" | ")));
const short = (text) => (text.length > 60 ? text.slice(0, 57) + "…" : text);
const unnoticed = jobs.filter((j) => !j.noticed);
const groups = new Map();
for (const j of unnoticed) {
	j.key = `${j.name} ${j.from}: ${short(j.code.slice(j.from, j.to))} -> ${short(j.now)}`;
	const meaning = why.get(j.key) || "?";
	j.bad = meaning.startsWith("Could be wrong");
	groups.set(meaning, [...(groups.get(meaning) || []), j]);
}
const bad = unnoticed.filter((j) => j.bad);
await ask(bad, () => ["places"], "found");

console.log(`${jobs.length} mistakes in ${pieces} pieces: ${jobs.length - unnoticed.length} are noticed, ${unnoticed.length} are not.`);
console.log(`~ ${endless} are noticed because the program takes ten times as long, or never ends.`);
console.log(`${bad.length} of the others could make an answer wrong. The page in _places notices ${bad.filter((j) => j.found).length} of these.`);
console.log(right.places == go ? "Without a mistake, that page says the same as Go." : `WITHOUT a mistake, that page says something else than Go:\n${right.places}\nGo says:\n${go}`);
for (const [meaning, list] of [...groups].sort(([, a], [, b]) => b[0].bad - a[0].bad || b.length - a.length)) console.log(`\n${meaning} (${list.length})\n${list.map((j) => `  ${j.key}${j.bad && !j.found ? " (_places doesn't notice it either)" : ""}`).join("\n")}`);
