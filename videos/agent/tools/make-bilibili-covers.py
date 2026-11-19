"""Build the agent film's Bilibili covers, Chinese and English (1920 x 1080, and each as 1440 x 1080, 4:3), and PNG previews.

Run (from this film's folder): ../../.venv/Scripts/python tools/make-bilibili-covers.py [--assets]
The pieces (SVG primitives, outlined lettering, export) are the shared tools/covers.py; the look is the other films'
covers' (paper, a three-line headline on the left with its key words in amber, the picture on the right).

- cover-codex: 评论一句 / Codex / 改好论文 (Comment, / Codex / fixes it.). The paper's own PDF passage,
  highlighted, with the comment sent to Codex; Codex on LAB-PC; the line it adds to sections/intro.tex.
- cover-local: LaTeX 项目 / 不用上传 / Overleaf (Your LaTeX / stays on / your disk). The project's folder (its sources,
  the simulation, the figure) opened in Gamma where it is; the upload's cloud struck out; your TeX, Python and agent.
- cover-figure: 图要改？ / AI 在本机 / 重跑模拟 (New figure? / AI reruns / the code). The paper's real figure with a
  region commented, and the figure Codex's run of scripts/simulate.py draws.
Each also as -en (English) and -4x3. The pictures are the film's own material, built once into design/bilibili/ by
--assets (or when missing): the paper built for real (tools/record/paper, matplotlib, latexmk), page 1 rendered at
300 dpi (pypdfium2) and cropped to the passage (pdf-passage.png, its highlight's box in pdf-passage.json), and the figure before and
after the figure's edit (rabi-before.png, rabi-after.png; tools/record/fig-edits.json). Overleaf has no mark here:
named in words.
"""

import base64
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

FILM = Path(__file__).resolve().parents[1]
REPO = FILM.parents[1]
sys.path.insert(0, str(REPO / "tools"))
from covers import AMBER, INK, KIT, PAPER, add_face, circle, contact_sheet, document, export, group, logo, path, rect, text, text_width  # noqa: E402

DEST = FILM / "design" / "bilibili"
PREVIEW = FILM / "out" / "bilibili"
PY = REPO / ".venv" / "Scripts" / "python.exe"
add_face("archivo", KIT / "assets/fonts/Archivo.ttf", "Archivo, Arial Narrow, sans-serif", wdth=80)
add_face("mono", "C:/Windows/Fonts/consola.ttf", "Consolas, monospace")
EDGE = "#e3e0d8"
GOLD = "#f4b52f"
MUTED = "#7a7870"
GREEN = "#1f8a3e"
CODE_BG = "#1f1f1d"
PASSAGE = ["only", "one", "atom", "can", "be", "excited", "at", "a", "time."]


# --- the film's material ----------------------------------------------------------------------------------------
def build_assets():
    """The paper built as the film builds it; page 1 cropped to the passage; the figure before and after."""
    DEST.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        paper = Path(tmp) / "paper"
        shutil.copytree(FILM / "tools/record/paper", paper)
        run = lambda *a: subprocess.run(a, cwd=paper, check=True, capture_output=True)
        run(str(PY), "scripts/plot_rabi.py")
        shutil.copy(paper / "figures/rabi.png", DEST / "rabi-before.png")
        run("latexmk", "-pdf", "-interaction=nonstopmode", "-silent", "main.tex")
        import pypdfium2 as pdfium
        pdf = pdfium.PdfDocument(str(paper / "main.pdf"))
        page = pdf[0]
        pw, ph = page.get_size()
        textpage = page.get_textpage()

        def found(phrase):
            """The phrase's box on page 1 in points from the top left: (x0, y0, x1, y1)."""
            hit = textpage.search(phrase).get_next()
            if not hit:
                raise ValueError(f"{phrase!r} is not on page 1")
            boxes = [textpage.get_charbox(i) for i in range(hit[0], hit[0] + hit[1])]
            return (min(b[0] for b in boxes), ph - max(b[3] for b in boxes), max(b[2] for b in boxes), ph - min(b[1] for b in boxes))

        hit = found(" ".join(PASSAGE))
        first, last = found("closer than the blockade"), found("between individual atoms.")
        k = 300 / 72
        x0, x1 = first[0] - 8, pw - first[0] + 8   # the text block, its margins kept
        y0, y1 = first[1] - 5, last[3] + 5
        image_ = page.render(scale=k).to_pil()
        image_.crop((round(x0 * k), round(y0 * k), round(x1 * k), round(y1 * k))).save(DEST / "pdf-passage.png")
        box = {"x": (hit[0] - x0) / (x1 - x0), "y": (hit[1] - y0) / (y1 - y0),
               "w": (hit[2] - hit[0]) / (x1 - x0), "h": (hit[3] - hit[1]) / (y1 - y0)}
        (DEST / "pdf-passage.json").write_text(json.dumps(box, indent=1), "utf-8")
        pdf.close()
        script = paper / "scripts/plot_rabi.py"
        source = script.read_text("utf-8")
        for edit in json.loads((FILM / "tools/record/fig-edits.json").read_text("utf-8")):
            assert edit["old"] in source, edit["old"]
            source = source.replace(edit["old"], edit["new"], 1)
        script.write_text(source, "utf-8")
        run(str(PY), "scripts/plot_rabi.py")
        shutil.copy(paper / "figures/rabi.png", DEST / "rabi-after.png")


