// Drives a real browser through its WebDriver and tries what a developer does
// while an app with gotwdev runs. No packages, so that it runs on any machine
// with a browser and its driver.
//
//   node live.mjs <chrome|firefox|safari|edge> <app program> [driver program] [browser program]
import { spawn, execSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import http from "node:http";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const [browser, appFile, driverFile, browserFile] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise((done) => { const s = createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => done(port)); }); });

// ---- the driver ----
const driverPort = await freePort();
// GitHub's machines name the folders of the drivers in these variables
const folder = { chrome: process.env.CHROMEWEBDRIVER, firefox: process.env.GECKOWEBDRIVER, edge: process.env.EDGEWEBDRIVER }[browser];
const program = driverFile || join(folder || "", { chrome: "chromedriver", firefox: "geckodriver", safari: "safaridriver", edge: "msedgedriver" }[browser]);
const driver = spawn(program, [browser == "firefox" ? "--port" : browser == "safari" ? "-p" : `--port=${driverPort}`, ...(browser == "firefox" || browser == "safari" ? [String(driverPort)] : [])], { stdio: "ignore" });
driver.on("error", (e) => { console.log("the driver did not start:", e.message); process.exit(1); });
const call = (method, path, body) => new Promise((done, fail) => {
	const req = http.request({ host: "127.0.0.1", port: driverPort, method, path, agent: false, headers: { "Content-Type": "application/json" } }, async (res) => {
		const parts = [];
		for await (const p of res) parts.push(p);
		let value;
		try { value = JSON.parse(Buffer.concat(parts)).value; } catch { return fail(Error("no JSON: " + Buffer.concat(parts).toString().slice(0, 200))); }
		value?.error ? fail(Object.assign(Error(value.error + ": " + String(value.message).split("\n")[0]), { code: value.error })) : done(value);
	});
	req.on("error", fail);
	req.end(body && JSON.stringify(body));
});
const wanted = {
	chrome: { browserName: "chrome", "goog:chromeOptions": { args: ["--no-sandbox", "--headless=new"], ...(browserFile && { binary: browserFile }) } },
	edge: { browserName: "MicrosoftEdge", "ms:edgeOptions": { args: ["--headless=new"] } },
	firefox: { browserName: "firefox", "moz:firefoxOptions": { args: process.env.WINDOW ? [] : ["-headless"], ...(browserFile && { binary: browserFile }) } },
	safari: { browserName: "safari" },
}[browser];
let session;
for (let i = 0; !session; i++) session = await call("POST", "/session", { capabilities: { alwaysMatch: { ...wanted, unhandledPromptBehavior: "ignore" } } }).catch((e) => { if (i > 20) throw e; return sleep(500); });
const id = "/session/" + session.sessionId;
console.log(`# ${session.capabilities.browserName} ${session.capabilities.browserVersion} on ${session.capabilities.platformName}`);
const cmd = (method, path, body) => call(method, id + path, body);
const js = (script, ...args) => cmd("POST", "/execute/sync", { script, args });
const open = (url) => cmd("POST", "/url", { url });
const find = async (css) => Object.values(await cmd("POST", "/element", { using: "css selector", value: css }))[0];
const click = async (css) => cmd("POST", `/element/${await find(css)}/click`, {});
const type = async (css, text) => cmd("POST", `/element/${await find(css)}/value`, { text });
const question = () => cmd("GET", "/alert/text").then((t) => t || "(a question without words)", () => null);
async function until(what, test, ms = 8000) {
	const start = Date.now();
	for (let last; ; await sleep(50)) {
		try { if ((last = await test())) return Date.now() - start; } catch (e) { last = e.message; }
		if (Date.now() - start > ms) throw Error(`${what}: not within ${ms} ms, last: ${last}`);
	}
}

// ---- the app ----
class App {
	log = "";
	constructor(...flags) {
		this.dir = mkdtempSync(join(tmpdir(), "live-"));
		cpSync(new URL("app/", import.meta.url), this.dir, { recursive: true });
		execSync("git init -q", { cwd: this.dir });
		this.flags = flags;
	}
	async start() {
		this.port ??= await freePort();
		this.process = spawn(resolve(appFile), ["-addr", "127.0.0.1:" + this.port, ...this.flags], { cwd: this.dir });
		this.process.stderr.on("data", (d) => (this.log += d));
		this.url = `http://127.0.0.1:${this.port}`;
		await until("the app answers", () => fetch(this.url + "/order").then((r) => r.ok));
		await sleep(300);
		this.log = "";
		return this;
	}
	stop() { this.process.kill(); return new Promise((r) => this.process.on("exit", r)); }
	edit(file, from, to) {
		const path = join(this.dir, file), text = readFileSync(path, "utf8");
		if (!text.includes(from)) throw Error(`${file} has no ${from}`);
		writeFileSync(path, text.replace(from, to));
	}
	count(word) { return this.log.split("\n").filter((l) => l.includes(word)).length; }
}

let failed = 0;
async function check(name, fn) {
	try { console.log(`ok    ${name}${await fn().then((s) => (s ? `: ${s}` : ""))}`); } catch (e) { failed++; console.log(`FAIL  ${name}: ${e.message}`); }
	if (await question()) await cmd("POST", "/alert/dismiss", {}).catch(() => {});
}
const color = () => js("return getComputedStyle(document.querySelector('#title')).color");
const title = () => js("return document.querySelector('#title').textContent");
const notice = () => js("return document.querySelector('pre[role=alert]')?.textContent ?? ''");

