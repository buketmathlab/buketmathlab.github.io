// =============================================================================
// SEKİZ — 0025 KABUK DENETİMİ
//
// Dört giriş türünün sekme kümesini, öğrenci ekranlarında para bilgisi
// olmadığını ve iki yazışmanın birbirine karışmadığını GERÇEK TARAYICIDA
// ölçer.
//
// NEDEN SQL TESTİ YETMİYOR: sunucu doğru veriyi gönderse bile arayüz yanlış
// ucu çağırabilir, yanlış sekmeyi çizebilir ya da bir yanıtı yanlış ekranda
// gösterebilir. Buradaki ölçüm ekranın kendisinde ve AĞ TRAFİĞİNDE yapılıyor.
//
// Kullanım: yapı alındıktan ve depo kökünde bir statik sunucu
// (http-server -p 8788) çalıştıktan sonra `node scripts/kabuk-denetimi.mjs`.
// =============================================================================
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';

const KOK = 'http://127.0.0.1:8788/yeni/#';
const gun = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

// Ayırt edici iki cümle. Sızıntı ararken metinde bunları arıyoruz; başka
// hiçbir yerde geçmeyen kelimeler seçildi ("kalemtiras", "zeytinagaci").
//
// GERÇEK BİR CÜMLE GİBİ YAZILDILAR ve bunun ölçümle ilgili bir sebebi var:
// ilk sürümde "OGRENCIDENGELEN…" diye 15 harflik, bölünemeyen bir kelimeyle
// başlıyorlardı. Ad ön ekinin yanına sığmadığı için metin alt satıra
// kayıyordu ve "ad ve mesaj aynı satırda" ölçümü kırılıyordu — ürün değil,
// uydurma cümle yüzünden. Kısa bir kelimeyle başlayan gerçekçi bir mesaj
// gerçek kullanımı temsil ediyor.
//
// DÜRÜST SINIR: çok uzun tek bir kelimeyle başlayan bir mesaj yine alt
// satıra sarar. Bu normal metin akışı; verdiğimiz güvence "ad kendi
// satırına ZORLANMIYOR", "hiçbir mesaj hiçbir zaman sarmaz" değil.
const VELI_CUMLESI = 'Hocam kalemtiras meselesini soracaktim';
const OGRENCI_CUMLESI = 'Hocam zeytinagaci meselesini anlamadim';

// Gerçekçi bir tutar: sızıntı ararken hem ALAN ADINI hem DEĞERİ arıyoruz.
const TUTAR = 1500.5;

function ogrenciOdevleri(tur) {
  return {
    ogrenci: { id: 'o1', ad: 'Ada Kanalcı', sinif: tur === 'ozel' ? 'Özel ders' : '9A', tur },
    okunmamis_mesaj: 2,
    dersler:
      tur === 'ozel'
        ? [{ zaman: gun(2) + 'T16:00:00Z', mod: 'online', link: 'https://ornek/ders' }]
        : [],
    odevler: [
      {
        id: 'a1', baslik: 'Türev testi', aciklama: null, tur: 'test', son_tarih: gun(2),
        soru_sayisi: 5, gec_teslim: true, sik_sayisi: 5, sinif_arsiv: false,
        odev_yolu: 'odev/x.pdf', gonderim: null, konu_analizi: [],
        cevap_anahtari: null, anahtar_yolu: null,
      },
    ],
  };
}

function veliPaneli(tur) {
  return {
    ogrenci: { ad: 'Ada Kanalcı', sinif: tur === 'ozel' ? 'Özel ders' : '9A', tur },
    okunmamis_mesaj: 2,
    odevler: [
      {
        baslik: 'Türev testi', son_tarih: gun(-5), olusturma: gun(-12), gonderildi: true,
        gonderim_zamani: gun(-6) + 'T20:10:00Z', puan: 85, durum: 'puanlandi',
        yanlis_sorular: [3], bos_sorular: [], konu_analizi: [],
      },
    ],
    mesajlar: [
      { kimden: 'veli', metin: VELI_CUMLESI, zaman: gun(-2) + 'T09:15:00Z' },
      { kimden: 'ogretmen', metin: 'Merhaba, buyurun.', zaman: gun(-2) + 'T10:02:00Z' },
    ],
    // Ödeme YALNIZ özel derste; sunucu okul öğrencisinde boş dizi döndürüyor.
    odemeler: tur === 'ozel' ? [{ tutar: TUTAR, tarih: gun(-2), odendi: false }] : [],
    son_gorulme: gun(-1) + 'T20:00:00Z',
  };
}

// Kendi konu karnesi (0026). Ada'nın karnesi: Oran'da eksik, Kesirler tam.
const KENDI_KARNEM = {
  kapsam: { ad: 'Ada Kanalcı', sinif: '9A' },
  odev_sayisi: 2,
  konular: [
    { konu: 'Oran', toplam: 2, dogru: 0, yanlis: 2, bos: 0 },
    { konu: 'Kesirler', toplam: 2, dogru: 2, yanlis: 0, bos: 0 },
  ],
  gelisim: [
    { odev: 'Kesirler denemesi', tarih: gun(-3), tur: 'test', deger: 50 },
    { odev: 'Kesirler yazılı', tarih: gun(-2), tur: 'acik', deger: 70 },
  ],
};