def image(name, x, y, width):
    from PIL import Image
    png = DEST / name
    w, h = Image.open(png).size
    height = width * h / w
    data = base64.b64encode(png.read_bytes()).decode()
    return f'<image x="{x}" y="{y}" width="{width}" height="{height:.1f}" href="data:image/png;base64,{data}"/>', height


# --- shared pieces ----------------------------------------------------------------------------------------------
def headline(lines, x=108, baselines=(360, 585, 810), measure=860):
    """Three lines on the other covers' baselines; each as large as it can be up to its size, within `measure`."""
    out = []
    for (value, fill, size, face), y in zip(lines, baselines):
        weight = 900 if face == "archivo" else 850
        extra = 'font-stretch="80%"' if face == "archivo" else ""
        size = min(size, round(measure / text_width(value, 1, weight, face)))
        out.append(text(x, y, value, size, fill, weight, face=face, extra=extra))
    return out


def gamma_tile(cx, cy, size):
    r = size * 0.224
    return [rect(cx - size / 2, cy - size / 2, size, size, GOLD, r),
            logo("gamma", cx - size * 0.466, cy - size * 0.466, size * 0.932)]


def arrow_down(x, y0, y1, color=AMBER, width=12):
    head = 24
    return [path(f"M {x} {y0} V {y1 - 4}", color, width),
            path(f"M {x - head} {y1 - head} L {x} {y1} L {x + head} {y1 - head}", color, width)]


def arrow_right(x0, x1, y, color=AMBER, width=12):
    head = 26
    return [path(f"M {x0} {y} H {x1 - 4}", color, width),
            path(f"M {x1 - head} {y - head} L {x1} {y} L {x1 - head} {y + head}", color, width)]


def card(x, y, w, h, stroke=EDGE, width=3, fill="#ffffff", r=26):
    return rect(x, y, w, h, fill, r, f'stroke="{stroke}" stroke-width="{width}"')


def checkbox(x, y, size=30):
    return [rect(x, y - size + 4, size, size, "#2563eb", 6),
            path(f"M {x + size * 0.22} {y - size * 0.38} L {x + size * 0.43} {y - size * 0.18} L {x + size * 0.8} {y - size * 0.62}", "#ffffff", 4.5)]


def codex_chip(cx, cy, label, sub):
    w = 92 + text_width(label, 42, 800, "inter") + (16 + text_width(sub, 30, 600, "inter") if sub else 0) + 36
    x = cx - w / 2
    out = [card(x, cy - 44, w, 88, EDGE, 3, "#ffffff", 44), logo("openai", x + 26, cy - 24, 48, INK),
           text(x + 92, cy + 15, label, 42, INK, 800, face="inter")]
    if sub:
        out.append(text(x + 92 + text_width(label, 42, 800, "inter") + 16, cy + 13, sub, 30, MUTED, 600, face="inter"))
    return out


def folder_glyph(x, y, s, color=AMBER):
    return [path(f"M {x} {y + 0.25 * s} Q {x} {y} {x + 0.1 * s} {y} H {x + 0.42 * s} L {x + 0.52 * s} {y + 0.12 * s} H {x + s - 0.06 * s} "
                 f"Q {x + s} {y + 0.12 * s} {x + s} {y + 0.2 * s} V {y + 0.78 * s} Q {x + s} {y + 0.86 * s} {x + 0.94 * s} {y + 0.86 * s} "
                 f"H {x + 0.06 * s} Q {x} {y + 0.86 * s} {x} {y + 0.78 * s} Z", color, 1, color)]


