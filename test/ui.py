"""plays the app like a person: python test/ui.py OUTDIR"""
import sys, glob, os, random
from playwright.sync_api import sync_playwright
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
EXE = glob.glob(os.path.expanduser("~/Library/Caches/ms-playwright/chromium_headless_shell-*/chrome-mac/headless_shell"))[0]
URL = "file://" + os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "index.html"))
random.seed(5); bad = []
def ok(name, c, info=""):
    print("ok  " if c else "FAIL", name, info if not c else ""); bad.append(name) if not c else None
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=EXE); ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1.5, accept_downloads=True); g = ctx.new_page(); er = []
    g.on("pageerror", lambda e: er.append(str(e))); g.on("console", lambda m: er.append(m.text) if m.type == "error" else None)
    shot = lambda n: (g.wait_for_timeout(280), g.screenshot(path=f"{OUT}/{n}.png"))
    wide = lambda: g.evaluate("[...document.querySelectorAll('#app *')].filter(e=>!e.closest('svg')&&!e.closest('.felt')&&e.getBoundingClientRect().right>innerWidth+1).length")
    act = lambda a, v=None: g.click(f'[data-a="{a}"]' + (f'[data-v="{v}"]' if v is not None else ""))
    g.goto(URL); g.wait_for_timeout(900); shot("0-studio"); ok("studio screen shows first", g.is_visible("#studio")); g.wait_for_timeout(2000); ok("and goes away by itself", not g.query_selector("#studio")); g.reload(); ok("shows again on a refresh", g.is_visible("#studio")); g.click("#studio")
    p2 = ctx.new_page(); p2.goto(URL); p2.click("#studio"); p2.wait_for_timeout(500); ok("a tap skips it", not p2.query_selector("#studio")); p2.close(); shot("1-home"); ok("turkish by default", "Yeni oyun" in g.inner_text("#app"))
    act("new"); act("begin"); ok("empty names refused", "Dört ismi" in g.inner_text("footer"))
    for i, n in enumerate(["Ayşe", "Mehmet", "ayşe", "Çağrı <b>"]): g.fill(f'.seat input[data-i="{i}"]', n)
    act("begin"); ok("same names refused", "farklı" in g.inner_text("footer")); g.fill('.seat input[data-i="2"]', "Zeynep"); act("begin"); ok("asks for 2 of diamonds", "Karo 2" in g.inner_text("footer"))
    act("starter", 1); shot("2-setup"); act("begin"); ok("starts with the chosen player", "Mehmet seçiyor" in g.inner_text("main")); shot("3-pick")
    act("pick", "kupa"); ok("save is off at first", g.is_disabled('[data-a="save"]'))
    for _ in range(5): act("more", 0)
    act("more", 2); shot("4-entry"); g.reload(); ok("half-entered round survives a reload", g.inner_text("output >> nth=0") == "5"); act("rest", 3); ok("rest fills up", g.inner_text("output >> nth=3") == "7")
    ok("plus is off when complete", g.is_disabled('[data-a="more"][data-v="1"]')); shot("5-full"); act("save"); ok("next player is on the right", "Zeynep seçiyor" in g.inner_text("main"))
    g.click('#toast [data-a="undo"]'); ok("undo brings the entry back", g.inner_text("output >> nth=3") == "7"); act("save")
    act("pick", "rifki"); act("rifki", 2); shot("6-rifki"); act("save"); act("pick", "koz"); act("rest", 1); ok("trump needs a suit", g.is_disabled('[data-a="save"]')); act("suit", "karo"); shot("7-koz"); act("save")
    g.click('a[href="#/sheet"]'); g.click('tr[data-v="0"]'); act("less", 3); ok("correction must add up", g.is_disabled('[data-a="save"]')); act("more", 1); act("save"); ok("correction saved", "−30" in g.inner_text('tr[data-v="0"]')); shot("8-sheet")
    ok("sheet fits the width", wide() == 0)
    rem = g.locator("tr.remain td").all_inner_texts(); ok("points still to be played", rem == ["−4490", "+4550"], rem); g.click('.tabs a[href="#/play"]')
    for _ in range(17):
        c = g.eval_on_selector_all('.gcard:not(:disabled)', "a=>a.map(e=>e.dataset.v)"); x = random.choice(c); act("pick", x)
        if x == "koz": act("suit", random.choice(["maca", "kupa", "sinek"]))
        if x == "rifki": act("rifki", random.randrange(4))
        else:
            for _ in range({"son": 1, "kiz": 2}.get(x, 6)): act("more", random.randrange(4))
            r = random.randrange(4); act("rest", r) if g.query_selector(f'[data-a="rest"][data-v="{r}"]') else [act("more", r) for _ in range(20) if not g.is_disabled(f'[data-a="more"][data-v="{r}"]')]
        if _ == 11: g.evaluate("0")
        act("save")
        if len(g.query_selector_all(".gcard:disabled")) > 4: shot("9-late")
    ok("20 rounds end the game", "Kazanan" in g.inner_text("main")); shot("10-end"); tot = g.eval_on_selector_all(".rank em", "a=>a.map(e=>+e.textContent.replace('−','-'))"); ok("totals add up to 0", sum(tot) == 0, tot); ok("exactly those below 0 are marked", g.eval_on_selector_all(".rank li", "a=>a.map(e=>!!e.querySelector('u'))") == [x < 0 for x in tot]); ok("highest first", tot == sorted(tot, reverse=True))
    with g.expect_download() as d: act("share")
    d.value.save_as(OUT + "/11-shared.png"); g.click('a[href="#/sheet"]'); g.wait_for_timeout(2700); shot("12-sheet-full"); ok("full sheet: 20 played rows", len(g.query_selector_all("tr.played")) == 20)
    g.goto(URL + "#/stats"); shot("13-stats"); g.goto(URL + "#/history"); shot("14-history"); g.click(".list a"); ok("past game opens", "Kazanan" in g.inner_text("main")); act("rematch"); ok("rematch keeps the names", g.input_value('.seat input[data-i="1"]') == "Mehmet")
    act("starter", 0); act("setup4"); act("begin"); ok("no trump in the first 4 when switched on", g.is_disabled(".gcard.koz")); shot("15-first4")
    g.goto(URL + "#/how"); shot("16-how"); H = g.evaluate("document.querySelector('main').scrollHeight"); g.set_viewport_size({"width": 390, "height": min(4200, H + 80)}); shot("17-how-all"); g.set_viewport_size({"width": 390, "height": 844})
    g.goto(URL + "#/options"); act("lang", "en"); ok("english", "Options" in g.inner_text("#app")); shot("18-options")
    for h in ["", "setup", "play", "sheet", "how", "stats", "history"]:
        g.goto(URL + "#/" + h)
        for w, hh in ((320, 568), (412, 915)):
            g.set_viewport_size({"width": w, "height": hh}); g.wait_for_timeout(60); ok(f"nothing sticks out: {h or 'home'} {w}", wide() == 0)
    g.set_viewport_size({"width": 320, "height": 568}); g.goto(URL + "#/play"); act("pick", "el"); shot("19-small"); g.set_viewport_size({"width": 1440, "height": 900}); g.goto(URL + "#/"); shot("20-mac")
    g.goto(URL + "#/history"); g.click('[data-a="del"] >> nth=0'); shot("21-ask"); act("askNo"); ok("cancel keeps it", len(g.query_selector_all(".list li")) == 2); g.click('[data-a="del"] >> nth=0'); act("askYes"); ok("delete", len(g.query_selector_all(".list li")) == 1)
    g.evaluate("localStorage.setItem('king.v1','{broken')"); g.reload(); ok("broken data doesn't crash it", bool(g.inner_text("#app"))); ok("no errors", not er, er[:3]); b.close()
print("FAILED: " + ", ".join(bad) if bad else "ALL OK")
