const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
  const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  p.on('pageerror', e => console.log('pageerror', e.message));
  await p.goto(process.argv[2], { waitUntil: 'networkidle2' });
  await p.click('[data-tab=daily]'); await new Promise(r=>setTimeout(r,2500));
  console.log(await p.evaluate(()=>document.querySelector('#daily').innerText));
  await p.click('#agreeBtn'); await new Promise(r=>setTimeout(r,5000));
  console.log('---', await p.evaluate(()=>document.querySelector('#daily').innerText), await p.evaluate(()=>localStorage.getItem('daily')));
  // simulate a day passing
  await p.evaluate(()=>{ const s=JSON.parse(localStorage.getItem('daily')); s.pending.lockedAt-=86400e3; s.pending.priceAtLock*=0.5; localStorage.setItem('daily',JSON.stringify(s)); });
  await p.reload({ waitUntil: 'networkidle2' }); await p.click('[data-tab=daily]'); await new Promise(r=>setTimeout(r,5000));
  console.log('--- after', await p.evaluate(()=>document.querySelector('#daily').innerText));
  await p.screenshot({ path: process.argv[3] });
  await b.close();
})();