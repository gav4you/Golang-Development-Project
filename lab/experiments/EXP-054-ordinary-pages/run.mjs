// Uses each page as a visitor does, first the one made by hand, then the one made with Go Web.
//
//	node run.mjs PAGES.json FOLDER [CHROME] [PART OF A NAME]
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join, normalize } from "node:path";
import { pathToFileURL } from "node:url";
import { chrome, sleep } from "./chrome.mjs";
import { apps } from "./apps.mjs";
import { scenarios } from "./scenarios.mjs";

const [, , pagesFile, folder, path, only] = process.argv;
const pages = JSON.parse(readFileSync(pagesFile, "utf8"));

// Both versions have the same HTML, and the same element for a page that stopped.
const html = (s, head, end) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${s.name}</title>
${head}
</head>
<body>
${s.html}
<p id="goweb-stopped" hidden>This page stopped.</p>
${end}
</body>
</html>
`;
const everything = [...scenarios, ...apps];
everything.forEach((s, i) => {
	s.data ||= '"none"';
	const put = (kind, name, text) => {
		mkdirSync(join(folder, kind, String(i)), { recursive: true });
		writeFileSync(join(folder, kind, String(i), name), text);
	};
	if (s.plain) put("js", "index.html", html(s, "", `<script type="application/json" id="goweb-data">${s.data}</script>\n<script>${s.plain}</script>`));
	const p = pages[s.page];
	if (!p) throw Error("scenarios.go has no page " + s.page);
	if (p.refused) return;
	put("go", "index.html", html(s, p.Head, p.End.replace('"DATA"', () => s.data)));
	for (const [name, code] of Object.entries(p.Files)) put("go", name, code);
});

const left = []; // what pages sent when somebody left them
const types = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8" };
const server = createServer(async (request, response) => {
	const url = new URL(request.url, "http://localhost");
	let body = "";
	for await (const part of request.setEncoding("utf8")) body += part;
	const answer = (status, text, type = "text/plain; charset=utf-8") => response.writeHead(status, { "Content-Type": type, "Cache-Control": "no-cache" }).end(text);
	const [, first, ...rest] = url.pathname.split("/");
	switch (first) {
		case "empty": return answer(200, "<!doctype html><title>Empty</title>", types.html);
		case "length": return answer(200, String(body.length));
		case "comments": return request.method != "POST" ? answer(405, "only POST") : request.headers.authorization != "Token abc" ? answer(401, "who are you?") : answer(201, "created");
		case "cookie": return answer(200, request.headers.cookie || "");
		case "search": return await sleep(600 / url.searchParams.get("q").length), answer(200, "results for " + url.searchParams.get("q")); // the first is the slowest
		case "left": return left.push(body), answer(200, "");
		case "frame": return answer(200, `<!doctype html><title>Frame</title><iframe sandbox="allow-scripts" src="/${rest.join("/")}" width="600" height="300"></iframe>`, types.html);
	}
	if (first == "slow" && url.pathname.endsWith(".js")) await sleep(1000);
	const file = first == "slow" ? rest.join("/") : url.pathname;
	try {
		const name = normalize(file.endsWith("/") ? file + "index.html" : file);
		answer(200, await readFile(join(folder, name)), types[name.split(".").at(-1)]);
	} catch {
		answer(404, "missing");
	}
});
await new Promise((yes) => server.listen(0, "127.0.0.1", yes));
const site = `http://127.0.0.1:${server.address().port}/`;

// A page that comes back from the browser's memory never lost its fields, so one scenario needs a
// browser without that.
const browsers = {};
const browserFor = async (s) => (browsers[s.browser || "usual"] ||= await chrome(path, ...(s.browser ? ["--disable-features=BackForwardCache"] : [])));

const use = async (s, i, kind, is) => {
	const browser = await browserFor(s);
	const at = `${kind}/${i}/`;
	const address = (s.from == "disk" ? pathToFileURL(join(folder, kind, String(i), "index.html")).href : site + (s.from ? s.from + "/" : "") + at) + (s.address || "");
	const t = await browser.tab();
	try {
		if (s.from == "frame") await t.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
		if (s.from == "slow") {
			await t.send("Page.navigate", { url: address });
			await t.until("!!document.getElementById('count')");
		} else await t.go(address);
		const frame = () => t.events.findLast((e) => e.method == "Target.attachedToTarget")?.params.sessionId;
		if (is) return await s.check(t, is, { address });
		return String(await s.check(t, { browser, site, left, address, frame, file: join(folder, "hello.txt") })).trim();
	} finally {
		await t.close();
	}
};

writeFileSync(join(folder, "hello.txt"), "hello");
let area, broken = 0;
const count = { works: 0, fails: 0, refused: 0 };
for (const [i, s] of scenarios.entries()) {
	if (only && !s.name.includes(only)) continue;
	if (s.area != area) console.log(`\n${(area = s.area)}`);
	const show = (mark, text = "") => console.log(`  ${mark.padEnd(8)} ${s.name}${text}`);
	const plain = await use(s, i, "js");
	if (plain != s.want) {
		if (!plain.startsWith("not tested")) broken++;
		show("?", `\n             made by hand: ${plain}, instead of ${s.want}`);
		continue;
	}
	const { refused } = pages[s.page];
	const got = refused ? "" : await use(s, i, "go");
	const result = refused ? "refused" : got == s.want ? "works" : "fails";
	count[result]++;
	show(result, result == "works" ? "" : `\n             ${refused ? refused.split("\n")[0].replace(/^.*?\.go:\d+:\d+: /, "") : got || "nothing is shown"}`);
}
console.log(`\n${count.works} work, ${count.fails} fail, ${count.refused} are refused when they are built. All of them work when they are made by hand.`);

console.log("\nWell-known test apps, made with Go Web");
for (const [i, s] of apps.entries()) {
	if (only && !s.name.includes(only)) continue;
	let right = 0;
	const wrong = [];
	await use(s, scenarios.length + i, "go", (what, got, want) => (got === want ? right++ : wrong.push(`${what}: ${JSON.stringify(got)} instead of ${JSON.stringify(want)}`)));
	console.log(`  ${s.name}: ${right} of ${right + wrong.length} right${wrong.map((w) => "\n             " + w).join("")}`);
}
console.log(`\n~ ${Object.values(browsers)[0].name}`);
for (const b of Object.values(browsers)) await b.close();
server.close();
if (broken) console.log(`${broken} scenarios don't work when they are made by hand, so their tests are wrong.`), (process.exitCode = 1);
