const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
  const p = await b.newPage();
  p.on('console', m => console.log('console', m.type(), m.text()));
  p.on('pageerror', e => console.log('pageerror', e.message));
  p.on('response', r => { if (!r.url().includes('/art/')) console.log('resp', r.status(), r.url().slice(0,120)); });
  await p.goto(process.argv[2], { waitUntil: 'load' });
  for (let i=0;i<8;i++){ await new Promise(r=>setTimeout(r,2500)); console.log(await p.evaluate(()=>JSON.stringify({ready:window.__ready, st:document.querySelector('#status').innerText, hidden:document.querySelector('#reading').hidden}))); }
  await b.close();
})();