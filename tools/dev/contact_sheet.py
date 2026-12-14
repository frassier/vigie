"""Contact sheet of screenshots for visual review: contact_sheet.py OUT.png W H COLS img1 img2 ..."""

import sys

from PIL import Image

out, w, h, cols, *paths = sys.argv[1:]
w, h, cols = int(w), int(h), int(cols)
rows = (len(paths) + cols - 1) // cols
sheet = Image.new("RGB", (w * cols, h * rows), (40, 40, 40))
for i, p in enumerate(paths):
    im = Image.open(p)
    im = im.resize((w, int(im.height * w / im.width))).crop((0, 0, w, h))
    sheet.paste(im, ((i % cols) * w, (i // cols) * h))
sheet.save(out)
print(out, sheet.size)
