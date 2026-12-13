const puppeteer = require('puppeteer-core');
const fs = require('fs');
let KEY = ''; try { KEY = fs.readFileSync(process.env.HOME + '/.secrets/coingecko_demo_key', 'utf8').trim(); } catch {} // optional: only used to flag a leaked key in browser requests
const sl = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const [,, base, mode] = process.argv;
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
  const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const reqs = [];
  p.on('response', async r => { const u = r.url(); if (/coingecko|geckoterminal|\/cg\/|jup\.ag|solana\.com/.test(u)) { const h = r.request().headers(); const k = h['x-cg-demo-api-key']; reqs.push(r.request().method() + ' ' + r.status() + ' ' + u.replace(/multi\/([^?]{0,12})[^?]*/, 'multi/$1...').slice(0,110) + ' key=' + (k === undefined ? 'none' : (KEY && k === KEY ? 'KEY-SENT-FROM-BROWSER' : 'other'))); } });
  p.on('pageerror', e => console.log('pageerror', e.message));
  const show = (label) => { console.log('== ' + label + ': ' + reqs.length + ' api requests'); reqs.forEach(x => console.log('  ' + x)); reqs.length = 0; };
  const waitReading = () => p.waitForFunction(() => window.__shareReady || (document.querySelector('#status') && !document.querySelector('#status').hidden && document.querySelector('#status').classList.contains('err')), { timeout: 120000 });
  const rows = () => p.evaluate(() => [document.querySelector('#readingFor').innerText, document.querySelector('#verdict').innerText, document.querySelector('#status').innerText, ...[...document.querySelectorAll('.slot .txt')].map(x => x.innerText.replace(/\s*\n\s*/g, ' | '))]);

  await p.goto(base, { waitUntil: 'networkidle2' }); await sl(1500); show('page load');
  await p.click('#demoBtn'); await waitReading(); await sl(1000); console.log(await rows()); show('demo wallet');
  if (mode === 'shots') { await p.evaluate(() => document.querySelector('#spread').scrollIntoView()); await p.screenshot({ path: '/workspace/bags-demo/key-demo-wallet-mobile.png' }); }
  await p.reload({ waitUntil: 'networkidle2' }); await waitReading(); await sl(800); show('reload same wallet (cache)');
  await p.evaluate(() => { window.__shareReady = false; });
  await p.click('[data-tab=read]');
  await p.click('#beckyBtn'); await waitReading(); await sl(800); console.log(await rows()); show('read $BECKY');
  if (mode === 'shots') { const data = await p.evaluate(async () => { const bl = await (await fetch(document.querySelector('#sharePreview').src)).blob(); return await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(bl); }); }); fs.writeFileSync('/workspace/bags-demo/key-share-becky.png', Buffer.from(data.split(',')[1], 'base64')); }
  await p.click('[data-tab=daily]'); await sl(2500);
  console.log('daily:', await p.evaluate(() => document.querySelector('#daily').innerText.replace(/\s*\n\s*/g, ' | '))); show('daily tab open');
  const hasBtn = await p.$('#agreeBtn'); if (hasBtn) { await p.click('#agreeBtn'); await sl(5000); }
  console.log('daily after lock:', await p.evaluate(() => localStorage.getItem('daily'))); show('daily lock');
  await p.reload({ waitUntil: 'networkidle2' }); await sl(1500); await p.click('[data-tab=daily]'); await sl(2500);
  console.log('daily reload:', await p.evaluate(() => document.querySelector('#daily').innerText.replace(/\s*\n\s*/g, ' | '))); show('daily reload + tab');
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('daily')); if (s.pending) { s.pending.lockedAt -= 86400e3; localStorage.setItem('daily', JSON.stringify(s)); } });
  await p.reload({ waitUntil: 'networkidle2' }); await sl(1000); await p.click('[data-tab=daily]'); await sl(4000);
  console.log('daily settled:', await p.evaluate(() => document.querySelector('#daily').innerText.replace(/\s*\n\s*/g, ' | '))); show('daily settle after 24h');
  if (mode === 'shots') await p.screenshot({ path: '/workspace/bags-demo/key-daily-mobile.png' });
  await b.close();
})();
