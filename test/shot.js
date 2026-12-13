const puppeteer = require('puppeteer-core');
const fs = require('fs');
(async () => {
  const [,, url, out, wait='90000'] = process.argv;
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox','--disable-dev-shm-usage'], headless: 'new' });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const logs = [];
  p.on('console', m => { if (['error','warning'].includes(m.type())) logs.push(m.type()+': '+m.text()); });
  p.on('pageerror', e => logs.push('pageerror: '+e.message));
  p.on('requestfailed', r => logs.push('reqfailed: '+r.url().slice(0,100)+' '+(r.failure()||{}).errorText));
  await p.goto(url, { waitUntil: 'networkidle2' });
  const t0 = Date.now();
  try { await p.waitForFunction(() => window.__shareReady || !document.querySelector('#status').hidden && document.querySelector('#status').classList.contains('err'), { timeout: +wait }); } catch (e) { logs.push('timeout'); }
  await new Promise(r => setTimeout(r, 1200));
  const info = await p.evaluate(() => ({ status: document.querySelector('#status').innerText, verdict: document.querySelector('#verdict').innerText, meta: document.querySelector('#readingFor').innerText,
    rows: [...document.querySelectorAll('.slot .txt')].map(x => x.innerText.replace(/\n/g,' | ')), scrollW: document.documentElement.scrollWidth, xhref: (document.querySelector('#xBtn')||{}).href }));
  console.log(JSON.stringify(info, null, 1)); console.log('secs', (Date.now()-t0)/1000);
  await p.screenshot({ path: out + '-top.png' });
  await p.evaluate(() => document.querySelector('#spread').scrollIntoView());
  await p.screenshot({ path: out + '-full.png', fullPage: true });
  const data = await p.evaluate(async () => { const s = document.querySelector('#sharePreview').src; if (!s) return null; const bl = await (await fetch(s)).blob(); return await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(bl); }); });
  if (data) fs.writeFileSync(out + '-story.png', Buffer.from(data.split(',')[1], 'base64'));
  console.log(logs.join('\n'));
  await b.close();
})();