"""Render the Vigie brand assets (icon + logo, light/dark, 1x/2x) with Pillow (devbox).

The icon is the timeline itself: a thin line, three event badges in the person / animal /
visitor colours, and event rows with a thumbnail, on the card's near-black background.
    uv run python tools/make_brand.py
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parents[1] / "custom_components" / "vigie" / "brand"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
BG, BG_DARK = "#0B0D12", "#151922"
LINE = "#3A4150"
BADGES = [("#1B2E45", "#5AA9F5"), ("#3A3514", "#F5C518"), ("#2E2545", "#B794F6")]
ROW, THUMB = "#E6E9EF", "#5C6575"
S = 4  # supersampling


def icon(size: int, dark: bool) -> Image.Image:
    n = size * S
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, n - 1, n - 1), radius=int(n * 0.22), fill=BG_DARK if dark else BG)
    cx = int(n * 0.27)
    r = int(n * 0.085)
    ys = [int(n * f) for f in (0.26, 0.50, 0.74)]
    d.line((cx, ys[0], cx, ys[-1]), fill=LINE, width=max(2, int(n * 0.022)))
    for (bg, fg), y, w in zip(BADGES, ys, (0.40, 0.30, 0.36), strict=True):
        d.ellipse((cx - r, y - r, cx + r, y + r), fill=bg, outline=fg, width=int(n * 0.022))
        d.ellipse((cx - r * 0.42, y - r * 0.42, cx + r * 0.42, y + r * 0.42), fill=fg)
        x0 = int(n * 0.42)
        h = int(n * 0.05)
        d.rounded_rectangle((x0, y - h - int(n * 0.012), x0 + int(n * w), y - int(n * 0.012)),
                            radius=h // 2, fill=ROW)
        t = int(n * 0.075)
        d.rounded_rectangle((x0, y + int(n * 0.012), x0 + t * 2, y + int(n * 0.012) + t),
                            radius=int(t * 0.3), fill=THUMB)
    return im.resize((size, size), Image.Resampling.LANCZOS)


def logo(height: int, dark: bool) -> Image.Image:
    ic = icon(height, dark)
    font = ImageFont.truetype(FONT, int(height * 0.52))
    text = "Vigie"
    tw = ImageDraw.Draw(ic).textlength(text, font=font)
    w = int(height + height * 0.22 + tw + height * 0.12)
    im = Image.new("RGBA", (w, height), (0, 0, 0, 0))
    im.paste(ic, (0, 0), ic)
    d = ImageDraw.Draw(im)
    d.text((height * 1.22, height * 0.5), text, font=font, anchor="lm",
           fill="#F2F4F8" if dark else "#0B0D12")
    return im


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for dark in (False, True):
        p = "dark_" if dark else ""
        icon(256, dark).save(OUT / f"{p}icon.png", optimize=True)
        icon(512, dark).save(OUT / f"{p}icon@2x.png", optimize=True)
        logo(128, dark).save(OUT / f"{p}logo.png", optimize=True)
        logo(256, dark).save(OUT / f"{p}logo@2x.png", optimize=True)
    for f in sorted(OUT.iterdir()):
        with Image.open(f) as im:
            print(f.name, im.size, f.stat().st_size)


if __name__ == "__main__":
    main()
