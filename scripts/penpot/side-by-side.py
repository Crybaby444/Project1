#!/usr/bin/env python3
"""Puts the app's screenshot and the Penpot board's export side by side, for the visual check.

    python3 scripts/penpot/side-by-side.py <out> <slug--bp> [<slug--bp> ...]

Reads <out>/shots/<slug--bp>.png (capture.mjs) and <out>/penpot/<route>-<bp>.png (the plugin's export),
writes <out>/compare/<slug--bp>.png: the app on the left, Penpot on the right, scaled to one height.
"""
import json
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw

out = Path(sys.argv[1])
index = json.loads((out / "index.json").read_text())
(out / "compare").mkdir(exist_ok=True)

for key in sys.argv[2:]:
    screen = index["screens"][key]
    board = f"{screen['route']} / {screen['bp']}"
    export = re.sub(r"[^a-z0-9]+", "-", board, flags=re.I).strip("-") + ".png"
    app = Image.open(out / "shots" / f"{key}.png").convert("RGB")
    pen = Image.open(out / "penpot" / export).convert("RGB")
    # The app's shot may be at device scale 2 (phone): bring both to the board's width.
    width = screen["width"]
    app = app.resize((width, round(app.height * width / app.width)))
    pen = pen.resize((width, round(pen.height * width / pen.width)))
    gap, head = 40, 48
    height = max(app.height, pen.height)
    canvas = Image.new("RGB", (width * 2 + gap * 3, height + head + gap), "#d0d0d0")
    draw = ImageDraw.Draw(canvas)
    draw.text((gap, 16), f"App (localhost) — {key}", fill="#000000")
    draw.text((width + gap * 2, 16), f"Penpot board — {board}", fill="#000000")
    canvas.paste(app, (gap, head))
    canvas.paste(pen, (width + gap * 2, head))
    target = out / "compare" / f"{key}.png"
    canvas.save(target, optimize=True)
    print(target)
