/**
 * GERÇEK SİPARİŞ DOĞRULAMA ARACI
 * Çalıştır:  node first-real-order.js
 *
 * İlk GERÇEK satıştan sonra bunu çalıştır. Shopier'in gönderdiği sipariş
 * JSON'unu olduğu gibi döker. Böylece "sipariş notu gerçekten API'ye geliyor mu?"
 * sorusu TAHMİN değil, KANIT olur.
 */
require('dotenv').config();
const PAT = process.env.SHOPIER_PAT;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36';

const C = { r: '\x1b[31m', g: '\x1b[32m', y: '\x1b[33m', d: '\x1b[90m', b: '\x1b[1m', x: '\x1b[0m' };

(async () => {
  const r = await fetch('https://api.shopier.com/v1/orders?limit=100', {
    headers: { Authorization: 'Bearer ' + PAT, 'User-Agent': UA, Accept: 'application/json' }
  });
  const body = await r.json();

  if (r.status !== 200) {
    console.log(C.r + 'API hatası: ' + r.status + C.x, JSON.stringify(body));
    return;
  }

  const list = Array.isArray(body) ? body : (body && body.data) || [];
  if (!list.length) {
    console.log(C.y + '\n⚠ HENÜZ GERÇEK SİPARİŞ YOK.' + C.x);
    console.log(C.d + '   Shopier API boş liste döndürüyor. Doğrulanacak bir satış olmadığı için' + C.x);
    console.log(C.d + '   "not alanı gerçekten geliyor mu?" sorusu HENÜZ CEVAPLANAMAZ.' + C.x);
    console.log('\n   İlk satıştan sonra bu betiği tekrar çalıştır.\n');
    return;
  }

  const o = list[0];
  console.log(C.b + '\n═══ EN SON SİPARİŞ (Shopier\'den geldiği gibi) ═══\n' + C.x);
  console.log(JSON.stringify(o, null, 2).slice(0, 3000));

  console.log('\n' + C.b + '═══ KRİTİK KONTROL ═══' + C.x);
  const note = (o.billingInfo && o.billingInfo.note) || o.note || '';
  const ok = /NDX[-\s]?[A-Z0-9]{4}[-\s]?[A-Z0-9]{4}/i.test(note);
  console.log('  paymentStatus      :', o.paymentStatus);
  console.log('  billingInfo.note   :', note ? JSON.stringify(note) : C.r + '(BOŞ)' + C.x);
  console.log('  oyun kodu bulundu  :', ok ? C.g + 'EVET ✓' + C.x : C.r + 'HAYIR ✗' + C.x);
  console.log('  ürün (lineItems)   :', (o.lineItems || []).map(l => l.title + ' / ' + l.productId).join(', '));

  if (!note) {
    console.log('\n' + C.y + 'SONUÇ: Müşteri sipariş notunu doldurmamış.' + C.x);
    console.log(C.d + '  → Ürün açıklamasına "Sipariş Notu alanına oyun kodunu yaz" talimatı şart.' + C.x);
    console.log(C.d + '  → Yedek: oyunda "EŞLEŞTİR" kutusu (sipariş no ile) çalışır.' + C.x);
  } else if (!ok) {
    console.log('\n' + C.y + 'SONUÇ: Not dolu ama içinde NDX kodu yok.' + C.x);
    console.log(C.d + '  → Müşteri yanlış bir şey yazmış. Yedek: manuel sipariş no eşleştirme.' + C.x);
  } else {
    console.log('\n' + C.g + 'SONUÇ: UÇTAN UCA AKIŞ KANITLANDI ✓' + C.x);
    console.log(C.d + '  → Oyun bu siparişi otomatik olarak koda bağlar.' + C.x);
  }
})();
