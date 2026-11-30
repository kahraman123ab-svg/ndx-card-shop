/**
 * 👑 NOSTALGIA DUELISTS DX (v8.0 CONSOLE GOLD) — UI TERM & LABEL MASK
 * Protokol 7 / Konu 1 & 4 Uyumlu:
 * - Çekirdek kod içi anahtarlara (gauge, buddy, life) KESİNLİKLE dokunmaz.
 * - Sadece ekranda oyuncuya basılan etiketleri altın gradyan ve daktilo estetiğiyle maskeler.
 */

const TermMasker = (function() {
    'use strict';

    // 10 Maddelik Estetik Sözlüğü (Retro Konsol & Telif Kalkanı)
    const DISPLAY_DICTIONARY = Object.freeze({
        "Gauge": "Core",
        "Buddy": "Partner",
        "Buddyfight": "Nostalgia Duel",
        "Life": "LP",
        "Cast": "Invoke",
        "Item": "Relic",
        "Spell": "Tactic",
        "Drop Zone": "Void",
        "Gauge Zone": "Core Matrix",
        "Impact": "Ultimate"
    });

    /**
     * Ekrana basılacak metni güvenle filtreler.
     * @param {string} originalTerm 
     * @returns {string} Maskelenmiş estetik terim
     */
    function getDisplayLabel(originalTerm) {
        if (!originalTerm || typeof originalTerm !== 'string') return originalTerm;
        return DISPLAY_DICTIONARY[originalTerm] || originalTerm;
    }

    /**
     * Sayı değişimlerini (LP, Core vb.) daktilo sayacı şeklinde akıcı geçiren fonksiyon
     * @param {HTMLElement} element - Hedef etiket
     * @param {number} startVal - Başlangıç değeri
     * @param {number} endVal - Bitiş değeri
     * @param {number} durationMs - Süre (ms)
     */
    function animateValue(element, startVal, endVal, durationMs = 400) {
        if (!element) return;
        const startTime = performance.now();
        
        function updateCounter(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / durationMs, 1);
            // Ease-out cubic
            const easeOut = 1 - Math.pow(1 - progress, 3);
            const current = Math.floor(startVal + (endVal - startVal) * easeOut);
            
            element.textContent = current;
            
            if (progress < 1) {
                requestAnimationFrame(updateCounter);
            } else {
                element.textContent = endVal;
            }
        }
        requestAnimationFrame(updateCounter);
    }

    return {
        getDisplayLabel: getDisplayLabel,
        animateValue: animateValue,
        getDictionary: () => DISPLAY_DICTIONARY
    };
})();

if (typeof window !== 'undefined') {
    window.TermMasker = TermMasker;
}
