"""Build the selected 1920 x 1080 Bilibili covers and PNG previews.

Run (from this film's folder): ../../.venv/Scripts/python tools/make-bilibili-covers.py
The pieces (SVG primitives, outlined lettering, export) are the shared tools/covers.py.
Main SVGs outline their lettering for portable display; .editable.svg keeps text.
Retained layouts: Gamma at the center of a ring; a three-icon ring = Gamma.
The extra ring variant asks the headline as a question and drops the name; it also comes in English (-en, set in Archivo);
every cover also comes as a 1440 x 1080 (4:3) version, each with a PNG.
"""

from math import cos, radians, sin
from pathlib import Path
import sys

FILM = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(FILM.parents[1] / "tools"))
from covers import AMBER, INK, KIT, PAPER, add_face, cap_and_descender, circle, contact_sheet, document, export, group, logo, path, rect, text, text_width  # noqa: E402

DEST = FILM / "design" / "bilibili"
PREVIEW = FILM / "out" / "bilibili"


def ring_headline(question=False):
    return [text(108, 360, "读论文", 162, INK, 850),
            text(108, 585, "最好用的", 181, AMBER, 850),
            text(108, 810, "笔记软件？" if question else "笔记软件", 181, INK, 850)]


# English: the same three beats (the superlative in amber), set in Archivo Black at 80% width (OFL, the kit's
# fonts): chosen over Inter, Bricolage Grotesque, Instrument Sans and others for how large and solid it stays at
# thumbnail size. The lines are sized together so the widest clears the ring's tiles by the Chinese headline's margin
# (x 108-948), and the block centres on the ring.
EN_LINES = [("The best", AMBER), ("note app", INK), ("for papers?", INK)]
EN_WIDTH = 80
add_face("archivo", KIT / "assets/fonts/Archivo.ttf", "Archivo, Arial Narrow, sans-serif", wdth=EN_WIDTH)


def ring_headline_en(cy=542, measure=840, face="archivo", weight=900, tracking=-0.02, words=0.06, leading=1.0, largest=224):
    size = round(min(largest, measure / max(text_width(line, 1, weight, face, tracking, words) for line, _ in EN_LINES)))
    pitch = round(leading * size)
    cap, desc = cap_and_descender(face, weight)
    first = round(cy - pitch + (cap - desc) / 2 * size)  # cap top of the first line to the descenders of the last
    return [text(108, first + i * pitch, line, size, fill, weight, face=face, tracking=tracking, words=words, extra=f'font-stretch="{EN_WIDTH}%"')
            for i, (line, fill) in enumerate(EN_LINES)]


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


def ring_cover(question=False, en=False):
    e = [rect(0, 0, 1920, 1080, PAPER), *(ring_headline_en() if en else ring_headline(question)), *ring_nodes()]
    if en:
        return document("The best note app for papers?",
                        "Light cover: a three-line question on the left; Notion, Obsidian and ChatGPT around a ring with Gamma at its centre.", e)
    if question:
        return document("读论文最好用的笔记软件？",
                        "浅色封面，左侧为以问号结尾的三行标题，Notion、Obsidian 和 ChatGPT 沿圆环排列，Gamma 位于圆心。", e)
    e.append(text(1420, 977, "Gamma PDF", 63, INK, 850, "middle"))
    return document("读论文最好用的笔记软件 — Gamma PDF",
                    "浅色封面，左侧为三行标题，Notion、Obsidian 和 ChatGPT 沿圆环排列，Gamma 位于圆心。", e)


def ring_cover_4x3(question=False, en=False):
    # The 16:9 artwork on a diagonal: headline up left, ring down right.
    ring = ring_nodes()
    if not (question or en):
        ring.append(text(1420, 977, "Gamma PDF", 63, INK, 850, "middle"))
    e = [rect(0, 0, 1440, 1080, PAPER),
         group(ring_headline_en() if en else ring_headline(question), 7.4, -8.8, 0.82),
         group(ring, 15, 268 if (question or en) else 240, 0.76)]
    if en:
        return document("The best note app for papers?",
                        "4:3 light cover: a three-line question up left; Notion, Obsidian and ChatGPT around a ring with Gamma at its centre, down right.",
                        e, width=1440)
    if question:
        return document("读论文最好用的笔记软件？",
                        "4:3 浅色封面，左侧为以问号结尾的三行标题，Notion、Obsidian 和 ChatGPT 沿圆环排列，Gamma 位于圆心。",
                        e, width=1440)
    return document("读论文最好用的笔记软件 — Gamma PDF",
                    "4:3 浅色封面，左上为三行标题，右下 Notion、Obsidian 和 ChatGPT 沿圆环排列，Gamma 位于圆心。",
                    e, width=1440)


def circular_headline():
    return [text(135, 290, "读论文", 150, INK, 850),
            text(585, 290, "最好用的", 150, AMBER, 850),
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

    e += [path("M 1045 626 H 1155 M 1045 674 H 1155", AMBER, 13),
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


if __name__ == "__main__":
    covers = [("cover-b-ring-light", ring_cover),
              ("cover-b-circular-clean-light", circular_sum_cover),
              ("cover-b-ring-question", lambda: ring_cover(question=True)),
              ("cover-b-ring-light-4x3", ring_cover_4x3),
              ("cover-b-circular-clean-light-4x3", circular_sum_cover_4x3),
              ("cover-b-ring-question-4x3", lambda: ring_cover_4x3(question=True)),
              ("cover-b-ring-question-en", lambda: ring_cover(en=True)),
              ("cover-b-ring-question-en-4x3", lambda: ring_cover_4x3(en=True))]
    for name, build in covers:
        print(export(name, build(), DEST, PREVIEW).relative_to(FILM))
    contact_sheet([name for name, _ in covers], PREVIEW)
