// Runs the grid page in Node.js instead of a browser: node grid.mjs FILE GO.json
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const [, , file, go] = process.argv;
globalThis.fetch = async () => ({ json: async () => JSON.parse(readFileSync(go, "utf8")) });
await import(pathToFileURL(file).href);
while (!globalThis.grid) await new Promise((yes) => setTimeout(yes, 5));
const { cases, different, differences } = globalThis.grid;
console.log(different ? `different: ${differences[0]}` : `the same in ${cases} cases`);
process.exit();
