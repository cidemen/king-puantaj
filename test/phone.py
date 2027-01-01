"""The Android app on its own: nothing is lost when it is killed, an older version's games are taken over, Back while other phones are
connected asks first, backup opens the share sheet, large text. Needs one running test phone with a debug build, like host.py.
python test/phone.py OUTDIR   It clears the test app's data."""
import json, os, sys, time
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "host.py")).read(); exec(src[:src.index("S.run([A, \"forward\", f\"tcp:{L}\"")])   # the same helpers
GO = """(async()=>{const nap=(n)=>new Promise(r=>setTimeout(r,n)),q=(s)=>document.querySelector(s),c=async(s)=>{const e=q(s);if(!e)throw Error(s);e.click();await nap(40)};
q('#studio')&&q('#studio').click();await nap(400);await c('[data-a=new]');for(let i=0;i<4;i++){const e=q(`.seat input[data-i="${i}"]`);e.value='ABCD'[i];e.dispatchEvent(new Event('input',{bubbles:true}))}await c('[data-a=starter][data-v="0"]');await c('[data-a=begin]');
for(const g of ['el','kupa','kiz']){await c(`[data-a=pick][data-v=${g}]`);if(!q('[data-a=rest]'))await c('[data-a=num][data-v="1"]');await c('[data-a=rest]');await c('[data-a=save]')}return JSON.parse(localStorage['king.v1']).games[0].rounds.length})()"""
N = "JSON.parse(localStorage['king.v1']||'{}').games?.[0]?.rounds.length||0"; seen = lambda: "4. oyun" in text()
def fresh(): sh("am", "force-stop", "app.kingpuantaj"); sh("pm", "clear", "app.kingpuantaj"); return start()
def shot(n): open(f"{O}/{n}.png", "wb").write(S.run([A, "exec-out", "screencap", "-p"], capture_output=True).stdout)
for i in range(2):
    fresh(); n = app(GO); sh("am", "force-stop", "app.kingpuantaj"); start(); app("document.querySelector('#studio')?.click()"); time.sleep(.5); app("location.hash='#/play'"); ok(f"killed right after the third round: nothing lost ({i + 1})", n == 3 and until(seen), [n, text()])
fresh(); app(GO); time.sleep(4); sh("input", "keyevent", "KEYCODE_HOME"); time.sleep(2); sh("am", "force-stop", "app.kingpuantaj"); sh("run-as", "app.kingpuantaj", "rm", "-f", "files/king.json"); start(); app("document.querySelector('#studio')?.click()"); time.sleep(.5); app("location.hash='#/play'"); ok("games of an older version are taken over", until(seen), text())
app("location.hash='#/options'"); time.sleep(.4); app("document.querySelector('[data-a=backup]').click()"); ok("backup opens the share or save screen", until(lambda: "app.kingpuantaj/" not in sh("dumpsys window | grep mCurrentFocus")), sh("dumpsys window | grep mCurrentFocus")); time.sleep(.7); shot("backup"); b = sh("run-as", "app.kingpuantaj", "cat", "cache/king-yedek.json"); ok("with all games inside", len(json.loads(b or "{}").get("games", [])) == 1, b); sh("input", "keyevent", "KEYCODE_BACK"); time.sleep(.6)
touch("[data-a=restore]"); ok("restore opens the file chooser", until(lambda: "kingpuantaj" not in sh("dumpsys window | grep mCurrentFocus")), sh("dumpsys window | grep mCurrentFocus")); time.sleep(.5); sh("input", "keyevent", "KEYCODE_BACK"); ok("and it can be closed again", until(lambda: "kingpuantaj" in sh("dumpsys window | grep mCurrentFocus")))
sh("settings", "put", "system", "font_scale", "1.5"); sh("am", "force-stop", "app.kingpuantaj"); start(); app("document.querySelector('#studio')?.click()"); time.sleep(.5)
for v in ("play", "sheet"):
    app(f"location.hash='#/{v}'"); time.sleep(.7); shot("big-" + v); w = app("[...document.querySelectorAll('td,.tot')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent)"); ok(f"largest text, {v}: numbers fit", w == [], w)
sh("settings", "put", "system", "font_scale", "1.0"); sh("am", "force-stop", "app.kingpuantaj"); start(); app("document.querySelector('#studio')?.click()"); time.sleep(.5)
app("location.hash='#/'"); time.sleep(.4); app("document.querySelector('[data-a=hostOn]').click()"); time.sleep(2); app("document.querySelector('#studio')?.click()"); app("location.hash='#/'"); time.sleep(.6); sh("input", "keyevent", "KEYCODE_BACK"); ok("Back while hosting asks first", until(lambda: app("!!document.querySelector('#ask[open]')")) and "kingpuantaj" in sh("dumpsys window | grep mCurrentFocus"), text()); shot("leave")
print("ALL OK" if not bad else f"{bad} FAILED"); sys.exit(bool(bad))
