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
    b = p.chromium.launch(executable_path=EXE); ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1.5, accept_downloads=True); g = ctx.new_page(); g.set_default_timeout(5000); er = []
    g.on("pageerror", lambda e: er.append(str(e))); g.on("console", lambda m: er.append(m.text) if m.type == "error" else None)
    shot = lambda n: (g.wait_for_timeout(280), g.screenshot(path=f"{OUT}/{n}.png"))
    wide = lambda: g.evaluate("[...document.querySelectorAll('#app *')].filter(e=>!e.closest('svg')&&!e.closest('.felt')&&e.getBoundingClientRect().right>innerWidth+1).length")
    act = lambda a, v=None: g.click(f'[data-a="{a}"]' + (f'[data-v="{v}"]' if v is not None else ""))
    def rest(k): act("num", k) if not g.query_selector(f'[data-a="rest"][data-v="{k}"]') else None; act("rest", k)
    g.goto(URL); g.wait_for_timeout(900); shot("0-studio"); ok("studio screen shows first", g.is_visible("#studio")); g.wait_for_timeout(2000); ok("and goes away by itself", not g.query_selector("#studio")); g.reload(); ok("shows again on a refresh", g.is_visible("#studio")); g.click("#studio")
    p2 = ctx.new_page(); p2.goto(URL); p2.click("#studio"); p2.wait_for_timeout(500); ok("a tap skips it", not p2.query_selector("#studio")); p2.close(); shot("1-home"); ok("turkish by default", "Yeni oyun" in g.inner_text("#app"))
    act("new"); act("begin"); ok("empty names refused", "Dört ismi" in g.inner_text("footer"))
    for i, n in enumerate(["Ayşe", "Mehmet", "ayşe", "Çağrı <b>"]): g.fill(f'.seat input[data-i="{i}"]', n)
    act("begin"); ok("same names refused", "farklı" in g.inner_text("footer")); g.fill('.seat input[data-i="2"]', "Zeynep"); act("begin"); ok("asks for 2 of diamonds", "Karo 2" in g.inner_text("footer"))
    act("starter", 1); shot("2-setup"); act("begin"); ok("starts with the chosen player", "Mehmet seçiyor" in g.inner_text("main")); shot("3-pick")
    act("pick", "kupa"); ok("save is off at first", g.is_disabled('[data-a="save"]'))
    for _ in range(5): act("more", 0)
    act("more", 2); shot("4-entry"); g.reload(); ok("half-entered round survives a reload", g.inner_text("output >> nth=0") == "5"); rest(3); ok("rest fills up", g.inner_text("output >> nth=3") == "7")
    ok("plus is off when complete", g.is_disabled('[data-a="more"][data-v="1"]')); shot("5-full"); act("save"); ok("next player is on the right", "Zeynep seçiyor" in g.inner_text("main"))
    g.click('#toast [data-a="undo"]'); ok("undo brings the entry back", g.inner_text("output >> nth=3") == "7"); act("save")
    act("pick", "el"); shot("5a-keys"); g.mouse.click(*(lambda b: (b["x"] + 5, b["y"] + 5))(g.locator('[data-v="0:4"]').bounding_box())); act("set", "1:2"); act("set", "2:0"); ok("three numbers, the fourth follows", g.locator("output").all_inner_texts() == ["4", "2", "0", "7"] and not g.is_disabled('[data-a="save"]'), g.locator("output").all_inner_texts()); ok("totals stay in view during a hand", g.locator(".strip.tots .tot").all_inner_texts() == ["−150", "0", "−30", "−210"]); shot("5b-numbers"); g.click(".see"); ok("and the sheet is one tap away", "Genel toplam" in g.inner_text("main")); g.click('.tabs a[href="#/play"]'); g.wait_for_timeout(460)
    act("unpick"); ok("another game can be picked", g.query_selector(".gcard") is not None); g.click("#toast [data-a=redraft]"); ok("cleared numbers come back", g.locator("output").all_inner_texts() == ["4", "2", "0", "7"]); act("unpick")
    act("pick", "rifki"); act("rifki", 2); shot("6-rifki"); act("save"); act("pick", "koz"); rest(1); ok("trump needs a suit", g.is_disabled('[data-a="save"]')); act("suit", "karo"); shot("7-koz"); act("save")
    g.wait_for_timeout(460); g.click('a[href="#/sheet"]'); g.click('tr[data-v="0"]'); act("less", 3); ok("correction must add up", g.is_disabled('[data-a="save"]')); act("more", 1); act("save"); ok("correction saved", "−30" in g.inner_text('tr[data-v="0"]')); shot("8-sheet")
    ok("sheet fits the width", wide() == 0)
    rem = g.locator("tr.remain td").all_inner_texts(); ok("points still to be played", rem == ["−4490", "+4550"], rem); g.click('.tabs a[href="#/play"]')
    for _ in range(17):
        c = g.eval_on_selector_all('.gcard:not(:disabled)', "a=>a.map(e=>e.dataset.v)"); x = random.choice(c); act("pick", x)
        if x == "koz": act("suit", random.choice(["maca", "kupa", "sinek"]))
        if x == "rifki": act("rifki", random.randrange(4))
        else:
            for _ in range({"son": 1, "kiz": 2}.get(x, 6)): act("more", random.randrange(4))
            r = random.randrange(4); "0 " in g.inner_text("footer .left")[:2] or "Tamam" in g.inner_text("footer .left") or rest(r)
        if _ == 11: g.evaluate("0")
        act("save")
        if len(g.query_selector_all(".gcard:disabled")) > 4: shot("9-late")
    ok("20 rounds end the game", "Kazanan" in g.inner_text("main")); shot("10-end"); tot = g.eval_on_selector_all(".rank em", "a=>a.map(e=>+e.textContent.replace('−','-'))"); ok("totals add up to 0", sum(tot) == 0, tot); ok("exactly those below 0 are marked", g.eval_on_selector_all(".rank li", "a=>a.map(e=>!!e.querySelector('u'))") == [x < 0 for x in tot]); ok("highest first", tot == sorted(tot, reverse=True))
    with g.expect_download() as d: act("share")
    ok("awards of the night", "Koz kralı" in g.inner_text("main") and "Oyun oyun" not in g.inner_text("main"))
    d.value.save_as(OUT + "/11-shared.png"); g.click('a[href="#/sheet"]'); g.wait_for_timeout(2700); shot("12-sheet-full"); ok("full sheet: 20 played rows", len(g.query_selector_all("tr.played")) == 20)
    g.goto(URL + "#/stats"); shot("13-stats"); g.goto(URL + "#/history"); shot("14-history"); g.click(".list a"); ok("past game opens", "Kazanan" in g.inner_text("main")); g.click('tr[data-v="0"]'); old = g.locator("output").all_inner_texts(); act("less", 0); act("more", 1); act("save"); ok("a finished game can still be corrected", "#/past/" in g.url and g.evaluate("JSON.parse(localStorage['king.v1']).games[0].rounds[0].c.join()") != ",".join(old)); act("names"); g.fill('.seat input[data-i="0"]', "Ayşegül"); act("begin"); ok("and a name", "#/past/" in g.url and "Ayşegül" in g.inner_text("main")); act("starter", 2) if g.query_selector("[data-a=starter]") else None; act("names"); act("starter", 2); act("begin"); ok("a starter that cannot be is refused", "tutmuyor" in (g.inner_text("footer") if g.query_selector("footer") else "") or "#/past/" in g.url); g.goto(URL + "#/history"); g.click(".list a"); act("rematch"); ok("rematch keeps the names", g.input_value('.seat input[data-i="1"]') == "Mehmet")
    act("starter", 0); shot("15-setup"); act("begin"); ok("trump can be chosen from the first round", not g.is_disabled(".gcard.koz"))
    g.goto(URL + "#/how"); shot("16-how"); H = g.evaluate("document.querySelector('main').scrollHeight"); g.set_viewport_size({"width": 390, "height": min(4200, H + 80)}); shot("17-how-all"); g.set_viewport_size({"width": 390, "height": 844})
    g.goto(URL + "#/options"); act("lang", "en"); ok("english", "Options" in g.inner_text("#app")); shot("18-options")
    with g.expect_download() as d: act("backup")
    d.value.save_as(OUT + "/backup.json"); n0 = g.evaluate("JSON.parse(localStorage['king.v1']).games.length"); g.evaluate("localStorage.removeItem('king.v1')"); g.reload(); g.click("#studio")
    def load(f):
        with g.expect_file_chooser() as c: act("restore")
        c.value.set_files(f); g.wait_for_timeout(250); return g.inner_text("#toast")
    ok("backup brings every game back", str(n0) in load(OUT + "/backup.json") and g.evaluate("JSON.parse(localStorage['king.v1']).games.length") == n0); ok("twice adds nothing", "zaten" in load(OUT + "/backup.json")); open(OUT + "/no.json", "w").write('{"a":1}'); ok("another file is refused", "değil" in load(OUT + "/no.json")); act("lang", "en")
    for h in ["", "setup", "play", "sheet", "how", "stats", "history"]:
        g.goto(URL + "#/" + h)
        for w, hh in ((320, 568), (412, 915)):
            g.set_viewport_size({"width": w, "height": hh}); g.wait_for_timeout(60); ok(f"nothing sticks out: {h or 'home'} {w}", wide() == 0)
    g.set_viewport_size({"width": 320, "height": 568}); g.goto(URL + "#/play"); act("pick", "el"); shot("19-small"); g.set_viewport_size({"width": 1440, "height": 900}); g.goto(URL + "#/"); shot("20-mac")
    g.goto(URL + "#/history"); g.click('[data-a="del"] >> nth=0'); shot("21-ask"); act("askNo"); ok("cancel keeps it", len(g.query_selector_all(".list li")) == 2); g.click('[data-a="del"] >> nth=0'); act("askYes"); ok("delete", len(g.query_selector_all(".list li")) == 1)
    good = g.evaluate("localStorage['king.v1']")
    for name, js in {"cut off": "'{broken'", "no list": "'{\"games\":null,\"lang\":\"xx\"}'", "one bad game": "(()=>{const d=JSON.parse(good);d.games.push({id:'5',names:['a','b','c','d'],start:0,rounds:[{g:'zz',c:[1,1,1,1]}]},{id:'6',rounds:null});return JSON.stringify(d)})()"}.items():
        g.evaluate("good=>localStorage.setItem('king.v1'," + js + ")", good); g.reload(); g.click("#studio"); g.goto(URL + "#/history"); ok("damaged data, " + name, bool(g.inner_text("#app")) and (name != "one bad game" or g.locator(".list li").count() == 1) and bool(g.evaluate("localStorage['king.v1.broken']")))
    g.goto(URL + "#/"); act("new"); [g.fill(f'.seat input[data-i="{i}"]', n) for i, n in enumerate("ABCD")]; act("starter", 0); act("begin")
    def twice(sel):
        q = g.locator(sel).bounding_box(); x, y = q["x"] + q["width"] / 2, q["y"] + q["height"] / 2; g.mouse.click(x, y); g.wait_for_timeout(120); g.mouse.click(x, y); g.wait_for_timeout(100)
    for w in (360, 390, 412):
        g.set_viewport_size({"width": w, "height": 800})
        for x in ("kupa", "koz", "son", "erkek", "el"):
            g.wait_for_timeout(460); twice(f'[data-a=pick][data-v={x}]'); c = g.locator("output").all_inner_texts(); bad_tap = c != ["0"] * 4 or (g.query_selector(".suitb.on") is not None); g.wait_for_timeout(460); act("unpick")
            if bad_tap: ok(f"double tap on {x} at {w}", False, c)
    ok("a double tap on a game enters nothing", True); act("pick", "el"); act("num", 1); act("rest", 1); g.wait_for_timeout(460); twice("[data-a=save]"); ok("double tap on save stays on the table", "#/play" in g.url and g.locator(".gcard").count() == 7); g.wait_for_timeout(460)
    act("undo"); act("unpick"); ok("dropping a saved round asks first", g.is_visible("#ask")); act("askNo"); ok("and keeps it on no", g.locator("output").count() == 4); act("save")
    act("pick", "kiz"); g.evaluate("document.body.insertAdjacentHTML('beforeend','<button id=z data-a=undo>u</button>')"); g.click("#z"); ok("undo never swallows a half-entered round", g.evaluate("JSON.parse(localStorage['king.v1']).games.at(-1).rounds.length") == 1)
    for w in (320, 360, 390): g.set_viewport_size({"width": w, "height": 700}); g.evaluate("""()=>{const d=JSON.parse(localStorage['king.v1']),x=d.games.at(-1);x.draft=null;x.start=0;x.rounds=[['el',[0,13,0,0]],['kupa',[0,13,0,0]],['rifki',[0,1,0,0]],['koz',[13,0,0,0]],['koz',[13,0,0,0]]].map(([g,c])=>({g,suit:g==='koz'?'maca':null,c}));localStorage['king.v1']=JSON.stringify(d)}"""); g.goto(URL + "#/sheet"); g.reload(); g.click("#studio"); cut = g.eval_on_selector_all(".sum td,.sum th,.remain th", "a=>a.filter(e=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect().width>e.clientWidth+.5}).map(e=>e.textContent)"); ok(f"totals fit their cells at {w}", not cut, cut); shot(f"22-sheet-{w}")
    ok("no errors", not er, er[:3]); b.close()
print("FAILED: " + ", ".join(bad) if bad else "ALL OK"); sys.exit(bool(bad))