const OGRENCI_MESAJLARI = {
  mesajlar: [
    { kimden: 'ogrenci', metin: OGRENCI_CUMLESI, zaman: gun(-1) + 'T08:00:00Z' },
    { kimden: 'ogretmen', metin: 'Yarın derste bakalım.', zaman: gun(-1) + 'T09:00:00Z' },
  ],
  son_gorulme: null,
};

// Öğretmenin öğrenci yazışması: gelen mesaj öğrencinin ADIYLA gösterilmeli.
const YAZISMA_OGRENCI = {
  ogrenci: { id: 'o1', ad: 'Ada Kanalcı', sinif: '9A' },
  kanal: 'ogrenci',
  veli_kodu_var: true,
  mesajlar: [
    { kimden: 'ogrenci', metin: OGRENCI_CUMLESI, zaman: gun(-1) + 'T08:00:00Z' },
    { kimden: 'ogretmen', metin: 'Yarın derste bakalım.', zaman: gun(-1) + 'T09:00:00Z' },
  ],
};

const OTURUM = {
  ogretmen: () => ({ rol: 'ogretmen', token: 't'.repeat(64) }),
  ogrenci: (tur) => ({
    rol: 'ogrenci', token: 't'.repeat(64),
    ogrenci: { id: 'o1', ad: 'Ada Kanalcı', tur, sinif: tur === 'ozel' ? 'Özel ders' : '9A' },
  }),
  veli: (tur) => ({
    rol: 'veli', token: 't'.repeat(64),
    ogrenci: { id: 'o1', ad: 'Ada Kanalcı', tur, sinif: tur === 'ozel' ? 'Özel ders' : '9A' },
  }),
};

let gecen = 0;
let kalan = 0;
function olc(ad, kosul, ayrinti = '') {
  if (kosul) { gecen++; console.log(`  ✓ ${ad}${ayrinti ? ` — ${ayrinti}` : ''}`); }
  else { kalan++; console.log(`  ✗ ${ad}${ayrinti ? ` — ${ayrinti}` : ''}`); }
}

const tarayici = await chromium.launch();

/**
 * Bir rol için sayfa açar; dönen `agGovdeleri` o sayfada sunucudan gelen
 * BÜTÜN yanıtları taşır. Sızıntıyı ekrandan değil trafikten ölçmenin sebebi
 * bu: `display:none` ile gizlenen bir alan ekranda görünmez ama cihaza
 * inmiştir (Part XXI).
 */
async function sayfaAc(rol, tur, yol) {
  const s = await tarayici.newPage({ viewport: { width: 360, height: 780 } });
  const agGovdeleri = [];
  const cagrilar = [];
  // UÇ BAŞINA yanıt: bazı iddialar sayfanın TAMAMINA değil TEK BİR UCA ait.
  // (Öğrenci teslimden sonra `ogrenci_odevleri` içinde anahtarı meşru
  //  olarak alıyor — 0007. "Sayfada hiç anahtar geçmesin" demek yanlış
  //  bir iddia olurdu; ölçüm doğru uca daraltılıyor.)
  const govdeler = {};
  await s.route('**/rest/v1/rpc/*', (r) => {
    const uc = r.request().url().split('/').pop().split('?')[0];
    cagrilar.push(uc);
    const govde =
      uc === 'ogrenci_odevleri' ? ogrenciOdevleri(tur)
      : uc === 'veli_paneli' ? veliPaneli(tur)
      : uc === 'ogrenci_mesajlari' ? OGRENCI_MESAJLARI
      : uc === 'mesajlar_ogretmen' ? YAZISMA_OGRENCI
      : uc === 'kendi_karnem' ? KENDI_KARNEM
      : {};
    agGovdeleri.push(JSON.stringify(govde));
    govdeler[uc] = JSON.stringify(govde);
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(govde) });
  });
  await s.addInitScript((o) => localStorage.setItem('sekiz_oturum', JSON.stringify(o)),
    OTURUM[rol](tur));
  await s.goto(KOK + yol, { waitUntil: 'networkidle' });
  await s.waitForTimeout(700);
  return { s, agGovdeleri, cagrilar, govdeler };
}

/**
 * GÖRÜNEN sekme etiketleri.
 *
 * İKİ AYRI ÖLÇÜM TUZAĞI var ve ikisi de bu turda yaşandı:
 *
 * 1. `checkVisibility()` şart: geniş ekran için yazılmış yatay sekme satırı
 *    DOM'da duruyor ama 360 px'de gizli. Filtresiz okusaydık her sekmeyi
 *    iki kez sayardık.
 * 2. ROZET DE METİN SAYILIYOR: düz `textContent` "Mesajlar" yerine
 *    "2Mesajlar" veriyor, çünkü sayı bağlantının içinde. Rozet
 *    `aria-hidden="true"` — yani ekran okuyucunun okumadığı şeyi biz de
 *    okumuyoruz; etiketi almadan önce o düğümleri çıkarıyoruz.
 */
