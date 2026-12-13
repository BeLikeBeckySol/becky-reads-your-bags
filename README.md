# Becky Reads Your Bags

Solana wallet tarot. Paste a wallet; Becky pulls 3 Major Arcana cards for your top 3 bags (by USD value) and roasts them using live CoinGecko onchain data. Built for the Superteam x CoinGecko "Long Tail" hackathon (Consumer Apps).

Live: https://fierce-ravine-k343.here.now/

## How it works (100% static, client-side)
- Wallet balances: Jupiter public holdings API (keyless, CORS-friendly). Fallbacks: custom RPC (?rpc=URL, saved in localStorage) then api.mainnet-beta.solana.com (which rejects browser-origin requests, so it is a last resort).
- Market data: CoinGecko onchain API. Default = Demo API key (api.coingecko.com/api/v3/onchain, x-cg-demo-api-key header; key injected at build by build.py from ~/.secrets/coingecko_demo_key, max 30 addresses per multi call). If the keyed call fails, falls back to keyless GeckoTerminal (api.geckoterminal.com/api/v2) for the session tokens/multi?include=top_pools, plus pools endpoints for 24h/6h/1h change.
  Override key: open the site once with ?cgkey=KEY&cgplan=pro (or demo), or set window.BECKY_CONFIG = {cgKey, cgPlan} in index.html. Switches to that key on pro-api.coingecko.com/api/v3/onchain (or api.coingecko.com/api/v3/onchain for demo keys). CORS verified for both.
- Spam-heavy wallets (>29 tokens): pre-ranked with Jupiter token search, then the top 29 + SOL + $BECKY are priced on CoinGecko.
- Ranking uses "credible value" = min(bag USD, 30% of pool liquidity) so illiquid airdrops can't top the spread.
- $BECKY rule: always upright, always favorable spin; disclosure line shown.
- Readings are deterministic per wallet per day (seeded hash).
- Share image: 1080x1920 canvas, same-origin art (no taint); Web Share API with file, download fallback, X intent link.
- Daily Pull: one UP/DOWN call per day on a rotating token; lock agree/disagree; resolved after 20h against CoinGecko price; streak in localStorage.
- Deep links: ?w=<wallet> or ?t=<token mint>.

## Files
- src/app.js.tmpl  -> source of the app (build.py injects src/demo-wallets.json and writes public/app.js)
- public/          -> deployed site (index.html, style.css, app.js, cards.json, art/, fonts/, og.jpg)
- build.py         -> python3 build.py
- publish.py       -> python3 publish.py (here.now; updates the site in site-slug.txt; key read from ~/.herenow/credentials, never printed)
- test/            -> puppeteer-core smoke tests (shot.js, live.js, daily-live.js)

- Cache: localStorage, 2 min for readings (survives reloads), 10 min for Daily Pull prices; in-flight de-duplication. ?cgkey=default clears an override.
