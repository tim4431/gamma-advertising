"""Build the notes film's Bilibili covers (1920 x 1080, and each as 1440 x 1080, 4:3) and PNG previews.

Run (from this film's folder): ../../.venv/Scripts/python tools/make-bilibili-covers.py
The pieces (SVG primitives, outlined lettering, export) are the shared tools/covers.py; the look is the intro film's
covers' (paper, a three-line headline on the left with its key words in amber, the picture on the right).

- cover-latex: 手写公式 / 一键变 / LaTeX. The handwritten generalized Rabi formula (tools/record/rabi-ink.json, the very
  strokes the n3-latex take writes) flows through the Gamma mark into the formula as KaTeX typesets it
  (design/bilibili/latex-rabi.png, tools/render-latex.mjs).
- cover-ntb: Notability / 免费开源 / 平替？ A Notability .ntb file goes into Gamma.
- cover-lock: 你的笔记 / 被订阅 / 绑架了？ A padlock open beside Gamma; under it a laptop, an iPad and a phone in sync, 多设备同步 · 不用订阅
  (no app named: Obsidian itself is free, its sync across devices is the paid part).
No Notability or GoodNotes logo: the kit has no licensed mark for either, so they are named in words only.
"""

import base64
import json
from pathlib import Path
import sys

FILM = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(FILM.parents[1] / "tools"))
from covers import AMBER, INK, KIT, PAPER, add_face, circle, contact_sheet, document, export, group, logo, path, rect, text, text_width  # noqa: E402

DEST = FILM / "design" / "bilibili"
PREVIEW = FILM / "out" / "bilibili"
add_face("archivo", KIT / "assets/fonts/Archivo.ttf", "Archivo, Arial Narrow, sans-serif", wdth=80)
INK_BLUE = "#1d3f8f"
EDGE = "#e3e0d8"
GOLD = "#f4b52f"


def headline(lines, x=108, baselines=(360, 585, 810), measure=860):
    """Three lines on the intro's baselines; each line as large as it can be up to its size, within `measure`."""
    out = []
    for (value, fill, size, face), y in zip(lines, baselines):
        extra = 'font-stretch="80%"' if face == "archivo" else ""
        size = min(size, round(measure / text_width(value, 1, 900 if face == "archivo" else 850, face)))
        out.append(text(x, y, value, size, fill, 900 if face == "archivo" else 850, face=face, extra=extra))
    return out


def gamma_tile(cx, cy, size):
    r = size * 0.224
    return [rect(cx - size / 2, cy - size / 2, size, size, GOLD, r),
            logo("gamma", cx - size * 0.466, cy - size * 0.466, size * 0.932)]


def arrow_down(x, y0, y1, color=AMBER, width=12):
    head = 26
    return [path(f"M {x} {y0} V {y1 - 4}", color, width),
            path(f"M {x - head} {y1 - head} L {x} {y1} L {x + head} {y1 - head}", color, width)]


def arrow_right(x0, x1, y, color=AMBER, width=13):
    head = 30
    return [path(f"M {x0} {y} H {x1 - 4}", color, width),
            path(f"M {x1 - head} {y - head} L {x1} {y} L {x1 - head} {y + head}", color, width)]


# --- A: handwriting → LaTeX -------------------------------------------------------------------------------------
def handwriting(x, y, width, color=INK_BLUE):
    ink = json.loads((FILM / "tools/record/rabi-ink.json").read_text())
    k = width / ink["width"]
    out = []
    for s in ink["strokes"]:
        d = "M " + " L ".join(f"{x + px * k:.1f} {y + py * k:.1f}" for px, py in s)
        out.append(path(d, color, max(3.2, 0.075 * k)))
    return out, ink["height"] * k


def latex_image(x, y, width):
    from PIL import Image
    png = DEST / "latex-rabi.png"
    w, h = Image.open(png).size
    height = width * h / w
    data = base64.b64encode(png.read_bytes()).decode()
    return f'<image x="{x}" y="{y}" width="{width}" height="{height:.1f}" href="data:image/png;base64,{data}"/>', height


def latex_picture(cx=1420):
    card_w = 800
    x0 = cx - card_w / 2
    strokes, hh = handwriting(x0 + 44, 0, card_w - 88)
    paper_h = hh + 92
    lines = [path(f"M {x0 + 20} {y} H {x0 + card_w - 20}", "#cfd9ee", 2) for y in range(int(150 + 30), int(150 + paper_h), 42)]
    out = [rect(x0, 150, card_w, paper_h, "#ffffff", 30, f'stroke="{EDGE}" stroke-width="3"'), *lines,
           f'<g transform="translate(0 {150 + 46})">{"".join(strokes)}</g>']
    top = 150 + paper_h
    image, ih = latex_image(x0 + 50, 0, card_w - 100)
    card_h = ih + 70
    card_y = 1080 - 120 - card_h
    out += [*arrow_down(cx, top + 26, (top + card_y) / 2 - 82),
            *gamma_tile(cx, (top + card_y) / 2, 132),
            *arrow_down(cx, (top + card_y) / 2 + 82, card_y - 24),
            rect(x0, card_y, card_w, card_h, "#ffffff", 30, f'stroke="{AMBER}" stroke-width="5"'),
            f'<g transform="translate(0 {card_y + 35})">{image}</g>']
    return out


