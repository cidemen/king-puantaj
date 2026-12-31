"""The Android app holds the game and its owner plays along; three other phones join. Needs one running test phone (adb) with a debug build
installed (DEBUG=--debug-mode sh android/build.sh) and Node 22+.  python test/host.py OUTDIR   It clears the test app's data."""
import glob, json, os, subprocess as S, sys, time
from playwright.sync_api import sync_playwright
A = os.path.expanduser("~/android-tools/platform-tools/adb"); O = sys.argv[1]; os.makedirs(O, exist_ok=True); bad = 0; L = 5475
EV = """const [t]=await(await fetch("http://127.0.0.1:9333/json")).json(),w=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>w.onopen=r);w.onmessage=m=>{const r=JSON.parse(m.data).result;console.log(JSON.stringify(r.exceptionDetails?{error:r.exceptionDetails.exception.description}:r.result.value??null));w.close()};w.send(JSON.stringify({id:1,method:"Runtime.evaluate",params:{expression:process.argv[1],awaitPromise:true,returnByValue:true}}))"""
sh = lambda *a: S.run([A, "shell", *a], capture_output=True, text=True).stdout.strip()
def ok(n, c, x=""):
    global bad; bad += not c; print("ok  " if c else "BAD ", n, "" if c else str(x)[:500], flush=True)
def app(js): return json.loads(S.run(["node", "--input-type=module", "-e", EV, js], capture_output=True, text=True).stdout or "null")
text = lambda: (app("document.querySelector('#app').innerText") or "").replace("\n", " ")
def until(f, s=6):
    t = time.time()
    while time.time() - t < s:
        if f(): return True
        time.sleep(.15)
    return False
def click(sel, n=1): return app(f"(async()=>{{for(let i=0;i<{n};i++){{const e=document.querySelector({json.dumps(sel)});if(!e)return false;e.click();await new Promise(r=>setTimeout(r,60))}}return true}})()")
def touch(sel):   # a real finger on the glass
    x, y = app(f"(()=>{{const b=document.querySelector({json.dumps(sel)}).getBoundingClientRect(),d=devicePixelRatio;return [(b.x+b.width/2)*d,(b.y+b.height/2)*d]}})()"); top = int(app("Math.round((screen.height-innerHeight)*devicePixelRatio)") or 0); bar = S.run([A, "shell", "dumpsys window | grep -m1 -o 'statusBars.*frame=\\[0,0\\]\\[[0-9]*,[0-9]*\\]'"], capture_output=True, text=True).stdout
    h = int(bar.split(",")[-1].strip("] \n")) if bar else 0; sh("input", "tap", str(int(x)), str(int(y + min(h, top))))
def start():
    sh("am", "start", "-n", "app.kingpuantaj/.Main")
    def up():
        pid = sh("pidof", "app.kingpuantaj")
        if not pid: return False
        S.run([A, "forward", "tcp:9333", "localabstract:webview_devtools_remote_" + pid], capture_output=True); return bool(app("!!document.querySelector('#app')?.children.length"))
    return until(up, 12)
