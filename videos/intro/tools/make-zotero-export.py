"""Build a Zotero library export for the import shot (f14): File -> Export Library -> Zotero RDF
(with files and notes), zipped, as Gamma's import expects (backend/gamma/zotero_import.py).

Ten real papers on neutral atoms, quantum simulation and error correction, with their published
metadata, in three collections, with tags and one note. The PDFs are the authors' arXiv copies,
downloaded once into footage/f14-zotero-import/cache/ (not in git). The first paper's copy carries
the highlights made in Zotero's reader, as the export's "Include Annotations" embeds them: standard
PDF highlight annotations in Zotero's colours, a comment in /Contents (ANNOTS; PyMuPDF writes them).

    .venv/Scripts/python tools/make-zotero-export.py   ->  footage/f14-zotero-import/My Library.zip
"""
import io, os, time, urllib.request, zipfile
import pymupdf
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "footage", "f14-zotero-import")
CACHE = os.path.join(OUT, "cache")

# arxiv, title, authors [(surname, given)], year, journal, issn, volume, pages, doi, collection, tags, note
P = [
    ("1908.06101", "Parallel implementation of high-fidelity multiqubit gates with neutral atoms",
     [("Levine", "Harry"), ("Keesling", "Alexander"), ("Semeghini", "Giulia"), ("Omran", "Ahmed"), ("Wang", "Tout T."), ("Ebadi", "Sepehr"), ("Bernien", "Hannes"), ("Greiner", "Markus"), ("Vuletić", "Vladan"), ("Pichler", "Hannes"), ("Lukin", "Mikhail D.")],
     "2019", "Physical Review Letters", "0031-9007", "123", "170503", "10.1103/PhysRevLett.123.170503", "Neutral atoms", ["rydberg", "gates"],
     "<p>CZ gate from <strong>two global pulses</strong>, run on several pairs at once.</p>"),
    ("quant-ph/0004038", "Fast quantum gates for neutral atoms",
     [("Jaksch", "D."), ("Cirac", "J. I."), ("Zoller", "P."), ("Rolston", "S. L."), ("Côté", "R."), ("Lukin", "M. D.")],
     "2000", "Physical Review Letters", "0031-9007", "85", "2208-2211", "10.1103/PhysRevLett.85.2208", "Neutral atoms", ["rydberg", "proposal"], ""),
    ("0805.0758", "Observation of Rydberg blockade between two atoms",
     [("Urban", "E."), ("Johnson", "T. A."), ("Henage", "T."), ("Isenhower", "L."), ("Yavuz", "D. D."), ("Walker", "T. G."), ("Saffman", "M.")],
     "2009", "Nature Physics", "1745-2473", "5", "110-114", "10.1038/nphys1178", "Neutral atoms", ["rydberg"], ""),
    ("0909.4777", "Quantum information with Rydberg atoms",
     [("Saffman", "M."), ("Walker", "T. G."), ("Mølmer", "K.")],
     "2010", "Reviews of Modern Physics", "0034-6861", "82", "2313-2363", "10.1103/RevModPhys.82.2313", "Neutral atoms", ["review"], ""),
    ("2312.03982", "Logical quantum processor based on reconfigurable atom arrays",
     [("Bluvstein", "Dolev"), ("Evered", "Simon J."), ("Geim", "Alexandra A."), ("Li", "Sophie H."), ("Zhou", "Hengyun"), ("Manovitz", "Tom"), ("Lukin", "Mikhail D.")],
     "2024", "Nature", "0028-0836", "626", "58-65", "10.1038/s41586-023-06927-3", "Neutral atoms", ["error-correction"], ""),
    ("1707.04344", "Probing many-body dynamics on a 51-atom quantum simulator",
     [("Bernien", "Hannes"), ("Schwartz", "Sylvain"), ("Keesling", "Alexander"), ("Levine", "Harry"), ("Omran", "Ahmed"), ("Pichler", "Hannes"), ("Lukin", "Mikhail D.")],
     "2017", "Nature", "0028-0836", "551", "579-584", "10.1038/nature24622", "Quantum simulation", ["simulation"], ""),
    ("2012.12281", "Quantum phases of matter on a 256-atom programmable quantum simulator",
     [("Ebadi", "Sepehr"), ("Wang", "Tout T."), ("Levine", "Harry"), ("Keesling", "Alexander"), ("Semeghini", "Giulia"), ("Lukin", "Mikhail D.")],
     "2021", "Nature", "0028-0836", "595", "227-232", "10.1038/s41586-021-03582-4", "Quantum simulation", ["simulation"], ""),
    ("quant-ph/0610082", "Fault-tolerant quantum computation with high threshold in two dimensions",
     [("Raussendorf", "Robert"), ("Harrington", "Jim")],
     "2007", "Physical Review Letters", "0031-9007", "98", "190504", "10.1103/PhysRevLett.98.190504", "Error correction", ["surface-code"], ""),
    ("quant-ph/0110143", "Topological quantum memory",
     [("Dennis", "Eric"), ("Kitaev", "Alexei"), ("Landahl", "Andrew"), ("Preskill", "John")],
     "2002", "Journal of Mathematical Physics", "0022-2488", "43", "4452-4505", "10.1063/1.1499754", "Error correction", ["surface-code"], ""),
    ("1801.00862", "Quantum Computing in the NISQ era and beyond",
     [("Preskill", "John")],
     "2018", "Quantum", "2521-327X", "2", "79", "10.22331/q-2018-08-06-79", "", ["review"], ""),
]

