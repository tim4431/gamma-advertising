"""Add English versions of the three covers, preserving the source SVG artwork.

Run from any directory with the repository's .venv/Scripts/python.exe.
Writes -en and -en-4x3 PNGs, portable SVGs, and editable SVGs beside this file.
"""

from pathlib import Path
import sys
import xml.etree.ElementTree as ET

sys.dont_write_bytecode = True
DEST = Path(__file__).resolve().parent
sys.path.insert(0, str(DEST.parents[3] / "tools"))

from covers import AMBER, INK, KIT, NS, add_face, outline, text, text_width  # noqa: E402
import resvg_py  # noqa: E402

add_face("archivo", KIT / "assets/fonts/Archivo.ttf", "Archivo, Arial Narrow, sans-serif", wdth=80)

# Keep the original columns, artwork, and 4:3 group transforms. The English copy
# uses the same condensed face as the repository's other English covers.
COPY = {
    "latex": {
        "title": "Handwriting to LaTeX in one click - Gamma PDF",
        "description": "A handwritten Rabi formula on lined paper flows through Gamma into a typeset LaTeX equation.",
        "measure": 780,
        "lines": [("Handwriting", INK, 160), ("to LaTeX", AMBER, 204), ("in one click", INK, 174)],
        "baselines": (350, 565, 770),
    },
    "ntb": {
        "title": "A free, open-source Notability alternative? - Gamma PDF",
        "description": "A Notability .ntb file with handwritten equations and a sketch points toward Gamma. The headline asks about a free, open-source alternative.",
        "measure": 780,
        "lines": [("Notability", INK, 190), ("alternative?", AMBER, 160), ("Free & open source", INK, 110)],
        "baselines": (350, 565, 745),
    },
    "lock": {
        "title": "Your notes locked into a subscription? - Gamma PDF",
        "description": "An open gold padlock beside Gamma, above a synced laptop, tablet, and phone. Caption: Sync across devices. No subscription.",
        "measure": 740,
        "lines": [("Your notes", INK, 176), ("locked into", AMBER, 176), ("a subscription?", INK, 150)],
        "baselines": (350, 565, 770),
    },
}


def english_cover(kind, ratio):
    source = DEST / f"cover-{kind}{ratio}.editable.svg"
    root = ET.fromstring(source.read_text("utf-8"))
    copy = COPY[kind]
    root.set("{http://www.w3.org/XML/1998/namespace}lang", "en")
    root.find(f"{{{NS}}}title").text = copy["title"]
    root.find(f"{{{NS}}}desc").text = ("4:3 cover. " if ratio else "16:9 cover. ") + copy["description"]
    texts = list(root.iter(f"{{{NS}}}text"))
    parents = {child: parent for parent in root.iter() for child in parent}

    for original, (value, fill, largest), y in zip(texts[:3], copy["lines"], copy["baselines"]):
        tracking, words = -0.02, 0.06
        size = min(largest, int(copy["measure"] / text_width(value, 1, 900, "archivo", tracking, words)))
        replacement = ET.fromstring(text(108, y, value, size, fill, 900, face="archivo", tracking=tracking,
                                         words=words, extra='font-stretch="80%"'))
        replacement.tag = f"{{{NS}}}text"
        parent = parents[original]
        index = list(parent).index(original)
        parent.remove(original)
        parent.insert(index, replacement)
        assert text_width(value, size, 900, "archivo", tracking, words) <= copy["measure"]

    if kind == "lock":
        caption = texts[3]
        parent = parents[caption]
        index = list(parent).index(caption)
        parent.remove(caption)
        for offset, (value, y) in enumerate((("Sync across devices", 930), ("No subscription", 992))):
            replacement = ET.fromstring(text(1420, y, value, 48, INK, 700, "middle", face="inter"))
            replacement.tag = f"{{{NS}}}text"
            parent.insert(index + offset, replacement)
            assert text_width(value, 48, 700, "inter") < 800

    return ET.tostring(root, encoding="unicode")


def main():
    for ratio in ("", "-4x3"):
        for kind in COPY:
            name = f"cover-{kind}-en{ratio}"
            editable = english_cover(kind, ratio)
            portable = outline(editable)
            (DEST / f"{name}.editable.svg").write_text(editable, "utf-8")
            (DEST / f"{name}.svg").write_text(portable, "utf-8")
            (DEST / f"{name}.png").write_bytes(resvg_py.svg_to_bytes(svg_string=portable, skip_system_fonts=True))
            print(name)


if __name__ == "__main__":
    main()
