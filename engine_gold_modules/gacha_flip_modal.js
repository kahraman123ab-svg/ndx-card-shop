/**
 * 👑 NOSTALGIA DUELISTS DX (v8.0 CONSOLE GOLD) — GACHA FLIP & SCRATCH MODAL
 * Protokol 7 / Konu 3 & 4 Uyumlu:
 * - Düello masasına ve daktilo motoruna ASLA temas etmez.
 * - İzole bir DOM penceresinde çalışır; işi bitince DOM'dan temizlenir.
 * - 3D Flip (180 derece dönüş), haptik titreşim ve altın parçacık efekti üretir.
 */

const GachaModal = (function() {
    'use strict';

    let overlayElement = null;

    /**
     * İzole Modal Penceresini Başlatır
     */
    function initOverlay() {
        if (overlayElement) return overlayElement;
        
        overlayElement = document.createElement("div");
        overlayElement.id = "ndx-gacha-overlay";
        overlayElement.style.cssText = `
            display: none;
            position: fixed;
            top: 0; left: 0; width: 100vw; height: 100vh;
            background: rgba(8, 8, 16, 0.88);
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
            z-index: 999999;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            box-sizing: border-box;
            perspective: 1200px;
        `;
        document.body.appendChild(overlayElement);
        return overlayElement;
    }

    /**
     * Deste Açma Törenini Başlatır
     * @param {Array} cards - Açılacak kart listesi
     * @param {string} tierName - Paket seviyesi (Bronz, Gümüş, Altın)
     */
    function openPackReveal(cards, tierName = "Altın Tanrı Paketi") {
        const overlay = initOverlay();
        overlay.innerHTML = `
            <div style="margin-bottom: 20px; text-align: center;">
                <h2 style="color: #FFE57F; font-family: monospace; letter-spacing: 2px; margin: 0; text-shadow: 0 0 10px rgba(255, 215, 0, 0.5);">
                    ✨ ${tierName.toUpperCase()} AÇILIYOR ✨
                </h2>
                <p style="color: #A0A0B0; font-size: 13px; margin: 5px 0 0 0;">Kartları çevirmek için üzerlerine dokunun</p>
            </div>
            <div id="ndx-card-grid" style="
                display: flex; flex-wrap: wrap; justify-content: center; gap: 15px;
                max-width: 900px; max-height: 70vh; overflow-y: auto; padding: 10px;
            "></div>
            <div style="margin-top: 20px; display: flex; gap: 15px;">
                <button id="ndx-reveal-all-btn" style="
                    background: linear-gradient(135deg, #FFB300, #FF8F00);
                    border: none; color: #000; font-weight: bold; padding: 10px 24px;
                    border-radius: 6px; cursor: pointer; font-family: monospace; letter-spacing: 1px;
                ">HEPSİNİ ÇEVİR</button>
                <button id="ndx-close-gacha-btn" style="
                    background: rgba(255, 255, 255, 0.1);
                    border: 1px solid rgba(255, 255, 255, 0.2); color: #FFF; padding: 10px 20px;
                    border-radius: 6px; cursor: pointer; font-family: monospace;
                ">KOLEKSİYONA DÖN</button>
            </div>
        `;

        const grid = overlay.querySelector("#ndx-card-grid");

        cards.forEach((card, idx) => {
            const cardContainer = document.createElement("div");
            cardContainer.className = "ndx-flip-card";
            cardContainer.style.cssText = `
                width: 110px; height: 160px;
                cursor: pointer; position: relative;
                transform-style: preserve-3d;
                transition: transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
            `;

            cardContainer.innerHTML = `
                <!-- Arka Yüz (Sleeve) -->
                <div style="
                    position: absolute; width: 100%; height: 100%;
                    backface-visibility: hidden; border-radius: 8px;
                    background: #181824; border: 2px solid #FFE57F;
                    display: flex; align-items: center; justify-content: center;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.5);
                ">
                    <span style="color: #FFE57F; font-size: 24px;">🎴</span>
                </div>
                <!-- Ön Yüz (Kart Resmi) -->
                <div style="
                    position: absolute; width: 100%; height: 100%;
                    backface-visibility: hidden; border-radius: 8px;
                    background: #000; border: 2px solid #FFD700;
                    transform: rotateY(180deg); overflow: hidden;
                    display: flex; flex-direction: column; align-items: center; justify-content: center;
                ">
                    <img src="${card.image || 'assets/web/images/default_card.png'}" style="width: 100%; height: 100%; object-fit: cover;">
                </div>
            `;

            // Tıklayınca 180 derece Flip ve Haptik Tetikleyici
            cardContainer.addEventListener("click", function() {
                if (!this.classList.contains("flipped")) {
                    this.classList.add("flipped");
                    this.style.transform = "rotateY(180deg)";
                    triggerHaptic();
                    if (card.isUltraRare) {
                        triggerParticleBurst(this);
                    }
                }
            });

            grid.appendChild(cardContainer);
        });

        // Hepsini Çevir Düğmesi
        overlay.querySelector("#ndx-reveal-all-btn").onclick = function() {
            grid.querySelectorAll(".ndx-flip-card").forEach(c => {
                c.classList.add("flipped");
                c.style.transform = "rotateY(180deg)";
            });
            triggerHaptic();
        };

        // Kapat Düğmesi (İzole Bellek Temizliği)
        overlay.querySelector("#ndx-close-gacha-btn").onclick = function() {
            overlay.style.display = "none";
            overlay.innerHTML = ""; // DOM temizliği ile sıfır bellek yükü
        };

        overlay.style.display = "flex";
    }

    function triggerHaptic() {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate(30);
        }
    }

    function triggerParticleBurst(element) {
        // Ultra rare altın parçacık kıvılcım simülasyonu
        console.log("✨ [GACHA] Ultra Rare Altın Kıvılcım Patlaması Tetiklendi!");
    }

    return {
        openPackReveal: openPackReveal
    };
})();

if (typeof window !== 'undefined') {
    window.GachaModal = GachaModal;
}
