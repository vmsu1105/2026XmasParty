from PIL import Image, ImageDraw, ImageFilter
import numpy as np

poster_path = r"C:\Users\Nai-YiHsu\.gemini\antigravity\scratch\hotpot-party\public\images\poster.jpg"
img = Image.open(poster_path).convert("RGBA")

# 1. 觀察中間夾肉牛的聖誕帽位置
# 中間牛的頭部大約在 (600, 450, 750, 580)
# 聖誕帽位置約在 (640, 420, 770, 520)
hat_crop = img.crop((650, 420, 780, 520))
hat_crop.save(r"C:\Users\Nai-YiHsu\.gemini\antigravity\scratch\hotpot-party\public\images\hat_sample.png")
print("帽子樣本已擷取，尺寸:", hat_crop.size)
