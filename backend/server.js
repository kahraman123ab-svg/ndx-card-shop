/**
 * NOSTALGIA DUELISTS DX — SHOPIER EŞLEŞTİRME SUNUCUSU (STATELESS SÜRÜM)
 * =====================================================================
 * ÖNEMLİ TASARIM: Veritabanı YOK.
 * "Bu kod hangi satın almalara sahip?" sorusunun cevabı Shopier'de duruyor:
 *   → ödenmiş siparişler + billingInfo.note içindeki oyun kodu.
 * Yani sunucu her istekte Shopier'den okuyup yeniden hesaplar.
 * Sonuç: ücretsiz hostingte disk sıfırlansa bile HİÇBİR SATIN ALMA KAYBOLMAZ.
 */
require('dotenv').config();
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());

const PAT = process.env.SHOPIER_PAT;
const WEBHOOK_TOKEN = process.env.SHOPIER_WEBHOOK_TOKEN || '';
const PORT = process.env.PORT || 8080;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36';

/* ---------------- ÜRÜN HARİTASI ---------------- */
const PRODUCTS = {
  '53649147': { key: 'garga',       name: 'Triple Punisher - 3 Garga Decks',       price: 175, cards: 52 },
  '53649148': { key: 'lost',        name: 'Lost Dimension - Vile Demise Ace Deck', price: 350, cards: 30 },
  '53649149': { key: 'anniversary', name: '10th Anniversary Memorial Card Set',     price: 700, cards: 60 },
  '53649150': { key: 'buddy_again', name: 'Buddy Again Vol.3 - Beyond the Ages',    price: 50,  cards: 10 },
  '53650202': { key: 'test_1tl',    name: 'TEST - 1 TL (Buddy Again kartlari)',      price: 1,   cards: 10 }
};
const byKey = (k) => Object.keys(PRODUCTS).find(id => PRODUCTS[id].key === k);

/* ---------------- OYUN KODU ---------------- */
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
function newGameCode() {
  const b = crypto.randomBytes(8);
  let s = '';
  for (let i = 0; i < 8; i++) s += ALPHABET[b[i] % ALPHABET.length];
  return 'NDX-' + s.slice(0, 4) + '-' + s.slice(4, 8);
}
function normalizeCode(raw) {
  const m = String(raw || '').toUpperCase().match(/NDX[\s\-_]*([A-Z0-9]{4})[\s\-_]*([A-Z0-9]{4})/);
  return m ? 'NDX-' + m[1] + '-' + m[2] : null;
}

/* ---------------- SHOPIER API (20 sn önbellek) ---------------- */
const cache = { at: 0, list: null, status: 0 };

async function getOrders(force) {
  if (!force && cache.list && Date.now() - cache.at < 20000) return { status: cache.status, list: cache.list };
  const r = await fetch('https://api.shopier.com/v1/orders?limit=100', {
    headers: { Authorization: 'Bearer ' + PAT, 'User-Agent': UA, Accept: 'application/json' }
  });
  const body = await r.json().catch(() => null);
  const list = Array.isArray(body) ? body : (body && body.data) || [];
  if (r.status === 200) { cache.at = Date.now(); cache.list = list; cache.status = 200; }
  return { status: r.status, list };
}

const isPaid = (o) => String(o && o.paymentStatus || '').toLowerCase() === 'paid';
const noteOf = (o) => (o && o.billingInfo && o.billingInfo.note) || o.note || '';

/* Saf fonksiyon — test edilebilir: koda ait satın almaları üretir */
function deriveEntitlements(code, orders) {
  const out = [];
  for (const o of orders) {
    if (!isPaid(o)) continue;
    if (normalizeCode(noteOf(o)) !== code) continue;
    const lines = o.lineItems || [];
    for (const l of lines) {
      const meta = PRODUCTS[String(l.productId || '')];
      if (!meta) continue;
      out.push({
        orderId: String(o.id),
        productId: String(l.productId),
        productKey: meta.key,
        title: l.title || meta.name,
        cards: meta.cards,
        price: Number(l.total || meta.price),
        quantity: l.quantity || 1,
        grantedAt: o.dateCreated || null,
        source: 'shopier-note'
      });
    }
  }
  return out;
}

/* ---------------- MANUEL EŞLEŞTİRME KAYDI ----------------
   Dosya/disk YOK. Sadece sunucunun kendi RAM'inde tutulur.
   Kaybolursa telafi yolu var: müşteri sipariş numarasıyla tekrar eşleştirir
   (POST /api/claim) → aynı sonuç. Yani hiçbir satın alma kaybolmaz.
   ---------------------------------------------------------- */
const claims = {}; // { NDX-XXXX-XXXX: [item, ...] }

/* =========================================================
   WEBHOOK (ham gövde → express.json'dan ÖNCE)
   ========================================================= */
