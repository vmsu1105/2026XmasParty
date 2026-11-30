from PIL import Image

original_raw_path = r"C:\Users\Nai-YiHsu\.gemini\antigravity\brain\040a11f3-d9d4-4960-a2e7-5fa8c147a2fa\.user_uploaded\media_1796005943297_f0a4e730.jpg"
raw_img = Image.open(original_raw_path)

# 完整牛頭 (包含頭頂上方天空與完整牛角)
menu_full = raw_img.crop((240, 380, 420, 560))
menu_full.save(r"C:\Users\Nai-YiHsu\.gemini\antigravity\scratch\hotpot-party\public\images\menu_full_head.png")

gift_full = raw_img.crop((800, 390, 980, 570))
gift_full.save(r"C:\Users\Nai-YiHsu\.gemini\antigravity\scratch\hotpot-party\public\images\gift_full_head.png")

meat_full = raw_img.crop((630, 400, 790, 530))
meat_full.save(r"C:\Users\Nai-YiHsu\.gemini\antigravity\scratch\hotpot-party\public\images\meat_full_hat.png")

print("完整牛頭特寫截取完成！")
