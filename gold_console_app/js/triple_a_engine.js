/**
 * NOSTALGIA DUELISTS DX — SHOP CONTROLLER (v2)
 * Akış: kod üret → köprü vitrini → Shopier'de sipariş notuna kod → webhook → otomatik teslim
 * Sahte ödeme ekranı YOK. Kart/SMS toplanmaz.
 */

document.addEventListener("DOMContentLoaded", async function () {

  const elCode   = document.getElementById("game-code");
  const elCopy   = document.getElementById("gc-copy");
  const elOrder  = document.getElementById("order-input");
  const elBtn    = document.getElementById("order-verify-btn");
  const elOut    = document.getElementById("verify-result");
  const elSync   = document.getElementById("sync-state");
  const elApi    = document.getElementById("api-state");
  const elChip   = document.getElementById("order-chip-text");

  const SEEN_KEY = "NDX_SEEN_ORDERS";
  let code = null;

  /* ---------- 0. DURUM ---------- */
  const h = await ShopierClient.health();
  if (h.ok) {
    elApi.textContent = "API: ONLINE · SHOPIER";
    elApi.className = "api-state on";
    elChip.textContent = (h.paidOrders || 0) + " PAID";
    elChip.style.color = "#4ADE80";
  } else {
    elApi.textContent = "API: OFFLINE (" + (h.reason || "?") + ")";
    elApi.className = "api-state off";
    elChip.textContent = "N/A";
    elChip.style.color = "#FF7A7A";
  }

  /* ---------- 1. OYUN KODU ---------- */
  try {
    code = await ShopierClient.ensureCode();
    elCode.textContent = code;
  } catch (e) {
    elCode.textContent = "KOD ALINAMADI";
    elCode.style.color = "#FF7A7A";
  }

  function copyCode() {
    if (!code) return;
    navigator.clipboard.writeText(code).then(() => {
      elCopy.textContent = "✓ KOPYALANDI";
      elCopy.classList.add("ok");
      setTimeout(() => { elCopy.textContent = "KOPYALA"; elCopy.classList.remove("ok"); }, 2200);
    });
  }
  elCopy.addEventListener("click", copyCode);
  elCode.addEventListener("click", copyCode);

  /* ---------- 2. SATIN AL → KÖPRÜ VİTRİNİ ---------- */
  document.querySelectorAll(".deck-buy-btn").forEach(btn => {
    btn.addEventListener("click", function () {
      const key = btn.getAttribute("data-key");
      localStorage.setItem("NDX_PENDING_KEY", key);
      ShopierClient.openCheckout(key);
      elOut.className = "verify-result show busy";
      elOut.innerHTML =
        "Köprü sayfası açıldı: <b>oyun kodunu kopyala → Shopier'de “Sipariş Notu” alanına yapıştır → öde</b>.<br>" +
        "Ödeme onaylanınca bu ekran kartları <b>kendiliğinden</b> açar.";
    });
  });

  /* ---------- 3. OTOMATİK EŞLEŞME (polling) ---------- */
  let knownOrders = new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || "[]"));

  async function poll() {
    if (!code) return;
    try {
      const d = await ShopierClient.entitlements();
      if (!d.ok || !d.items || !d.items.length) return;

      const fresh = d.items.filter(it => !knownOrders.has(String(it.orderId)));
      if (!fresh.length) {
        syncIdle(d.items.length);
        return;
      }

      fresh.forEach(it => knownOrders.add(String(it.orderId)));
      localStorage.setItem(SEEN_KEY, JSON.stringify([...knownOrders]));

      elSync.className = "sync-state paid";
      elSync.innerHTML = "<span class='dot'></span> EŞLEŞTİ · sipariş #" + fresh[0].orderId;

      fresh.forEach(it => deliver(it.productKey, it.cards, it.title, it.orderId));

      elOut.className = "verify-result show ok";
      elOut.innerHTML = "✔ <b>" + fresh.length + "</b> satın alma hesabına işlendi. Kartlar açıldı.";
    } catch (e) { /* sessiz */ }
  }

  function syncIdle(n) {
    elSync.className = "sync-state";
    elSync.innerHTML = "<span class='dot'></span> Dinleniyor · hesabında " + n + " satın alma var";
  }

  poll();
  setInterval(poll, 5000);

  /* ---------- 4. MANUEL YEDEK EŞLEŞTİRME ---------- */
  async function doClaim() {
    const orderNo = (elOrder.value || "").replace(/\s/g, "");
    if (!/^\d{4,20}$/.test(orderNo)) {
      elOut.className = "verify-result show err";
      elOut.textContent = "Sipariş numarası 4-20 haneli sayı olmalı.";
      return;
    }
    elBtn.disabled = true;
    elOut.className = "verify-result show busy";
    elOut.textContent = "Shopier'e soruluyor…";

    let r;
    try { r = await ShopierClient.claim(orderNo); }
    catch (e) {
      elBtn.disabled = false;
      elOut.className = "verify-result show err";
      elOut.textContent = "Sunucuya ulaşılamadı.";
      return;
    }
    elBtn.disabled = false;

    if (r.ok) {
      knownOrders.add(String(r.item.orderId));
      localStorage.setItem(SEEN_KEY, JSON.stringify([...knownOrders]));
      elOut.className = "verify-result show ok";
      elOut.innerHTML = "✔ <b>" + esc(r.item.title) + "</b> hesabına işlendi (sipariş #" + esc(r.item.orderId) + ").";
      deliver(r.item.productKey, r.item.cards, r.item.title, r.item.orderId);
      elOrder.value = "";
      return;
    }
    elOut.className = "verify-result show err";
    elOut.textContent = "✕ " + (r.error || "Eşleştirilemedi.");
  }
  elBtn.addEventListener("click", doClaim);
  elOrder.addEventListener("keydown", e => { if (e.key === "Enter") doClaim(); });

  /* ---------- 5. TESLİM + REVEAL ---------- */
  const TITLES = {
    garga: ["Deity Gargantua Dragon", "Gargantua Blade Demon", "Gargantua Slash Wyvern", "Sonic Slash Impact"],
    lost: ["Vile Demise, Vanity End Destroyer", "Dimension Dragon, Agonia", "Dimension Life Stream", "Lost World Flag"],
    anniversary: ["Memorial Drum Bunker Dragon", "Batzz x Garga Bond", "Jackknife Dragon Sovereign", "Sun Dragon Bal"],
    buddy_again: ["Beyond the Ages Time Ruler", "Chronos Synchro Blade", "Ages Reversal Reborn", "Ancient Crest"]
  };

  function buildDeck(key, count) {
    const pool = TITLES[key] || TITLES.garga;
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push({ name: pool[i % pool.length] + " #" + (i + 1), ultra: i % 7 === 0 });
    }
    return out;
  }

  function deliver(key, cards, title, orderId) {
    const p = ShopierClient.PRODUCTS[key];
    if (!p) return;
    const deck = buildDeck(key, cards || p.cards);
    localStorage.setItem("NDX_LIBRARY_" + key, JSON.stringify(deck));
    reveal(p, deck.length, title || p.name, orderId);
  }

  function reveal(p, count, title, orderId) {
    const ov = document.getElementById("reveal-overlay");
    const card = document.getElementById("reveal-card");
    card.innerHTML =
      '<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#FFE57F" stroke-width="1.6" style="margin:0 auto 10px;display:block">' +
      '<rect x="3" y="5" width="12" height="16" rx="2" fill="#1a1a2e"/>' +
      '<rect x="9" y="3" width="12" height="16" rx="2" fill="#10101c"/>' +
      '<path d="M13 11l2 2 3-3" stroke="#4ADE80"/>' +
      '</svg>' +
      '<div class="rc-title">' + esc(title).toUpperCase() + '</div>' +
      '<div class="rc-desc"><b style="color:#4ADE80">' + count + ' kart</b> kütüphanene eklendi.<br>' +
      'Shopier sipariş <b>#' + esc(orderId) + '</b> ödendi olarak doğrulandı.</div>' +
      '<button id="rc-close">KARTLARI GÖR</button>';
    ov.classList.add("on");

    document.getElementById("rc-close").onclick = function () {
      ov.classList.remove("on");
      if (window.GachaModal && window.GachaModal.openPackReveal) {
        window.GachaModal.openPackReveal(
          buildDeck(Object.keys(ShopierClient.PRODUCTS).find(k => ShopierClient.PRODUCTS[k].id === p.id) || "garga", p.cards)
            .map(c => ({ name: c.name, isUltraRare: c.ultra, image: p.asset })),
          title || p.name
        );
      }
    };
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

});
