"""makes the icons from the king in ../art.js: python table/icons.py (needs playwright)"""
import glob, os; from playwright.sync_api import sync_playwright
H = os.path.dirname(os.path.abspath(__file__))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=glob.glob(os.path.expanduser("~/Library/Caches/ms-playwright/chromium_headless_shell-*/chrome-mac/headless_shell"))[0]); g = b.new_page(viewport={"width": 1024, "height": 1024}); g.set_content("<body style='margin:0'><div id=x style='width:100vw;height:100vh;overflow:hidden;position:relative;background:#0f4636'></div>"); g.add_script_tag(path=H + "/../engine.js"); g.add_script_tag(path=H + "/../art.js")
    half = open(H + "/../art.js").read().split("const half = `")[1].split("`;")[0].replace("${P.kupa}", g.evaluate("Art.P.kupa"))
    g.evaluate("h=>document.getElementById('x').innerHTML=`<svg viewBox='4 -4 92 104' preserveAspectRatio='xMidYMax slice' style='position:absolute;left:0;bottom:0;width:100%;height:100%'>${h}</svg>`", half)
    for n in (180, 512, 1024): g.set_viewport_size({"width": n, "height": n}); g.screenshot(path=f"{H}/icon-{n}.png")