async function sekmeler(s) {
  return s.evaluate(() =>
    [...document.querySelectorAll('nav[aria-label="Ana gezinme"]')]
      .filter((n) => n.checkVisibility())
      .flatMap((n) => [...n.querySelectorAll('a')])
      .map((a) => {
        const k = a.cloneNode(true);
        k.querySelectorAll('[aria-hidden="true"]').forEach((e) => e.remove());
        return k.textContent.trim();
      })
      .filter(Boolean),
  );
}

// -----------------------------------------------------------------------------
console.log('\n1 — DÖRT GİRİŞ TÜRÜNÜN SEKME KÜMESİ');
// -----------------------------------------------------------------------------
const BEKLENEN = {
  'öğrenci (okul)': ['Pano', 'Ödevler', 'Konularım', 'Mesajlar'],
  'öğrenci (özel)': ['Pano', 'Ödevler', 'Konularım', 'Mesajlar'],
  'veli (okul)': ['Pano', 'Ödevler', 'Konular', 'Mesajlar'],
  'veli (özel)': ['Pano', 'Ödevler', 'Konular', 'Ödemeler', 'Mesajlar'],
};

for (const [ad, [rol, tur, yol]] of Object.entries({
  'öğrenci (okul)': ['ogrenci', 'okul', '/ogrenci'],
  'öğrenci (özel)': ['ogrenci', 'ozel', '/ogrenci'],
  'veli (okul)': ['veli', 'okul', '/veli'],
  'veli (özel)': ['veli', 'ozel', '/veli'],
})) {
  const { s } = await sayfaAc(rol, tur, yol);
  const bulunan = await sekmeler(s);
  const beklenen = BEKLENEN[ad];
  olc(
    `${ad} sekmeleri`,
    JSON.stringify(bulunan) === JSON.stringify(beklenen),
    `beklenen [${beklenen}] · bulunan [${bulunan}]`,
  );
  await s.close();
}

// -----------------------------------------------------------------------------
console.log('\n2 — ÖDEMELER SEKMESİ YALNIZ ÖZEL DERS VELİSİNDE');
// -----------------------------------------------------------------------------
for (const [ad, [rol, tur, yol], olmali] of [
  ['okul velisi', ['veli', 'okul', '/veli'], false],
  ['özel ders velisi', ['veli', 'ozel', '/veli'], true],
  ['özel ders öğrencisi', ['ogrenci', 'ozel', '/ogrenci'], false],
]) {
  const { s } = await sayfaAc(rol, tur, yol);
  const var_ = (await sekmeler(s)).includes('Ödemeler');
  olc(`${ad}: Ödemeler sekmesi ${olmali ? 'VAR' : 'YOK'}`, var_ === olmali);
  await s.close();
}

// -----------------------------------------------------------------------------
console.log('\n3 — ÖĞRENCİ EKRANLARINDA PARA BİLGİSİ YOK');
//
// Öğretmenin kalıcı kuralı: "Ödeme detaylarını öğrenci görmesin."
// Üç öğrenci ekranında hem EKRAN METNİ hem AĞ YANITI taranıyor. Özel ders
// öğrencisi seçildi — en sert durum: ödenmemiş borcu ve dersi var.
// -----------------------------------------------------------------------------
const PARA_DESENI = /tutar|odendi|ödendi|₺|borç|ödeme/i;
for (const [ad, yol] of [
  ['Pano', '/ogrenci'],
  ['Ödevler', '/ogrenci/odevler'],
  ['Mesajlar', '/ogrenci/mesajlar'],
  ['Konularım', '/ogrenci/konularim'],
]) {
  const { s, agGovdeleri } = await sayfaAc('ogrenci', 'ozel', yol);
  const metin = await s.evaluate(() => document.body.innerText);
  const ag = agGovdeleri.join(' ');
  olc(`${ad}: ekranda para geçmiyor`, !PARA_DESENI.test(metin));
  olc(`${ad}: ağ yanıtında para alanı yok`, !PARA_DESENI.test(ag));
  olc(`${ad}: ağ yanıtında tutar DEĞERİ yok`, !ag.includes(String(TUTAR)));
  await s.close();
}

// Denetimin işe yaradığı kanıtı: AYNI desen velinin ödeme ekranında
// BULUNUYOR. Bulunmasaydı yukarıdaki üç ölçüm, arama hiç çalışmadığı için
// de geçerdi.
{
  const { s, agGovdeleri } = await sayfaAc('veli', 'ozel', '/veli/odemeler');
  const metin = await s.evaluate(() => document.body.innerText);
  olc('KANIT: aynı arama velinin ödeme ekranında eşleşiyor',
    PARA_DESENI.test(metin) && agGovdeleri.join(' ').includes(String(TUTAR)));
  await s.close();
}

