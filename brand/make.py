"""draws the five Can Studios logo ideas: python make.py FONTDIR  (letters become shapes, no fonts needed later)"""
import sys, glob, math
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
FD = sys.argv[1]
def text(s, font, wt, size, cx, y, fill, track=0):
    f = TTFont(glob.glob(f"{FD}/{font}/package/files/{font}-latin-{wt}-normal.woff2")[0]); gs, cm, k = f.getGlyphSet(), f.getBestCmap(), size / f["head"].unitsPerEm
    w = sum(gs[cm[ord(c)]].width * k + track for c in s) - track; x = cx - w / 2; d = ""
    for c in s:
        g = gs[cm[ord(c)]]; p = SVGPathPen(gs, lambda v: f"{v:.1f}".rstrip("0").rstrip(".")); g.draw(TransformPen(p, (k, 0, 0, -k, x, y))); d += p.getCommands(); x += g.width * k + track
    return f'<path fill="{fill}" d="{d}"/>'
def arc(cx, cy, r, a, b):  # open ring from angle a to b, clockwise on screen, degrees
    P = lambda t: f"{cx + r * math.cos(math.radians(t)):.1f} {cy + r * math.sin(math.radians(t)):.1f}"
    return f"M{P(a)}A{r} {r} 0 {int((b - a) % 360 > 180)} 1 {P(b)}"
L = []
# 1 heart: "can" is Turkish for life
heart = "M0 34C-30 12-40-2-40-17c0-13 10-21 21-21 8 0 15 4 19 12 4-8 11-12 19-12 11 0 21 8 21 21C40-2 30 12 0 34z"
L.append(("Can = life", "#FFF1DF", f'<path d="{arc(150,120,78,42,318)}" fill="none" stroke="#1D2B3A" stroke-width="34" stroke-linecap="round"/><path transform="translate(168 122) scale(1.050)" d="{heart}" fill="#E5483D"/>'
  + text("Can Studios", "outfit", 600, 46, 150, 266, "#1D2B3A")))
# 2 tin can
L.append(("The tin can", "#F5B72E", '<path d="M82 52v148c0 14 30 24 68 24s68-10 68-24V52z" fill="#D9E0E0"/><path d="M82 186v14c0 14 30 24 68 24s68-10 68-24v-14c0 14-30 24-68 24s-68-10-68-24z" fill="#A9B5B6"/>'
  '<path d="M82 76v104c0 14 30 24 68 24s68-10 68-24V76c0 14-30 24-68 24S82 90 82 76z" fill="#D6402B"/><ellipse cx="150" cy="52" rx="68" ry="24" fill="#EEF2F1"/><ellipse cx="150" cy="53" rx="56" ry="17.500" fill="#B7C2C3"/>'
  '<path d="M150 46c-13 0-22 4-22 9s9 8 22 8 22-3 22-8-9-9-22-9zm0 6c7 0 11 1.500 11 3.300S157 58.500 150 58.500s-11-1.400-11-3.200S143 52 150 52z" fill="#5C6B6D"/>'
  + text("Can", "lilita-one", 400, 66, 150, 172, "#FFF4DC") + text("STUDIOS", "lilita-one", 400, 36, 150, 268, "#3A2411", 4)))
# 3 tulip: the stem bends into a C
L.append(("The tulip", "#0C5560", f'<path d="{arc(142,128,74,48,300)}" fill="none" stroke="#F7EBD0" stroke-width="17" stroke-linecap="round"/><path d="M96 186c26-40 62-44 104-30-22 36-62 50-104 30z" fill="#4FB39A"/>'
  '<g transform="translate(184 66) rotate(62)"><path d="M0 30C-26 26-34 2-26-34-14-28-8-20-6-10z" fill="#E4472F"/><path d="M0 30C26 26 34 2 26-34 14-28 8-20 6-10z" fill="#E4472F"/><path d="M0 32C-20 14-16-18 0-44 16-18 20 14 0 32z" fill="#FF8357"/></g>'
  + text("Can Studios", "yeseva-one", 400, 43, 150, 266, "#F7EBD0")))
# 4 blue eye bead with a slice out: a C
wedge = "M150 118L262 58V178z"
L.append(("The blue eye", "#F4F8FB", f'<mask id="m4"><rect width="300" height="300" fill="#fff"/><path d="{wedge}" fill="#000"/></mask><g mask="url(#m4)"><circle cx="150" cy="118" r="92" fill="#1746B5"/><circle cx="150" cy="118" r="58" fill="#F4F8FB"/></g><circle cx="150" cy="118" r="42" fill="#58B7E8"/><circle cx="158" cy="118" r="21" fill="#0B1E44"/><circle cx="165" cy="110" r="6" fill="#fff"/>'
  + text("CAN STUDIOS", "josefin-sans", 700, 38, 150, 268, "#0F2E78", 3)))
# 5 stage light: the A is a lamp and its beam
L.append(("The stage light", "#14181F", f'<path d="M150 62L206 204H94z" fill="#FFC53D"/><ellipse cx="150" cy="204" rx="56" ry="11" fill="#FFE08A"/><path d="M133 34h34l8 34h-50z" fill="#F4F0E6"/><path d="M144 20h12v16h-12z" fill="#F4F0E6"/>'
  f'<path d="{arc(56,148,34,45,315)}" fill="none" stroke="#F4F0E6" stroke-width="19"/><path d="M211 191.500v-87h17l27 48v-48h18v87h-17l-27-48v48z" fill="#F4F0E6"/>' + text("STUDIOS", "jost", 600, 33, 150, 262, "#F4F0E6", 13)))
cards = ""
for i, (n, bg, art) in enumerate(L, 1):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" role="img" aria-label="Can Studios">{art}</svg>'; open(f"logo-{i}.svg", "w").write(svg)
    cards += f'<figure><div class="ph" style="background:{bg}">{svg}</div><figcaption><b>{i}</b> {n}</figcaption></figure>'
open("logos.html", "w").write('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Can Studios logos</title><style>body{margin:0;padding:32px;background:#e9eaec;color:#1b1e22;font:18px system-ui}h1{font-size:26px;margin:0 0 22px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:22px;max-width:1360px}figure{margin:0}.ph{aspect-ratio:9/17;border-radius:26px;display:grid;place-items:center;box-shadow:0 8px 24px rgba(0,0,0,.16)}svg{width:82%}figcaption{margin-top:12px;font-size:18px}b{font-size:22px;margin-right:4px}</style><h1>Can Studios: 5 logos, shown as the opening screen</h1><main>' + cards + "</main>")
