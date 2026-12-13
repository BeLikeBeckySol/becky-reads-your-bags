# Becky Reads Your Bags 🔮

**Solana wallet tarot.** Paste any Solana wallet and Becky, a meme tarot reader, deals 3 Major Arcana cards for your top 3 bags. She roasts each one using live **CoinGecko onchain data**, then gives you a story-sized image to share. Read-only: no wallet connect, no signing, no sign-up.

- **Live app:** https://fierce-ravine-k343.here.now/
- **Built for:** Superteam × CoinGecko API "Long Tail" hackathon, **Consumer Apps** track
- **Token:** $BECKY on Solana, `8kVvtv5eiKsKXHMaVwHS7o5EDS1kexVjWVKXArPwpump` · [@BeLikeBeckySol](https://x.com/BeLikeBeckySol)

| Home | Wallet reading | Daily Pull | Share image |
|---|---|---|---|
| ![Home](docs/screenshots/1-home.png) | ![Wallet reading](docs/screenshots/2-wallet-reading.png) | ![Daily Pull](docs/screenshots/3-daily-pull.png) | ![Share image](docs/screenshots/4-share-image.png) |

## What it does
- **Read my bags:** paste a Solana wallet (or tap *Try a demo wallet*). Becky prices the wallet, picks the top 3 bags, and deals a card for each one with a verdict.
- **Read $BECKY / any token:** deals 3 cards for the last 24h, 6h and 1h of any Solana token mint.
- **Daily Pull:** each day Becky pulls a card and calls a rotating token UP or DOWN. You agree or disagree, and about 20 hours later the CoinGecko price settles it and updates your streak. The streak is stored per device in localStorage (no accounts, no leaderboard).
- **Shareable:** a 1080×1920 story image (Web Share API, download, or a Post-on-X link). Deep links: `?w=<wallet>` and `?t=<token mint>`.
- **One reading per wallet every 6 hours.** Once a wallet has been read, reading it again within 6 hours (input, demo wallet button, or `?w=` link) shows the same saved reading with a live countdown, e.g. *"🔮 Becky already read these bags. The cards recharge in 4h 12m."*, without calling any API. After 6 hours the next read deals fresh cards. Token readings ($BECKY, `?t=`) and the Daily Pull are not limited. The limit is per device/browser.
- **Mobile-first**, fully static, no backend of our own.
- **$BECKY bias:** readings about $BECKY always lean slightly in the token's favor, and the app says so: *"Becky is a little biased toward her own coin."* Entertainment only, not financial advice.

## How Coingecko API is used
CoinGecko's onchain API drives every reading. The app never shows a card that isn't chosen from live CoinGecko data.

| Endpoint (CoinGecko API, `/api/v3/onchain`) | Used for |
|---|---|
| `/networks/solana/tokens/multi/{addresses}?include=top_pools` | One batched call (up to 30 addresses on the Demo plan) returns price, 24h volume, liquidity and price change for every token in the wallet. Also used for token readings and for Daily Pull prices. |
| `/networks/solana/tokens/{address}/pools` | 1h / 6h / 24h price change when a token is the quote side of its top pool. |
| `/networks/solana/pools/{pool}` | SOL's price change (SOL/USDC pool). |

- Bags are ranked by *credible value* = min(bag USD value, 30% of pool liquidity), so a huge illiquid airdrop can't take over the reading.
- Each token's 24h move, volume and liquidity put it into a bucket (mooning, pumping, green, flat, red, dumping, rekt, ghost/illiquid, stablecoin, SOL). The bucket picks the card, whether it is upright or reversed, and a roast line that quotes the real numbers.
- A typical reading costs 1–2 CoinGecko calls. Readings are cached in localStorage for 2 minutes and Daily Pull prices for 10 minutes, and in-flight requests are de-duplicated.
- **The API key stays on the server.** The live site calls same-origin routes (`/cg/tokens/*`, `/cg/pools/*`). A [here.now proxy route](public/.herenow/proxy.json) forwards only those GET paths to `api.coingecko.com/api/v3/onchain/networks/solana/…` and adds the `x-cg-demo-api-key` header server-side from an account secret. The key never reaches the browser and is not in this repo. Each route is rate-limited per IP.
- **Fallback:** if the proxy fails or is rate-limited, the app switches to the keyless GeckoTerminal API (CoinGecko's free onchain data) for the rest of the session.
- "Powered by CoinGecko API" appears in the footer and on every share image.

## How Solana is used
- **Solana wallets are the input.** Balances come from Jupiter's public holdings API, with Solana RPC as a fallback (set your own with `?rpc=<url>`). It is read-only: no wallet connect and no transactions, so someone new to crypto can try it safely.
- **Solana long-tail tokens are what gets read.** The SPL tokens in a wallet are priced and judged through CoinGecko's Solana onchain data. Spam-heavy wallets (hundreds of airdrops) are pre-ranked with Jupiter token search first, and only the top tokens are priced.
- **The $BECKY token** is a Solana memecoin. It is always priced, so every wallet can get a $BECKY reading, and its own readings run through the same CoinGecko onchain data.

## Run it yourself
Requirements: Python 3 (to build) and any static file server. There are no npm dependencies for the app itself.

```bash
git clone https://github.com/BeLikeBeckySol/becky-reads-your-bags.git
cd becky-reads-your-bags
cp .env.example .env     # optional, see below
python3 build.py         # writes public/app.js
python3 -m http.server 8000 --directory public
# open http://localhost:8000
```

**It works with no key at all.** With nothing configured, `build.py` produces a build that uses the keyless GeckoTerminal API (CoinGecko's free onchain data). It is rate-limited but fine for trying the app. Try the demo wallet button, or open `?t=8kVvtv5eiKsKXHMaVwHS7o5EDS1kexVjWVKXArPwpump`.

To use your own CoinGecko key, set one of these in `.env` (git-ignored; see `.env.example`, which has placeholders only):

| Variable | Effect |
|---|---|
| `COINGECKO_PROXY_URL=/cg` | **Recommended.** Calls a same-origin proxy that adds your key server-side, like the live site. You need to provide the proxy; `public/.herenow/proxy.json` shows the routes. Nothing secret ends up in `app.js`. |
| `COINGECKO_API_KEY=CG-…` | Local testing only. Embeds your Demo key in `public/app.js`, so **never publish that build**. |

You can also try a key without rebuilding: open the app once with `?cgkey=YOUR_KEY&cgplan=demo` (or `pro`). It is stored only in your browser's localStorage, and `?cgkey=default` clears it.

### Tests
Smoke tests use puppeteer-core and Google Chrome against the live site (they print requests so you can confirm the key is never sent from the browser):
```bash
cd test && npm install
node keytest.js https://fierce-ravine-k343.here.now/    # demo wallet, reload cache, $BECKY, Daily Pull
node cooldown.js https://fierce-ravine-k343.here.now/   # one reading per wallet per 6 hours
node daily-live.js
```

### Deploying (here.now)
`python3 publish.py` uploads `public/` to the site named in `site-slug.txt` using your here.now key from `~/.herenow/credentials` (never printed), including `public/.herenow/proxy.json`. It refuses to publish if `public/` contains the CoinGecko key from `~/.secrets/coingecko_demo_key`. The key itself is stored once as a here.now account secret named `COINGECKO_DEMO_KEY`.

## What's new for the hackathon
Everything here was built from Dec 1, 2026 for this hackathon. Nothing is carried over from an earlier project, except the tarot card art, which is the deck made for @BeLikeBeckySol.

## Files
- `src/app.js.tmpl`: the whole app (reading engine, card logic, share image, Daily Pull). `build.py` writes `public/app.js` from it.
- `public/`: the deployed site (`index.html`, `style.css`, `cards.json`, `art/`, `fonts/`, `og.jpg`, `.herenow/proxy.json`).
- `build.py`, `publish.py`: build and deploy scripts.
- `docs/screenshots/`: the images above.
- `test/`: puppeteer smoke tests.

## Honest limits
- The Daily Pull is per device (localStorage). There are no accounts and no leaderboard.
- The "one reading per wallet every 6 hours" limit is enforced per device/browser (saved readings live in localStorage), because the app has no backend. Clearing site data, or using another browser or device, resets it.
- Demo wallets are random public wallets.
- Readings come from rule-based tarot text driven by market data. They are entertainment, not financial advice, and not a prediction.
