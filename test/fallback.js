const puppeteer = require('puppeteer-core');
const sl = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
  const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, isMobile: true });
  await p.setRequestInterception(true);
  p.on('request', r => { if (r.url().startsWith('https://api.coingecko.com/') && r.method() !== 'OPTIONS') r.respond({ status: 401, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: '{"status":{"error_code":401}}' }); else r.continue(); });
  const reqs = [];
  p.on('response', r => { const u = r.url(); if (/coingecko|geckoterminal/.test(u) && r.request().method() !== 'OPTIONS') reqs.push(r.status() + ' ' + u.slice(0, 70)); });
  p.on('pageerror', e => console.log('pageerror', e.message));
  await p.goto('http://localhost:8766/?t=8kVvtv5eiKsKXHMaVwHS7o5EDS1kexVjWVKXArPwpump', { waitUntil: 'networkidle2' });
  await p.waitForFunction(() => window.__shareReady || document.querySelector('#status').classList.contains('err'), { timeout: 120000 });
  console.log(await p.evaluate(() => [document.querySelector('#verdict').innerText, ...[...document.querySelectorAll('.slot .cname')].map(x => x.innerText)]));
  console.log(reqs);
  await b.close();
})();
