"""Build two 1920 x 1080 vector Bilibili cover concepts and PNG previews.

Run: .venv/Scripts/python tools/make-bilibili-covers.py
Dependencies: fonttools, resvg-py, Pillow.
Main SVGs outline their lettering for portable display; .editable.svg keeps text.
Brand paths reuse remotion/src/data/brands.json and public/brand/mark.svg.
Third-party mark provenance: remotion/public/brand/LICENSE-simple-icons.md.
The first illustration is a simplified workflow, not a product screenshot.
"""

from functools import lru_cache
from html import escape
import json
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
AMBER = "#e8a020"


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


def group(content, **attrs):
    return '<g ' + ' '.join(f'{k.replace("_", "-")}="{v}"' for k, v in attrs.items()) + '>' + ''.join(content) + '</g>'


def document(title, desc, elements):
    return f'''<svg xmlns="{NS}" width="1920" height="1080" viewBox="0 0 1920 1080" role="img" aria-labelledby="title desc">
<title id="title">{escape(title)}</title><desc id="desc">{escape(desc)}</desc>
<metadata>Gamma PDF cover concept. Vector artwork and editable text. Third-party marks are reused from the repository's Simple Icons assets.</metadata>
<defs>
  <filter id="shadow" x="-25%" y="-30%" width="150%" height="175%"><feDropShadow dx="0" dy="22" stdDeviation="25" flood-color="#302817" flood-opacity="0.13"/></filter>
  <filter id="small-shadow" x="-25%" y="-30%" width="150%" height="175%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#181816" flood-opacity="0.10"/></filter>
  <radialGradient id="glow"><stop offset="0" stop-color="#e8a020" stop-opacity="0.20"/><stop offset="1" stop-color="#e8a020" stop-opacity="0"/></radialGradient>
</defs>
{''.join(elements)}
</svg>'''


def workflow():
    e = [rect(0, 0, 1920, 1080, PAPER)]
    e += [circle(1565, 550, 650, "url(#glow)"),
          path("M 1070 1080 C 1180 920 1630 1060 1920 814", "#e5ddcb", 2),
          path("M 1150 1080 C 1300 950 1660 1090 1920 900", "#e5ddcb", 2)]
    e += [logo("gamma", 106, 88, 66), text(192, 138, "Gamma PDF", 43, weight=750),
          text(1798, 133, "论文阅读 · 新的打开方式", 28, "#76746c", anchor="end")]
    e += [text(102, 352, "读论文", 158, weight=900),
          rect(91, 412, 664, 161, "#f3b632", 13, 'transform="rotate(-1.4 423 492)"'),
          text(105, 542, "不用来回切", 124, weight=900),
          text(111, 650, "原文、笔记、AI 对话", 42, "#55544c", 500),
          text(111, 711, "终于连在一起。", 42, "#55544c", 500)]
    e += [rect(110, 780, 244, 72, INK, 36),
          circle(145, 816, 7, AMBER), text(170, 832, "免费开源", 34, PAPER, 700),
          text(112, 968, "少一点复制粘贴，多一点读懂。", 31, "#7a7870", 500)]

    ui = [rect(818, 245, 1000, 565, "#fff", 24, 'stroke="#dedbd3" stroke-width="2"'),
          rect(819, 246, 998, 62, "#eeece6", 23), rect(819, 281, 998, 27, "#eeece6"),
          logo("gamma", 840, 261, 28), text(880, 285, "Gamma PDF", 21, weight=650),
          circle(1744, 277, 5, "#b7b5ad"), circle(1765, 277, 5, "#b7b5ad"),
          rect(1400, 308, 417, 501, "#faf9f6"),
          path("M 1400 309 V 809", "#e3e0d8", 2),
          text(852, 353, "论文", 23, "#74726b", 600),
          rect(1300, 327, 69, 34, "#f0eee8", 9), text(1335, 350, "2 / 21", 18, "#74726b", anchor="middle"),
          text(1430, 353, "AI 对话", 23, "#74726b", 600)]
    # Paper and data plot, drawn as vectors so the cover stays editable.
    ui += [text(862, 403, "Coherent transport of", 29, weight=750),
           text(862, 441, "entangled atom arrays", 29, weight=750),
           text(863, 475, "Nature  ·  Figure 2", 18, "#848179")]
    ui += [rect(862, 495, 488, 179, "#fffbf0", 12, 'stroke="#e8a020" stroke-width="3"'),
           path("M 901 522 V 637 H 1320", "#aea99b", 2),
           path("M 903 620 C 946 622 953 540 993 548 S 1050 637 1090 626 S 1144 532 1186 542 S 1252 626 1308 614", AMBER, 5),
           path("M 903 627 C 946 629 953 548 993 556 S 1050 644 1090 633 S 1144 540 1186 550 S 1252 633 1308 621", "#444b50", 2, extra='stroke-dasharray="8 8"')]
    for x, y in [(924, 606), (966, 570), (1001, 552), (1044, 600), (1090, 627), (1142, 571), (1188, 544), (1244, 593), (1290, 613)]:
        ui.append(circle(x, y, 5, AMBER))
    ui += [text(1120, 658, "Atom displacement", 16, "#8a8270", anchor="middle"),
           rect(862, 699, 484, 36, "#ffeb9c", 5),
           text(874, 725, "Movement preserves entanglement.", 22, weight=600),
           rect(864, 754, 395, 8, "#dedbd2", 4), rect(864, 775, 465, 8, "#e7e4dd", 4)]
    ui += [rect(1430, 385, 356, 76, "#eae7df", 15),
           text(1453, 433, "这张图说明了什么？", 27, weight=600),
           rect(1430, 489, 356, 188, "#fff", 15, 'stroke="#e7e2d9" stroke-width="2"'),
           text(1454, 536, "移动原子后，", 28, weight=600),
           text(1454, 579, "纠缠依然保持。", 28, weight=600),
           rect(1453, 611, 76, 40, "#fff3d6", 20, 'stroke="#e8a020"'),
           text(1491, 639, "p. 2", 24, "#a36600", 650, "middle"),
           text(1546, 639, "点击回到原文", 22, "#78736a")]
    e.append(group(ui, id="workflow-illustration", filter="url(#shadow)"))
    e += [path("M 1490 662 C 1490 701 1418 717 1359 717", AMBER, 4, extra='stroke-dasharray="6 10"'),
          path("M 1370 706 L 1357 717 L 1370 728", AMBER, 4),
          circle(862, 717, 7, AMBER)]
    note = [rect(1112, 769, 620, 174, INK, 22),
            rect(1138, 799, 6, 112, AMBER, 3),
            text(1166, 816, "阅读笔记", 22, "#d7cdb7", 600),
            text(1166, 863, "这次读懂的，下次还能找到。", 31, "#fffaf1", 650),
            text(1166, 907, "关联原文  /  保留对话", 24, "#c4bdad", 500)]
    e.append(group(note, id="linked-note", filter="url(#small-shadow)"))
    return document("读论文，不用来回切 — Gamma PDF", "米白和琥珀黄封面。左边是大标题，右边是论文、AI 页码引用和关联笔记的矢量流程示意。", e)


