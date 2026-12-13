const puppeteer = require('puppeteer-core');
const sl = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
  for (const w of process.argv.slice(2)) {
    const p = await b.newPage();
    const reqs = [];
    p.on('response', r => { const u = r.url(); if (/coingecko|geckoterminal/.test(u) && r.request().method() === 'GET') reqs.push(r.status() + ' ' + u.replace(/\?.*/, '').replace(/multi\/(.{8}).*/, 'multi/$1...').slice(0, 90)); });
    await p.goto('https://fierce-ravine-k343.here.now/?w=' + w, { waitUntil: 'networkidle2' });
    await p.waitForFunction(() => window.__shareReady || document.querySelector('#status').classList.contains('err'), { timeout: 150000 }).catch(() => console.log('timeout'));
    await sl(800);
    console.log(w.slice(0, 6), await p.evaluate(() => [document.querySelector('#readingFor').innerText, ...[...document.querySelectorAll('.slot .tok')].map(x => x.innerText.replace(/\s+/g, ' '))]));
    console.log('  coingecko GETs:', reqs.length, reqs.join(' ; '));
    await p.close(); await sl(3000);
  }
  await b.close();
})();
