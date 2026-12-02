"""
Squares off the corners of the background artwork exported from Figma.

WHY THIS EXISTS: the "Automated Ads" frames carry a 5px corner radius, and
Figma bakes it into an export by compositing the rounded corner over the white
canvas behind it. The result is a handful of opaque WHITE pixels in each corner
of every background — about 2px along each edge. On a 1080x1350 advert that is
almost nothing, and it still reads as four little white notches once the advert
is sitting in a feed or an inbox. One went out that way on 2 December 2026.

Transparency is not the problem and flattening onto a colour will not fix it:
the pixels really are white. So they have to be replaced with the artwork that
the radius clipped. Every pixel outside a rounded rectangle of RADIUS is masked
and then filled by diffusion from its neighbours, which for a corner this small
is indistinguishable from the artwork continuing.

RADIUS is deliberately larger than the 5px in the file so the anti-aliased
fringe just inside the curve goes too.

Run after exporting new artwork from Figma:

    python3 scripts/square-corners.py public/bg/*.png

It is safe to run twice: a squared-off corner has nothing left to replace.
"""
import sys

from PIL import Image

RADIUS = 8


def outside_rounded_rect(w, h, r):
    """The pixels a corner radius of r would have clipped."""
    out = set()
    for cx, cy, sx, sy in ((r, r, -1, -1), (w - 1 - r, r, 1, -1),
                           (r, h - 1 - r, -1, 1), (w - 1 - r, h - 1 - r, 1, 1)):
        for dx in range(r + 1):
            for dy in range(r + 1):
                x, y = cx + sx * dx, cy + sy * dy
                if dx * dx + dy * dy > r * r:
                    out.add((x, y))
    return out


def fill(path):
    im = Image.open(path).convert("RGB")
    w, h = im.size
    px = im.load()
    todo = outside_rounded_rect(w, h, RADIUS)
    if not todo:
        return 0

    filled = 0
    # Grow the known-good artwork inward one ring at a time. Each pass averages
    # whatever neighbours are already settled, so the replacement follows the
    # gradient the corner sat in rather than flooding it with one flat colour.
    while todo:
        ring = [p for p in todo
                if any((p[0] + dx, p[1] + dy) not in todo
                       and 0 <= p[0] + dx < w and 0 <= p[1] + dy < h
                       for dx in (-1, 0, 1) for dy in (-1, 0, 1))]
        if not ring:
            break
        values = {}
        for x, y in ring:
            ns = [px[x + dx, y + dy]
                  for dx in (-1, 0, 1) for dy in (-1, 0, 1)
                  if (x + dx, y + dy) not in todo
                  and 0 <= x + dx < w and 0 <= y + dy < h]
            values[(x, y)] = tuple(round(sum(c[i] for c in ns) / len(ns)) for i in range(3))
        for p, v in values.items():
            px[p] = v
            todo.discard(p)
            filled += 1

    im.save(path)
    return filled


if __name__ == "__main__":
    paths = sys.argv[1:]
    if not paths:
        sys.exit(__doc__.strip().splitlines()[-1])
    for p in paths:
        n = fill(p)
        print("squared %s (%d pixels replaced)" % (p, n))
