from PIL import Image, ImageFilter
import numpy as np

backup_path = r"C:\Users\Nai-YiHsu\.gemini\antigravity\scratch\hotpot-party\public\images\poster_original_backup.jpg"
orig_img = Image.open(backup_path).convert("RGBA")

# 中間牛的帽子精確區域 (左, 上, 右, 下)
# 經精確測量: X: 642 ~ 780, Y: 424 ~ 518
hat_crop = orig_img.crop((640, 420, 785, 520))

# 進行高精度去背：
# 帽子特徵：
# 1. 紅色帽身：R 偏高 (130-240), G/B 偏低 (30-100)
# 2. 白色毛圈與毛球：R, G, B 皆高 (180-255)
# 3. 邊緣深色描邊：R, G, B 低 (20-75)
# 背景是冷藍灰色的雪山和夜空：B > R, 或者偏青藍色 (R: 120-170, G: 140-190, B: 160-210)
# 牛頭是純白毛皮 (在毛圈下方)
arr = np.array(hat_crop).astype(float)
r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

# 背景判定 (雪山/夜空)：藍色明顯高於紅色，且非黑線非毛圈
is_bg_sky = (b > r + 15) & (b > 110) & ~( (r > 190) & (g > 190) & (b > 190) )
# 左下方是牛耳/牛角區域 (非帽子部分)
h, w = arr.shape[:2]
yy, xx = np.mgrid[:h, :w]
is_left_bottom_ear = (xx < 40) & (yy > 60) & (r > 100) & (g > 80) & (b > 60) & (r < 180)

# 生成 Alpha 遮罩
alpha = np.ones((h, w), dtype=float) * 255
alpha[is_bg_sky] = 0
alpha[is_left_bottom_ear] = 0

# 右側邊界以外透明化 (超過白毛球的右側藍雪山)
is_right_bg = (xx > 132) & (is_bg_sky | (b > r))
alpha[is_right_bg] = 0

# 上方雪山背景
is_top_bg = (yy < 15) & is_bg_sky
alpha[is_top_bg] = 0

# 將邊緣羽化平滑，保留手繪毛茸茸質感
mask_img = Image.fromarray(alpha.astype(np.uint8), mode="L")
mask_img = mask_img.filter(ImageFilter.GaussianBlur(radius=0.8))

hat_crop.putalpha(mask_img)
hat_crop.save(r"C:\Users\Nai-YiHsu\.gemini\antigravity\scratch\hotpot-party\public\images\real_handdrawn_hat.png")
print("原版手繪聖誕帽提取成功，尺寸:", hat_crop.size)
