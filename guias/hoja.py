import sys
from PIL import Image
# Uso: hoja.py salida.png ancho_celda prefijo...   (hoja de contacto para revisar capturas)
out, cell, *pre = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
import glob, os
files = sorted(f for p in pre for f in glob.glob(f'capturas/{p}*.png'))
ims = []
for f in files:
    im = Image.open(f); r = cell / im.width
    ims.append(im.resize((cell, int(im.height * r))))
cols = max(1, 1600 // cell)
rows = [ims[i:i+cols] for i in range(0, len(ims), cols)]
H = sum(max(i.height for i in r) + 8 for r in rows)
sheet = Image.new('RGB', (cols * (cell + 8), H), 'white'); y = 0
for r in rows:
    for j, im in enumerate(r): sheet.paste(im, (j * (cell + 8), y))
    y += max(i.height for i in r) + 8
sheet.save(out); print(len(files), 'capturas')
