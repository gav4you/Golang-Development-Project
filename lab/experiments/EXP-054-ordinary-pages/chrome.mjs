// Drives Chrome with Node.js alone, over the protocol of its developer tools. Presses of the mouse and
// of keys are real ones for the page, and tabs go to the background as they do for a visitor.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const sleep = (ms) => new Promise((yes) => setTimeout(yes, ms));

const programs = {
	darwin: ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"],
	win32: ["C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe"],
	linux: ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/opt/pw-browsers/chromium"],
}[process.platform];

// Keys that aren't letters or digits: their number, and the text that they type.
const keys = { Enter: [13, "\r"], Escape: [27], Tab: [9], ArrowLeft: [37], ArrowUp: [38], ArrowRight: [39], ArrowDown: [40] };

export const chrome = async (path, ...more) => {
	path ||= programs.find((p) => existsSync(p));
	if (!path) throw Error("Chrome isn't installed where it usually is. Name it with -chrome");
	const profile = mkdtempSync(join(tmpdir(), "EXP-054-"));
	const process_ = spawn(path, ["--headless=new", "--no-sandbox", "--no-first-run", "--no-default-browser-check", "--no-proxy-server", "--window-size=1000,800", "--remote-debugging-port=0", "--user-data-dir=" + profile, ...more, "about:blank"], { stdio: "ignore" });
	process.on("exit", () => process_.kill()); // also when this program fails
	const file = join(profile, "DevToolsActivePort");
	let port, address;
	for (let i = 0; !address; i++) {
		if (i == 300) throw Error("Chrome doesn't start");
		await sleep(100);
		if (existsSync(file)) [port, address] = readFileSync(file, "utf8").split("\n");
	}
	const socket = new WebSocket(`ws://127.0.0.1:${port}${address}`);
	await new Promise((yes, no) => { socket.onopen = yes; socket.onerror = no; });
	let last = 0;
	const replies = new Map();
	const tabs = new Map();
	socket.onmessage = ({ data }) => {
		const m = JSON.parse(data);
		if (m.id) replies.get(m.id)(m);
		else tabs.get(m.sessionId)?.(m);
	};
	const command = (sessionId, method, params = {}) =>
		new Promise((yes) => {
			replies.set(++last, (m) => yes(m.result || { failed: m.error.message }));
			socket.send(JSON.stringify({ id: last, method, params, sessionId }));
		});

	const tab = async (url) => {
		const { targetId } = await command(undefined, "Target.createTarget", { url: "about:blank" });
		const { sessionId } = await command(undefined, "Target.attachToTarget", { targetId, flatten: true });
		const send = (method, params) => command(sessionId, method, params);
		const events = [];
		tabs.set(sessionId, (m) => {
			events.push(m);
			if (m.method == "Page.javascriptDialogOpening") send("Page.handleJavaScriptDialog", { accept: true });
		});
		await send("Page.enable");
		const t = {
			send, events,
			// run gives what a line of JavaScript is in the page.
			run: async (expression, session = sessionId) => {
				const { result, exceptionDetails } = await command(session, "Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true, userGesture: true });
				return exceptionDetails ? "error: " + exceptionDetails.exception?.description?.split("\n")[0] : result?.value;
			},
			// until waits for something to be true, and says if that happened.
			until: async (expression, ms = 3000) => {
				for (const end = Date.now() + ms; Date.now() < end; await sleep(20)) if ((await t.run(expression)) === true) return true;
				return false;
			},
			text: (id) => t.run(`document.getElementById(${JSON.stringify(id)})?.textContent`),
			go: async (address) => {
				await send("Page.navigate", { url: address });
				await t.until("document.readyState == 'complete' && location.href != 'about:blank'", 10000);
				await sleep(50); // modules run just after that
			},
			front: () => send("Page.bringToFront"),
			place: async (id, x, y) => {
				const r = await t.run(`(() => { const e = document.getElementById(${JSON.stringify(id)}); e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()`);
				return { x: r[0] + (x ?? r[2] / 2), y: r[1] + (y ?? r[3] / 2) };
			},
			mouse: (type, at, more) => send("Input.dispatchMouseEvent", { type, ...at, button: "left", buttons: type == "mouseReleased" ? 0 : 1, clickCount: 1, ...more }),
			click: async (id, { x, y, button = "left", count = 1 } = {}) => {
				const at = await t.place(id, x, y);
				for (let i = 1; i <= count; i++) for (const type of ["mousePressed", "mouseReleased"]) await t.mouse(type, at, { button, clickCount: i });
				await sleep(20);
			},
			press: async (key) => {
				if (!keys[key] && !/^\w$/.test(key)) throw Error("no key " + key);
				const [number, text] = keys[key] || [key.toUpperCase().charCodeAt(0), key];
				const what = { key, code: keys[key] ? key : "Key" + key.toUpperCase(), windowsVirtualKeyCode: number };
				await send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", text, ...what });
				await send("Input.dispatchKeyEvent", { type: "keyUp", ...what });
				await sleep(20);
			},
			type: async (text) => { for (const letter of text) await t.press(letter); },
			// fill replaces the text of a field.
			fill: async (id, text) => {
				await t.run(`(() => { const f = document.getElementById(${JSON.stringify(id)}); f.focus(); f.select(); })()`);
				await (text ? send("Input.insertText", { text }) : t.press("Escape").then(() => t.run("document.execCommand('delete')")));
				await sleep(20);
			},
			close: () => command(undefined, "Target.closeTarget", { targetId }),
		};
		await t.front();
		if (url) await t.go(url);
		return t;
	};
	return {
		tab,
		name: (await command(undefined, "Browser.getVersion")).product,
		close: async () => {
			command(undefined, "Browser.close");
			await new Promise((yes) => { process_.on("exit", yes); setTimeout(yes, 5000); });
			process_.kill();
			rmSync(profile, { recursive: true, force: true, maxRetries: 10 });
		},
	};
};
