"""makes the app icon (res/drawable/king.xml) from the king drawn in art.js: python3 icon.py"""
import re, os
H = os.path.dirname(os.path.abspath(__file__)); t = open(H + "/../art.js").read(); half = re.search(r"const half = `(.*?)`;", t, re.S).group(1).replace("${P.kupa}", re.search(r'kupa: "(.*?)"', t).group(1))
def attrs(s): return dict(re.findall(r'([\w-]+)="([^"]*)"', s))
def path(a):
    d = a["d"]; o = f'<path android:pathData="{d}"'
    if a.get("fill", "#000") != "none": o += f' android:fillColor="{a["fill"]}"'
    if "opacity" in a: o += f' android:fillAlpha="{a["opacity"]}"'
    if "stroke" in a: o += f' android:strokeColor="{a["stroke"]}" android:strokeWidth="{a["stroke-width"]}"' + (' android:strokeLineCap="round"' if "stroke-linecap" in a else "") + (' android:strokeLineJoin="round"' if "stroke-linejoin" in a else "")
    return o + "/>"
out = []
for m in re.finditer(r"<(path|circle|g|/g)\b([^>]*?)/?>", half):
    k, a = m.group(1), attrs(m.group(2))
    if k == "g": x, y, s = re.match(r"translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)", a["transform"]).groups(); out.append(f'<group android:translateX="{x}" android:translateY="{y}" android:scaleX="{s}" android:scaleY="{s}">')
    elif k == "/g": out.append("</group>")
    elif k == "circle": x, y, r = float(a["cx"]), float(a["cy"]), float(a["r"]); a["d"] = f"M{x-r} {y}a{r} {r} 0 1 0 {2*r} 0a{r} {r} 0 1 0 {-2*r} 0z"; out.append(path(a))
    else: out.append(path(a))
# 108 wide; phones cut the icon to a circle of 72, and only the middle 66 is sure to show
s = .72; os.makedirs(H + "/res/drawable", exist_ok=True)
open(H + "/res/drawable/king.xml", "w").write(f'<?xml version="1.0" encoding="utf-8"?>\n<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">\n<group android:translateX="{54 - 50 * s}" android:translateY="18" android:scaleX="{s}" android:scaleY="{s}">\n' + "\n".join(out) + "\n</group>\n</vector>\n"); print(len(out), "parts")
