"""Are the tags of every page balanced?

A <table> that is never closed does not break a page — the browser moves everything that follows it to a place BEFORE the
table, so the page shows its parts in the wrong order and no test that only looks for errors notices (guide.html, 2026-12-08:
the gates table had lost its </table>).  This reads the static HTML of every page (the text inside <script> and <style> is
not looked at) and fails when a tag is closed that was not open, a block starts inside a paragraph, or something is left open.

usage: python3 tools/check_html.py [files…]      (default: english-quest/*.html and deploy/claude-launch.html)"""
import glob, io, os, sys
from html.parser import HTMLParser

VOID = {"meta", "link", "img", "br", "hr", "input", "source", "col", "wbr", "area", "base", "embed", "track"}
ROWS = {"tr", "td", "th", "tbody", "thead", "tfoot", "colgroup", "caption", "option", "optgroup"}   # their end tags may be left out
BLOCK = {"ul", "ol", "table", "div", "h1", "h2", "h3", "h4", "section", "main", "header", "footer", "p"}
SVG = {"path", "circle", "rect", "ellipse", "line", "polygon", "polyline", "stop", "use"}          # written <path …/> in our pages

class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.open = []; self.bad = []
    def handle_startendtag(self, tag, attrs): pass                      # <path …/>
    def handle_starttag(self, tag, attrs):
        if tag in VOID or tag in ROWS or tag in SVG: return
        top = self.open[-1][0] if self.open else ""
        if tag == "li" and top == "li": self.open.pop()                 # </li> may be left out
        elif top == "p" and tag in BLOCK:
            if tag == "p": self.open.pop()                              # </p> may be left out before the next <p>
            else: self.bad.append("line %d: <%s> starts inside the <p> of line %d" % (self.getpos()[0], tag, self.open[-1][1]))
        self.open.append((tag, self.getpos()[0]))
    def handle_endtag(self, tag):
        if tag in VOID or tag in ROWS or tag in SVG: return
        if tag in ("ul", "ol") and self.open and self.open[-1][0] == "li": self.open.pop()
        if self.open and self.open[-1][0] == tag: self.open.pop(); return
        where = [i for i, (t, _) in enumerate(self.open) if t == tag]
        if not where: self.bad.append("line %d: </%s> closes nothing" % (self.getpos()[0], tag)); return
        for t, ln in self.open[where[-1] + 1:]: self.bad.append("line %d: <%s> is still open at the </%s> of line %d" % (ln, t, tag, self.getpos()[0]))
        del self.open[where[-1]:]

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
files = sys.argv[1:] or sorted(glob.glob(os.path.join(root, "english-quest", "*.html"))) + [os.path.join(root, "deploy", "claude-launch.html")]
fail = 0
for f in files:
    p = Page(); p.feed(io.open(f, encoding="utf-8").read()); p.close()
    for t, ln in p.open: p.bad.append("line %d: <%s> is never closed" % (ln, t))
    if p.bad:
        fail += 1; print("%s:" % os.path.relpath(f, root))
        for b in p.bad[:12]: print("   " + b)
print(("PROBLEMS in %d of %d pages" % (fail, len(files))) if fail else "OK  the tags of %d pages are balanced" % len(files))
sys.exit(1 if fail else 0)