def shot(n): open(f"{O}/{n}.png", "wb").write(S.run([A, "exec-out", "screencap", "-p"], capture_output=True).stdout)
S.run([A, "forward", f"tcp:{L}", "tcp:5464"], capture_output=True); sh("pm", "clear", "app.kingpuantaj"); ok("app starts", start())
click("#studio"); time.sleep(.6); ok("offer on the first screen", app("!!document.querySelector('[data-a=hostOn]')")); app("setTimeout(()=>document.querySelector('[data-a=hostOn]').click())"); until(lambda: app("!!document.querySelector('.joinme .url')")); addr = app("document.querySelector('.joinme .url')?.innerText"); ok("the code screen shows an address", addr, text())
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=glob.glob(os.path.expanduser("~/Library/Caches/ms-playwright/chromium_headless_shell-*/chrome-mac/headless_shell"))[0], args=[f"--host-resolver-rules=MAP {addr} 127.0.0.1:{L}"]); er = []; F = []
    for i in range(3):
        g = b.new_context(viewport={"width": 390, "height": 780}).new_page(); g.set_default_timeout(4000); g.on("pageerror", lambda e: er.append(str(e))); g.goto(f"http://{addr}/"); g.wait_for_timeout(300); g.locator("#studio").count() and g.click("#studio"); F.append(g)
    a = F[0]; T = lambda g: g.inner_text("#app").replace("\n", " "); every = lambda s: until(lambda: all(s in T(g) for g in F))
    ok("host sees three phones", until(lambda: "3 telefon" in text()), text()); N = ["Baba", "Ayşe", "Mehmet", "Can"]
    a.wait_for_timeout(500); a.click("[data-a=new]"); [a.fill(f'.seat input[data-i="{k}"]', n) for k, n in enumerate(N)]; a.click('[data-a=starter][data-v="0"]'); a.click("[data-a=begin]")
    ok("a guest starts, the host's phone goes along", until(lambda: "Sen kimsin" in text()), text()); [g.click(f'[data-a=me][data-v="{n}"]') for g, n in zip(F, N[1:])]
    touch('[data-a=me][data-v="Baba"]'); ok("host picks his own name with a finger", until(lambda: "Sen: Baba" in text()), text())
    app("location.hash='#/join'"); ok("the code can be shown again during the game", until(lambda: app("!!document.querySelector('.joinme .qr')")), text()); app("location.hash='#/play'"); time.sleep(.3)
    click("[data-a=pick][data-v=el]"); ok("guests see his pick", every("El almaz"), T(a)); shot("host-own"); click("[data-a=ownMore]", 4); click("footer [data-a=mineN]"); ok("guests see his number", every("✓ 4"), T(a))
    for g, n in zip(F, [3, 1, 5]): [g.click("[data-a=ownMore]") for _ in range(n)]; g.click("footer [data-a=mineN]")
    ok("the round saves itself everywhere", every("2. oyun") and until(lambda: "2. oyun" in text()), text()); F[2].reload(); ok("a refresh keeps player and game", until(lambda: "2. oyun" in T(F[2])), T(F[2]))
    st = "async([t,o])=>(await fetch('/do',{method:'POST',headers:{'Content-Type':t},body:o})).status"; ok("wrong kind of request refused", a.evaluate(st, ["text/plain", "{}"]) == 403); ok("late tap refused", a.evaluate(st, ["application/json", '{"a":"pick","id":"1","round":0,"g":"el"}']) in (400, 409)); ok("a guest cannot delete the game", a.evaluate("async()=>{const i=(await new Promise(r=>{const e=new EventSource('/live?seat=-1&game=');e.onmessage=m=>{e.close();r(JSON.parse(m.data))}})).active;return (await fetch('/do',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a:'del',id:i})})).status}") != 200)
    ok("only the game's own files are served", a.evaluate("async()=>(await fetch('/table/rules.js')).status+','+(await fetch('/../AndroidManifest.xml')).status") == "404,404"); code = S.run(["curl", "-s", "-o", "/dev/null", "-w", "%{http_code}", "-H", "Host: evil.example", f"http://127.0.0.1:{L}/"], capture_output=True, text=True).stdout; ok("other host names refused", code == "403", code)
    sh("input", "keyevent", "KEYCODE_HOME"); time.sleep(2); a.click("[data-a=undo]") if a.locator("[data-a=undo]").count() else None; print("     while he is in another app, a guest's tap:", "works" if until(lambda: "1. oyun" in T(a), 4) else "waits"); sh("am", "start", "-n", "app.kingpuantaj/.Main"); time.sleep(1); same = "1. oyun" if "1. oyun" in T(a) else "2. oyun"; ok("back in King: everybody the same", every(same) and until(lambda: same in text()), text())
    sh("am", "force-stop", "app.kingpuantaj"); time.sleep(1); ok("app killed and opened again", start()); ok("the game is still there", until(lambda: same in text(), 8), text()); ok("guests come back by themselves", until(lambda: not any(g.locator("#lost").is_visible() for g in F), 12)); click("footer button"); time.sleep(.3); click("[data-a=ownMore]", 2); click("footer [data-a=mineN]"); ok("and see what he changes", every("✓ 6"), T(a) + " | " + text()); shot("host-after"); a.screenshot(path=f"{O}/guest.png")
    click("[data-a=hostOff]") or app("location.hash='#/join'"); time.sleep(.4); click("[data-a=hostOff]"); time.sleep(1.5); ok("stopping keeps the game on his phone", same in text() or "devam" in text(), text()); gone = S.run(["curl", "-s", "-m", "2", f"http://127.0.0.1:{L}/"], capture_output=True).returncode; ok("and closes the door", gone != 0); ok("no page errors", not er, er)
print("ALL OK" if not bad else f"{bad} BAD"); sys.exit(bool(bad))
