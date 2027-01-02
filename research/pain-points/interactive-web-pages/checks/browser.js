// How long a visitor waits for the button, and what one panic does:
//   node browser.js out/go1.27.5
// Needs Playwright with Chromium.
const { readFileSync } = require('node:fs');
const { createServer } = require('node:http');
const { join } = require('node:path');
const { brotliCompressSync } = require('node:zlib');
const { chromium } = require('playwright');

const dir = process.argv[2];
const runs = 7;
// Chromium's "Fast 4G" setting and a processor slowed four times.
const phone = { network: { offline: false, latency: 165, downloadThroughput: 1012500, uploadThroughput: 168750 }, slowdown: 4 };

const html = (body) => ['text/html', `<!doctype html><meta charset="utf-8"><title>Check</title><body>${body}`];
const goPage = (program) => html(`<script src="/wasm_exec.js"></script><script>
	const go = new Go();
	WebAssembly.instantiateStreaming(fetch('/${program}.wasm'), go.importObject).then((r) => go.run(r.instance));
</script>`);
const files = {
	'/javascript': html('<script src="/button.js"></script>'),
	'/go': goPage('button'),
	'/panic': goPage('panic'),
	'/button.js': ['text/javascript', readFileSync(join(__dirname, 'button.js'))],
	'/wasm_exec.js': ['text/javascript', readFileSync(join(dir, 'wasm_exec.js'))],
	'/button.wasm': ['application/wasm', readFileSync(join(dir, 'button.wasm'))],
	'/panic.wasm': ['application/wasm', readFileSync(join(dir, 'panic.wasm'))],
};
for (const file of Object.values(files)) file[1] = brotliCompressSync(file[1]);

const server = createServer((request, response) => {
	const [type, body] = files[request.url] ?? ['text/plain', ''];
	response.writeHead(body ? 200 : 404, { 'content-type': type, 'content-encoding': 'br', 'content-length': body.length, 'cache-control': 'no-store' });
	response.end(body);
});

// One visit with an empty cache: when the button came, and what was downloaded.
async function visit(browser, url, device) {
	const context = await browser.newContext();
	const page = await context.newPage();
	const devtools = await context.newCDPSession(page);
	await devtools.send('Network.enable');
	if (device) {
		await devtools.send('Network.emulateNetworkConditions', device.network);
		await devtools.send('Emulation.setCPUThrottlingRate', { rate: device.slowdown });
	}
	let bytes = 0;
	devtools.on('Network.loadingFinished', (event) => (bytes += event.encodedDataLength));
	await page.addInitScript(() => {
		new MutationObserver(() => {
			if (document.querySelector('button')) window.shown ??= performance.now();
		}).observe(document, { childList: true, subtree: true });
	});
	await page.goto(url);
	await page.waitForFunction(() => window.shown);
	const shown = await page.evaluate(() => window.shown);
	await page.waitForTimeout(50);
	await context.close();
	return { shown, bytes };
}

server.listen(0, async () => {
	const site = `http://localhost:${server.address().port}`;
	const browser = await chromium.launch();
	console.log(`Chromium ${browser.version()}, ${dir}, middle of ${runs} visits`);
	for (const [name, device] of [['this computer', null], ['simulated phone', phone]]) {
		for (const path of ['/javascript', '/go']) {
			const visits = [];
			for (let i = 0; i < runs; i++) visits.push(await visit(browser, site + path, device));
			const times = visits.map((v) => Math.round(v.shown)).sort((a, b) => a - b);
			console.log(`${name}, ${path.slice(1)}: button after ${times[runs >> 1]} ms (${times.join(' ')}), ${(visits[0].bytes / 1024).toFixed(1)} KiB downloaded`);
		}
	}

	const page = await browser.newPage();
	await page.goto(`${site}/panic`);
	await page.waitForFunction(() => window.good);
	const call = (name) => page.evaluate((name) => { try { return String(window[name]()); } catch (error) { return `error: ${error.message}`; } }, name);
	for (const name of ['good', 'bad', 'good']) console.log(`${name}():`, await call(name));

	await browser.close();
	server.close();
});
