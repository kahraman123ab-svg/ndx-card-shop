/**
 * SHOPIER CLIENT — oyunun Shopier ile tek temas noktası.
 * Kart / SMS / IBAN toplanmaz. Sadece: köprü linki + kod + eşleştirme.
 */
const ShopierClient = (function () {

  const PRODUCTS = {
    garga:       { id: "53649147", name: "Triple Punisher - 3 Garga Decks",       price: 175, cards: 52, asset: "assets/triple_punisher_garga.png" },
    lost:        { id: "53649148", name: "Lost Dimension - Vile Demise Ace Deck", price: 350, cards: 30, asset: "assets/lost_dimension_ace.png" },
    anniversary: { id: "53649149", name: "10th Anniversary Memorial Card Set",     price: 700, cards: 60, asset: "assets/buddyfight_10th_anniversary.png" },
    buddy_again: { id: "53649150", name: "Buddy Again Vol.3 - Beyond the Ages",    price: 50,  cards: 10, asset: "assets/buddy_again_vol3.png" }
  };

  const API_BASE = "";               // aynı origin
  const CODE_KEY = "NDX_GAME_CODE";
  const CODE_TS  = "NDX_GAME_CODE_TS";

  function getCode() {
    let c = localStorage.getItem(CODE_KEY);
    if (c && /^NDX-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(c)) return c;
    return null;
  }

  async function ensureCode() {
    const existing = getCode();
    if (existing) return existing;
    const r = await fetch(API_BASE + "/api/register-game", { method: "POST" });
    const d = await r.json();
    localStorage.setItem(CODE_KEY, d.code);
    localStorage.setItem(CODE_TS, String(Date.now()));
    return d.code;
  }

  function clearCode() {
    localStorage.removeItem(CODE_KEY);
    localStorage.removeItem(CODE_TS);
  }

  /* Vitrin köprüsü: /buy/<key>?code=NDX-...  → kod hazır, nota yapıştırılacak */
  function bridgeUrl(key) {
    const p = PRODUCTS[key];
    const c = getCode();
    return "/buy/" + key + (c ? "?code=" + encodeURIComponent(c) : "");
  }

  function openCheckout(key) {
    if (!PRODUCTS[key]) return false;
    window.open(bridgeUrl(key), "_blank", "noopener");
    return true;
  }

  async function entitlements() {
    const c = getCode();
    if (!c) return { ok: false, items: [], code: null };
    const r = await fetch(API_BASE + "/api/entitlements?code=" + encodeURIComponent(c), { cache: "no-store" });
    return await r.json();
  }

  async function claim(orderNo) {
    const c = getCode();
    if (!c) return { ok: false, error: "Oyun kodu yok." };
    const r = await fetch(API_BASE + "/api/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: c, orderNo: orderNo })
    });
    return await r.json();
  }

  async function health() {
    try {
      const r = await fetch(API_BASE + "/api/health", { cache: "no-store" });
      if (!r.ok) return { ok: false, reason: "HTTP " + r.status };
      return await r.json();
    } catch (e) { return { ok: false, reason: "backend yok" }; }
  }

  return { PRODUCTS, getCode, ensureCode, clearCode, bridgeUrl, openCheckout, entitlements, claim, health };
})();