def file_glyph(x, y, s, tag, tone):
    w = s * 0.78
    return [path(f"M {x} {y + 0.12 * s} Q {x} {y} {x + 0.1 * s} {y} H {x + w - 0.26 * s} L {x + w} {y + 0.26 * s} V {y + s - 0.1 * s} "
                 f"Q {x + w} {y + s} {x + w - 0.1 * s} {y + s} H {x + 0.1 * s} Q {x} {y + s} {x} {y + s - 0.1 * s} Z", INK, 2.6, "#ffffff"),
            rect(x - 0.08 * s, y + 0.5 * s, w + 0.16 * s, 0.34 * s, tone, 4),
            text(x + w / 2, y + 0.77 * s, tag, s * 0.24, "#ffffff", 800, "middle", face="inter")]


# --- A: a comment to Codex --------------------------------------------------------------------------------------
COMMENT = {"zh": "这里引用最早的 blockade 提案", "en": "Cite the original blockade proposals here."}
SEND = {"zh": "Send to Codex", "en": "Send to Codex"}


def codex_picture(lang, cx=1420):
    box = json.loads((DEST / "pdf-passage.json").read_text("utf-8"))
    w = 820
    x0 = cx - w / 2
    img, ih = image("pdf-passage.png", x0 + 30, 0, w - 60)
    top = (1080 - (ih + 60 + 26 + 140 + 190 + 196)) / 2
    out = [card(x0, top, w, ih + 60)]
    hx, hy = x0 + 30 + box["x"] * (w - 60), top + 30 + box["y"] * ih
    out += [f'<g transform="translate(0 {top + 30})">{img}</g>',
            rect(hx - 4, hy - 3, box["w"] * (w - 60) + 8, box["h"] * ih + 6, "#f8c935", 4, 'fill-opacity="0.38"'),
            path(f"M {hx - 2} {hy + box['h'] * ih + 5} H {hx + box['w'] * (w - 60) + 2}", AMBER, 4)]
    # the comment, under the passage, its tick
    cy = top + ih + 60 + 26
    cw = w - 70
    out += [card(x0 + 35, cy, cw, 140, AMBER, 4, "#ffffff", 22),
            text(x0 + 70, cy + 60, COMMENT[lang], 34 if lang == "zh" else 31, INK, 600, face="sc" if lang == "zh" else "inter"),
            *checkbox(x0 + 70, cy + 112, 30),
            text(x0 + 114, cy + 110, SEND[lang], 28, INK, 600, face="inter")]
    y = cy + 140
    out += [*arrow_down(cx, y + 18, y + 70), *codex_chip(cx, y + 124, "Codex", "on LAB-PC")]
    # the line it adds
    code_y = y + 190
    out += [card(x0, code_y, w, 196, "#3a3934", 2, CODE_BG, 22),
            text(x0 + 34, code_y + 50, "sections/intro.tex", 26, "#a8a59c", 400, face="mono"),
            text(x0 + 34, code_y + 98, "8  one atom can be excited at a time", 30, "#e8e6e0", 400, face="mono"),
            rect(x0 + 18, code_y + 116, w - 36, 48, GREEN, 8, 'fill-opacity="0.32"'),
            text(x0 + 34, code_y + 150, "+  ~\\cite{jaksch2000,lukin2001}.", 30, "#9be7a9", 400, face="mono")]
    return out


# --- B: the folder stays where it is ----------------------------------------------------------------------------
LOCAL_CHIPS = {"zh": ["本地 TeX", "本地 Python", "本地 AI"], "en": ["your TeX", "your Python", "your agent"]}
OPENS = {"zh": "直接打开", "en": "opens in place"}