app.post('/api/webhook/shopier', express.raw({ type: '*/*', limit: '2mb' }), (req, res) => {
  const sig = String(req.get('Shopier-Signature') || '').trim().toLowerCase();
  const event = req.get('Shopier-Event') || '';
  const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');

  if (WEBHOOK_TOKEN) {
    const calc = crypto.createHmac('sha256', WEBHOOK_TOKEN).update(raw).digest();
    const given = /^[0-9a-f]{64}$/.test(sig) ? Buffer.from(sig, 'hex') : Buffer.alloc(32);
    if (!crypto.timingSafeEqual(calc, given)) {
      console.warn('✗ WEBHOOK imza geçersiz · event=' + event);
      return res.status(401).send('invalid signature');
    }
  }

  let p;
  try { p = JSON.parse(raw.toString('utf8')); } catch { return res.status(400).send('bad json'); }

  if (!event || event === 'order.created') {
    const code = normalizeCode(noteOf(p));
    const paid = isPaid(p);
    if (!code) console.warn('! SİPARİŞ #' + p.id + ' · not alanında oyun kodu yok (not="' + String(noteOf(p)).slice(0, 50) + '")');
    else if (!paid) console.warn('! SİPARİŞ #' + p.id + ' · kod var ama paymentStatus=' + p.paymentStatus);
    else {
      const lines = (p.lineItems || []).map(l => PRODUCTS[String(l.productId || '')]).filter(Boolean);
      console.log('✔ WEBHOOK EŞLEŞTİ · #' + p.id + ' → ' + code + ' · ' + lines.map(x => x.name).join(', '));
      cache.at = 0; // önbelleği geçersiz kıl → oyun anında görsün
    }
  }
  res.status(200).send('ok');
});

app.use(express.json());

/* =========================================================
   OYUN KODU ÜRET (depolama gerektirmez)
   ========================================================= */
app.post('/api/register-game', (req, res) => {
  res.json({ ok: true, code: newGameCode() });
});

/* =========================================================
   HAKLAR — her istekte Shopier'den yeniden üretilir
   ========================================================= */
app.get('/api/entitlements', async (req, res) => {
  const code = normalizeCode(req.query.code);
  if (!code) return res.status(400).json({ ok: false, error: 'invalid_code' });

  const claimed = claims[code] || [];

  let derived = [];
  let apiStatus = 0;
  try {
    const r = await getOrders(false);
    apiStatus = r.status;
    if (r.status === 200) derived = deriveEntitlements(code, r.list);
  } catch (e) { /* ağ hatası */ }

  // manuel claim edilenler + nottan türetilenler (sipariş no'ya göre tekilleştir)
  const map = new Map();
  [...derived, ...claimed].forEach(it => map.set(String(it.orderId), it));
  const items = [...map.values()];

  res.json({ ok: true, code, exists: items.length > 0, count: items.length, items, apiStatus });
});

/* =========================================================
   MANUEL EŞLEŞTİRME (not alanı boş bırakıldıysa)
   ========================================================= */
app.post('/api/claim', async (req, res) => {
  const code = normalizeCode(req.body.code);
  const orderNo = String(req.body.orderNo || '').replace(/\D/g, '');
  if (!code) return res.status(400).json({ ok: false, error: 'Oyun kodu geçersiz (NDX-XXXX-XXXX).' });
  if (!/^\d{4,20}$/.test(orderNo)) return res.status(400).json({ ok: false, error: 'Sipariş numarası geçersiz.' });

  const r = await getOrders(true);
  if (r.status !== 200) return res.status(502).json({ ok: false, error: 'Shopier sipariş API ' + r.status });

  const o = r.list.find(x => String(x.id) === orderNo);
  if (!o) return res.json({ ok: false, error: 'Bu numarayla ödenmiş sipariş yok.' });
  if (!isPaid(o)) return res.json({ ok: false, error: 'Sipariş ödenmemiş (unpaid).' });

  const noteCode = normalizeCode(noteOf(o));
  if (noteCode && noteCode !== code) {
    return res.json({ ok: false, error: 'Bu sipariş başka bir oyun koduna bağlı (' + noteCode + ').' });
  }

  const lines = (o.lineItems || []).map(l => {
    const meta = PRODUCTS[String(l.productId || '')];
    return meta ? {
      orderId: String(o.id), productId: String(l.productId), productKey: meta.key,
      title: l.title || meta.name, cards: meta.cards, price: Number(l.total || meta.price),
      grantedAt: o.dateCreated || new Date().toISOString(), source: 'claim'
    } : null;
  }).filter(Boolean);

  if (!lines.length) return res.json({ ok: false, error: 'Siparişte tanınan ürün yok.' });

  if (!claims[code]) claims[code] = [];
  lines.forEach(l => { if (!claims[code].some(x => x.orderId === l.orderId)) claims[code].push(l); });
  cache.at = 0;

  console.log('✔ CLAIM · #' + orderNo + ' → ' + code);
  res.json({ ok: true, item: lines[0], items: lines });
});

/* =========================================================
   DURUM
   ========================================================= */
