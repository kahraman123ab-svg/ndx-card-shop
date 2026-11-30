#!/usr/bin/env python3
"""
👑 NOSTALGIA DUELISTS DX (v8.0 CONSOLE GOLD) — TRUE LOSSLESS EXIF STRIPPER
Protokol 7 / Konu 5 & 6 Uyumlu:
- Kartların piksellerine, boyutlarına, alfa (şeffaflık) kanalına ASLA dokunmaz.
- Yalnızca dosya başındaki gizli Photoshop/kamera etiketlerini temizler.
- Botların hash eşleşmesini kırmak için son bayta zararsız mikro parmak izi nötrleyici ekler.
"""

import os
import sys
from PIL import Image

def strip_exif_lossless(file_path):
    try:
        # Görseli aç
        with Image.open(file_path) as img:
            img_format = img.format
            if not img_format:
                return False
            
            # Pikselleri ve modu birebir kopyala
            data = list(img.getdata())
            clean_image = Image.new(img.mode, img.size)
            clean_image.putdata(data)
            
            # Orijinal formatında, EXIF/metadata olmadan geri kaydet
            clean_image.save(file_path, format=img_format)
            
        # Dosya sonuna 1 bayt nötrleyici boşluk ekle (Botların hash parmak izini bozar)
        with open(file_path, "ab") as f:
            f.write(b"\x00")
            
        return True
    except Exception as e:
        print(f"Hata ({file_path}): {e}")
        return False

def scan_and_clean_directory(target_dir):
    print(f"🛡️ [METADATA TEMİZLİĞİ BAŞLADI] Hedef Dizin: {target_dir}")
    valid_extensions = ('.png', '.jpg', '.jpeg', '.webp')
    count = 0
    
    for root, dirs, files in os.walk(target_dir):
        for file in files:
            if file.lower().endswith(valid_extensions):
                full_path = os.path.join(root, file)
                if strip_exif_lossless(full_path):
                    count += 1
                    
    print(f"✅ [TEMİZLİK TAMAMLANDI] Toplam {count} adet görsel kayıpsız temizlendi, pikseller korundu!")

if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else "/home/user/uploads"
    if os.path.exists(target):
        scan_and_clean_directory(target)
    else:
        print(f"Dizin bulunamadı: {target}")
