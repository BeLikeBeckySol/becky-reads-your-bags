#!/usr/bin/env python3
"""Publish / republish the Becky Reads Your Bags app on here.now (authenticated = permanent).

Usage:
  python3 publish.py            # create site if site-slug.txt is missing, else update that site
Flow: create/update publish (file list) -> PUT bytes to presigned URLs -> finalize.
The API key is read from ~/.herenow/credentials and is never printed.
After finalize, the returned siteUrl is saved to site-url.txt.
"""
import os, sys, json, hashlib, mimetypes, urllib.request, urllib.error

SITE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(SITE, "public")
SLUG_FILE = os.path.join(SITE, "site-slug.txt")
URL_FILE = os.path.join(SITE, "site-url.txt")
API = "https://here.now/api/v1"
CLIENT = "grok-bot/agent"

def key():
    with open(os.path.expanduser("~/.herenow/credentials")) as f:
        return f.read().strip()

def api(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(API + path, data=data, method=method)
    req.add_header("Authorization", "Bearer " + key())
    req.add_header("X-HereNow-Client", CLIENT)
    if data is not None:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        msg = e.read().decode(errors="replace")
        print(f"HTTP {e.code} on {method} {path}: {msg[:1500]}", file=sys.stderr)
        raise SystemExit(1)

def ctype(path):
    if path.endswith(".html"): return "text/html; charset=utf-8"
    if path.endswith(".css"): return "text/css; charset=utf-8"
    if path.endswith(".js"): return "text/javascript; charset=utf-8"
    if path.endswith(".json"): return "application/json"
    if path.endswith(".png"): return "image/png"
    if path.endswith(".txt"): return "text/plain; charset=utf-8"
    if path.endswith(".jpg") or path.endswith(".jpeg"): return "image/jpeg"
    if path.endswith(".ttf"): return "font/ttf"
    if path.endswith(".woff2"): return "font/woff2"
    return mimetypes.guess_type(path)[0] or "application/octet-stream"

def list_files():
    out = []
    for root, dirs, files in os.walk(PUB):
        dirs[:] = [d for d in dirs if not d.startswith(".") or d == ".herenow"]
        for fn in files:
            if fn.startswith(".") and not root.endswith(".herenow"): continue
            full = os.path.join(root, fn)
            rel = os.path.relpath(full, PUB).replace(os.sep, "/")
            b = open(full, "rb").read()
            out.append({"path": rel, "size": len(b), "contentType": ctype(rel),
                        "hash": hashlib.sha256(b).hexdigest(), "_full": full})
    return sorted(out, key=lambda x: x["path"])

def guard_no_secrets(files):
    """Refuse to publish if any file contains the CoinGecko key (it must stay server-side)."""
    kp = os.path.expanduser("~/.secrets/coingecko_demo_key")
    if not os.path.exists(kp): return
    k = open(kp).read().strip().encode()
    if not k: return
    for f in files:
        if k in open(f["_full"], "rb").read():
            raise SystemExit("refusing to publish: " + f["path"] + " contains the CoinGecko key")

def main():
    files = list_files()
    guard_no_secrets(files)
    manifest = [{k: v for k, v in f.items() if k != "_full"} for f in files]
    body = {"files": manifest, "displayName": "Becky Reads Your Bags",
            "displayDescription": "Solana wallet tarot: Becky pulls 3 cards and roasts your bags with live CoinGecko onchain data"}
    slug = open(SLUG_FILE).read().strip() if os.path.exists(SLUG_FILE) else ""
    if slug:
        print(f"Updating existing site {slug} with {len(files)} files")
        resp = api("PUT", f"/publish/{slug}", body)
    else:
        print(f"Creating new site with {len(files)} files")
        resp = api("POST", "/publish", body)
    slug = resp["slug"]
    up = resp["upload"]
    version = up["versionId"]
    by_path = {f["path"]: f for f in files}
    uploads = up.get("uploads", [])
    print(f"slug={slug} versionId={version} uploads={len(uploads)} skipped={len(up.get('skipped', []) or [])}")
    for u in uploads:
        f = by_path[u["path"]]
        data = open(f["_full"], "rb").read()
        req = urllib.request.Request(u["url"], data=data, method=u.get("method", "PUT"))
        for hk, hv in (u.get("headers") or {}).items():
            req.add_header(hk, hv)
        with urllib.request.urlopen(req, timeout=300) as r:
            if r.status not in (200, 201, 204):
                raise SystemExit(f"upload failed {u['path']}: {r.status}")
    fin = api("POST", f"/publish/{slug}/finalize", {"versionId": version})
    site_url = fin["siteUrl"]
    with open(SLUG_FILE, "w") as f: f.write(slug + "\n")
    with open(URL_FILE, "w") as f: f.write(site_url + "\n")
    safe = {k: fin.get(k) for k in ("success", "slug", "siteUrl", "primaryUrl", "urls", "currentVersionId", "unchanged", "warnings", "publishStatus")}
    print(json.dumps(safe, indent=1))

if __name__ == "__main__":
    main()