# arxiv -> (the abstract's box in points, [(page, the text highlighted, Zotero colour, comment)]): on the abstract, so
# they show as the paper opens (the box keeps a phrase the body repeats to the abstract's).
# Each starts mid-line: Gamma reads a highlight's quote from the text runs that start inside it, which on this PDF
# picks the line above for a highlight starting at a line's start; mid-line ones show just their comment.
ANNOTS = {
    "1908.06101": ((0, 160, 612, 300), [
        (1, "universal two- and three-qubit entangling gates", "#ffd400", "Two- and three-qubit gates on one platform."),
        (1, "a novel, fast protocol involving only global coupling of two qubits to Rydberg states", "#5fb236",
         "Only global pulses: no single-atom addressing."),
        (1, "the three-qubit Toﬀoli gate", "#2ea8e5", "Two controls constrain one target at once."),
    ]),
}


def annotate(data, box, marks):
    """The PDF with Zotero-style highlight annotations on the given text (a phrase found once in ``box``)."""
    doc = pymupdf.open(stream=data, filetype="pdf")
    for page, text, colour, comment in marks:
        pg = doc[page - 1]
        quads = pg.search_for(text, quads=True, clip=pymupdf.Rect(*box))
        if not quads:
            raise SystemExit(f"not on p. {page}: {text!r}")
        a = pg.add_highlight_annot(quads)
        rgb = tuple(int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5))
        a.set_colors(stroke=rgb)
        a.set_info(content=comment, title="Alex")
        a.update()
    out = doc.tobytes(garbage=0, deflate=True)
    doc.close()
    return out


def pdf(arxiv):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, arxiv.replace("/", "_") + ".pdf")
    if os.path.exists(path) and os.path.getsize(path) > 10000:
        return open(path, "rb").read()
    req = urllib.request.Request(f"https://export.arxiv.org/pdf/{arxiv}", headers={"User-Agent": "gamma-advertising/1.0 (demo library)"})
    data = urllib.request.urlopen(req, timeout=90).read()
    if not data.startswith(b"%PDF"):
        raise SystemExit(f"{arxiv}: not a PDF")
    open(path, "wb").write(data)
    time.sleep(3)  # be polite to arXiv
    return data


