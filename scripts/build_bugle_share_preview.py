#!/usr/bin/env python3
"""Generate the social sharing cover for The Pregame Bugle from the published images."""
from pathlib import Path
import json
import re
from html import escape
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "stories" / "bugle-share-cover.png"
from sync_bugle_home import issue
ISSUE = issue()
ART = [(c["title"], c["image_path"]) for c in ISSUE["cards"][:4]]
W, H = 1200, 630
canvas = Image.new("RGB", (W, H), "#160f21")
d = ImageDraw.Draw(canvas)
bold = "/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf"
titlefont = ImageFont.truetype(bold, 42)
subfont = ImageFont.truetype(bold, 21)
labelfont = ImageFont.truetype(bold, 25)
d.rectangle((0,0,W,77),fill="#111d32")
d.rectangle((0,0,W,8), fill="#181116")
d.text((22,17),"THE PREGAME BUGLE",fill="#f4ce69",font=titlefont,stroke_width=1,stroke_fill="#171011")
d.text((886,29),"ISSUE "+ISSUE["serial"],fill="#f4ce69",font=subfont)
# Comic page gutters and colorful panel edges. Each of the four art images is present.
panel_positions=[(14,88,590,341),(610,88,1186,341),(14,353,590,616),(610,353,1186,616)]
if len(ART)==5:
    panel_positions=[(14,88,470,616),(490,88,831,341),(845,88,1186,341),(490,353,831,616),(845,353,1186,616)]
elif len(ART)==3:
    panel_positions=[(14,88,590,616),(610,88,1186,341),(610,353,1186,616)]
elif len(ART)==2:
    panel_positions=[(14,88,590,616),(610,88,1186,616)]
elif len(ART)==1:
    panel_positions=[(14,88,1186,616)]
for (label,path),rect in zip(ART,panel_positions):
    if not path.is_file():
        raise FileNotFoundError(path)
    x0,y0,x1,y1=rect
    d.rectangle((x0-5,y0-5,x1+5,y1+5),fill="#040308")
    art=Image.open(path).convert("RGB")
    if len(ART) == 1:
        art = ImageOps.contain(art, (692, y1-y0-18), method=Image.Resampling.LANCZOS)
        canvas.paste(art, (x0+12+(692-art.width)//2, y0+9+(y1-y0-18-art.height)//2))
        d.line((725, y0+26, 725, y1-26), fill="#f4ce69", width=3)
        d.text((755, y0+56), "WILD CARD FINAL", fill="#f4ce69", font=subfont)
        d.text((755, y0+116), "ALYSSA", fill="#fff1d5", font=titlefont)
        d.text((755, y0+172), "ADVANCES", fill="#fff1d5", font=titlefont)
        d.text((755, y0+262), "Alyssa  160.48", fill="#fff1d5", font=labelfont)
        d.text((755, y0+307), "DEF.", fill="#f4ce69", font=subfont)
        d.text((755, y0+351), "Travis  125.10", fill="#fff1d5", font=labelfont)
        continue
    # Cover the panel to provide legible comic previews; published story itself stays uncropped.
    crop=ImageOps.fit(art,(x1-x0,y1-y0),method=Image.Resampling.LANCZOS,centering=(0.5,0.38))
    canvas.paste(crop,(x0,y0))
    d.rectangle((x0,y1-42,x1,y1),fill="#110d13")
    d.rectangle((x0,y1-43,x1,y1-39),fill="#ffd52a")
    font = labelfont
    while d.textlength(label, font=font) > x1-x0-26 and font.size > 12:
        font = ImageFont.truetype(bold, font.size-1)
    d.text((x0+13,y1-35),label,fill="#fff1d5",font=font)
canvas.save(DEST,"PNG",optimize=True)
revision = ISSUE["serial"] + "-" + max(c["number"] for c in ISSUE["cards"])
if revision == "12.22-037": revision += "-wandaful"
versioned = ROOT / "stories" / ("bugle-share-" + revision + ".png")
canvas.save(versioned,"PNG",optimize=True)
(ROOT / "stories" / "bugle-share.json").write_text(json.dumps({"serial": ISSUE["serial"], "revision": revision, "cover": versioned.name}, indent=2)+"\n")
page = ROOT / "stories/index.html"
src = page.read_text()
base = "https://avengerspregameffl.github.io/avengers-pregame-league-hq/stories/"
for prop in ("og:image", "twitter:image"):
    src = re.sub(r'(<meta (?:property|name)="' + prop + r'" content=")[^"]*(")', lambda m: m[1]+base+versioned.name+m[2], src)
src = re.sub(r'<meta property="og:image:(?:width|height)"[^>]*>', "", src)
src = src.replace('<meta property="og:image:type"', '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type"',1)
page.write_text(src)
print(f"Created {DEST} ({DEST.stat().st_size:,} bytes)")
