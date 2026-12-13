const puppeteer = require('puppeteer-core');
const sl=(ms)=>new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
  const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  p.on('pageerror', e => console.log('pageerror', e.message));
  await p.goto('https://fierce-ravine-k343.here.now/', { waitUntil: 'networkidle2' });
  await p.click('[data-tab=daily]'); await sl(1500); await p.click('#agreeBtn');
  await p.waitForFunction(()=>localStorage.getItem('daily'), {timeout:60000}).catch(()=>{}); await sl(1000);
  console.log('daily:', await p.evaluate(()=>localStorage.getItem('daily')));
  await p.screenshot({ path: '/workspace/bags-demo/app-daily-mobile.png' });
  await p.evaluate(()=>{ const s=JSON.parse(localStorage.getItem('daily')); s.pending.lockedAt-=86400e3; s.pending.priceAtLock*=1.5; localStorage.setItem('daily',JSON.stringify(s)); });
  await p.reload({ waitUntil: 'networkidle2' }); await p.click('[data-tab=daily]'); await sl(4000);
  console.log('after:', await p.evaluate(()=>document.querySelector('#daily').innerText.replace(/\n+/g,' | ')));
  await p.setViewport({ width: 1280, height: 900 }); await p.click('[data-tab=read]'); await sl(500);
  await p.screenshot({ path: '/workspace/bags-demo/app-desktop.png' });
  await b.close();
})();