def main():
    items, files, colls = [], [], {}
    for n, (ax, title, authors, year, journal, issn, vol, pages, doi, coll, tags, note) in enumerate(P, start=1):
        about = f"https://doi.org/{doi}"
        att, memo = f"#item_{100 + n}", f"#item_{200 + n}"
        fname = f"{authors[0][0]} et al. - {year} - {title[:60]}.pdf" if len(authors) > 1 else f"{authors[0][0]} - {year} - {title[:60]}.pdf"
        fpath = f"files/{100 + n}/{fname}"
        people = "".join(f"<rdf:li><foaf:Person><foaf:surname>{escape(s)}</foaf:surname><foaf:givenName>{escape(g)}</foaf:givenName></foaf:Person></rdf:li>" for s, g in authors)
        subj = "".join(f"<dc:subject>{escape(t)}</dc:subject>" for t in tags)
        items.append(f"""    <bib:Article rdf:about="{about}">
        <z:itemType>journalArticle</z:itemType>
        <dcterms:isPartOf rdf:resource="urn:issn:{issn}:{n}"/>
        <bib:authors><rdf:Seq>{people}</rdf:Seq></bib:authors>
        <link:link rdf:resource="{att}"/>
        {f'<dcterms:isReferencedBy rdf:resource="{memo}"/>' if note else ''}
        <dc:title>{escape(title)}</dc:title>
        <dc:date>{year}</dc:date>
        {subj}
        <bib:pages>{pages}</bib:pages>
        <dc:identifier><dcterms:URI><rdf:value>https://arxiv.org/abs/{ax}</rdf:value></dcterms:URI></dc:identifier>
    </bib:Article>
    <bib:Journal rdf:about="urn:issn:{issn}:{n}">
        <dc:identifier>DOI {doi}</dc:identifier>
        <prism:volume>{vol}</prism:volume>
        <dc:title>{escape(journal)}</dc:title>
        <dc:identifier>ISSN {issn}</dc:identifier>
    </bib:Journal>
    <z:Attachment rdf:about="{att}">
        <z:itemType>attachment</z:itemType>
        <z:path rdf:resource="{escape(fpath)}"/>
        <dc:title>Full Text PDF</dc:title>
        <link:type>application/pdf</link:type>
    </z:Attachment>""")
        if note:
            items.append(f"""    <bib:Memo rdf:about="{memo}">
        <rdf:value>{escape(note)}</rdf:value>
    </bib:Memo>""")
        files.append((fpath, annotate(pdf(ax), *ANNOTS[ax]) if ax in ANNOTS else pdf(ax)))
        if coll:
            colls.setdefault(coll, []).append(about)
        print(f"{n:2d} {ax:18s} {title[:60]}")
    for k, (name, members) in enumerate(colls.items(), start=1):
        parts = "".join(f'<dcterms:hasPart rdf:resource="{m}"/>' for m in members)
        items.append(f"""    <z:Collection rdf:about="#collection_{k}">
        <dc:title>{escape(name)}</dc:title>
        {parts}
    </z:Collection>""")
    rdf = f"""<rdf:RDF
 xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"
 xmlns:z="http://www.zotero.org/namespaces/export#"
 xmlns:dcterms="http://purl.org/dc/terms/"
 xmlns:bib="http://purl.org/net/biblio#"
 xmlns:foaf="http://xmlns.com/foaf/0.1/"
 xmlns:link="http://purl.org/rss/1.0/modules/link/"
 xmlns:dc="http://purl.org/dc/elements/1.1/"
 xmlns:prism="http://prismstandard.org/namespaces/1.2/basic/">
{chr(10).join(items)}
</rdf:RDF>
"""
    os.makedirs(OUT, exist_ok=True)
    zpath = os.path.join(OUT, "My Library.zip")
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("My Library/My Library.rdf", rdf)
        for fpath, data in files:
            zf.writestr(f"My Library/{fpath}", data)
    print(zpath, os.path.getsize(zpath) // 1024, "KB")


if __name__ == "__main__":
    main()
