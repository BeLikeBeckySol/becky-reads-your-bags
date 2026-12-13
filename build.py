#!/usr/bin/env python3
"""Build public/app.js from src/app.js.tmpl (injects the demo wallets and the CoinGecko access mode).

Access modes (first match wins; settings come from the environment or a local, git-ignored .env file):
  COINGECKO_PROXY_URL=/cg      Same-origin proxy that adds your key server-side (what the live site uses). Nothing secret ends up in app.js.
  COINGECKO_API_KEY=...        Local builds only: embeds your CoinGecko Demo key in app.js. Do NOT publish that build.
  (neither)                    Keyless GeckoTerminal API (CoinGecko's free onchain data). Works out of the box, just rate-limited.
Usage: python3 build.py
"""
import json, os

D = os.path.dirname(os.path.abspath(__file__))

def load_env():
    env = dict(os.environ)
    p = os.path.join(D, ".env")
    if os.path.exists(p):
        for line in open(p):
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            env.setdefault(k.strip(), v.strip().strip('"').strip("'"))
    return env

env = load_env()
proxy = env.get("COINGECKO_PROXY_URL", "").strip()
key = env.get("COINGECKO_API_KEY", "").strip()
if '"' in proxy or '"' in key or "'" in key:
    raise SystemExit("bad COINGECKO_PROXY_URL / COINGECKO_API_KEY")

demo = json.load(open(os.path.join(D, "src/demo-wallets.json")))
s = open(os.path.join(D, "src/app.js.tmpl")).read().replace("__DEMO_WALLETS__", json.dumps(demo))
# an empty value leaves the placeholder, which the app treats as "not configured"
if proxy:
    s = s.replace("__CG_PROXY__", proxy)
if key and not proxy:
    s = s.replace("__CG_DIRECT_KEY__", key)
open(os.path.join(D, "public/app.js"), "w").write(s)
mode = "proxy " + proxy if proxy else ("direct key (local build, do not publish)" if key else "keyless GeckoTerminal")
print("app.js built with", len(demo), "demo wallets; CoinGecko mode:", mode)
