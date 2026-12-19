// meet hoe snel de pagina op een tik reageert terwijl de analyse draait (CPU 6x vertraagd ~ gsm)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pw = require('playwright');
const url = process.argv[2];
const b = await pw.chromium.launch({ channel: 'chrome', args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + process.cwd() + '/data/fake_cam.y4m'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on('pageerror', e => console.log('pageerror:', e.message));
await p.goto(url); await p.click('#startKnop'); await p.waitForTimeout(5000);
const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
await p.waitForTimeout(3000);
const lat = [];
for (let i = 0; i < 6; i++) {
  const t0 = Date.now(); await p.click('#menuKnop'); await p.waitForSelector('#menu.open'); lat.push(Date.now() - t0);
  await p.click('#menuDicht'); await p.waitForTimeout(700);
}
console.log('reactietijd menu (ms):', lat.join(', '), '| status:', await p.textContent('#status'));
await b.close();
