import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pw = require('playwright'); import fs from 'fs';
const [,, url, out] = process.argv;
const b = await pw.chromium.launch({channel:'chrome'}); const p = await b.newPage();
p.on('console', m => console.log('console:', m.text()));
await p.goto(url); await p.waitForFunction(() => document.title === 'done', null, { timeout: 600000 });
fs.writeFileSync(out, JSON.stringify(await p.evaluate(() => window.RESULT))); await b.close();
