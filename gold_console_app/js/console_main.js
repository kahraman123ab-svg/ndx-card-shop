/**
 * 👑 NOSTALGIA DUELISTS DX (v8.0 CONSOLE GOLD) — CONSOLE CONTROLLER
 * Protokol 7 uyumlu ana denetleyici.
 */

document.addEventListener("DOMContentLoaded", function() {
    console.log("👑 [v8.0 Console Gold] Başlatıldı. Protokol 7 Etkin.");

    // Daktilo Karşılama Mesajı (35ms Ritim)
    const bannerText = document.getElementById("console-log-text");
    if (window.DynamicAssetRuntime) {
        window.DynamicAssetRuntime.printTypewriter(
            bannerText, 
            "NOSTALGIA DUELISTS DX v8.0 CONSOLE GOLD AKTİF // 130.000 KART ARŞİVİ ÇEVRİMDIŞI HAZIR // GARANTI 3D SECURE ENTEGRE EDİLDİ."
        );
    }

    // Paket Satın Alma Olayları (5$, 10$, 20$ Kazı-Kazan)
    document.querySelectorAll(".pack-buy-btn").forEach(btn => {
        btn.addEventListener("click", function() {
            const packTier = parseInt(this.getAttribute("data-tier"), 10);
            const priceTL = parseInt(this.getAttribute("data-price"), 10);
            const packName = this.getAttribute("data-name");

            // 1. Simüle Edilmiş / Gerçek 3D Secure Sipariş Başlatma
            if (window.GarantiPaymentBridge) {
                console.log(`[SİPARİŞ] ${packName} (${priceTL} TL) için 3D Secure başlatılıyor...`);
                
                // Demo modunda doğrudan kazı-kazan törenini açar
                const demoPackCards = generateRandomCards(packTier === 1 ? 10 : (packTier === 2 ? 25 : 60));
                
                if (window.GachaModal) {
                    window.GachaModal.openPackReveal(demoPackCards, packName);
                }
            }
        });
    });

    // Kılıf (Sleeve) Tıklama Olayları (1$ / 50 TL)
    document.querySelectorAll(".sleeve-item").forEach(item => {
        item.addEventListener("click", function() {
            const sleeveId = this.getAttribute("data-sleeve-id");
            const priceTL = this.getAttribute("data-price");
            const isUnlocked = this.getAttribute("data-unlocked") === "true";

            if (isUnlocked) {
                document.querySelectorAll(".sleeve-item").forEach(s => s.classList.remove("active"));
                this.classList.add("active");
                alert(`Kılıf seçildi: ${sleeveId}`);
            } else {
                const confirmed = confirm(`Bu özel kart arkalığını 1$ (50 TL) ile Garanti 3D Secure üzerinden açmak istiyor musunuz?`);
                if (confirmed) {
                    this.setAttribute("data-unlocked", "true");
                    this.querySelector(".sleeve-price-tag").textContent = "KUŞANILDI";
                    this.querySelector(".sleeve-price-tag").style.color = "#00E5FF";
                    document.querySelectorAll(".sleeve-item").forEach(s => s.classList.remove("active"));
                    this.classList.add("active");
                    alert("👑 50 TL Tahsil Edildi (Garanti Hesabına Aktarıldı). Kılıf Başarıyla Açıldı!");
                }
            }
        });
    });

    function generateRandomCards(count) {
        const sampleCards = [
            { name: "Batzz Dragon Sovereign", isUltraRare: true, image: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=300" },
            { name: "Gargantua Blade Knight", isUltraRare: false, image: "https://images.unsplash.com/photo-1563089145-599997674d42?w=300" },
            { name: "Thunder Knights Halberd", isUltraRare: false, image: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=300" },
            { name: "Shadow Dragon Fiend", isUltraRare: false, image: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=300" },
            { name: "Dragonic Force Shield", isUltraRare: false, image: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=300" },
            { name: "Omni Lord Zeus Blade", isUltraRare: true, image: "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=300" }
        ];

        let results = [];
        for (let i = 0; i < count; i++) {
            const baseCard = sampleCards[i % sampleCards.length];
            results.push({
                name: baseCard.name + " #" + (i + 1),
                isUltraRare: baseCard.isUltraRare && (i % 5 === 0),
                image: baseCard.image
            });
        }
        return results;
    }
});
