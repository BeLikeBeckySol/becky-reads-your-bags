const puppeteer = require('puppeteer-core'); const fs=require('fs');
const U='https://fierce-ravine-k343.here.now/';
const sl=(ms)=>new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
  const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  p.on('pageerror', e => console.log('pageerror', e.message));
  await p.goto(U, { waitUntil: 'networkidle2' });
  await p.screenshot({ path: '/workspace/bags-demo/app-home-mobile.png' });
  // bad input
  await p.type('#wallet', 'not-a-wallet'); await p.click('#walletForm button[type=submit]'); await sl(500);
  console.log('bad:', await p.evaluate(()=>document.querySelector('#status').innerText));
  // $BECKY quick read
  await p.click('#beckyBtn');
  await p.waitForFunction(()=>window.__shareReady, {timeout:90000}); await sl(800);
  console.log('becky:', await p.evaluate(()=>[document.querySelector('#verdict').innerText, ...[...document.querySelectorAll('.slot .cname')].map(x=>x.innerText), location.search]));
  const data = await p.evaluate(async () => { const bl = await (await fetch(document.querySelector('#sharePreview').src)).blob(); return await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(bl); }); });
  fs.writeFileSync('/workspace/bags-demo/share-becky-token.png', Buffer.from(data.split(',')[1], 'base64'));
  await p.evaluate(()=>document.querySelector('#reading').scrollIntoView()); await p.screenshot({ path: '/workspace/bags-demo/app-becky-reading-mobile.png' });
  // demo wallet button
  await p.evaluate(()=>{window.__shareReady=false; window.scrollTo(0,0);}); await sl(30000);
  await p.click('#demoBtn');
  await p.waitForFunction(()=>window.__shareReady || document.querySelector('#status').classList.contains('err'), {timeout:150000}); await sl(800);
  console.log('demo:', await p.evaluate(()=>[document.querySelector('#readingFor').innerText, document.querySelector('#status').innerText, ...[...document.querySelectorAll('.slot .tok')].map(x=>x.innerText)]));
  // daily
  await sl(15000);
  await p.click('[data-tab=daily]'); await sl(1500); await p.click('#agreeBtn'); await sl(8000);
  console.log('daily:', await p.evaluate(()=>localStorage.getItem('daily')));
  await p.screenshot({ path: '/workspace/bags-demo/app-daily-mobile.png' });
  // desktop
  await p.setViewport({ width: 1280, height: 900 }); await p.click('[data-tab=read]'); await sl(500);
  await p.screenshot({ path: '/workspace/bags-demo/app-desktop.png' });
  await b.close();
})();