// -----------------------------------------------------------------------------
console.log('\n4 — İKİ YAZIŞMA BİRBİRİNE KARIŞMIYOR');
//
// Sunucu testinin (iki_yazisma_testleri.sql 2. grup) tarayıcıdaki kardeşi.
// Burada ayrıca ARAYÜZÜN DOĞRU UCU çağırdığı ölçülüyor: öğrenci ekranı
// `veli_paneli`'ne hiç dokunmamalı.
// -----------------------------------------------------------------------------
{
  const { s, agGovdeleri, cagrilar } = await sayfaAc('ogrenci', 'ozel', '/ogrenci/mesajlar');
  const metin = await s.evaluate(() => document.body.innerText);
  const ag = agGovdeleri.join(' ');
  olc('öğrenci kendi cümlesini görüyor', metin.includes(OGRENCI_CUMLESI));
  olc('öğrenci ekranında velinin cümlesi YOK', !metin.includes(VELI_CUMLESI));
  olc('öğrenciye giden ağ yanıtında velinin cümlesi YOK', !ag.includes(VELI_CUMLESI));
  olc('öğrenci ekranı veli_paneli ucunu ÇAĞIRMIYOR', !cagrilar.includes('veli_paneli'));
  await s.close();
}
{
  const { s, agGovdeleri, cagrilar } = await sayfaAc('veli', 'ozel', '/veli/mesajlar');
  const metin = await s.evaluate(() => document.body.innerText);
  const ag = agGovdeleri.join(' ');
  olc('veli kendi cümlesini görüyor', metin.includes(VELI_CUMLESI));
  olc('veli ekranında öğrencinin cümlesi YOK', !metin.includes(OGRENCI_CUMLESI));
  olc('veliye giden ağ yanıtında öğrencinin cümlesi YOK', !ag.includes(OGRENCI_CUMLESI));
  olc('veli ekranı ogrenci_mesajlari ucunu ÇAĞIRMIYOR',
    !cagrilar.includes('ogrenci_mesajlari'));
  await s.close();
}

// EKRANIN SÖYLEDİĞİ, ÖLÇÜLENLE AYNI OLMALI.
//
// Öğretmenin Veliler ekranı uzun süre şunu yazıyordu:
//   "veli kendi çocuğunun panelinde görür."
// Öğretmen sordu ve haklıydı — veli çocuğunun ekranına bakmıyor, kendi
// koduyla girip kendi panelinde okuyor. Cümle yalnız kafa karıştırıcı
// değildi: yukarıdaki dört ölçümün güvence altına aldığı ayrımın TERSİNİ
// ima ediyordu. Doğru olsaydı gizlilik ihlali olurdu.
//
// Ürün doğruydu, cümle yanlıştı — ve cümleyi kilitleyen hiçbir ölçüm
// yoktu, yani düzeltildikten sonra sessizce geri gelebilirdi.
//
// İKİNCİ ÖLÇÜM ASIL OLAN: yalnız yeni cümleyi aramak, eski cümle onun
// YANINA eklendiğinde de yeşil verirdi.
//
// -----------------------------------------------------------------------------
// ÖLÇÜMÜN HEDEFİ 0048'DE DEĞİŞTİ — cümle silinmedi, TAŞINDI
//
// Cümle Veliler ekranının açıklamasıydı. 0048'de öğretmenin kararıyla
// yazışma girişi o ekrandan kalktı ("eski kapılar kalksın, tek kapı
// Mesajlar") ve cümle orada sahipsiz kaldı: mesajlaşmayı anlatan bir
// satır, mesajlaşmanın yapılmadığı bir sayfada duruyordu.
//
// Bu denetim o turda KIRMIZI YANDI ve doğrusunu yaptı — cümlenin sessizce
// kaybolmasına izin vermedi. Cümle Mesajlar ekranına, yazışmanın
// GERÇEKTEN yapıldığı yere taşındı; ölçüm de oraya taşındı. İki iddia da
// duruyor: doğru cümle var, eski yanlış cümle yok.
{
  const s = await tarayici.newPage({ viewport: { width: 360, height: 780 } });
  await s.route('**/rest/v1/rpc/*', (r) => {
    const uc = r.request().url().split('/').pop().split('?')[0];
    const govde = uc === 'yazisma_listesi'
      ? { kanal: 'veli', toplam_okunmamis: 0, gruplar: [] }
      : {};
    r.fulfill({ status: 200, contentType: 'application/json',
                body: JSON.stringify(govde) });
  });
  await s.addInitScript((o) => localStorage.setItem('sekiz_oturum', JSON.stringify(o)),
    OTURUM.ogretmen());
  await s.goto(KOK + '/ogretmen/mesajlar', { waitUntil: 'networkidle' });
  await s.waitForTimeout(700);

  // Önce ekranın GERÇEKTEN çizildiğini doğrula; yoksa aşağıdaki ölçümler
  // boş bir sayfada da "geçer" görünürdü.
  const ogrenciMetni = await s.evaluate(() => document.body.innerText);
  olc('Mesajlar ekranı çizildi', ogrenciMetni.includes('Mesajlar'));
  olc('öğrenci kanalı "kendi panelinde" diyor',
    ogrenciMetni.includes('kendi panelinde'));

  // VELİ KANALI ASIL ÖLÇÜLEN: düzeltilen cümle veli yazışmasını
  // anlatıyordu.
  await s.getByRole('tab', { name: 'Veliler' }).click();
  await s.waitForTimeout(500);
  const veliMetni = await s.evaluate(() => document.body.innerText);
  olc('veli kanalı "veli kendi koduyla girer, kendi panelinde okur" diyor',
    veliMetni.includes('veli kendi koduyla girer, kendi panelinde okur'));
  olc('"çocuğunun panelinde" ifadesi GERİ GELMEMİŞ',
    !veliMetni.includes('çocuğunun panelinde'));
  await s.close();
}

