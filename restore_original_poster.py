from PIL import Image
import shutil
import os

# 1. 最原始未修改上傳檔
raw_source_path = r"C:\Users\Nai-YiHsu\.gemini\antigravity\brain\040a11f3-d9d4-4960-a2e7-5fa8c147a2fa\.user_uploaded\media_1796005943297_f0a4e730.jpg"
images_dir = r"C:\Users\Nai-YiHsu\.gemini\antigravity\scratch\hotpot-party\public\images"
dest_poster = os.path.join(images_dir, "poster.jpg")

# 直接完整位元複製原始檔案，保證 100% 零壓縮失真、完全與原圖一致
shutil.copyfile(raw_source_path, dest_poster)
print("海報已 100% 還原為最原始上傳檔案！")

# 2. 從純淨原圖重新精準裁切 4 組原版牛牛頭像
img = Image.open(dest_poster)

# 看菜單牛 (原版自然模樣)
img.crop((235, 410, 435, 665)).save(os.path.join(images_dir, "cow_menu.png"))

# 夾肉牛 (原版自然模樣)
img.crop((545, 410, 785, 665)).save(os.path.join(images_dir, "cow_meat.png"))

# 捧禮物牛 (原版自然模樣)
img.crop((810, 420, 985, 675)).save(os.path.join(images_dir, "cow_gift.png"))

# 飆雪雙牛 (原版自然模樣)
img.crop((650, 620, 925, 930)).save(os.path.join(images_dir, "cow_sled.png"))

print("4 組牛牛頭像已全數還原為原畫師純淨原版！")
