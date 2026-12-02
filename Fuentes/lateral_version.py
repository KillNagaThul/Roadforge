# Cambia el texto «Versión X» de la imagen lateral del instalador (lateral.bmp).
# Uso: python3 lateral_version.py lateral.bmp 7.0.5
import sys
from PIL import Image, ImageDraw, ImageFont
path, ver = sys.argv[1], sys.argv[2]
im = Image.open(path).convert('RGB'); W, H = im.size
y0, y1, bg, col = 219, 228, (25, 27, 31), (255, 182, 0)   # línea de la versión en la imagen de 164×314
d = ImageDraw.Draw(im); d.rectangle((2, y0 - 3, W - 3, y1 + 3), fill=bg)
f = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf', 13)
t = f'Versión {ver}'; bb = d.textbbox((0, 0), t, font=f)
d.text(((W - (bb[2] - bb[0])) / 2 - bb[0], y0 + (y1 - y0 + 1 - (bb[3] - bb[1])) / 2 - bb[1]), t, font=f, fill=col)
im.save(path); print('lateral.bmp →', t)
