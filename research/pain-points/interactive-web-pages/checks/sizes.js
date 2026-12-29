// What each program weighs, plain and compressed with brotli at its highest
// setting: node sizes.js out/go1.27.5
const { readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { brotliCompressSync } = require('node:zlib');

const dir = process.argv[2];
const kib = (n) => (n / 1024).toFixed(1).padStart(8);
const row = (name, data) => console.log(name.padEnd(14), kib(data.length), kib(brotliCompressSync(data).length));

console.log(`${dir}\n${'KiB'.padEnd(14)}    plain   brotli`);
row('button.js', readFileSync(join(__dirname, 'button.js')));
for (const file of readdirSync(dir).sort()) row(file, readFileSync(join(dir, file)));