def latex_cover():
    e = [rect(0, 0, 1920, 1080, PAPER),
         *headline([("手写公式", INK, 176, "sc"), ("一键变", AMBER, 200, "sc"), ("LaTeX", INK, 236, "archivo")], measure=720),
         *latex_picture()]
    return document("手写公式一键变 LaTeX — Gamma PDF",
                    "浅色封面：左侧三行标题；右侧上方一张横线纸写着手写的拉比公式，经 Gamma 图标，下方变成排版好的 LaTeX 公式。", e)


# --- B: Notability → Gamma ---------------------------------------------------------------------------------------
def ntb_file(cx, cy, size):
    w, h = size * 0.78, size
    x, y, fold = cx - w / 2, cy - h / 2, size * 0.24
    return [path(f"M {x} {y + 24} Q {x} {y} {x + 24} {y} H {x + w - fold} L {x + w} {y + fold} V {y + h - 24} Q {x + w} {y + h} {x + w - 24} {y + h} "
                 f"H {x + 24} Q {x} {y + h} {x} {y + h - 24} Z", EDGE, 4, "#ffffff"),
            path(f"M {x + w - fold} {y} V {y + fold} H {x + w}", EDGE, 4, "#f3f1ec"),
            *[path(f"M {x + 18} {ly} H {x + w - 18}", "#d6deee", 2) for ly in range(int(y + 64), int(y + h - 130), 34)],
            *handwriting(x + 26, y + fold + 16, w - 52, INK_BLUE)[0],
            rabi_sketch(x + 34, y + fold + 96, w - 80, h - fold - 250),
            rect(x + 28, y + h - 116, w - 56, 78, INK, 18),
            text(cx, y + h - 54, ".ntb", 56, "#ffffff", 900, "middle", face="archivo", extra='font-stretch="80%"')]


def rabi_sketch(x, y, w, h):
    """A hand-drawn P(t) = sin^2: two axes and two and a half periods, a little uneven."""
    from math import pi, sin
    axes = path(f"M {x + 4} {y} L {x + 2} {y + h} L {x + w} {y + h - 3}", INK_BLUE, 4)
    pts = [(x + 6 + i / 60 * (w - 14), y + h - 6 - (h - 18) * 0.9 * sin(2.5 * pi * i / 60) ** 2 + 1.5 * sin(i * 1.9)) for i in range(61)]
    return axes + path("M " + " L ".join(f"{px:.1f} {py:.1f}" for px, py in pts), "#c2410c", 5)


def ntb_picture(cx=1420, cy=540):
    return [*ntb_file(cx - 240, cy, 400), *arrow_right(cx - 20, cx + 70, cy), *gamma_tile(cx + 230, cy, 280),
            text(cx - 240, cy + 285, "Notability", 50, "#7a7870", 700, "middle", face="inter"),
            text(cx + 230, cy + 285, "Gamma", 50, "#7a7870", 700, "middle", face="inter")]


def ntb_cover():
    e = [rect(0, 0, 1920, 1080, PAPER),
         *headline([("Notability", INK, 190, "archivo"), ("免费开源", AMBER, 190, "sc"), ("平替？", INK, 190, "sc")], measure=780),
         *ntb_picture()]
    return document("Notability 免费开源平替？ — Gamma PDF",
                    "浅色封面：左侧三行标题；右侧一个写着手写公式的 .ntb 文件，经箭头进入 Gamma 图标。", e)


# --- C: the lock ------------------------------------------------------------------------------------------------
def padlock(cx, cy, size, open_=True):
    bw, bh = size, size * 0.78
    x, y = cx - bw / 2, cy - bh / 2 + size * 0.18
    shackle_w, sh = bw * 0.6, size * 0.62
    sx = cx - shackle_w / 2
    lift = size * 0.22 if open_ else 0
    d = (f"M {sx} {y + 6} V {y - sh * 0.55 - lift} A {shackle_w / 2} {shackle_w / 2} 0 0 1 {sx + shackle_w} {y - sh * 0.55 - lift} "
         f"V {y - sh * 0.15 - lift}")
    return [path(d, "#3a3934", size * 0.13),
            rect(x, y, bw, bh, GOLD, size * 0.16),
            circle(cx, y + bh * 0.42, size * 0.09, INK),
            path(f"M {cx} {y + bh * 0.46} V {y + bh * 0.68}", INK, size * 0.07)]


