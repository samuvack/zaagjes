import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pw = require('playwright');
const [,, url, out] = process.argv;
const b = await pw.chromium.launch({ channel: 'chrome', args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + process.cwd() + '/data/fake_cam.y4m'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
p.on('pageerror', e => console.log('pageerror:', e.message));
await p.goto(url); await p.click('#startKnop'); await p.waitForTimeout(6000);
await p.screenshot({ path: out });
await p.click('#pauze'); await p.waitForTimeout(300);
// tik midden op de eerste zichtbare track
const t = await p.evaluate(() => 1);
await p.mouse.click(422, 195); await p.waitForTimeout(300);
const t0 = Date.now(); await p.click('#nee'); console.log('leren duurde ms', Date.now() - t0);
await p.click('#menuKnop'); console.log(await p.textContent('#geleerd'));
await p.screenshot({ path: out.replace('.png','_menu.png') });
await b.close();