// -----------------------------------------------------------------------------
console.log('\n4b — AD VE MESAJ AYNI SATIRDA, ÖĞRENCİNİN GERÇEK ADIYLA');
//
// Öğretmenin isteği: "Öğrenciden gelen mesaj öğrencinin isminin yanında
// olmalı. Ayrı bir satırda olmamalı o mesajlar."
//
// NASIL ÖLÇÜLÜYOR: sınıf adına ya da HTML yapısına bakmıyoruz — ikisi de
// düzeni değil niyeti ölçer. Adın ve mesajın ekranda GERÇEKTEN aynı yatay
// hizada olup olmadığı `getBoundingClientRect()` ile karşılaştırılıyor.
// Ad ayrı satıra düşerse iki `top` değeri ayrışır ve ölçüm kırılır.
// -----------------------------------------------------------------------------
{
  const { s } = await sayfaAc('ogretmen', 'ozel', '/ogretmen/ogrenciler/yazisma/o1');
  const olcum = await s.evaluate((cumle) => {
    const kalin = [...document.querySelectorAll('strong')]
      .find((e) => e.textContent.includes('Ada Kanalcı'));
    if (!kalin) return { adVar: false };
    // Mesaj metnini taşıyan metin düğümünün kendi dikdörtgeni.
    const balon = kalin.parentElement;
    const dugum = [...balon.childNodes]
      .find((n) => n.nodeType === 3 && n.textContent.includes(cumle.slice(0, 12)));
    if (!dugum) return { adVar: true, metinVar: false };
    const araliq = document.createRange();
    araliq.selectNodeContents(dugum);
    return {
      adVar: true,
      metinVar: true,
      adUst: Math.round(kalin.getBoundingClientRect().top),
      metinUst: Math.round(araliq.getBoundingClientRect().top),
    };
  }, OGRENCI_CUMLESI);

  olc('öğretmen ekranında öğrencinin GERÇEK ADI geçiyor', olcum.adVar === true);
  olc('adın yanında mesaj metni var', olcum.metinVar === true);
  olc(
    'ad ve mesaj AYNI SATIRDA',
    olcum.metinVar === true && olcum.adUst === olcum.metinUst,
    `ad üst ${olcum.adUst} · metin üst ${olcum.metinUst}`,
  );

  // Genel "Öğrenci" kelimesi ARTIK ETİKET DEĞİL: gerçek ad geldiyse o
  // kelimenin ön ek olarak durmaması gerekiyor.
  const genel = await s.evaluate(() =>
    [...document.querySelectorAll('strong')].some((e) => e.textContent.trim() === 'Öğrenci:'));
  olc('genel "Öğrenci" etiketi yerini ada bıraktı', genel === false);
  await s.close();
}

// -----------------------------------------------------------------------------
console.log('\n4c — BEŞ SEKME 360 px\'DE SIĞIYOR MU (varsayılmıyor, ölçülüyor)');
//
// Özel ders velisinde sekme sayısı 4'ten 5'e çıktı. Öğretmenin altı sekmesi
// 360 px'de sığıyor ama bu KENDİLİĞİNDEN geçerli değil: alt çubukta etiket
// uzunlukları farklı ("Konular", "Ödemeler"). Taşma ve dokunma hedefi
// ölçülüyor.
// -----------------------------------------------------------------------------
{
  const { s } = await sayfaAc('veli', 'ozel', '/veli');
  const o = await s.evaluate(() => {
    const cubuk = [...document.querySelectorAll('nav[aria-label="Ana gezinme"]')]
      .filter((n) => n.checkVisibility())[0];
    const baglar = [...cubuk.querySelectorAll('a')];
    return {
      adet: baglar.length,
      tasma: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      // Her sekme 44 px dokunma hedefini koruyor mu
      kucuk: baglar.filter((a) => a.getBoundingClientRect().height < 44).length,
      // Etiketler kırpılıyor mu: yazı kabından geniş mi
      kirpik: baglar.filter((a) => a.scrollWidth > a.clientWidth + 1).length,
    };
  });
  olc('özel ders velisinde 5 sekme çiziliyor', o.adet === 5, `${o.adet} sekme`);
  olc('360 px yatay taşma yok', o.tasma === 0, `${o.tasma} px`);
  olc('beş sekmenin hepsi 44 px+', o.kucuk === 0);
  olc('hiçbir sekme etiketi kırpılmıyor', o.kirpik === 0);
  await s.close();
}

