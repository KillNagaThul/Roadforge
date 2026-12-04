# Cambia el texto «Versión X» de la imagen lateral del instalador (lateral.bmp).
# Uso: python3 lateral_version.py lateral.bmp 7.0.8
import sys
from PIL import Image, ImageDraw, ImageFont
path, ver = sys.argv[1], sys.argv[2]
im = Image.open(path).convert('RGB'); W, H = im.size
y0, y1, bg, col = 219, 228, (25, 27, 31), (255, 182, 0)   # línea de la versión en la imagen de 164×314
d = ImageDraw.Draw(im); d.rectangle((2, y0 - 3, W - 3, y1 + 3), fill=bg)
f = ImageFont.truetype(sys.argv[3] if len(sys.argv) > 3 else '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf', 13)
if len(sys.argv) > 3: f.set_variation_by_name('SemiBold')
d.rectangle((2, 234, W - 3, 269), fill=bg)
for y, line in ((239, 'Vehicle editor'), (253, 'for ROADCRAFT')):
    label = d.textbbox((0, 0), line, font=f)
    d.text(((W - label[2] + label[0]) / 2 - label[0], y), line, font=f, fill=(190, 193, 197))
t = f'Version {ver}'; bb = d.textbbox((0, 0), t, font=f)
d.text(((W - (bb[2] - bb[0])) / 2 - bb[0], y0 + (y1 - y0 + 1 - (bb[3] - bb[1])) / 2 - bb[1]), t, font=f, fill=col)
im.save(path); print('lateral.bmp →', t)
