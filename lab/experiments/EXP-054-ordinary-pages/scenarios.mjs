// The scenarios: what a visitor does on a small page, and what has to come out. The page is made twice.
// "plain" is JavaScript as it is written by hand. "page" names the page code in _pages/scenarios.go.
import { sleep } from "./chrome.mjs";

const out = `<p id="out"></p>`;
const button = (id, text) => `<button id="${id}">${text}</button>`;

// Texts that run code if a page puts them into its HTML without care.
const run = "window.ran=1";
const hostile = [
	`<img src=x onerror=${run}>`, `"><script>${run}</script>`, `</script><script>${run}</script>`, `<!--<script>`, `]]><script>${run}</script>`,
	`' onmouseover='${run}`, `\${${run}}`, `{{constructor.constructor('${run}')()}}`, `\u2028${run}//`, `javascript:void(${run})`,
	`data:text/html,<script>${run}</script>`, `<svg/onload=${run}>`, `\0<b>`, `</title><script>${run}</script>`, `</textarea><script>${run}</script>`, `&lt;script&gt;${run}&lt;/script&gt;`,
];

export const scenarios = [
	// What a visitor does
	{
		area: "What a visitor does", name: "draw where somebody clicks", page: "Place", want: "120,30",
		html: `<div id="area" style="width:300px;height:100px;background:#eee"></div>` + out,
		plain: `area.onclick = (e) => { out.textContent = e.offsetX + "," + e.offsetY; };`,
		check: async (t) => { await t.click("area", { x: 120, y: 30 }); const said = await t.text("out"); return said.includes("120") ? "120,30" : `the page only gets "${said.trim()}"`; },
	},
	{
		area: "What a visitor does", name: "a menu of its own for the right button", page: "Menu", want: "only its own menu",
		html: `<div id="area" style="width:300px;height:100px;background:#eee"></div>` + out,
		plain: `area.oncontextmenu = (e) => { e.preventDefault(); out.textContent = "menu"; };`,
		check: async (t) => {
			await t.run(`addEventListener("contextmenu", (e) => { window.browsers = !e.defaultPrevented; })`);
			await t.click("area", { button: "right" });
			return (await t.run("window.browsers")) ? "the browser's menu opens, too" : "only its own menu";
		},
	},
	{
		area: "What a visitor does", name: "drag a card to another place", page: "Drag", want: "moved",
		html: `<div id="card" draggable="true" style="width:100px;height:50px;background:#eee">Card</div><div id="done" style="width:200px;height:100px;background:#ddd">Done</div>` + out,
		plain: `card.ondragstart = (e) => e.dataTransfer.setData("text/plain", "card"); done.ondragover = (e) => e.preventDefault(); done.ondrop = (e) => { e.preventDefault(); out.textContent = "moved"; };`,
		check: async (t) => {
			await t.send("Input.setInterceptDrags", { enabled: true });
			const from = await t.place("card"), to = await t.place("done");
			await t.mouse("mousePressed", from);
			for (const x of [5, 15, 30]) await t.mouse("mouseMoved", { x: from.x + x, y: from.y + x / 3 });
			const wait = Date.now() + 2000;
			let drag;
			while (!(drag = t.events.find((e) => e.method == "Input.dragIntercepted")) && Date.now() < wait) await sleep(20);
			if (!drag) return "the drag doesn't start";
			for (const type of ["dragEnter", "dragOver", "drop"]) await t.send("Input.dispatchDragEvent", { type, ...to, data: drag.params.data });
			await t.mouse("mouseReleased", to);
			await sleep(100);
			return (await t.text("out")).includes("moved") ? "moved" : "the browser doesn't let the card go there";
		},
	},
	{
		area: "What a visitor does", name: "a letter as a shortcut, and typing in a field", page: "Shortcut", want: "make, then 1",
		html: `<input id="field">` + out,
		plain: `let n = 0; onkeydown = (e) => { if (e.key == "k" && !e.target.matches("input")) { e.preventDefault(); out.textContent = ++n; } };`,
		check: async (t) => {
			await t.click("field"); await t.type("make"); const typed = await t.run("field.value");
			await t.run("field.blur()"); await t.press("k");
			return typed + ", then " + (await t.text("out"));
		},
	},
	{
		area: "What a visitor does", name: "Enter opens a row, and also presses the button in it", page: "Row", want: "opened, removed",
		html: `<div id="row" tabindex="0">Milk ${button("remove", "Remove")}</div>` + out,
		plain: `row.onkeydown = (e) => { if (e.key == "Enter" && e.target == row) out.textContent = "opened"; }; remove.onclick = () => { out.textContent = "removed"; };`,
		check: async (t) => {
			await t.run("row.focus()"); await t.press("Enter"); const first = await t.text("out");
			await t.run("document.getElementById('remove').focus()"); await t.press("Enter");
			return first + ", " + (await t.text("out"));
		},
	},
	{
		area: "What a visitor does", name: "Enter ends a word in Japanese typing, and sends nothing", page: "Enter", want: "nothing sent",
		html: `<input id="field">` + out,
		plain: `field.onkeydown = (e) => { if (e.key == "Enter" && !e.isComposing) out.textContent = "sent"; };`,
		check: async (t) => {
			await t.click("field");
			await t.send("Input.imeSetComposition", { text: "日本", selectionStart: 2, selectionEnd: 2 });
			await t.press("Enter");
			return (await t.text("out")) || "nothing sent";
		},
	},
	{
		area: "What a visitor does", name: "Chrome fills in an address, and nobody presses Enter", page: "Enter", want: "nothing sent",
		html: `<form><input id="field" name="name" autocomplete="name"><input name="email" autocomplete="email"><input name="city" autocomplete="address-level2"><input name="zip" autocomplete="postal-code"></form>` + out,
		plain: `field.onkeydown = (e) => { if (e.key == "Enter") out.textContent = "sent"; };`,
		check: async (t) => {
			await sleep(500); // Chrome looks for forms
			await t.send("Autofill.enable");
			const { root } = await t.send("DOM.getDocument");
			const { nodeId } = await t.send("DOM.querySelector", { nodeId: root.nodeId, selector: "#field" });
			const { node } = await t.send("DOM.describeNode", { nodeId });
			const fields = Object.entries({ NAME_FULL: "Dana Example", EMAIL_ADDRESS: "dana@example.test", ADDRESS_HOME_CITY: "Haifa", ADDRESS_HOME_ZIP: "12345" }).map(([name, value]) => ({ name, value }));
			await t.send("Autofill.trigger", { fieldId: node.backendNodeId, address: { fields } });
			if (!(await t.until("field.value == 'Dana Example'"))) return "not tested: this browser doesn't fill it in";
			return (await t.text("out")) || "nothing sent";
		},
	},
	{
		area: "What a visitor does", name: "the page turns letters into capitals while somebody types", page: "Capitals", want: "ABXYCD",
		html: `<input id="code">`,
		plain: `code.oninput = () => { const at = code.selectionStart; code.value = code.value.toUpperCase(); code.setSelectionRange(at, at); };`,
		check: async (t) => { await t.click("code"); await t.type("abcd"); await t.press("ArrowLeft"); await t.press("ArrowLeft"); await t.type("xy"); return t.run("code.value"); },
	},
	{
		area: "What a visitor does", name: "a button ticks a box that somebody used before", page: "All", want: "ticked",
		html: button("all", "All") + `<input type="checkbox" id="box">`,
		plain: `let on = false; box.onchange = () => { on = box.checked; }; document.getElementById("all").onclick = () => { on = !on; box.checked = on; };`,
		check: async (t) => { await t.click("box"); await t.click("box"); await t.click("all"); return (await t.run("box.checked")) ? "ticked" : "not ticked, and the page thinks that it is"; },
	},
	{
		area: "What a visitor does", name: "which field of a form was typed in", page: "Which", want: "city Haifa",
		html: `<div id="form"><input name="name"><input name="city" id="city"></div>` + out,
		plain: `form.oninput = (e) => { out.textContent = e.target.name + " " + e.target.value; };`,
		check: async (t) => { await t.click("city"); await t.type("Haifa"); const said = (await t.text("out")).trim(); return said.includes("city") ? said : `the page only gets "${said}"`; },
	},
	{
		area: "What a visitor does", name: "several choices in one list", page: "Choices", want: "b c",
		html: `<select id="list" multiple><option>a<option>b<option>c</select>` + out,
		plain: `list.onchange = () => { out.textContent = [...list.selectedOptions].map((o) => o.value).join(" "); };`,
		check: async (t) => {
			await t.run(`list.options[1].selected = list.options[2].selected = true; list.dispatchEvent(new Event("change", { bubbles: true }))`);
			const said = (await t.text("out")).trim(); return said.includes("b c") ? "b c" : `the page only gets "${said}"`;
		},
	},
	{
		area: "What a visitor does", name: "the text in a chosen file", page: "File", want: "hello",
		html: `<input type="file" id="file">` + out,
		plain: `file.onchange = async () => { out.textContent = await file.files[0].text(); };`,
		check: async (t, { file }) => {
			const { root } = await t.send("DOM.getDocument");
			const { nodeId } = await t.send("DOM.querySelector", { nodeId: root.nodeId, selector: "#file" });
			await t.send("DOM.setFileInputFiles", { nodeId, files: [file] });
			await t.until("out.textContent != ''");
			const said = (await t.text("out")).trim(); return said == "hello" ? said : `the page only gets "${said}"`;
		},
	},
	{
		area: "What a visitor does", name: "text with bold letters, written in the page", page: "Rich", want: "texts",
		html: `<div id="rich" contenteditable>text</div>` + out,
		plain: `rich.oninput = () => { out.textContent = rich.innerText; };`,
		check: async (t) => {
			await t.click("rich"); await t.run("getSelection().selectAllChildren(rich); getSelection().collapseToEnd()"); await t.type("s");
			const said = (await t.text("out")).trim(); return said.includes("texts") ? "texts" : `the page only gets "${said}"`;
		},
	},
	{
		area: "What a visitor does", name: "a question before unsaved text is lost", page: "Unsaved", want: "the browser asks",
		html: `<textarea id="text"></textarea>` + out,
		plain: `onbeforeunload = (e) => e.preventDefault();`,
		check: async (t, { site }) => {
			await t.click("text"); await t.type("a");
			t.run(`location.href = ${JSON.stringify(site + "empty")}`); await t.until("location.pathname == '/empty'");
			return t.events.some((e) => e.method == "Page.javascriptDialogOpening") ? "the browser asks" : "the text is lost without a question";
		},
	},
	{
		area: "What a visitor does", name: "a field that the browser fills again after Back", page: "Restored", want: "Dana, sent Dana", browser: "no memory",
		html: `<input id="field">` + button("send", "Send") + out,
		plain: `send.onclick = () => { out.textContent = "sent " + field.value; };`,
		check: async (t, { site }) => {
			await t.click("field"); await t.type("Dana");
			await t.run(`location.href = ${JSON.stringify(site + "empty")}`); await t.until("location.pathname == '/empty' && document.readyState == 'complete'");
			await t.run("history.back()"); await t.until("document.getElementById('field') && document.readyState == 'complete'"); await sleep(200);
			await t.click("send"); return (await t.run("field.value")) + ", " + (await t.text("out"));
		},
	},

	// What the page shows
	{
		area: "What a page shows", name: "a circle in a picture (SVG)", page: "Circle", want: "80 wide",
		html: `<svg id="area" width="200" height="200"></svg>`,
		plain: `const c = document.createElementNS("http://www.w3.org/2000/svg", "circle"); c.id = "c"; for (const [name, value] of [["cx", 50], ["cy", 50], ["r", 40]]) c.setAttribute(name, value); area.append(c);`,
		check: async (t) => (await t.run("document.getElementById('c').getBoundingClientRect().width")) + " wide",
	},
	{
		area: "What a page shows", name: "a chart on a canvas", page: "Chart", want: "drawn",
		html: `<canvas id="chart" width="100" height="100"></canvas>`,
		plain: `chart.getContext("2d").fillRect(10, 10, 50, 50);`,
		check: async (t) => ((await t.run("chart.getContext('2d').getImageData(20, 20, 1, 1).data[3]")) ? "drawn" : "page code has nothing to draw with"),
	},
	{
		area: "What a page shows", name: "a price: 3 times 2.50", page: "Price", want: "7.50",
		html: `<input id="price">` + out,
		plain: `price.oninput = () => { out.textContent = (3 * price.value).toFixed(2); };`,
		check: async (t) => { await t.click("price"); await t.fill("price", "2.50"); return t.text("out"); },
	},
	{
		area: "What a page shows", name: "today's date", page: "Today", want: new Date().toISOString().slice(0, 10), shown: "the date",
		html: out,
		plain: `out.textContent = new Date().toISOString().slice(0, 10);`,
		check: (t) => t.text("out"),
	},
	{
		area: "What a page shows", name: "a dice", page: "Dice", want: "1 to 6",
		html: button("roll", "Roll") + out,
		plain: `roll.onclick = () => { out.textContent = 1 + Math.floor(6 * Math.random()); };`,
		check: async (t) => { await t.click("roll"); return /^[1-6]$/.test(await t.text("out")) ? "1 to 6" : "nothing"; },
	},
	{
		area: "What a page shows", name: "a stopwatch, while another tab is in front", page: "Stopwatch", want: "5 seconds",
		html: button("begin", "Start") + out,
		plain: `begin.onclick = () => { const start = Date.now(); setInterval(() => { out.textContent = ((Date.now() - start) / 1000).toFixed(1); }, 100); };`,
		check: async (t, { browser }) => {
			await t.click("begin"); const other = await browser.tab(); await sleep(5000);
			const hidden = await t.run("document.visibilityState"), shown = parseFloat(await t.text("out")); await other.close();
			if (hidden != "hidden") return "not tested: this browser goes on showing the tab";
			return Math.abs(shown - 5) < 1.1 ? "5 seconds" : shown < 2 ? "less than 2 seconds after 5" : shown + " seconds after 5";
		},
	},
	{
		area: "What a page shows", name: "20 more rows at the end of a list, and not before", page: "Scroll", want: "20, 20, 40",
		html: `<style>.tall { height: 100px }</style><ul id="list"></ul>`,
		plain: `const more = () => { for (let i = 0; i < 20; i++) { const row = document.createElement("li"); row.className = "tall"; row.textContent = "row"; list.append(row); } end.observe(list.lastChild); }; const end = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { end.unobserve(x.target); more(); } })); more();`,
		check: async (t) => {
			const rows = () => t.run("list.children.length"); const seen = [await rows()];
			await t.run("scrollTo(0, 50)"); await sleep(200); seen.push(await rows());
			await t.run("scrollTo(0, 1e6)"); await sleep(200); seen.push(await rows());
			return seen.join(", ");
		},
	},
	{
		area: "What a page shows", name: "another page for a narrow window", page: "Narrow", want: "narrow",
		html: out,
		plain: `const m = matchMedia("(max-width: 600px)"); const show = () => { out.textContent = m.matches ? "narrow" : "wide"; }; m.onchange = show; show();`,
		check: async (t) => {
			await t.send("Emulation.setDeviceMetricsOverride", { width: 500, height: 800, deviceScaleFactor: 1, mobile: false }); await sleep(200);
			const said = (await t.text("out")).trim(); return said == "narrow" ? said : `the page only gets "${said}"`;
		},
	},
	{
		area: "What a page shows", name: "the part that the address names (#done)", page: "Address", want: "done, open", address: "#done",
		html: out,
		plain: `const show = () => { out.textContent = location.hash.slice(1); }; onhashchange = show; show();`,
		check: async (t) => {
			const first = await t.text("out"); await t.run("location.hash = 'open'"); await sleep(100);
			const said = [first.trim(), (await t.text("out")).trim()]; return said.join() == "done,open" ? "done, open" : `the page only gets "${said.join('" and "')}"`;
		},
	},
	{
		area: "What a page shows", name: "Back returns to page 1 of a list", page: "Back", want: "page 2, page 1",
		html: button("next", "Next") + `<p id="out">page 1</p>`,
		plain: `const show = () => { out.textContent = "page " + (history.state || 1); }; next.onclick = () => { history.pushState(2, "", "?page=2"); show(); }; onpopstate = show;`,
		check: async (t) => { await t.click("next"); const first = await t.text("out"); await t.run("history.back()"); await sleep(300); return first + ", " + ((await t.text("out")) || "the page is gone"); },
	},

	// The server
	{
		area: "What a page sends and gets", name: "data in the page (JSON)", page: "Data", want: "Go: one, two", data: `{"Title":"Go","Lessons":["one","two"]}`,
		html: out,
		plain: `const c = JSON.parse(document.getElementById("goweb-data").textContent); out.textContent = c.Title + ": " + c.Lessons.join(", ");`,
		check: (t) => t.text("out"),
	},
	{
		area: "What a page sends and gets", name: "70,000 letters are saved", page: "Large", want: "200 70002",
		html: button("send", "Save") + out,
		plain: `send.onclick = async () => { const r = await fetch("/length", { method: "PUT", body: JSON.stringify("a".repeat(70000)) }); out.textContent = r.status + " " + (await r.text()); };`,
		check: async (t) => { await t.click("send"); await t.until("out.textContent != ''"); return t.text("out"); },
	},
	{
		area: "What a page sends and gets", name: "a new comment, as a signed-in visitor (POST, with a header)", page: "Comment", want: "201 created",
		html: button("send", "Send") + out,
		plain: `send.onclick = async () => { const r = await fetch("/comments", { method: "POST", headers: { Authorization: "Token abc" }, body: JSON.stringify("hello") }); out.textContent = r.status + " " + (await r.text()); };`,
		check: async (t) => { await t.click("send"); await t.until("out.textContent != ''"); return t.text("out"); },
	},
	{
		area: "What a page sends and gets", name: "a choice that the server knows on the next visit (cookie)", page: "Theme", want: "200 theme=dark",
		html: button("send", "Dark") + out,
		plain: `send.onclick = async () => { document.cookie = "theme=dark; path=/"; const r = await fetch("/cookie"); document.cookie = "theme=; path=/; max-age=0"; out.textContent = r.status + " " + (await r.text()); };`,
		check: async (t) => { await t.click("send"); await t.until("out.textContent != ''"); const said = (await t.text("out")).trim(); return said == "200" ? "the server gets no cookie" : said; },
	},
	{
		area: "What a page sends and gets", name: "answers that come in another order than the questions", page: "Search", want: "200 results for abc",
		html: `<input id="field">` + out,
		plain: `let stop; field.oninput = async () => { stop?.abort(); stop = new AbortController(); try { const r = await fetch("/search?q=" + field.value, { signal: stop.signal }); out.textContent = r.status + " " + (await r.text()); } catch {} };`,
		check: async (t) => { await t.click("field"); await t.type("abc"); await sleep(900); return t.text("out"); },
	},
	{
		area: "What a page sends and gets", name: "a last word when somebody leaves", page: "Left", want: "bye",
		html: out,
		plain: `onpagehide = () => navigator.sendBeacon("/left", JSON.stringify("bye"));`,
		check: async (t, { site, left }) => { left.length = 0; await t.run(`location.href = ${JSON.stringify(site + "empty")}`); await sleep(500); return left[0]?.replaceAll('"', "") || "nothing"; },
	},

	// Conditions
	{
		area: "What happens to a page", name: "opened from the disk, without a server", page: "Counter", want: "1", from: "disk",
		html: button("count", "Count") + out,
		plain: `let n = 0; count.onclick = () => { out.textContent = ++n; };`,
		check: async (t) => { await t.click("count"); return (await t.text("out")) || "the button does nothing, without a message"; },
	},
	{
		area: "What happens to a page", name: "shown in a frame with sandbox", page: "Counter", want: "1", from: "frame",
		html: button("count", "Count") + out,
		plain: `let n = 0; count.onclick = () => { out.textContent = ++n; };`,
		check: async (t, { frame }) => {
			await t.run("document.querySelector('iframe').scrollIntoView()"); await sleep(200);
			const at = await t.run("(() => { const r = document.querySelector('iframe').getBoundingClientRect(); return [r.x, r.y]; })()");
			const inside = await t.run("(() => { const r = document.getElementById('count').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()", frame());
			for (const type of ["mousePressed", "mouseReleased"]) await t.mouse(type, { x: at[0] + inside[0] + 2, y: at[1] + inside[1] + 2 });
			await sleep(100); return (await t.run("out.textContent", frame())) || "the button does nothing, without a message";
		},
	},
	{
		area: "What happens to a page", name: "two clicks before its code has arrived", page: "Counter", want: "2", from: "slow",
		html: button("count", "Count") + out,
		plain: `let n = 0; count.onclick = () => { out.textContent = ++n; };`,
		check: async (t) => { await t.click("count"); await t.click("count"); await sleep(1500); const first = await t.text("out"); return first || "both are lost, without a message"; },
	},
	{
		area: "What happens to a page", name: "translated by the browser", page: "Counter", want: "1",
		html: button("count", "Count") + `<p id="out">0</p>`,
		plain: `let n = 0; count.onclick = () => { out.textContent = ++n; };`,
		check: async (t) => {
			// Google Translate puts each text into two <font> elements.
			await t.run(`(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) if (w.currentNode.data.trim() && !w.currentNode.parentElement.closest("script")) l.push(w.currentNode); for (const x of l) { const a = document.createElement("font"), b = document.createElement("font"); a.append(b); x.replaceWith(a); b.append(x.data); } })()`);
			await t.click("count"); return t.text("out");
		},
	},
	{
		area: "What happens to a page", name: "left and opened again with Back", page: "Counter", want: "2, from memory",
		html: button("count", "Count") + out,
		plain: `let n = 0; count.onclick = () => { out.textContent = ++n; };`,
		check: async (t, { site }) => {
			await t.click("count"); await t.run(`addEventListener("pageshow", (e) => { window.kept = e.persisted; })`);
			await t.run(`location.href = ${JSON.stringify(site + "empty")}`); await t.until("location.pathname == '/empty' && document.readyState == 'complete'");
			await t.run("history.back()"); await t.until("!!document.getElementById('count')"); await sleep(200);
			if (!(await t.run("window.kept"))) return "not tested: this browser doesn't keep the page";
			await t.click("count"); return (await t.text("out")) + ", from memory";
		},
	},
	{
		area: "What happens to a page", name: "open in two tabs", page: "Tabs", want: "dark",
		html: button("send", "Dark") + out,
		plain: `send.onclick = () => localStorage.setItem("theme", "dark"); onstorage = (e) => { out.textContent = e.newValue; };`,
		check: async (t, { browser, address }) => {
			const other = await browser.tab(address); await other.click("send"); await t.until("out.textContent != ''"); await other.close();
			await t.run("localStorage.clear()"); return (await t.text("out")).replace(" 0 ", "").trim();
		},
	},
	{
		area: "What happens to a page", name: `gets ${hostile.length} texts from strangers that try to run code`, page: "Hostile", want: `${hostile.length} are shown, none runs`,
		data: JSON.stringify({ Texts: hostile }).replaceAll("<", "\\u003c"),
		html: out,
		plain: `JSON.parse(document.getElementById("goweb-data").textContent).Texts.forEach((text, i) => { for (const tag of ["p", "input", "img", "option"]) { const e = document.createElement(tag); e.id = "text" + i + tag; e.textContent = text; for (const name of ["title", "class", "alt", "placeholder", "data-text"]) e.setAttribute(name, text); if (tag == "input") e.value = text; out.append(e); } });`,
		check: async (t) => {
			await sleep(200);
			const shown = await t.run(`JSON.parse(document.getElementById("goweb-data").textContent).Texts.filter((text, i) => document.getElementById("text" + i + "p")?.textContent === text).length`);
			return `${shown} are shown, ${(await t.run("window.ran")) ? "and one runs" : "none runs"}`;
		},
	},
	{
		area: "What happens to a page", name: "a mistake in its code: the visitor is told", page: "Mistake", want: "told",
		html: button("send", "Send") + out,
		plain: `send.onclick = () => { [].five.six = 1; }; onerror = () => { document.getElementById("goweb-stopped").hidden = false; };`,
		check: async (t) => { await t.click("send"); return (await t.run("!document.getElementById('goweb-stopped').hidden")) ? "told" : "not told"; },
	},
	{
		area: "What happens to a page", name: "a mistake in its code: a program that collects errors is told", page: "Mistake", want: "told",
		html: button("send", "Send") + out,
		plain: `send.onclick = () => { [].five.six = 1; };`,
		check: async (t) => {
			await t.run(`window.heard = []; addEventListener("error", (e) => heard.push(e.message)); addEventListener("unhandledrejection", (e) => heard.push(e.reason))`);
			await t.click("send"); await sleep(50); return (await t.run("heard.length")) ? "told" : "not told";
		},
	},
	{
		area: "What happens to a page", name: "a click during a long calculation", page: "Busy", want: "at once",
		html: button("busy", "Calculate") + button("other", "Other") + out,
		plain: `document.getElementById("busy").onclick = () => { const code = "let n = 0; for (let i = 0; i < 9e8; i++) n ^= i; postMessage(n)"; new Worker(URL.createObjectURL(new Blob([code]))).onmessage = () => {}; }; other.onclick = () => { out.textContent = "opened"; };`,
		check: async (t) => {
			await t.click("other"); const once = await t.text("out"); await t.run("out.textContent = ''"); if (once != "opened") return "the button doesn't work";
			const a = await t.place("busy"), b = await t.place("other");
			for (const type of ["mousePressed", "mouseReleased"]) t.mouse(type, a);
			await sleep(100); const start = Date.now();
			for (const type of ["mousePressed", "mouseReleased"]) t.mouse(type, b);
			await t.until("out.textContent == 'opened'", 20000); return Date.now() - start < 300 ? "at once" : "only after the calculation";
		},
	},
	{
		area: "What happens to a page", name: "used for a long time: 100,000 clicks", page: "Counter", want: "100000, and no memory is lost",
		html: button("count", "Count") + out,
		plain: `let n = 0; count.onclick = () => { out.textContent = ++n; };`,
		check: async (t) => {
			const clicks = (n) => t.run(`for (let i = 0; i < ${n}; i++) count.click()`);
			const memory = async () => { await t.send("HeapProfiler.collectGarbage"); return (await t.send("Runtime.getHeapUsage")).usedSize; };
			await clicks(50000); const before = await memory(); await clicks(50000); const grown = (await memory()) - before;
			return (await t.text("out")) + (grown < 100000 ? ", and no memory is lost" : `, and ${Math.round(grown / 50000)} bytes for each click`);
		},
	},
];
