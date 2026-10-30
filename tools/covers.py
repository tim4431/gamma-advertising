"""Vector covers and thumbnails: SVG primitives, lettering outlined to paths, PNG export.

A film's cover script (e.g. videos/intro/tools/make-bilibili-covers.py) builds each cover from these pieces, then
export() writes <name>.editable.svg (live text), <name>.svg (text outlined, renders the same anywhere) and <name>.png,
plus previews (full size and a 320 px thumbnail) for contact_sheet().
Each text carries its font: "sc" (Noto Sans SC, a Windows system font; Chinese and Latin) or "inter" (Inter, the kit's
variable woff2; the films' Latin face).
Dependencies: fonttools (+ brotli for woff2), resvg-py, Pillow.
Third-party mark provenance: kit/assets/brand/LICENSE-simple-icons.md.
"""

from functools import lru_cache
from html import escape
import json
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET

from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from PIL import Image
import resvg_py


REPO = Path(__file__).resolve().parents[1]
KIT = REPO / "kit"
BRANDS = json.loads((KIT / "src/data/brands.json").read_text("utf-8"))
MARK = (KIT / "assets/brand/mark.svg").read_text("utf-8")
MARK = re.sub(r"^<svg[^>]*>|</svg>\s*$", "", MARK.strip())
FONT_FILES = {"sc": "C:/Windows/Fonts/NotoSansSC-VF.ttf", "inter": KIT / "assets/fonts/Inter-latin.woff2"}
FAMILIES = {"sc": "Noto Sans SC, Microsoft YaHei, sans-serif", "inter": "Inter, Helvetica, Arial, sans-serif"}
NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", NS)

PAPER = "#f6f4ef"
INK = "#1e1e1c"
AMBER = "#ca8200"


AXES = {}


def add_face(name, file, family, **axes):
    """Register another font for text(face=name); `family` is the CSS fallback list the editable SVG names, `axes` fixes
    a variable font's other axes (e.g. wdth=75 for its condensed cut)."""
    FONT_FILES[name] = file
    FAMILIES[name] = family
    AXES[name] = axes


@lru_cache(maxsize=None)
def font(name):
    return TTFont(str(FONT_FILES[name]))


@lru_cache(maxsize=32)
def glyph_set(name, weight):
    """A static font as it is; a variable one at `weight` (clamped to its range) and its largest optical size."""
    f = font(name)
    if "fvar" not in f:
        return f.getGlyphSet()
    axes = {a.axisTag: a for a in f["fvar"].axes}
    location = {"wght": min(max(weight, axes["wght"].minValue), axes["wght"].maxValue)} if "wght" in axes else {}
    if "opsz" in axes:
        location["opsz"] = axes["opsz"].maxValue
    location.update(AXES.get(name, {}))
    return f.getGlyphSet(location=location)


def glyph_names(name, value):
    cmap = font(name).getBestCmap()
    for char in value:
        if ord(char) not in cmap:
            raise ValueError(f"Missing font glyph in {name}: {char!r}")
    return [cmap[ord(char)] for char in value]


def cap_and_descender(face, weight=500):
    """Height of a capital (H) and depth of a descender (p), in em: to set a block of lines by its visible ink."""
    glyphs = glyph_set(face, weight)
    upm = font(face)["head"].unitsPerEm
    def bounds(char):
        pen = BoundsPen(glyphs)
        glyphs[glyph_names(face, char)[0]].draw(pen)
        return pen.bounds
    return bounds("H")[3] / upm, -bounds("p")[1] / upm


def text_width(value, size, weight=500, face="sc", tracking=0, words=0):
    """Advance width of a line in px; `tracking` (letter spacing) and `words` (extra word spacing) in em, as text() takes them."""
    glyphs = glyph_set(face, weight)
    scale = size / font(face)["head"].unitsPerEm
    return (sum(glyphs[n].width for n in glyph_names(face, value)) * scale + tracking * size * (len(value) - 1)
            + words * size * value.count(" "))


def rect(x, y, w, h, fill, r=0, extra=""):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" {extra}/>'


