// Puts mistakes into the JavaScript that connects page code with the page, one at a time, and sees
// whether the platform's own checks notice in Chromium. This takes about an hour, so go run . leaves it
// out. It works on Linux and on a Mac.
//
//	node --expose-internals web.mjs COPY,COPY 3 > web.txt
//
// Each COPY has the platform's folders platform and qa, is a Git repository or part of one, and npm ci has
// run in its qa. The copies work at the same time, and get changed. With 3, only every third mistake is
// tried.
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { mistakes } from "./mistakes.mjs";

const copies = process.argv[2].split(",").map((dir) => resolve(dir));
const every = Number(process.argv[3] || 1);
const file = (copy) => join(copy, "platform", "web", "web.js");
const code = readFileSync(file(copies[0]), "utf8");

// One failure is enough, so the quick checks come first. Left out are those that only measure how long
// something takes, and those that repeat another one with more courses or with all code in one file.
const groups = [
	"fail-search,native-same,fail-offline,fail-opening,delivery-change,cancel,keyboard,tabs,storage-damaged",
	"fail-data-500,fail-data-changed,fail-data-lost,fail-module-404,fail-module-lost,fail-module-changed,fail-module-cut,native-module,native-twice,native-answer,native-error,native-resume,native-request,native-conflict,storage-blocked,static-leave,static-root,mobile,release-gone,same-month,scene-picture,captions",
	"static-links,transcript,rtl,scene,scene-lost,delivery-auto-1,delivery-search,fail-module-500,fail-data-slow,fail-module-slow,fail-video,fail-scene,native-slow,release,same-auto,stops-auto,trace-static,trace-native,trace-control",
];

// check runs one group and returns the first check that fails, or nothing.
const check = (copy, only) =>
	new Promise((yes) => {
		const child = spawn(process.execPath, ["run.mjs", "--workers", "3", "--only", only], { cwd: join(copy, "qa"), detached: true });
		let out = "";
		const stop = () => {
			try {
				process.kill(-child.pid, "SIGKILL"); // with its browser
			} catch {}
		};
		const read = (text) => {
			out += text;
			if (/^failed +\S/m.test(out)) stop();
		};
		child.stdout.on("data", read);
		child.stderr.on("data", read);
		child.on("close", (status) => {
			stop();
			yes(out.match(/^failed +(\S+)/m)?.[1] || (status ? "the build" : ""));
		});
	});

const all = async (copy, text) => {
	writeFileSync(file(copy), text);
	for (const only of groups) {
		const by = await check(copy, only);
		if (by) return by;
	}
	return "";
};

const jobs = mistakes(code).filter((_, n) => n % every == 0);
const wrong = await all(copies[0], code);
if (wrong) throw Error(`${wrong} fails without a mistake`);

let next = 0;
await Promise.all(
	copies.map(async (copy) => {
		for (let j; (j = jobs[next++]); ) {
			const [from, to, now] = j;
			j.by = await all(copy, code.slice(0, from) + now + code.slice(to));
			console.error(`${jobs.filter((j) => "by" in j).length} of ${jobs.length}`);
		}
		writeFileSync(file(copy), code);
	}),
);
const short = (text) => text.replace(/\s+/g, " ").replace(/^(.{57}).{4,}$/, "$1…");
console.log(`${jobs.length} of ${mistakes(code).length} mistakes in web.js: ${jobs.filter((j) => j.by).length} are noticed\n`);
for (const { 0: from, 1: to, 2: now, by } of jobs) console.log(`line ${code.slice(0, from).split("\n").length}: ${short(code.slice(from, to))} -> ${short(now)}: ${by ? "noticed by " + by : "NOT NOTICED"}`);
