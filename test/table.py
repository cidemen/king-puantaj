"""the big screen and four phones play together: python test/table.py OUTDIR"""
import glob, os, sys, re, subprocess, time, random, json, urllib.request; from concurrent.futures import ThreadPoolExecutor; from playwright.sync_api import sync_playwright
T = sys.argv[1]; os.makedirs(T, exist_ok=True); R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = "5471"; [os.remove(f) for f in glob.glob(T + "/kt.json*")]; random.seed(4); bad = []
def ok(n, c, i=""): print("ok  " if c else "FAIL", n, "" if c else i); c or bad.append(n)
def serve(): s = subprocess.Popen(["node", R + "/table/server.mjs"], env=dict(os.environ, PORT=PORT, KING_DATA=T + "/kt.json"), stdout=subprocess.DEVNULL); time.sleep(.7); return s
s = serve()
def raw(path, method="GET", **h):
    try: return urllib.request.urlopen(urllib.request.Request(f"http://127.0.0.1:{PORT}{path}", method=method, headers=h, data=b'{"a":"undo"}' if method == "POST" else None), timeout=4).status
    except urllib.error.HTTPError as e: return e.code
try:
    ok("other web pages can't reach in", [raw("/", Host="evil.test"), raw("/do", "POST", **{"Content-Type": "application/json", "Origin": "http://evil.test"}), raw("/do", "POST", **{"Content-Type": "text/plain", "Origin": f"http://127.0.0.1:{PORT}"}), raw("/data.json"), raw("/../table/data.json")] == [403, 403, 403, 404, 404])
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=glob.glob(os.path.expanduser("~/Library/Caches/ms-playwright/chromium_headless_shell-*/chrome-mac/headless_shell"))[0]); er = []
        def new(w, h, u, **k): g = b.new_context(viewport={"width": w, "height": h}, **k).new_page(); g.on("pageerror", lambda e: er.append(str(e))); g.goto(u); g.wait_for_timeout(200); g.click("#studio"); g.wait_for_timeout(400); return g
        m = new(1440, 900, f"http://localhost:{PORT}/board"); ip = re.search(r"[\d.]+:" + PORT, m.inner_text("#board")).group(0); ok("code to join is drawn", m.evaluate("document.querySelector('.qr').naturalWidth>0")); m.screenshot(path=T + "/b0.png")
        N = ["Baba", "Ayşe", "Mehmet", "Can"]; F = [new(w, 760, f"http://{ip}/") for w in (390, 360, 430, 320)]; m.click("[data-a=new]"); [m.fill(f'.seat input[data-i="{i}"]', n) for i, n in enumerate(N)]; m.click('[data-a=starter][data-v="0"]'); m.click("[data-a=begin]"); m.wait_for_timeout(300)
        ok("phones ask who you are by themselves", all("Sen kimsin" in f.inner_text("#app") for f in F)); [f.click(f'[data-a=me][data-v="{n}"]') for f, n in zip(F, N)]; m.wait_for_timeout(300); ok("big screen shows 4 connected", m.locator(".seats b i").count() == 4 and "4 telefon" in m.inner_text("#board"))
        ok("only the picker is asked to pick", ["Sıra sende" in f.inner_text("main") for f in F] == [True, False, False, False])
        def mine(f, n):
            for _ in range(20):
                c = int(f.inner_text(".dial output"));
                if c == n: break
                f.click("[data-a=ownMore]" if c < n else "[data-a=ownLess]")
            f.click("footer [data-a=mineN]"); f.wait_for_timeout(60)
        F[0].click("[data-a=pick][data-v=kupa]"); m.wait_for_timeout(150); [mine(f, n) for f, n in zip(F, [5, 4, 3, 2])]; m.wait_for_timeout(150); ok("too many: everyone is told, nothing saved", all("1 kupa fazla" in f.inner_text("footer") for f in F) and "2. oyun" not in m.inner_text("#app")); F[0].screenshot(path=T + "/toomany.png")
        F[1].reload(); F[1].wait_for_timeout(500); ok("refresh keeps player and number", "✓ 4" in F[1].inner_text(".crew") and "Sen: Ayşe" in F[1].inner_text("main") and not F[1].query_selector("#studio"))
        F[0].click("[data-a=again]"); F[0].wait_for_timeout(150); mine(F[0], 4); m.wait_for_timeout(250); ok("corrected number saves the round everywhere", all("2. oyun" in x.inner_text("#app") for x in F + [m])); ok("scores on the big screen", m.locator(".seats strong").all_inner_texts() == ["−120", "−120", "−90", "−60"], m.locator(".seats strong").all_inner_texts())
        F[1].click("[data-a=pick][data-v=rifki]"); F[3].wait_for_timeout(200); F[2].click('[data-a=mineN][data-v="0"]'); F[3].click('[data-a=mineN][data-v="1"]'); m.wait_for_timeout(200); ok("rıfkı with one yes", "3. oyun" in m.inner_text("#app"))
        F[2].click("[data-a=pick][data-v=koz]"); F[0].wait_for_timeout(200); ok("others see who picks koz", "Kozu Mehmet seçecek" in F[0].inner_text("main") and not F[0].query_selector("[data-a=suit]")); F[2].screenshot(path=T + "/koz.png"); F[2].click("[data-a=suit][data-v=karo]"); F[0].click("[data-a=everyone]"); [F[0].click('[data-a=more][data-v="1"]') for _ in range(3)]; F[0].click('[data-a=rest][data-v="0"]'); F[0].wait_for_timeout(200); F[0].screenshot(path=T + "/all.png"); F[0].click("[data-a=save]"); m.wait_for_timeout(200); ok("one phone can enter for everyone", "4. oyun" in m.inner_text("#app") and "Sayı" not in F[0].inner_text("main"))
        s.kill(); s.wait(); F[0].wait_for_timeout(2500); ok("lost connection is shown", F[0].is_visible("#lost")); s = serve(); m.wait_for_timeout(6000); ok("comes back by itself, game kept", all(not x.is_visible("#lost") for x in F + [m]) and "4. oyun" in F[2].inner_text("#app"))
        F[3].click("[data-a=undo]"); m.wait_for_timeout(200); ok("undo from a phone", "3. oyun" in m.inner_text("#app")); F[3].click("[data-a=everyone]"); F[3].click("[data-a=save]"); m.wait_for_timeout(150)
        n = 3
        while n < 20:   # the Mac alone, no phones needed
            m.wait_for_selector(".gcard"); x = random.choice(m.eval_on_selector_all(".gcard:not(:disabled)", "a=>a.map(e=>e.dataset.v)")); m.click(f"[data-a=pick][data-v={x}]"); m.wait_for_selector("[data-a=save]")
            if x == "koz": m.click("[data-a=suit][data-v=maca]")
            if x == "rifki": m.click('[data-a=rifki][data-v="2"]')
            else: m.click(f'[data-a=rest][data-v="{random.randrange(4)}"]') if m.query_selector("[data-a=rest]") else m.click('[data-a=more][data-v="1"]')
            m.wait_for_selector("[data-a=save]:not(:disabled)"); m.click("[data-a=save]"); n += 1; m.wait_for_selector(".gcard" if n < 20 else ".crown")
        F[0].wait_for_timeout(300); tot = m.eval_on_selector_all(".rank em", "a=>a.map(e=>+e.textContent.replace('−','-'))"); ok("whole game, all phones see the winner", sum(tot) == 0 and all("Kazanan" in f.inner_text("#app") for f in F), tot); m.wait_for_timeout(300); m.screenshot(path=T + "/end.png")
        F[0].click("[data-a=share]"); F[0].wait_for_selector("#pic img"); F[0].click("#pic button"); ok("sheet picture opens on a phone", True); ok("a phone can't delete games", "del" not in F[0].evaluate("location.hash='#/history',''") and not F[0].is_visible(".list .round"))
        F[2].evaluate("location.hash='#/add'"); F[2].wait_for_timeout(1500); ok("add-to-phone steps", "Ana Ekrana Ekle" in F[2].inner_text("main")); print("     icon address:", re.sub(r"[^/]*\.local", "NAME.local", F[2].url)); F[2].screenshot(path=T + "/add.png"); ok("still the same player there", F[2].evaluate("JSON.parse(localStorage['king.table']).me") == "Mehmet")
        w = [f.evaluate("[...document.querySelectorAll('#app *')].filter(e=>!e.closest('svg')&&!e.closest('.graph')&&e.getBoundingClientRect().right>innerWidth+1).length") for f in F]; ok("nothing sticks out on small phones", w == [0] * 4, w); ok("no page errors", not er, er[:3])
finally: s.kill()
print("ALL OK" if not bad else f"{len(bad)} FAILED")