def text(x, y, value, size=32, fill=INK, weight=500, anchor="start", extra="", face="sc", tracking=0, words=0):
    spacing = f'letter-spacing="{tracking * size:g}" ' if tracking else ""
    spacing += f'word-spacing="{words * size:g}" ' if words else ""
    return (f'<text x="{x}" y="{y}" font-family="{FAMILIES[face]}" data-face="{face}" '
            f'font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}" '
            f'{spacing}{extra}>{escape(value)}</text>')


def path(d, stroke, width=3, fill="none", extra=""):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round" {extra}/>'


def circle(x, y, r, fill, extra=""):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" {extra}/>'


def logo(name, x, y, size, color=None):
    """The Gamma mark ("gamma") or a third-party mark from the kit's brands.json, in a size x size box."""
    if name == "gamma":
        return f'<svg x="{x}" y="{y}" width="{size}" height="{size}" viewBox="0 0 32 32">{MARK}</svg>'
    data = BRANDS[name]
    return (f'<svg x="{x}" y="{y}" width="{size}" height="{size}" viewBox="0 0 24 24">'
            f'<path d="{data["d"]}" fill="{color or data["color"]}"/></svg>')


def group(elements, x, y, scale):
    return f'<g transform="translate({x} {y}) scale({scale})">{"".join(elements)}</g>'


def document(title, desc, elements, width=1920, height=1080):
    return f'''<svg xmlns="{NS}" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img" aria-labelledby="title desc">
<title id="title">{escape(title)}</title><desc id="desc">{escape(desc)}</desc>
<metadata>Gamma PDF cover concept. Vector artwork and editable text. Third-party marks are reused from the repository's Simple Icons assets.</metadata>
{''.join(elements)}
</svg>'''


def outline(svg):
    """Outline text with its font and weight; no external fonts required."""
    root = ET.fromstring(svg)
    for parent in root.iter():
        for i, element in enumerate(list(parent)):
            if element.tag != f"{{{NS}}}text":
                continue
            content = element.text or ""
            face = element.attrib.get("data-face", "sc")
            size = float(element.attrib["font-size"])
            weight = float(element.attrib.get("font-weight", 500))
            spacing = float(element.attrib.get("letter-spacing", 0))
            word_spacing = float(element.attrib.get("word-spacing", 0))
            glyphs = glyph_set(face, weight)
            scale = size / font(face)["head"].unitsPerEm
            names = glyph_names(face, content)
            advance = (sum(glyphs[name].width for name in names) * scale + spacing * (len(names) - 1)
                       + word_spacing * content.count(" "))
            x = float(element.attrib["x"])
            y = float(element.attrib["y"])
            anchor = element.attrib.get("text-anchor", "start")
            if anchor == "middle":
                x -= advance / 2
            elif anchor == "end":
                x -= advance
            pen = SVGPathPen(glyphs)
            cursor = x
            for char, name in zip(content, names):
                glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, cursor, y)))
                cursor += glyphs[name].width * scale + spacing + (word_spacing if char == " " else 0)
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


def export(name, editable, dest, preview):
    """Write the editable and outlined SVGs and the PNG to `dest`, the PNG and a 320 px thumbnail to `preview`."""
    dest.mkdir(parents=True, exist_ok=True)
    preview.mkdir(parents=True, exist_ok=True)
    portable = outline(editable)
    (dest / f"{name}.editable.svg").write_text(editable, "utf-8")
    target = dest / f"{name}.svg"
    target.write_text(portable, "utf-8")
    png = resvg_py.svg_to_bytes(svg_string=portable, skip_system_fonts=True)
    (dest / f"{name}.png").write_bytes(png)
    (preview / f"{name}.png").write_bytes(png)
    (preview / f"{name}.320.png").write_bytes(resvg_py.svg_to_bytes(svg_string=portable, width=320, skip_system_fonts=True))
    return target


def contact_sheet(names, preview, out="thumbnail-check.png"):
    """The covers at actual thumbnail size, side by side: inspect these alongside the full-resolution covers."""
    contact = Image.new("RGB", (16 + 336 * len(names), 288), "#e9e6de")
    for i, name in enumerate(names):
        with Image.open(preview / f"{name}.320.png") as thumb:
            contact.paste(thumb.convert("RGB"), (16 + i * 336, 24))
    contact.save(preview / out)


if __name__ == "__main__":
    sys.exit("a library: import it from a film's cover script")
