"""Build the selected 1920 x 1080 Bilibili covers and PNG previews.

Run: .venv/Scripts/python tools/make-bilibili-covers.py
Dependencies: fonttools, resvg-py, Pillow.
Main SVGs outline their lettering for portable display; .editable.svg keeps text.
Brand paths reuse remotion/src/data/brands.json and public/brand/mark.svg.
Third-party mark provenance: remotion/public/brand/LICENSE-simple-icons.md.
Retained layouts: Gamma at the center of a ring; a three-icon ring = Gamma.
The extra ring variant asks the headline as a question and drops the name;
every cover also comes as a 1440 x 1080 (4:3) version, each with a PNG.
"""

from functools import lru_cache
from html import escape
import json
from math import cos, radians, sin
from pathlib import Path
import re
import xml.etree.ElementTree as ET

from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from PIL import Image
import resvg_py


ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "design" / "bilibili"
PREVIEW = ROOT / "out" / "bilibili"
DEST.mkdir(parents=True, exist_ok=True)
PREVIEW.mkdir(parents=True, exist_ok=True)
BRANDS = json.loads((ROOT / "remotion/src/data/brands.json").read_text("utf-8"))
MARK = (ROOT / "remotion/public/brand/mark.svg").read_text("utf-8")
MARK = re.sub(r"^<svg[^>]*>|</svg>\s*$", "", MARK.strip())
FONT = TTFont("C:/Windows/Fonts/NotoSansSC-VF.ttf")
CMAP = FONT.getBestCmap()
UNITS = FONT["head"].unitsPerEm
NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", NS)

PAPER = "#f6f4ef"
INK = "#1e1e1c"


def rect(x, y, w, h, fill, r=0, extra=""):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" {extra}/>'


def text(x, y, value, size=32, fill=INK, weight=500, anchor="start", extra=""):
    return (f'<text x="{x}" y="{y}" font-family="Noto Sans SC, Microsoft YaHei, sans-serif" '
            f'font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}" '
            f'{extra}>{escape(value)}</text>')


def path(d, stroke, width=3, fill="none", extra=""):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round" {extra}/>'


def circle(x, y, r, fill, extra=""):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" {extra}/>'


def logo(name, x, y, size, color=None):
    if name == "gamma":
        return f'<svg x="{x}" y="{y}" width="{size}" height="{size}" viewBox="0 0 32 32">{MARK}</svg>'
    data = BRANDS[name]
    return (f'<svg x="{x}" y="{y}" width="{size}" height="{size}" viewBox="0 0 24 24">'
            f'<path d="{data["d"]}" fill="{color or data["color"]}"/></svg>')


def document(title, desc, elements, width=1920):
    return f'''<svg xmlns="{NS}" width="{width}" height="1080" viewBox="0 0 {width} 1080" role="img" aria-labelledby="title desc">
<title id="title">{escape(title)}</title><desc id="desc">{escape(desc)}</desc>
<metadata>Gamma PDF cover concept. Vector artwork and editable text. Third-party marks are reused from the repository's Simple Icons assets.</metadata>
{''.join(elements)}
</svg>'''


def ring_headline(question=False):
    return [text(108, 360, "读论文", 162, INK, 850),
            text(108, 585, "最好用的", 181, "#ca8200", 850),
            text(108, 810, "笔记软件？" if question else "笔记软件", 181, INK, 850)]


def ring_nodes(cx=1420, cy=542, radius=330):
    e = [circle(cx, cy, radius, "none", 'stroke="#ded8cb" stroke-width="4"')]
    nodes = [("notion", -90, "#fff", INK),
             ("obsidian", 150, "#f0e9ff", "#7c3aed"),
             ("openai", 30, "#e6f3eb", "#163c30")]
    for brand, angle, surface, ink in nodes:
        nx = round(cx + radius * cos(radians(angle)), 3)
        ny = round(cy + radius * sin(radians(angle)), 3)
        e.append(path(f"M {cx} {cy} L {nx} {ny}", "#e0c892", 4))
        e.append(rect(nx - 110, ny - 110, 220, 220, surface, 44,
                      'stroke="#e3e0d8" stroke-width="2"'))
        e.append(logo(brand, nx - 79, ny - 79, 158, ink))

    e += [rect(cx - 163, cy - 163, 326, 326, "#f4b52f", 73),
          logo("gamma", cx - 152, cy - 152, 304)]
    return e


def ring_cover(question=False):
    e = [rect(0, 0, 1920, 1080, PAPER), *ring_headline(question), *ring_nodes()]
    if question:
        return document("读论文最好用的笔记软件？",
                        "浅色封面，左侧为以问号结尾的三行标题，Notion、Obsidian 和 ChatGPT 沿圆环排列，Gamma 位于圆心。", e)
    e.append(text(1420, 977, "Gamma PDF", 63, INK, 850, "middle"))
    return document("读论文最好用的笔记软件 — Gamma PDF",
                    "浅色封面，左侧为三行标题，Notion、Obsidian 和 ChatGPT 沿圆环排列，Gamma 位于圆心。", e)


def group(elements, x, y, scale):
    return f'<g transform="translate({x} {y}) scale({scale})">{"".join(elements)}</g>'


def ring_cover_4x3(question=False):
    # The 16:9 artwork on a diagonal: headline up left, ring down right.
    ring = ring_nodes()
    if not question:
        ring.append(text(1420, 977, "Gamma PDF", 63, INK, 850, "middle"))
    e = [rect(0, 0, 1440, 1080, PAPER),
         group(ring_headline(question), 7.4, -8.8, 0.82),
         group(ring, 15, 268 if question else 240, 0.76)]
    if question:
        return document("读论文最好用的笔记软件？",
                        "4:3 浅色封面，左侧为以问号结尾的三行标题，Notion、Obsidian 和 ChatGPT 沿圆环排列，Gamma 位于圆心。",
                        e, width=1440)
    return document("读论文最好用的笔记软件 — Gamma PDF",
                    "4:3 浅色封面，左上为三行标题，右下 Notion、Obsidian 和 ChatGPT 沿圆环排列，Gamma 位于圆心。",
                    e, width=1440)