const app = await new App().start();
await open(app.url + "/");
await until("the first styles", async () => (await color()) == "rgb(10, 20, 30)");
await js("window.kept = 1");
await check("a saved stylesheet: new styles without loading the page", async () => {
	app.edit("input.css", "rgb(10, 20, 30)", "rgb(200, 0, 0)");
	const ms = await until("new colour", async () => (await color()) == "rgb(200, 0, 0)");
	if ((await js("return window.kept")) != 1) throw Error("the page loaded again");
	return `${ms} ms`;
});
await check("a saved template: the page loads once and keeps its place", async () => {
	await js("scrollTo(0, 900)");
	await sleep(300);
	app.log = "";
	app.edit("templates/home.html", "First", "Second");
	const ms = await until("new text", async () => (await title()) == "Second");
	await sleep(1200);
	const n = app.count("GET /"), y = await js("return Math.round(scrollY)");
	if (n != 2) throw Error(`${n} requests for the page, not 2`);
	return `${ms} ms, ${y == 900 ? "same place" : "now at " + y}`;
});
await check("an error in the stylesheet: shown in the page, and gone once it is fixed", async () => {
	await js("window.kept = 2");
	app.edit("input.css", "@theme", ".x { @apply no-such-thing; }\n@theme");
	const a = await until("the notice", async () => (await notice()).includes("no-such-thing"));
	app.edit("input.css", ".x { @apply no-such-thing; }\n", "");
	const b = await until("no notice", async () => (await notice()) == "");
	if ((await js("return window.kept")) != 2) throw Error("the page loaded again");
	return `${a} and ${b} ms`;
});
await check("an error in a template: shown in the page, and the page comes back", async () => {
	app.edit("templates/home.html", "Second", "Third {{ .Broken");
	const a = await until("the notice", async () => (await notice()).includes("did not load again"));
	app.edit("templates/home.html", "Third {{ .Broken", "Third");
	const b = await until("new text", async () => (await title()) == "Third");
	return `${a} and ${b} ms`;
});
await check("the app restarts: the page loads again by itself", async () => {
	await js("window.kept = 3");
	await app.stop();
	await sleep(700);
	await app.start();
	const ms = await until("a new page", async () => (await js("return window.kept ?? 0")) == 0);
	await sleep(1500);
	return `${ms} ms after it was back, ${app.count("GET /")} requests`;
});
await check("back to a page from before a save: it has the new template and styles", async () => {
	await click("#next");
	await until("the next page", () => js("return !!document.querySelector('#send')"));
	app.edit("templates/home.html", "Third", "Fourth");
	app.edit("input.css", "rgb(200, 0, 0)", "rgb(0, 120, 0)");
	await sleep(1200);
	await cmd("POST", "/back", {});
	const ms = await until("new text and colour", async () => (await title()) == "Fourth" && (await color()) == "rgb(0, 120, 0)");
	return `${ms} ms`;
});
await check("eight tabs at once: each loads, and has the new styles when it is shown", async () => {
	const first = await cmd("GET", "/window"), tabs = [first];
	for (let i = 0; i < 7; i++) {
		const { handle } = await cmd("POST", "/window/new", { type: "tab" });
		await cmd("POST", "/window", { handle });
		await open(app.url + "/");
		await until(`tab ${i + 2}`, async () => (await color()) == "rgb(0, 120, 0)");
		tabs.push(handle);
	}
	app.edit("input.css", "rgb(0, 120, 0)", "rgb(0, 0, 200)");
	let slowest = 0;
	for (const handle of tabs) {
		await cmd("POST", "/window", { handle });
		slowest = Math.max(slowest, await until("new colour in a tab", async () => (await color()) == "rgb(0, 0, 200)", 15000));
	}
	for (const handle of tabs.slice(1)) { await cmd("POST", "/window", { handle }); await cmd("DELETE", "/window"); }
	await cmd("POST", "/window", { handle: first });
	return `the slowest after ${slowest} ms`;
});

// ---- a page that came from a form ----
async function sendForm(a) {
	await open(a.url + "/order");
	await sleep(800);
	await type("#name", "Dana");
	await click("#send");
	await until("the answer", async () => (await js("return document.querySelector('#message').textContent")).includes("Thank you"));
}
await sendForm(app);
app.log = "";
for (let i = 1; i <= 3 && !(await question()); i++) {
	app.edit("templates/order.html", "</form>", `</form><!-- ${i} -->`);
	await sleep(1500);
}
let asked = await question();
console.log(`info  a page that came from a form, and then saves of its template: ${app.count("ORDER")} more orders; the browser ${asked ? "asks: " + asked : "asks nothing"}`);
if (process.env.SHOT) try { execSync(process.env.SHOT.replace("NAME", "form")); } catch {}
if (asked) await cmd("POST", "/alert/dismiss", {}).catch(() => {});
await app.stop();

const shop = await new App("-data", "orders.json").start();
await sendForm(shop);
shop.log = "";
await sleep(5000);
asked = await question();
console.log(`info  the app keeps its orders in a file next to its code: ${shop.count("ORDER")} more orders in 5 s after one form; the browser ${asked ? "asks: " + asked : "asks nothing"}`);
if (process.env.SHOT) try { execSync(process.env.SHOT.replace("NAME", "shop")); } catch {}
if (asked) await cmd("POST", "/alert/dismiss", {}).catch(() => {});
await shop.stop();

const visits = await new App("-visits", "visits.json").start();
await open(visits.url + "/").catch(() => {});
await sleep(5000);
console.log(`info  the app counts its visits in a file next to its code: ${visits.count("GET /")} requests for the page in 5 s, with one tab`);
await visits.stop();
await cmd("DELETE", "").catch(() => {});
driver.kill();
console.log(failed ? `${failed} failed` : "all checks passed");
process.exit(failed ? 1 : 0);
