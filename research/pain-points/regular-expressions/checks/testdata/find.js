// Counts what each pattern finds in the text, and how long that takes.
const { readFileSync } = require("node:fs");
const dir = process.argv[2];
const text = readFileSync(dir + "/text", "utf8");
const answer = {};
for (const [what, pattern] of Object.entries(JSON.parse(readFileSync(dir + "/patterns", "utf8")))) {
  let best = Infinity, found = 0;
  for (let i = 0; i < 5; i++) {
    const re = new RegExp(pattern, "g");
    const start = performance.now();
    found = 0;
    for (const match of text.matchAll(re)) found++;
    best = Math.min(best, performance.now() - start);
  }
  answer[what] = { Found: found, Milliseconds: best };
}
console.log(JSON.stringify(answer));
