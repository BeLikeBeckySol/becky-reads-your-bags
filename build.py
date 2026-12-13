#!/usr/bin/env python3
# Build public/app.js from src/app.js.tmpl (injects demo wallets and the CoinGecko demo key).
# The key is read from ~/.secrets/coingecko_demo_key and never printed.
import json, os
D = os.path.dirname(os.path.abspath(__file__))
demo = json.load(open(os.path.join(D, "src/demo-wallets.json")))
s = open(os.path.join(D, "src/app.js.tmpl")).read().replace("__DEMO_WALLETS__", json.dumps(demo))
key = open(os.path.expanduser("~/.secrets/coingecko_demo_key")).read().strip()
if not key or '"' in key or "'" in key:
    raise SystemExit("bad or missing CoinGecko demo key")
s = s.replace("__CG_DEMO_KEY__", key)
open(os.path.join(D, "public/app.js"), "w").write(s)
print("app.js built with", len(demo), "demo wallets; demo key injected:", "__CG_DEMO_KEY__" not in s)