def devices(cx, cy, scale=1.0):
    """A laptop, an iPad and a phone side by side, joined by a dashed line: every device in sync."""
    k = scale
    out = [path(f"M {cx - 250 * k} {cy - 120 * k} Q {cx - 125 * k} {cy - 190 * k} {cx} {cy - 120 * k} Q {cx + 125 * k} {cy - 190 * k} {cx + 250 * k} {cy - 120 * k}",
                AMBER, 6 * k, extra=f'stroke-dasharray="{14 * k} {14 * k}"')]
    # laptop
    lx = cx - 250 * k
    out += [rect(lx - 105 * k, cy - 92 * k, 210 * k, 136 * k, "#ffffff", 14 * k, f'stroke="{INK}" stroke-width="{9 * k}"'),
            path(f"M {lx - 135 * k} {cy + 66 * k} H {lx + 135 * k}", INK, 14 * k)]
    # iPad
    out += [rect(cx - 72 * k, cy - 100 * k, 144 * k, 190 * k, "#ffffff", 20 * k, f'stroke="{INK}" stroke-width="{9 * k}"'),
            circle(cx, cy + 70 * k, 6 * k, INK)]
    # phone
    px = cx + 250 * k
    out += [rect(px - 50 * k, cy - 92 * k, 100 * k, 180 * k, "#ffffff", 20 * k, f'stroke="{INK}" stroke-width="{9 * k}"'),
            path(f"M {px - 16 * k} {cy - 72 * k} H {px + 16 * k}", INK, 7 * k)]
    # the same note on each screen: a line of handwriting-blue and two grey bars
    for x0, w in ((lx, 150), (cx, 100), (px, 66)):
        out += [path(f"M {x0 - w / 2 * k} {cy - 50 * k} q {w / 6 * k} {-14 * k} {w / 3 * k} 0 t {w / 3 * k} 0 t {w / 3 * k} 0", INK_BLUE, 6 * k),
                rect(x0 - w / 2 * k, cy - 22 * k, w * k, 10 * k, "#d6d3cc", 5 * k),
                rect(x0 - w / 2 * k, cy + 2 * k, w * 0.7 * k, 10 * k, "#d6d3cc", 5 * k)]
    return out


def lock_picture(cx=1420):
    """The padlock open with Gamma beside it; under them every device in sync, and the words for it."""
    return [*padlock(cx - 30, 400, 270), *gamma_tile(cx + 150, 520, 140),
            *devices(cx, 780, 0.9),
            text(cx, 960, "多设备同步 · 不用订阅", 52, INK, 850, "middle")]


def lock_cover():
    e = [rect(0, 0, 1920, 1080, PAPER),
         *headline([("你的笔记", INK, 176, "sc"), ("被订阅", AMBER, 200, "sc"), ("绑架了？", INK, 176, "sc")], measure=740),
         *lock_picture()]
    return document("你的笔记被订阅绑架了？ — Gamma PDF",
                    "浅色封面：左侧三行标题；右侧一把打开的金色挂锁和 Gamma 图标，下方笔记本、iPad、手机三台设备由虚线相连，写着“多设备同步 · 不用订阅”。", e)


def cover_4x3(headline_els, picture_els, fit, title, desc):
    """The headline as the intro's 4:3 covers place theirs; the picture fitted into the right column (`fit`: x, y, scale)."""
    e = [rect(0, 0, 1440, 1080, PAPER),
         group(headline_els, 7.4, -8.8, 0.82),
         group(picture_els, *fit)]
    return document(title, desc, e, width=1440)


LATEX_HEAD = lambda: headline([("手写公式", INK, 176, "sc"), ("一键变", AMBER, 200, "sc"), ("LaTeX", INK, 236, "archivo")], measure=720)
NTB_HEAD = lambda: headline([("Notability", INK, 190, "archivo"), ("免费开源", AMBER, 190, "sc"), ("平替？", INK, 190, "sc")], measure=780)
LOCK_HEAD = lambda: headline([("你的笔记", INK, 176, "sc"), ("被订阅", AMBER, 200, "sc"), ("绑架了？", INK, 176, "sc")], measure=740)


if __name__ == "__main__":
    covers = [
        ("cover-latex", latex_cover),
        ("cover-ntb", ntb_cover),
        ("cover-lock", lock_cover),
        ("cover-latex-4x3", lambda: cover_4x3(LATEX_HEAD(), latex_picture(), (-26, 107, 0.78), "手写公式一键变 LaTeX — Gamma PDF", "4:3 浅色封面：左侧三行标题，右侧手写公式经 Gamma 变成 LaTeX。")),
        ("cover-ntb-4x3", lambda: cover_4x3(NTB_HEAD(), ntb_picture(), (-19, 118, 0.78), "Notability 免费开源平替？ — Gamma PDF", "4:3 浅色封面：左侧三行标题，右侧 .ntb 文件进入 Gamma。")),
        ("cover-lock-4x3", lambda: cover_4x3(LOCK_HEAD(), lock_picture(), (-190, 30, 0.9), "你的笔记被订阅绑架了？ — Gamma PDF", "4:3 浅色封面：左侧三行标题，右侧打开的挂锁、Gamma 图标和同步的三台设备。")),
    ]
    for name, build in covers:
        print(export(name, build(), DEST, PREVIEW).relative_to(FILM))
    contact_sheet([name for name, _ in covers], PREVIEW)
