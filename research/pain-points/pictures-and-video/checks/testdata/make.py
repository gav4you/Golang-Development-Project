# Makes the pictures with Pillow, which writes and reads WebP with libwebp:
#   python3 make.py
from PIL import Image

for name, colour in {"white": (255, 255, 255), "red": (200, 30, 60), "dark": (16, 16, 16)}.items():
    Image.new("RGB", (64, 64), colour).save(f"{name}.webp", quality=90)
    print(name, colour, "read back as", Image.open(f"{name}.webp").convert("RGB").getpixel((32, 32)))