def equation():
    e = [rect(0, 0, 1920, 1080, INK),
         circle(1578, 535, 546, "url(#glow)"),
         circle(1570, 541, 256, "none", 'stroke="#e8a020" stroke-width="2" opacity="0.18"'),
         circle(1570, 541, 298, "none", 'stroke="#e8a020" stroke-width="1" opacity="0.12"')]
    e += [rect(106, 84, 196, 51, "#363329", 25, 'stroke="#62543b"'),
          text(204, 119, "开源论文工作台", 23, "#efc878", 650, "middle"),
          text(107, 269, "这三个，加起来？", 116, PAPER, 900),
          text(110, 337, "把熟悉的笔记体验，带进论文阅读。", 34, "#b7b4aa", 500)]

    specs = [("notion", 260, "Notion", "结构化笔记", "#fff", "#1e1e1c"),
             ("obsidian", 640, "Obsidian", "双向链接", "#f0e9ff", "#7c3aed"),
             ("openai", 1020, "ChatGPT", "AI 对话", "#e6f3eb", "#163c30")]
    for brand, cx, name, feature, surface, ink in specs:
        e.append(rect(cx - 122, 426, 244, 244, surface, 48))
        e.append(logo(brand, cx - 76, 472, 152, ink))
        e.append(text(cx, 736, name, 43, PAPER, 700, "middle"))
        e.append(text(cx, 789, feature, 29, "#b6b3a8", 500, "middle"))
    for cx in (450, 830):
        e.append(path(f"M {cx-24} 548 H {cx+24} M {cx} 524 V 572", "#b3ad9d", 8))
    e += [path("M 1216 535 H 1276 M 1216 560 H 1276", AMBER, 9)]
    e += [rect(1398, 377, 344, 344, AMBER, 77),
          logo("gamma", 1413, 392, 314),
          text(1570, 786, "Gamma PDF", 60, PAPER, 850, "middle")]
    e += [rect(106, 875, 1708, 132, "#f2b337", 22),
          text(153, 962, "论文、笔记、AI，都在同一页。", 61, INK, 850),
          rect(1552, 908, 211, 67, INK, 33),
          text(1657, 953, "免费开源", 31, PAPER, 700, "middle")]
    return document("Notion + Obsidian + ChatGPT = Gamma PDF", "功能类比封面：Notion 的结构化笔记、Obsidian 的双向链接、ChatGPT 的 AI 对话，汇聚到 Gamma 的论文工作台。", e)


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
    for name, build in [("cover-a-workflow", workflow), ("cover-b-equation", equation)]:
        editable = build()
        portable = outline(editable)
        (DEST / f"{name}.editable.svg").write_text(editable, "utf-8")
        target = DEST / f"{name}.svg"
        target.write_text(portable, "utf-8")
        (PREVIEW / f"{name}.png").write_bytes(resvg_py.svg_to_bytes(svg_string=portable, skip_system_fonts=True))
        (PREVIEW / f"{name}.320.png").write_bytes(resvg_py.svg_to_bytes(svg_string=portable, width=320, skip_system_fonts=True))
        print(target.relative_to(ROOT))
    # Actual thumbnail size: inspect these alongside the full-resolution covers.
    contact = Image.new("RGB", (688, 228), "#e9e6de")
    for i, name in enumerate(("cover-a-workflow", "cover-b-equation")):
        with Image.open(PREVIEW / f"{name}.320.png") as thumb:
            contact.paste(thumb.convert("RGB"), (16 + i * 336, 24))
    contact.save(PREVIEW / "thumbnail-check.png")
