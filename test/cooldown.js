// Cooldown test: each wallet gets one reading per 6 hours.
// Usage: node cooldown.js <base url>
const puppeteer = require('puppeteer-core');
const sl = (ms) => new Promise(r => setTimeout(r, ms));
const W = 'FHpcNSe6tb2n15bAdq4BkeYWGyZKFD7yLYrH92ng7wCT';
let fails = 0;
const check = (name, ok, extra = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? '  [' + extra + ']' : '')); if (!ok) fails++; };
(async () => {
  const base = process.argv[2] || 'http://localhost:8766/';
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
  const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const reqs = [];
  p.on('request', r => { const u = r.url(); if (/coingecko|geckoterminal|\/cg\/|jup\.ag|solana\.com/.test(u)) reqs.push(u.replace(/\?.*/, '').slice(0, 90)); });
  p.on('pageerror', e => { console.log('pageerror', e.message); fails++; });
  const waitReady = () => p.waitForFunction(() => window.__shareReady === true, { timeout: 150000 });
  const snap = () => p.evaluate(() => ({
    rows: [...document.querySelectorAll('.slot')].map(li => li.innerText.replace(/\s*\n\s*/g, ' | ')),
    flipped: [...document.querySelectorAll('.slot .face.front img')].map(i => i.getAttribute('src') + (i.closest('.front').classList.contains('rev') ? ' rev' : '')),
    for: document.querySelector('#readingFor').innerText, verdict: document.querySelector('#verdict').innerText,
    note: document.querySelector('#cooldown') && !document.querySelector('#cooldown').hidden ? document.querySelector('#cooldown').innerText : '',
    share: !!document.querySelector('#sharePreview').src && document.querySelector('#sharePreview').src.startsWith('blob:'),
    shareShown: !document.querySelector('#shareBox').hidden,
    x: document.querySelector('#xBtn').href,
  }));
  const readViaInput = async (addr) => {
    await p.evaluate(() => { document.querySelector('#wallet').value = ''; });
    await p.type('#wallet', '  ' + addr + ' ');
    await p.click('#walletForm button[type=submit]'); await waitReady(); await sl(600);
  };

  await p.goto(base, { waitUntil: 'networkidle2' }); await p.waitForFunction(() => window.__ready);
  // 1. fresh reading
  reqs.length = 0;
  await readViaInput(W);
  const first = await snap(); const firstReqs = reqs.length;
  check('first read fetches data', firstReqs > 0, firstReqs + ' requests');
  check('first read shows no cooldown note', first.note === '', first.note);
  const stored = await p.evaluate((w) => JSON.parse(localStorage.getItem('wr:' + w) || 'null'), W);
  check('reading saved in localStorage keyed by trimmed wallet', !!(stored && stored.at && stored.r && stored.r.kind === 'wallet'));

  // 2. read again via input (with stray spaces) -> saved reading, no requests
  reqs.length = 0;
  await readViaInput(W);
  let again = await snap();
  check('re-read via input: no CoinGecko/Jupiter requests', reqs.length === 0, reqs.length + ' requests');
  check('re-read via input: identical cards/lines/numbers', JSON.stringify(again.rows) === JSON.stringify(first.rows) && JSON.stringify(again.flipped) === JSON.stringify(first.flipped) && again.verdict === first.verdict && again.for === first.for);
  check('re-read via input: cooldown note with countdown', /Becky already read these bags\. The cards recharge in \d+h \d\dm\./.test(again.note), again.note);
  check('saved reading can still be shared', again.share && again.shareShown && again.x.startsWith('https://x.com/intent/tweet'));
  console.log('   note:', again.note);

  // 3. ?w= deep link reload
  reqs.length = 0;
  await p.goto(base + '?w=' + W, { waitUntil: 'networkidle2' }); await waitReady(); await sl(600);
  again = await snap();
  check('?w= deep link: no data requests', reqs.length === 0, reqs.length + ' requests');
  check('?w= deep link: identical reading + note', JSON.stringify(again.rows) === JSON.stringify(first.rows) && /recharge in/.test(again.note));

  // 4. demo wallet button: click until a wallet repeats; repeats must come from the saved reading
  let demoRepeats = 0, demoBad = 0; const demoSeen = new Set([W]); // W was already read above
  for (let i = 0; i < 10; i++) {
    await p.evaluate(() => { window.__shareReady = false; });
    reqs.length = 0;
    await p.click('#demoBtn'); await waitReady(); await sl(400);
    const w = await p.evaluate(() => document.querySelector('#wallet').value.trim());
    const note = (await snap()).note;
    if (demoSeen.has(w)) { demoRepeats++; if (!(reqs.length === 0 && /recharge in/.test(note))) demoBad++; }
    else if (note) demoBad++;
    demoSeen.add(w);
  }
  check('demo wallet button: repeated wallets served from saved reading', demoRepeats > 0 && demoBad === 0, demoRepeats + ' repeats, ' + demoBad + ' bad');
  // back to the test wallet's saved reading for the screenshot
  await p.goto(base + '?w=' + W, { waitUntil: 'networkidle2' }); await waitReady(); await sl(600);

  // screenshot of the cooldown state (mobile)
  await p.evaluate(() => window.scrollTo(0, 0)); await sl(300);
  await p.screenshot({ path: '/workspace/bags-demo/cooldown-mobile.png' });

  // 5. token reading is not limited: $BECKY twice should fetch/serve normally and never show the note
  reqs.length = 0;
  await p.click('#beckyBtn'); await waitReady(); await sl(500);
  const tok1 = await snap();
  await p.click('#beckyBtn'); await waitReady(); await sl(500);
  const tok2 = await snap();
  check('token reading ($BECKY) shows no cooldown note', tok1.note === '' && tok2.note === '', tok1.note + tok2.note);
  check('token reading still works', /BECKY/.test(tok2.for), tok2.for);

  // 6. fake time > 6h: move the stored timestamp back 6h + 1min, then read again -> fresh deal with network requests
  await p.evaluate((w) => { const s = JSON.parse(localStorage.getItem('wr:' + w)); s.at -= 6 * 3600e3 + 60e3; localStorage.setItem('wr:' + w, JSON.stringify(s)); }, W);
  reqs.length = 0;
  await p.goto(base, { waitUntil: 'networkidle2' }); await p.waitForFunction(() => window.__ready);
  await readViaInput(W);
  const fresh = await snap();
  check('after 6h: fresh reading fetches data again', reqs.length > 0, reqs.length + ' requests');
  check('after 6h: no cooldown note', fresh.note === '', fresh.note);
  const stored2 = await p.evaluate((w) => JSON.parse(localStorage.getItem('wr:' + w) || 'null'), W);
  check('after 6h: saved reading replaced with new timestamp', stored2 && Date.now() - stored2.at < 5 * 60e3, stored2 ? new Date(stored2.at).toISOString() : 'none');

  // 7. just under 6h still locked
  await p.evaluate((w) => { const s = JSON.parse(localStorage.getItem('wr:' + w)); s.at -= 6 * 3600e3 - 5 * 60e3; localStorage.setItem('wr:' + w, JSON.stringify(s)); }, W);
  reqs.length = 0;
  await readViaInput(W);
  again = await snap();
  check('5h55m later: still locked, no requests, ~5m left', reqs.length === 0 && /recharge in 5m\./.test(again.note), again.note);

  console.log(fails ? 'RESULT: ' + fails + ' FAILED' : 'RESULT: all checks passed');
  await b.close();
  process.exit(fails ? 1 : 0);
})();