app.get('/api/health', async (req, res) => {
  const r = await getOrders(false);
  res.json({
    ok: r.status === 200,
    paidOrders: r.list.length,
    webhook: !!WEBHOOK_TOKEN,
    stateless: true,
    reason: r.status === 200 ? null : 'Shopier ' + r.status
  });
});

/* =========================================================
   KÖPRÜ VİTRİNİ  /buy/<key>?code=NDX-XXXX-XXXX
   ========================================================= */
app.get('/buy/:key', (req, res) => {
  const id = byKey(req.params.key);
  if (!id) return res.status(404).send('Ürün yok');
  const p = PRODUCTS[id];
  const code = normalizeCode(req.query.code) || '';
  const shopUrl = 'https://www.shopier.com/' + id;

  res.type('html').send(`<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${p.name} — Satın Al</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{background:#07070e;color:#fff;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;
display:flex;align-items:center;justify-content:center;min-height:100vh;padding:20px}
.box{max-width:460px;width:100%;background:#10101c;border:1px solid rgba(255,215,0,.35);
border-radius:14px;padding:26px;box-shadow:0 20px 60px rgba(0,0,0,.8)}
h1{font-size:17px;letter-spacing:1px;margin-bottom:4px}
.price{color:#FFE57F;font-weight:800;font-size:22px;margin-bottom:18px}
.step{display:flex;gap:10px;margin-bottom:12px;font-size:13px;line-height:1.5;color:#b9b9cc}
.num{flex:0 0 22px;height:22px;border-radius:50%;background:#1e1e33;color:#FFE57F;
display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800}
.code{background:#08080f;border:1px dashed #00E5FF;border-radius:8px;padding:14px;text-align:center;
font-family:ui-monospace,monospace;font-size:22px;letter-spacing:3px;color:#00E5FF;margin:10px 0;cursor:pointer}
.code small{display:block;font-size:9px;letter-spacing:1px;color:#5c5c78;margin-top:6px}
.copy{width:100%;background:#1a1a2e;border:1px solid #2b2b45;color:#fff;border-radius:6px;
padding:9px;font-size:12px;cursor:pointer;margin-bottom:18px}
.go{display:block;width:100%;text-align:center;text-decoration:none;background:linear-gradient(135deg,#FFE57F,#FFB300);
color:#000;font-weight:800;border-radius:8px;padding:14px;font-size:14px;letter-spacing:1px}
.note{font-size:11px;color:#6f6f8c;margin-top:14px;line-height:1.6}
.warn{background:rgba(255,122,122,.08);border:1px solid rgba(255,122,122,.35);border-radius:8px;
padding:10px;font-size:11.5px;color:#FFB4B4;margin-top:12px;line-height:1.5}
</style></head><body><div class="box">
<h1>${p.name}</h1><div class="price">${p.price} TL</div>
<div class="step"><span class="num">1</span><div><b>Oyun kodunu kopyala</b></div></div>
<div class="code" id="c" onclick="copyCode()">${code || 'OYUN KODU YOK'}<small>KOPYALAMAK İÇİN DOKUN</small></div>
<button class="copy" id="cp" onclick="copyCode()">Kodu kopyala</button>
<div class="step"><span class="num">2</span><div><b>Shopier'de ödeme adımında</b> açılan
<b>“Sipariş Notu / ADD NOTE”</b> alanına bu kodu <b>yapıştır</b>.</div></div>
<div class="step"><span class="num">3</span><div><b>Ödemeyi tamamla.</b> Kartlar oyuna <b>otomatik</b> düşer.</div></div>
<a class="go" href="${shopUrl}" target="_blank" rel="noopener">SHOPIER'DE AÇ &nbsp;·&nbsp; ${p.price} TL</a>
${code ? '' : '<div class="warn">Oyun kodun gelmedi. Oyundaki <b>Card Shop</b> ekranından tekrar aç.</div>'}
<div class="note">Ödeme Shopier + bankanın 3D Secure sayfasında yapılır. Kart/SMS bilgisi bu sayfaya girilmez.</div>
</div>
<script>
function copyCode(){
  var t=document.getElementById('c').firstChild.textContent.trim();
  if(!t.startsWith('NDX')) return;
  navigator.clipboard.writeText(t).then(function(){
    document.getElementById('cp').textContent='✓ Kopyalandı: '+t;
    setTimeout(function(){document.getElementById('cp').textContent='Kodu kopyala';},2500);
  });
}
</script></body></html>`);
});

/* ---------------- STATİK OYUN ---------------- */
app.use(express.static(path.join(__dirname, '..', 'gold_console_app')));
app.use('/engine_gold_modules', express.static(path.join(__dirname, '..', 'engine_gold_modules')));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, '..', 'gold_console_app', 'index.html')));

app.listen(PORT, '0.0.0.0', () => {
  console.log('[NDX] port ' + PORT + ' · oyun + Shopier (STATELESS)');
  console.log('      Webhook imza: ' + (WEBHOOK_TOKEN ? 'AÇIK' : 'KAPALI'));
});

module.exports = { deriveEntitlements, normalizeCode, newGameCode, PRODUCTS };
