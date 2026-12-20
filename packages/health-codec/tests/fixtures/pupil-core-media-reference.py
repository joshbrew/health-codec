"""Original synthetic images and independent Python/Pillow RGBA expectations.
Pillow is a development fixture tool only; no runtime codec is bundled.
"""
import io
import json
from pathlib import Path
from PIL import Image

gray = bytes(range(256))
bgr = bytes(v for i in range(256) for v in (i, (i * 7) % 256, 255 - i))
rgb = bytes(v for i in range(256) for v in (255 - i, (i * 7) % 256, i))
images = []
for name, mode, data in [("gray", "L", gray), ("bgr", "RGB", rgb)]:
    image = Image.frombytes(mode, (16, 16), data)
    images.append({"format": name, "width": 16, "height": 16, "bytes": list(gray if name == "gray" else bgr), "rgba": list(image.convert("RGBA").tobytes())})
for mode, progressive in [("RGB", False), ("RGB", True), ("L", False)]:
    image = Image.frombytes(mode, (16, 16), rgb if mode == "RGB" else gray)
    output = io.BytesIO()
    image.save(output, format="JPEG", quality=95, subsampling=0, progressive=progressive)
    encoded = output.getvalue()
    with Image.open(io.BytesIO(encoded)) as decoded:
        rgba = decoded.convert("RGBA").tobytes()
    images.append({"format": "jpeg", "coding": "progressive" if progressive else "baseline", "components": 3 if mode == "RGB" else 1, "width": 16, "height": 16, "bytes": list(encoded), "rgba": list(rgba)})
Path(__file__).with_suffix(".json").write_text(json.dumps({"source": "Original synthetic pattern,Python/Pillow independently generates gray/BGR/RGBA and baseline/progressive JPEG", "images": images}, indent=2) + "\n", encoding="utf8")
print(json.dumps({"images": len(images), "rawPixels": 512, "jpegImages": 3}))