// -----------------------------------------------------------------------------
console.log('\n4d — KARNEDE KIYAS VE ANAHTAR YOK');
//
// Sunucu testi (`kendi_karnem_testleri.sql`) sızıntıyı UÇTA ölçüyor; bu
// grup EKRANDA ölçüyor. Arayüz doğru veriyi alıp yanlış bir şey
// yazabilirdi — örneğin "sınıf ortalaması" diye bir satır uydurabilirdi.
// -----------------------------------------------------------------------------
for (const [ad, rol, yol] of [
  ['öğrenci', 'ogrenci', '/ogrenci/konularim'],
  ['veli', 'veli', '/veli/konular'],
]) {
  const { s, govdeler } = await sayfaAc(rol, 'okul', yol);
  const metin = await s.evaluate(() => document.body.innerText);
  // YALNIZ KARNE UCUNUN yanıtı — sayfanın tamamı değil.
  const karne = govdeler.kendi_karnem ?? '';
  olc(`${ad} karne ucu çağrıldı`, karne.length > 0);
  olc(`${ad} karnesinde kıyas kelimesi yok`,
    !/sınıf ortalaması|sıralama|sınıfın/i.test(metin));
  olc(`${ad} karne yanıtında mevcut/gonderen yok`,
    !/"mevcut"|"gonderen"/.test(karne));
  olc(`${ad} karne yanıtında cevap anahtarı yok`,
    !/cevap_anahtari|anahtar_yolu/.test(karne));
  // YALNIZ KONU ADINI ARAMAK KÖR — ölçüldü. "Oran" Ewalu'nun cümlesinde de
  // geçiyor ("En çok Oran konusunda takılmışsın"), o yüzden konu LİSTESİ hiç
  // çizilmese bile arama tutuyordu. Listenin kendi başlığı da aranıyor.
  const listeBasligi = rol === 'ogrenci' ? 'Çalışılacak konular' : 'Eksik olunan konular';
  olc(`${ad} konu listesi çiziliyor`, metin.includes(listeBasligi), listeBasligi);
  olc(`${ad} en zayıf konuyu görüyor`, metin.includes('Oran'));
  await s.close();
}

// -----------------------------------------------------------------------------
console.log('\n5 — MESAJLAR ROZETİ OKUNUNCA DÜŞÜYOR');
//
// `okundu_isaretle` çağrıldıktan SONRA sunucu 0 döndürüyor; rozetin rota
// değişiminde yenilendiğini ölçüyoruz. Yarım saat beklemek "okudum ama
// hâlâ 2 diyor" hissi verirdi.
// -----------------------------------------------------------------------------
{
  const s = await tarayici.newPage({ viewport: { width: 360, height: 780 } });
  let okundu = false;
  await s.route('**/rest/v1/rpc/*', (r) => {
    const uc = r.request().url().split('/').pop().split('?')[0];
    if (uc === 'okundu_isaretle') okundu = true;
    const govde =
      uc === 'ogrenci_odevleri'
        ? { ...ogrenciOdevleri('okul'), okunmamis_mesaj: okundu ? 0 : 2 }
        : uc === 'ogrenci_mesajlari' ? OGRENCI_MESAJLARI
        : {};
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(govde) });
  });
  await s.addInitScript((o) => localStorage.setItem('sekiz_oturum', JSON.stringify(o)),
    OTURUM.ogrenci('okul'));

  await s.goto(KOK + '/ogrenci', { waitUntil: 'networkidle' });
  await s.waitForTimeout(700);
  // GÖRÜNÜR çubuğa daraltmak şart: yatay sekme satırı 360 px'de gizli ama
  // DOM'da duruyor ve seçici önce onu buluyor (ölçüldü — tıklama zaman
  // aşımına düşmüştü).
  const rozetAdi = () => s.evaluate(() =>
    [...document.querySelectorAll('nav[aria-label="Ana gezinme"]')]
      .filter((n) => n.checkVisibility())
      .flatMap((n) => [...n.querySelectorAll('a')])
      .find((a) => a.textContent.includes('Mesajlar'))?.getAttribute('aria-label') ?? null);
  const once = (await rozetAdi()) ?? '';
  olc('rozet sayısı aria-label\'da geçiyor', /2 okunmamış mesaj/.test(once), once);

  await s.click('nav[aria-label="Ana gezinme"]:visible a[href$="/ogrenci/mesajlar"]');
  await s.waitForTimeout(900);
  await s.click('nav[aria-label="Ana gezinme"]:visible a[href$="/ogrenci/odevler"]');
  await s.waitForTimeout(900);

  const sonra = await rozetAdi();
  olc('okuduktan sonra rozet düştü', sonra === null, String(sonra));
  await s.close();
}

