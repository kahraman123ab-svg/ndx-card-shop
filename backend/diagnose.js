/**
 * SHOPIER KURULUM TEŞHİS ARACI
 * Çalıştır:  node diagnose.js
 * Ne yapar: mağazan, PAT, ürünler ve sipariş API'sini tek tek kontrol eder.
 * Hiçbir şeyi DEĞİŞTİRMEZ (salt okunur).
 */
require('dotenv').config();
const PAT = process.env.SHOPIER_PAT;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36';

const C = { r: '\x1b[31m', g: '\x1b[32m', y: '\x1b[33m', d: '\x1b[90m', b: '\x1b[1m', x: '\x1b[0m' };
const ok = (m) => console.log(C.g + '  ✓ ' + C.x + m);
const bad = (m) => console.log(C.r + '  ✗ ' + C.x + m);
const warn = (m) => console.log(C.y + '  ! ' + C.x + m);
const h = (m) => console.log('\n' + C.b + m + C.x);

async function get(p) {
  const r = await fetch('https://api.shopier.com' + p, {
    headers: { Authorization: 'Bearer ' + PAT, 'User-Agent': UA, Accept: 'application/json' }
  });
  return { status: r.status, body: await r.json().catch(() => null) };
}

(async () => {
  if (!PAT) {
    bad('.env içinde SHOPIER_PAT yok.');
    process.exit(1);
  }

  h('1) PAT DOĞRULAMA');
  const owner = await get('/v1/shop/owner');
  if (owner.status === 200) {
    const o = owner.body;
    ok('PAT geçerli · Hesap: ' + o.firstName + ' ' + o.lastName + ' (' + o.type + ')');
    ok('IBAN: ' + (o.bankAccount && o.bankAccount.iban ? o.bankAccount.iban : 'TANIMSIZ'));
    console.log(C.d + '    Adres: ' + (o.contact && o.contact.city ? o.contact.city : '-') + C.x);
  } else {
    bad('PAT reddedildi (' + owner.status + '). Panelden yeni PAT üret.');
    process.exit(1);
  }

  h('2) MAĞAZA AYARLARI');
  const st = await get('/v1/shop/settings');
  if (st.status === 200) {
    const s = st.body;
    s.access ? ok('access = true (dükkan erişilebilir)') : bad('access = false → dükkan kapalı');
    s.cart ? ok('cart = true (sepet açık)') : bad('cart = false → satın alma kapalı');
    s.vacation ? bad('vacation = true → TATİL MODU AÇIK, satın alma engellenir') : ok('vacation = false (tatil modu kapalı)');
    s.outOfStock ? warn('outOfStock = true → stok yoksa ürünler gizlenir') : ok('outOfStock = false');
    ok('Mağaza: ' + s.name + ' · ' + s.url);
  } else {
    warn('shop/settings okunamadı (' + st.status + ')');
  }

  h('3) ÜRÜN API İZNİ (KRİTİK)');
  const pr = await get('/v1/products?limit=1');
  if (pr.status === 200) {
    ok('Ürün listesi API ile okunabiliyor.');
  } else if (pr.status === 403) {
    bad('Ürün LİSTELEME/GÜNCELLEME API\'si bu hesapta KAPALI (403 forbidden).');
    console.log(C.d + '    → Ürünleri panelden düzenleyebilirsin; API ile düzenleme yapılamaz.' + C.x);
    console.log(C.d + '    → Açtırmak için hello@shopier.com\'a mağaza kimliğiyle yaz.' + C.x);
  } else {
    warn('products ' + pr.status);
  }

  h('4) SİPARİŞ API (OYUN DOĞRULAMASI İÇİN ŞART)');
  const od = await get('/v1/orders?limit=100');
  if (od.status === 200) {
    const list = Array.isArray(od.body) ? od.body : (od.body && od.body.data) || [];
    ok('Sipariş API açık · ' + list.length + ' ödenmiş sipariş görünüyor.');
    if (list.length === 0) {
      warn('Henüz ödenmiş sipariş yok. Oyun "Verify Order" kutusu bu yüzden boş döner.');
    } else {
      list.slice(0, 5).forEach(o => {
        const line = (o.lineItems && o.lineItems[0]) || {};
        console.log(C.d + '    #' + o.id + ' · ' + (o.paymentStatus || '?') + ' · ' +
          (line.title || '?') + ' · ' + (line.total || '?') + ' ' + (o.currency || '') + C.x);
      });
    }
  } else {
    bad('Sipariş API okunamadı (' + od.status + ')');
  }

  h('5) ÖDEME AKIŞI HATIRLATMASI');
  console.log(C.d + '    Ödeme akışı Shopier + banka tarafında çalışır:' + C.x);
  console.log(C.d + '    kart → banka 3D Secure → SMS/uygulama onayı → sipariş = paid' + C.x);
  console.log(C.d + '    Oyun sadece SONUCU (sipariş no) doğrular; kart/SMS toplamaz.' + C.x);

  h('SONUÇ');
  const problems = [];
  if (st.status === 200 && st.body.vacation) problems.push('Tatil modunu kapat (Panel → Dükkan Seçenekleri).');
  if (st.status === 200 && !st.body.access) problems.push('Dükkan erişimini aç.');
  if (st.status === 200 && !st.body.cart) problems.push('Sepeti aç.');
  if (pr.status === 403) problems.push('Ürün API izni kapalı — panelden düzenle veya Shopier\'den açtır.');
  if (problems.length === 0) ok('Engelleyici bir kurulum eksiği görünmüyor.');
  else problems.forEach(p => warn('YAPILACAK: ' + p));
  console.log('');
})();