def circular_headline():
    return [text(135, 290, "读论文", 150, INK, 850),
            text(585, 290, "最好用的", 150, "#ca8200", 850),
            text(1185, 290, "笔记软件", 150, INK, 850)]


def circular_body():
    # Only the three operands form the ring; the result stays outside it.
    cx, cy, radius = 600, 650, 230
    e = [circle(cx, cy, radius, "none", 'stroke="#ded8cb" stroke-width="4"')]
    nodes = [("notion", -150, "#fff", INK),
             ("obsidian", -30, "#f0e9ff", "#7c3aed"),
             ("openai", 90, "#e6f3eb", "#163c30")]
    for brand, angle, surface, ink in nodes:
        nx = round(cx + radius * cos(radians(angle)), 3)
        ny = round(cy + radius * sin(radians(angle)), 3)
        e.append(rect(nx - 120, ny - 120, 240, 240, surface, 46,
                      'stroke="#e3e0d8" stroke-width="2"'))
        e.append(logo(brand, nx - 88, ny - 88, 176, ink))

    e += [path("M 1045 626 H 1155 M 1045 674 H 1155", "#ca8200", 13),
          rect(1320, 434, 432, 432, "#f4b52f", 97),
          logo("gamma", 1335, 449, 402),
          text(1536, 977, "Gamma PDF", 63, INK, 850, "middle")]
    return e


def circular_sum_cover():
    e = [rect(0, 0, 1920, 1080, PAPER), *circular_headline(), *circular_body()]
    return document("读论文最好用的笔记软件 — Gamma PDF",
                    "左侧 Notion、Obsidian、ChatGPT 沿圆环排列；中间为等号，右侧为 Gamma。标题和图标之间留有宽裕间距。", e)


def circular_sum_cover_4x3():
    e = [rect(0, 0, 1440, 1080, PAPER),
         group(circular_headline(), 0, 81.5, 0.75),
         group(circular_body(), -93.3, 88, 0.8)]
    return document("读论文最好用的笔记软件 — Gamma PDF",
                    "4:3 浅色封面，上方为一行标题；下方 Notion、Obsidian、ChatGPT 沿圆环排列，等号右侧为 Gamma。",
                    e, width=1440)


@lru_cache(maxsize=16)
def glyph_set(weight):
    return FONT.getGlyphSet(location={"wght": weight})


def outline(svg):
    """Outline text with the specified font weight; no external fonts required."""
    root = ET.fromstring(svg)
    for parent in root.iter():
        for i, element in enumerate(list(parent)):
            if element.tag != f"{{{NS}}}text":
                continue
            content = element.text or ""
            size = float(element.attrib["font-size"])
            weight = float(element.attrib.get("font-weight", 500))
            glyphs = glyph_set(weight)
            scale = size / UNITS
            names = []
            for char in content:
                if ord(char) not in CMAP:
                    raise ValueError(f"Missing font glyph: {char!r}")
                names.append(CMAP[ord(char)])
            advance = sum(glyphs[name].width for name in names) * scale
            x = float(element.attrib["x"])
            y = float(element.attrib["y"])
            anchor = element.attrib.get("text-anchor", "start")
            if anchor == "middle":
                x -= advance / 2
            elif anchor == "end":
                x -= advance
            pen = SVGPathPen(glyphs)
            cursor = x
            for name in names:
                glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, cursor, y)))
                cursor += glyphs[name].width * scale
            new = ET.Element(f"{{{NS}}}path", {
                "d": pen.getCommands(), "fill": element.attrib.get("fill", INK),
                "aria-label": content, "data-text": content,
            })
            for key in ("transform", "opacity", "filter"):
                if key in element.attrib:
                    new.set(key, element.attrib[key])
            parent.remove(element)
            parent.insert(i, new)
    return ET.tostring(root, encoding="unicode")


if __name__ == "__main__":
    covers = [("cover-b-ring-light", ring_cover),
              ("cover-b-circular-clean-light", circular_sum_cover),
              ("cover-b-ring-question", lambda: ring_cover(question=True)),
              ("cover-b-ring-light-4x3", ring_cover_4x3),
              ("cover-b-circular-clean-light-4x3", circular_sum_cover_4x3),
              ("cover-b-ring-question-4x3", lambda: ring_cover_4x3(question=True))]
    for name, build in covers:
        editable = build()
        portable = outline(editable)
        (DEST / f"{name}.editable.svg").write_text(editable, "utf-8")
        target = DEST / f"{name}.svg"
        target.write_text(portable, "utf-8")
        png = resvg_py.svg_to_bytes(svg_string=portable, skip_system_fonts=True)
        (DEST / f"{name}.png").write_bytes(png)
        (PREVIEW / f"{name}.png").write_bytes(png)
        (PREVIEW / f"{name}.320.png").write_bytes(resvg_py.svg_to_bytes(svg_string=portable, width=320, skip_system_fonts=True))
        print(target.relative_to(ROOT))
    # Actual thumbnail size: inspect these alongside the full-resolution covers.
    contact = Image.new("RGB", (16 + 336 * len(covers), 288), "#e9e6de")
    for i, (name, _) in enumerate(covers):
        with Image.open(PREVIEW / f"{name}.320.png") as thumb:
            contact.paste(thumb.convert("RGB"), (16 + i * 336, 24))
    contact.save(PREVIEW / "thumbnail-check.png")