// ---------------------------------------------------------------------------
// 6 — ÖĞRETMENLER EKRANINA HER GENİŞLİKTEN ULAŞILABİLİYOR MU
//
// ÖLÇÜLEREK BULUNAN KUSURUN NÖBETÇİSİ. 0033'te Öğretmenler ekranını
// yazdım ama bağlantısını yalnız yan menüye koydum; yan menü de `lg`
// altında gizli. Sonuç: sahip, üç arkadaşını TELEFONDAN hiç
// ekleyemiyordu — ekran vardı, ona giden yol yoktu.
//
// Sunucuda bir kusur değildi, o yüzden hiçbir sızıntı testi görmedi;
// erişilebilirlik denetimi de ekranı ADRESİNE giderek ölçtüğü için
// yakalayamadı. Ulaşılabilirlik ayrı bir şey ve ayrı ölçülmeli.
//
// `getBoundingClientRect().height > 0` ŞART: kusur tam olarak "DOM'da
// var, görünmüyor" biçimindeydi. Düğümü saymak yeşil verirdi.
//
// İKİNCİ ÖLÇÜM EN AZ İLKİ KADAR ÖNEMLİ: sahip olmayan öğretmende
// bağlantı hiçbir genişlikte çıkmamalı. Yoksa ilk ölçümü geçmenin en
// kolay yolu bağlantıyı koşulsuz çizmek olurdu ve o, öğretmen yönetimini
// bütün zümreye açardı.
// ---------------------------------------------------------------------------
console.log('\n6 — ÖĞRETMENLER EKRANINA ULAŞILABİLİYOR MU (360 / 768 / 1280)');

const PANO_OZET = {
  ogrenci_sayisi: 40, odev_verilen_ogrenci: 31, acik_odev: 2,
  bekleyen_degerlendirme: 1, gecikmis_eksik: 3, son_gonderimler: [],
};

async function ogretmenlerYolu(genislik, sahip) {
  const s = await tarayici.newPage({ viewport: { width: genislik, height: 800 } });
  await s.route('**/rest/v1/rpc/*', (r) => {
    const uc = r.request().url().split('/').pop().split('?')[0];
    const govde =
      uc === 'ben_kimim'
        ? { id: 's1', ad: 'Buket Topuzoğlu', sahip, vekalet: false, vekil: null }
      : uc === 'ogretmen_panosu' ? PANO_OZET
      : {};
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(govde) });
  });
  await s.addInitScript((o) => localStorage.setItem('sekiz_oturum', JSON.stringify(o)),
    OTURUM.ogretmen());
  await s.goto(KOK + '/ogretmen', { waitUntil: 'networkidle' });
  await s.waitForTimeout(800);
  const olcum = await s.evaluate(() => {
    const g = [...document.querySelectorAll('a[href*="/ogretmen/ogretmenler"]')]
      .filter((e) => e.getBoundingClientRect().height > 0);
    const kok = document.documentElement;
    return {
      gorunur: g.length,
      // Dokunma hedefi: 44 px altı bir bağlantı telefonda ıskalanır.
      encokKisa: g.length ? Math.min(...g.map((e) => Math.round(e.getBoundingClientRect().height))) : 0,
      tasma: kok.scrollWidth - kok.clientWidth,
    };
  });
  await s.close();
  return olcum;
}

for (const w of [360, 768, 1280]) {
  const o = await ogretmenlerYolu(w, true);
  olc(`${w} px: sahip "Öğretmenler"e ulaşabiliyor`, o.gorunur > 0,
      `${o.gorunur} görünür bağlantı`);
  olc(`${w} px: bağlantı 44 px+`, o.encokKisa >= 44, `${o.encokKisa} px`);
  olc(`${w} px: Pano'da yatay taşma yok`, o.tasma === 0, `${o.tasma} px`);
}

for (const w of [360, 768, 1280]) {
  const o = await ogretmenlerYolu(w, false);
  olc(`${w} px: SAHİP OLMAYAN öğretmende bağlantı YOK`, o.gorunur === 0,
      `${o.gorunur} görünür bağlantı`);
}

