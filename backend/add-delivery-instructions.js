/**
 * ÜRÜN AÇIKLAMALARINA TESLİMAT TALİMATI EKLE
 * ---------------------------------------------------
 * Sorun: Shopier bu hesapta PUT /v1/products/{id} → 403 (düzenleme kapalı).
 * Çözüm: POST /v1/products çalışıyor → mevcut bilgilerle YENİ ürün oluştur
 *        (aynı görsel, aynı fiyat, stok, dijital) + talimatlı açıklama.
 * Yeni ürünler oluşunca eski ID'ler devre dışı bırakılır (senin onayınla silinir).
 *
 * Çalıştır:  node add-delivery-instructions.js
 */
require('dotenv').config();
const PAT = process.env.SHOPIER_PAT;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36';
const BASE = 'https://api.shopier.com/v1';

const C = { r: '\x1b[31m', g: '\x1b[32m', y: '\x1b[33m', d: '\x1b[90m', b: '\x1b[1m', x: '\x1b[0m' };

const TALIMAT = `
----------------------------------------
NASIL TESLIM ALIRIM? (DIJITAL URUN)
----------------------------------------

1) Oyundaki "Card Shop" ekraninda OYUN KODUN yazar:  NDX-XXXX-XXXX
   "Kopyala" butonuna bas.

2) Odeme adiminda acilan "SIPARIS NOTU / ADD NOTE" alanina bu kodu YAPISTIR.

3) Odemeyi tamamla. Onaylandigi an kartlar OYUNA OTOMATIK duser.

ONEMLI: Siparis notunu bos birakirsan otomatik teslim calismaz.
Bu durumda oyunda siparis numaranla "ESLESTIR" butonunu kullanabilirsin.

- Odeme: kredi / banka karti, 3D Secure ile guvenli.
- Teslimat: dijital ve aninda. Kargo yok.
- Sorun olursa siparis numaranla bize ulas.
----------------------------------------`;

/* Mevcut 4 ürün: görsel + fiyat + stok + temel açıklama */
const PRODUCTS = [
  {
    oldId: '53646272', key: 'garga',
    title: 'Triple Punisher - 3 Garga Decks (Impact)',
    base: 'Future Card Buddyfight Ace — Triple Punisher Impact Set. 3 Garga destesi (52 kart), Deity Dragon Tribe. Dijital teslimat.',
    price: '175', stock: 9999,
    image: 'https://lynn-marco-writer-bringing.trycloudflare.com/assets/triple_punisher_garga.png'
  },
  {
    oldId: '53646274', key: 'lost',
    title: 'Lost Dimension - Vile Demise Ace Deck',
    base: 'Future Card Buddyfight Ace — Lost Dimension Special Flag & Deck Set. Vile Demise / Vanity End Destroyer (30 kart). Dijital teslimat.',
    price: '350', stock: 9999,
    image: 'https://lynn-marco-writer-bringing.trycloudflare.com/assets/lost_dimension_ace.png'
  },
  {
    oldId: '53646275', key: 'anniversary',
    title: '10th Anniversary Memorial Card Set',
    base: 'Future Card Buddyfight 10th Anniversary Memorial Set. 60 hatıra kartı + 10 Ultra Rare + deluxe sleeve. Dijital teslimat.',
    price: '700', stock: 9999,
    image: 'https://lynn-marco-writer-bringing.trycloudflare.com/assets/buddyfight_10th_anniversary.png'
  },
  {
    oldId: '53646277', key: 'buddy_again',
    title: 'Buddy Again Vol.3 - Beyond the Ages Booster',
    base: 'Buddy Again Vol.3 Beyond the Ages premium booster pack + özel sleeve görünümü. Dijital teslimat.',
    price: '50', stock: 9999,
    image: 'https://lynn-marco-writer-bringing.trycloudflare.com/assets/buddy_again_vol3.png'
  }
];

async function createOne(p) {
  const body = {
    title: p.title,
    description: p.base.trim() + '\n' + TALIMAT,
    type: 'digital',
    media: [{ type: 'image', placement: 1, url: p.image }],
    priceData: { price: p.price, currency: 'TRY' },
    stockQuantity: p.stock,
    shippingPayer: 'sellerPays'
  };
  const r = await fetch(BASE + '/products', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + PAT, 'User-Agent': UA, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await r.json().catch(() => ({}));
  return { status: r.status, data };
}

(async () => {
  if (!process.env.CONFIRM) {
    console.log(C.b + '\n═══ ÖN İZLEME (hiçbir şey oluşturulmadı) ═══\n' + C.x);
    PRODUCTS.forEach(p => {
      console.log(C.y + p.title + C.x);
      console.log(C.d + '  Eski ID : ' + p.oldId + C.x);
      console.log(C.d + '  Fiyat   : ' + p.price + ' TL   Stok: ' + p.stock + C.x);
      console.log(C.d + '  Görsel  : ' + p.image.slice(-45) + C.x);
      console.log(C.d + '  Açıklama uzunluğu: ' + (p.base.trim().length + TALIMAT.length) + ' karakter' + C.x);
      console.log('');
    });
    console.log(C.b + 'Oluşturmak için:' + C.x + '  CONFIRM=1 node add-delivery-instructions.js\n');
    return;
  }

  console.log(C.b + '\n═══ YENİ ÜRÜNLER OLUŞTURULUYOR ═══\n' + C.x);
  const created = [];
  for (const p of PRODUCTS) {
    const { status, data } = await createOne(p);
    if (status === 200 && data.id) {
      console.log(C.g + '  ✓ ' + data.id + C.x + '  ' + data.title);
      console.log(C.d + '     ' + data.url + '   (' + data.priceData.price + ' ' + data.priceData.currency + ', stok ' + data.stockQuantity + ')' + C.x);
      created.push({ key: p.key, oldId: p.oldId, newId: data.id, url: data.url });
    } else {
      console.log(C.r + '  ✗ HATA (' + status + '): ' + JSON.stringify(data) + C.x);
    }
  }

  console.log('\n' + C.b + '═══ SONUÇ ═══' + C.x);
  if (created.length === PRODUCTS.length) {
    console.log(C.g + '  4/4 ürün talimatlı olarak oluşturuldu.' + C.x);
    console.log(C.d + '  Eski ürünler HÂLÂ SATIŞTA. Silmek için onay gerekli.' + C.x);
  } else {
    console.log(C.y + '  ' + created.length + '/4 oluşturuldu — kısmi. Eski ürünleri silme!' + C.x);
  }
  console.log('\n' + JSON.stringify(created, null, 2));
})();