def local_picture(lang, cx=1420):
    x0, y0, w, h = 1000, 150, 520, 640
    rows = [("blockade-paper", "dir", 0), ("figures", "dir", 1), ("rabi.png", "png", 2), ("scripts", "dir", 1),
            ("simulate.py", "py", 2), ("sections", "dir", 1), ("main.tex", "tex", 1), ("main.pdf", "pdf", 1), ("refs.bib", "bib", 1)]
    out = [card(x0, y0, w, h), rect(x0, y0, w, 58, "#f2f1ee", 26), rect(x0, y0 + 30, w, 28, "#f2f1ee"),
           circle(x0 + 34, y0 + 29, 9, "#ff5f57"), circle(x0 + 62, y0 + 29, 9, "#febc2e"), circle(x0 + 90, y0 + 29, 9, "#28c840")]
    tones = {"png": "#e8a020", "py": "#2563eb", "tex": "#2f6fd6", "pdf": "#d93025", "bib": "#6b6860"}
    for i, (name, kind, depth) in enumerate(rows):
        ry = y0 + 92 + i * 60
        rx = x0 + 34 + depth * 40
        if name == "simulate.py":
            out.append(rect(x0 + 16, ry - 8, w - 32, 54, AMBER, 10, 'fill-opacity="0.2"'))
        out += folder_glyph(rx, ry, 40) if kind == "dir" else file_glyph(rx + 4, ry - 2, 42, kind.upper()[:3], tones[kind])
        out.append(text(rx + 60, ry + 32, name, 32, INK, 700 if name in ("blockade-paper", "simulate.py") else 500, face="inter"))
    # the upload, struck out
    ux, uy = 1730, 230
    out += [path(f"M {ux - 120} {uy + 70} C {ux - 175} {uy + 70} {ux - 180} {uy - 5} {ux - 120} {uy - 12} C {ux - 110} {uy - 70} {ux - 25} {uy - 85} "
                 f"{ux + 5} {uy - 35} C {ux + 45} {uy - 70} {ux + 120} {uy - 45} {ux + 110} {uy + 5} C {ux + 170} {uy + 10} {ux + 165} {uy + 70} {ux + 105} {uy + 70} Z",
                 "#c9c5bb", 5, "#ffffff"),
            text(ux - 5, uy + 32, "Overleaf", 34, MUTED, 700, "middle", face="inter"),
            path(f"M {ux - 135} {uy + 82} L {ux + 130} {uy - 82}", "#d6453d", 12),
            path(f"M {x0 + w + 20} {y0 + 120} Q {ux - 160} {uy + 60} {ux - 150} {uy + 40}", "#c9c5bb", 6, extra='stroke-dasharray="14 12"')]
    # opened in Gamma, where it is
    gx, gy = 1700, 600
    out += [*arrow_right(x0 + w + 24, gx - 98, gy), *gamma_tile(gx, gy, 170),
            text(gx, gy + 140, OPENS[lang], 34, INK, 800, "middle", face="sc" if lang == "zh" else "inter")]
    # your TeX, your Python, your agent
    chips = LOCAL_CHIPS[lang]
    face = "sc" if lang == "zh" else "inter"
    widths = [text_width(c, 34, 800, face) + 56 for c in chips]
    total = sum(widths) + 22 * (len(chips) - 1)
    x = cx - total / 2 + 10
    for c, cw in zip(chips, widths):
        out += [card(x, 860, cw, 74, EDGE, 3, "#ffffff", 37), text(x + cw / 2, 909, c, 34, INK, 800, "middle", face=face)]
        x += cw + 22
    return out


# --- C: the figure, simulated -----------------------------------------------------------------------------------
FIG_COMMENT = {"zh": "叠加 V/h = 210 MHz 的模拟", "en": "Overlay the simulation"}


def figure_picture(lang, cx=1420):
    w = 700
    x0 = cx - w / 2
    before, bh = image("rabi-before.png", x0 + 24, 0, w - 48)
    after, ah = image("rabi-after.png", x0 + 24, 0, w - 48)
    top = (1080 - (2 * (bh + 40) + 166)) / 2
    out = [card(x0, top, w, bh + 40), f'<g transform="translate(0 {top + 20})">{before}</g>']
    # the region over the pair's data, and its comment
    rx, ry = x0 + 24 + 0.52 * (w - 48), top + 20 + 0.2 * bh
    out += [rect(rx, ry, 0.43 * (w - 48), 0.62 * bh, AMBER, 4, f'fill-opacity="0.16" stroke="{AMBER}" stroke-width="4"')]
    face = "sc" if lang == "zh" else "inter"
    label = FIG_COMMENT[lang]
    lw = text_width(label, 30, 700, face) + 52
    out += [card(cx + w / 2 - lw + 30, top + bh - 20, lw, 66, AMBER, 4, "#ffffff", 20),
            text(cx + w / 2 - lw + 56, top + bh + 24, label, 30, INK, 700, face=face)]
    mid = top + bh + 40 + 92
    out += [*arrow_down(cx - 170, top + bh + 58, mid + 40), *codex_chip(cx + 90, mid, "Codex", "simulate.py")]
    ay = mid + 74
    out += [card(x0, ay, w, ah + 40, AMBER, 5), f'<g transform="translate(0 {ay + 20})">{after}</g>']
    return out


