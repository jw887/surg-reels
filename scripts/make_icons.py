"""Draw the PNG app icons (same design as icons/icon.svg). Run: python3 scripts/make_icons.py"""
from PIL import Image, ImageDraw
for size in (180, 512):
    s = size / 512
    im = Image.new("RGB", (size, size), "#0b0d12")
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([136*s, 96*s, 376*s, 416*s], radius=40*s, outline="#22d3ee", width=max(2, round(28*s)))
    d.polygon([(226*s, 196*s), (306*s, 256*s), (226*s, 316*s)], fill="#f5f7fb")
    im.save(f"icons/icon-{size}.png")
