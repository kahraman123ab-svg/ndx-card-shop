/**
 * KANIT TESTİ: sunucu diski silinse bile satın almalar geri gelir mi?
 * Shopier sipariş modelini taklit eden sahte veriyle saf fonksiyonu test eder.
 */
const { deriveEntitlements, normalizeCode } = require('./server.js');

const orders = [
  { id: '1001', paymentStatus: 'paid',   dateCreated: '2026-11-10T10:00:00Z',
    billingInfo: { note: 'Oyuncu kodu: ndx-f3r2-67cc (lütfen)' },
    lineItems: [{ productId: '53649147', title: 'Triple Punisher', quantity: 1, total: '175.00' }] },
  { id: '1002', paymentStatus: 'paid',   dateCreated: '2026-11-10T11:00:00Z',
    billingInfo: { note: 'NDX-F3R2-67CC' },
    lineItems: [{ productId: '53649150', title: 'Buddy Again Vol.3', quantity: 1, total: '50.00' }] },
  { id: '1003', paymentStatus: 'unpaid', dateCreated: '2026-11-10T12:00:00Z',
    billingInfo: { note: 'NDX-F3R2-67CC' },
    lineItems: [{ productId: '53649149', title: '10th Anniversary' }] },
  { id: '1004', paymentStatus: 'paid',   dateCreated: '2026-11-10T13:00:00Z',
    billingInfo: { note: '' },
    lineItems: [{ productId: '53649148', title: 'Lost Dimension' }] },
  { id: '1005', paymentStatus: 'paid',   dateCreated: '2026-11-10T14:00:00Z',
    billingInfo: { note: 'NDX-AAAA-BBBB' },
    lineItems: [{ productId: '53649148', title: 'Lost Dimension' }] }
];

const code = normalizeCode('ndx f3r2 67cc');
console.log('Çözülen kod:', code, '| (küçük harf + boşluk toleransı)');

const items = deriveEntitlements(code, orders);
console.log('\nBu koda ait satın almalar:', items.length);
items.forEach(i => console.log('  #' + i.orderId, '|', i.title, '|', i.cards, 'kart |', i.price, 'TL'));

const ok = items.length === 2 && items.every(i => i.orderId !== '1003' && i.orderId !== '1004' && i.orderId !== '1005');
console.log('\nKONTROL:');
console.log('  unpaid sipariş (1003) hariç tutuldu mu? ', !items.some(i => i.orderId === '1003'));
console.log('  notsuz sipariş (1004) atlandı mı?      ', !items.some(i => i.orderId === '1004'));
console.log('  başka koda ait sipariş (1005) atlandı? ', !items.some(i => i.orderId === '1005'));
console.log('  küçük harf/boşluk toleransı çalıştı mı?', code === 'NDX-F3R2-67CC');
console.log('\nSONUÇ:', ok ? '✅ GEÇTİ — veritabanı olmadan doğru üretiliyor' : '❌ KALDI');
process.exit(ok ? 0 : 1);
