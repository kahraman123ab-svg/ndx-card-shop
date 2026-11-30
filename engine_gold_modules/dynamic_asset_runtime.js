/**
 * 👑 NOSTALGIA DUELISTS DX (v8.0 CONSOLE GOLD) — DYNAMIC ASSET & MANIFEST RUNTIME
 * Protokol 7 / Konu 7 Uyumlu:
 * - Canlı JS kod enjeksiyonunu YASAKLAR (Sıfır Syntax Hatası / Sıfır Parallax Kayması).
 * - Sadece güvenli JSON veri paketlerini (yeni kart kodları, meta desteler) çalışma anında yükler.
 * - 35ms daktilo ritmini ve retro konsol imlecini korur.
 */

const DynamicAssetRuntime = (function() {
    'use strict';

    const TYPEWRITER_SPEED_MS = 35; // 35ms retro mekanik daktilo ritmi

    /**
     * Daktilo Metin Motoru (Parallax Kayması Yapmayan İzole Canvas/DOM Sürücüsü)
     */
    function printTypewriter(element, text, onComplete) {
        if (!element) return;
        element.textContent = "";
        let index = 0;

        const cursor = document.createElement("span");
        cursor.className = "ndx-blinking-cursor";
        cursor.textContent = "█";
        cursor.style.cssText = "color: #FFE57F; animation: ndxBlink 1s infinite;";

        function typeNextChar() {
            if (index < text.length) {
                element.textContent = text.substring(0, index + 1);
                element.appendChild(cursor);
                index++;
                setTimeout(typeNextChar, TYPEWRITER_SPEED_MS);
            } else {
                if (typeof onComplete === 'function') {
                    onComplete();
                }
            }
        }
        typeNextChar();
    }

    /**
     * Canlı Kod Değil, Yalnızca Güvenli Veri (JSON) Yükleme Metodu
     */
    function loadMetaSnapshot(jsonUrl, callback) {
        fetch(jsonUrl)
            .then(res => res.json())
            .then(data => {
                console.log("📦 [DYNAMIC ASSET] Güvenli Meta JSON Verisi Yüklendi:", data);
                if (typeof callback === 'function') callback(data);
            })
            .catch(err => {
                console.warn("⚠️ JSON yükleme atlandı (Çevrimdışı Mod Aktif):", err);
            });
    }

    return {
        printTypewriter: printTypewriter,
        loadMetaSnapshot: loadMetaSnapshot,
        TYPEWRITER_SPEED_MS: TYPEWRITER_SPEED_MS
    };
})();

if (typeof window !== 'undefined') {
    window.DynamicAssetRuntime = DynamicAssetRuntime;
}
