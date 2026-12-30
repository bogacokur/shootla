# python3 deneme/resim-webp.py : deneme/rehber-*.png -> rehber-*-genel.webp (640x480, yazısız: Türkçe dışındaki diller). Türkçenin yazılı resimleri rehber-*.webp elle korunur
from PIL import Image
import os
D=os.path.dirname(os.path.abspath(__file__))
for a in ['sut','sure','seri','odul','super','mac']: Image.open(f'{D}/rehber-{a}.png').convert('RGB').resize((640,480),Image.LANCZOS).save(f'{D}/../rehber-{a}-genel.webp',quality=80,method=6)
