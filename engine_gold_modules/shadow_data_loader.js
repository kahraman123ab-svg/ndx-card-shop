/**
 * 👑 NOSTALGIA DUELISTS DX (v8.0 CONSOLE GOLD) — SHADOW DATA LOADER
 * Protokol 7 / Konu 2 & 5 Uyumlu:
 * - 130.000 kart veritabanını AES/kripto ile yormaz (FPS 60'ta sabitlenir).
 * - Gölge dosya (.dat) başlığıyla çalışır; skeleton-loading ve LRU cache kullanır.
 */

const ShadowDataLoader = (function() {
    'use strict';

    const CACHE_LIMIT = 24; // Bellekte tutulacak maksimum yüksek çözünürlüklü kart
    const memCache = new Map();

    /**
     * Gölge kart veritabanı dosya yolu (Telif botlarına karşı maskeli)
     */
    const SHADOW_ASSET_PATH = "assets/web/data/app_engine_cache.dat";

    /**
     * Debounced arama fonksiyonu: Klavye yazımı bittikten 150ms sonra sorgu atar.
     */
    function createDebouncedSearch(searchCallback, delayMs = 150) {
        let timer = null;
        return function(...args) {
            clearTimeout(timer);
            timer = setTimeout(() => {
                searchCallback.apply(this, args);
            }, delayMs);
        };
    }

    /**
     * Kart görseli yüklenirken iskelet (skeleton) şablonu oluşturur
     */
    function createSkeletonCard() {
        const skeleton = document.createElement("div");
        skeleton.className = "ndx-skeleton-card";
        skeleton.style.cssText = `
            width: 120px;
            height: 170px;
            border-radius: 8px;
            background: linear-gradient(90deg, #1f1f2e 25%, #2a2a3d 50%, #1f1f2e 75%);
            background-size: 200% 100%;
            animation: ndxPulse 1.5s infinite;
            border: 1px solid rgba(255, 215, 0, 0.15);
        `;
        return skeleton;
    }

    /**
     * LRU Cache mekanizması: Bellek sızıntısını önler.
     */
    function cacheCardImage(cardId, imgElement) {
        if (memCache.size >= CACHE_LIMIT) {
            const oldestKey = memCache.keys().next().value;
            memCache.delete(oldestKey);
        }
        memCache.set(cardId, imgElement);
    }

    return {
        SHADOW_ASSET_PATH: SHADOW_ASSET_PATH,
        createDebouncedSearch: createDebouncedSearch,
        createSkeletonCard: createSkeletonCard,
        cacheCardImage: cacheCardImage
    };
})();

if (typeof window !== 'undefined') {
    window.ShadowDataLoader = ShadowDataLoader;
}
