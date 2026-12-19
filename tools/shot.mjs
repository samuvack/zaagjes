import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(process.env.PW); }
const [,, url, out, w='1600', h='1300'] = process.argv;
const b = await pw.chromium.launch({channel: "chrome"});
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', m => console.log('console:', m.text()));
p.on('pageerror', e => console.log('pageerror:', e.message));
await p.goto(url);
await p.waitForFunction(() => document.title === 'done', null, { timeout: 120000 });
console.log(JSON.stringify(await p.evaluate(() => window.RESULT)));
await p.screenshot({ path: out, fullPage: true });
await b.close();