// ---------------------------------------------------------------------------
// 7 — YAN MENÜDE ÖĞRETMENLER, AYARLAR, ÇIKIŞ: EKRANIN ALTINDA, KAYDIRMADAN
//
// Öğretmenin istekleri: önce "çok altlarda kalıyor" (grup yan menünün
// dibindeydi, menü içerikle aynı boya uzadığı için uzun sayfada sayfanın
// en sonuna düşüyordu), sonra sekmelerin altına alınınca "çok yukarda
// olmuş… ekranın altında ama kaydırmayacak şekilde". Menü artık ekran
// boyunda ve yapışkan; grup ekranın dibinde.
//
// Ölçüm içeriği bilerek uzatıyor (3000 px'lik blok): kısa bir Genel
// sayfasında eski kusur görünmezdi. İki ölçüm noktası: sayfanın başı ve
// sayfanın sonuna kaydırılmış hâli (menü yapışkan kalmalı).
// ---------------------------------------------------------------------------
console.log('\n7 — YAN MENÜ: ÖĞRETMENLER / AYARLAR / ÇIKIŞ EKRANIN ALTINDA (1280 × 800)');
{
  const s = await tarayici.newPage({ viewport: { width: 1280, height: 800 } });
  await s.route('**/rest/v1/rpc/*', (r) => {
    const uc = r.request().url().split('/').pop().split('?')[0];
    const govde =
      uc === 'ben_kimim'
        ? { id: 's1', ad: 'Buket Topuzoğlu', sahip: true, vekalet: false, vekil: null }
      : uc === 'ogretmen_panosu' ? PANO_OZET
      : {};
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(govde) });
  });
  await s.addInitScript((o) => localStorage.setItem('sekiz_oturum', JSON.stringify(o)),
    OTURUM.ogretmen());
  await s.goto(KOK + '/ogretmen', { waitUntil: 'networkidle' });
  await s.waitForTimeout(800);
  await s.evaluate(() => {
    const uzun = document.createElement('div');
    uzun.style.height = '3000px';
    document.querySelector('main').append(uzun);
  });
  const olcum = () => s.evaluate(() => {
    const aside = document.querySelector('aside');
    const bul = (sec, metin) => [...aside.querySelectorAll(sec)]
      .find((e) => e.textContent.trim() === metin)?.getBoundingClientRect();
    return {
      sayfa: document.documentElement.scrollHeight,
      ekran: window.innerHeight,
      ogel: ['Öğretmenler', 'Ayarlar', 'Çıkış'].map((m) => {
        const r = bul(m === 'Çıkış' ? 'button' : 'a', m);
        return r ? { m, ust: Math.round(r.top), alt: Math.round(r.bottom), boy: Math.round(r.height) } : { m };
      }),
    };
  });
  /* MARKA SLOGANI YAN MENÜDE — öğretmenin isteği: "Sekiz'den sonsuza
   * sloganı bir yerde yazsın." Dört yerin biri burası; menü her
   * ekranda duruyor, yani slogan markanın adının yanında kalıcı.
   *
   * ÖLÇÜM BU BÖLÜMDE, ÇÜNKÜ KENAR ÇUBUĞU GENİŞ EKRANDA ÇİZİLİYOR
   * (`lg:flex`). İlk yazımında 360 px'de koşan öğretmen bölümüne
   * konmuştu ve kırmızı yandı — ÜRÜN DOĞRUYDU, ÖLÇÜM YANLIŞ YERDEYDİ.
   * Mobil başlıkta slogan YOK ve bu bilinçli: orası dar, marka orada
   * `sade` biçimde ve adı bile yazmıyor. */
  const menuMetni = await s.evaluate(() => document.querySelector('aside')?.innerText ?? '');
  olc('marka sloganı yan menüde', menuMetni.includes("SEKİZ'den sonsuza"));

  const bas = await olcum();
  await s.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await s.waitForTimeout(200);
  const son = await olcum();
  await s.close();

  olc('içerik uzun (ölçüm anlamlı)', bas.sayfa > 2000, `${bas.sayfa} px`);
  for (const [ad, o] of [['sayfa başında', bas], ['sayfa sonunda', son]]) {
    for (const e of o.ogel) {
      olc(`${ad}: "${e.m}" kaydırmadan görünüyor`, e.alt !== undefined && e.ust >= 0 && e.alt <= o.ekran,
          `${e.ust}–${e.alt} px / ekran ${o.ekran}`);
    }
    // EKRANIN ALTINDA: Çıkış ekranın dibine 40 px'ten yakın; üç bağlantı da
    // ekranın alt yarısında (sekmelerin hemen altında DEĞİL).
    const cikis = o.ogel.find((e) => e.m === 'Çıkış');
    olc(`${ad}: "Çıkış" ekranın dibinde`, cikis.alt !== undefined && cikis.alt <= o.ekran && o.ekran - cikis.alt <= 40,
        `dibe ${o.ekran - cikis.alt} px`);
    olc(`${ad}: üçü de ekranın alt yarısında`, o.ogel.every((e) => e.ust >= o.ekran / 2),
        o.ogel.map((e) => `${e.m} ${e.ust}`).join(', '));
  }
  for (const e of bas.ogel) olc(`"${e.m}" 44 px+`, e.boy >= 44, `${e.boy} px`);
}

await tarayici.close();
console.log(`\n--- GEÇEN: ${gecen}   KALAN: ${kalan} ---`);
process.exit(kalan === 0 ? 0 : 1);
