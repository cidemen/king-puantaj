"""The menu always offers "let other phones join", before, during and after sharing (a stand-in for the Android side).  python test/menu.py OUTDIR"""
import glob, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
O = sys.argv[1]; os.makedirs(O, exist_ok=True); bad = 0
def ok(n, c, x=""):
    global bad; bad += not c; print("ok  " if c else "BAD ", n, "" if c else str(x)[:300])
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=glob.glob(os.path.expanduser("~/Library/Caches/ms-playwright/chromium_headless_shell-*/chrome-mac/headless_shell"))[0])
    g = b.new_context(viewport={"width": 390, "height": 780}).new_page(); g.set_default_timeout(4000); er = []; g.on("pageerror", lambda e: er.append(str(e)))
    g.add_init_script("window.AndroidKing=new Proxy({},{get:(o,k)=>k==='address'?()=>'192.168.1.5:5464':()=>''})"); g.goto((Path(__file__).parent.parent / "index.html").as_uri()); g.wait_for_timeout(300); g.click("#studio"); g.wait_for_timeout(500)
    offer = g.locator("main .btn", has_text="Diğer telefonlar da katılsın"); home = lambda: (g.evaluate("location.hash='#/'"), g.wait_for_timeout(250))
    def begin(): g.click("[data-a=new]"); [g.fill(f'.seat input[data-i="{i}"]', n) for i, n in enumerate("ABCD")]; g.click('[data-a=starter][data-v="0"]'); g.click("[data-a=begin]"); g.wait_for_timeout(300)
    ok("first menu", offer.count() == 1); begin(); home(); ok("menu during a game", offer.count() == 1); g.screenshot(path=O + "/menu-alone.png")
    offer.click(); g.wait_for_selector(".joinme .qr"); home(); ok("menu while sharing", offer.count() == 1, g.inner_text("#app")); offer.click(); g.wait_for_timeout(200); ok("it opens the code", g.locator(".joinme .qr").count() == 1)
    home(); g.evaluate("kingScreens([{seat:1,game:''},{seat:-1,game:''}])"); g.wait_for_timeout(200); ok("shows who joined", "2 telefon" in offer.inner_text(), offer.inner_text()); g.screenshot(path=O + "/menu-sharing.png")
    offer.click(); g.click("[data-a=hostOff]"); g.wait_for_timeout(500); home(); ok("menu after sharing stops", offer.count() == 1); ok("no page errors", not er, er)
print("ALL OK" if not bad else f"{bad} BAD"); sys.exit(bool(bad))