# --- the covers -------------------------------------------------------------------------------------------------
HEADS = {
    ("codex", "zh"): [("评论一句", INK, 176, "sc"), ("Codex", AMBER, 236, "archivo"), ("改好论文", INK, 176, "sc")],
    ("codex", "en"): [("Comment,", INK, 210, "archivo"), ("Codex", AMBER, 236, "archivo"), ("fixes it.", INK, 210, "archivo")],
    ("local", "zh"): [("LaTeX 项目", INK, 176, "sc"), ("不用上传", AMBER, 200, "sc"), ("Overleaf", INK, 210, "archivo")],
    ("local", "en"): [("Your LaTeX", INK, 170, "archivo"), ("stays on", AMBER, 200, "archivo"), ("your disk", INK, 190, "archivo")],
    ("figure", "zh"): [("图要改？", INK, 176, "sc"), ("AI 在本机", AMBER, 200, "sc"), ("重跑模拟", INK, 176, "sc")],
    ("figure", "en"): [("New figure?", INK, 190, "archivo"), ("AI reruns", AMBER, 200, "archivo"), ("the code", INK, 200, "archivo")],
}
MEASURE = {"codex": 740, "local": 760, "figure": 740}
PICTURES = {"codex": codex_picture, "local": local_picture, "figure": figure_picture}
TITLES = {
    ("codex", "zh"): ("评论一句，Codex 改好论文 — Gamma PDF", "浅色封面：左侧三行标题；右侧论文 PDF 的一句话高亮，下方评论勾选 Send to Codex，经 LAB-PC 上的 Codex，变成源码里新增的一行引用。"),
    ("codex", "en"): ("Comment, Codex fixes it — Gamma PDF", "Light cover: a three-line headline on the left; on the right a highlighted sentence of the paper's PDF, the comment sent to Codex, Codex on LAB-PC, and the citation it adds to the LaTeX source."),
    ("local", "zh"): ("LaTeX 项目不用上传 Overleaf — Gamma PDF", "浅色封面：左侧三行标题；右侧本地的论文项目文件夹（源码、模拟脚本、图），上传到 Overleaf 的云被划掉，文件夹直接在 Gamma 打开；底部写着本地 TeX、本地 Python、本地 AI。"),
    ("local", "en"): ("Your LaTeX stays on your disk — Gamma PDF", "Light cover: a three-line headline on the left; on the right the paper's project folder on disk (sources, the simulation script, the figure), the upload to Overleaf struck out, the folder opened in Gamma where it is; your TeX, your Python, your agent."),
    ("figure", "zh"): ("图要改？AI 在本机重跑模拟 — Gamma PDF", "浅色封面：左侧三行标题；右侧论文里的数据图，框选一块并评论，经 Codex 运行 simulate.py，变成叠加了模拟曲线的新图。"),
    ("figure", "en"): ("New figure? AI reruns the code — Gamma PDF", "Light cover: a three-line headline on the left; on the right the paper's data figure with a region commented, Codex running simulate.py, and the new figure with the simulated curves."),
}
FIT_4X3 = {"codex": (-68, 108, 0.8), "local": (-15, 128, 0.76), "figure": (-96, 108, 0.8)}   # the picture into the 4:3 right column


def cover(kind, lang):
    e = [rect(0, 0, 1920, 1080, PAPER), *headline(HEADS[(kind, lang)], measure=MEASURE[kind]), *PICTURES[kind](lang)]
    return document(*TITLES[(kind, lang)], e)


def cover_4x3(kind, lang):
    title, desc = TITLES[(kind, lang)]
    e = [rect(0, 0, 1440, 1080, PAPER),
         group(headline(HEADS[(kind, lang)], measure=MEASURE[kind]), 7.4, -8.8, 0.82),
         group(PICTURES[kind](lang), *FIT_4X3[kind])]
    return document(title, "4:3 " + desc, e, width=1440)


if __name__ == "__main__":
    if "--assets" in sys.argv or not all((DEST / f).exists() for f in ("pdf-passage.png", "pdf-passage.json", "rabi-before.png", "rabi-after.png")):
        build_assets()
    names = []
    for kind in ("codex", "local", "figure"):
        for lang in ("zh", "en"):
            suffix = "" if lang == "zh" else "-en"
            for name, build in ((f"cover-{kind}{suffix}", cover), (f"cover-{kind}{suffix}-4x3", cover_4x3)):
                print(export(name, build(kind, lang), DEST, PREVIEW).relative_to(FILM))
                names.append(name)
    contact_sheet([n for n in names if n.endswith("-4x3") is False and not n.endswith("-en")], PREVIEW, "thumbnail-check.png")
    contact_sheet([n for n in names if n.endswith("-en")], PREVIEW, "thumbnail-check-en.png")
