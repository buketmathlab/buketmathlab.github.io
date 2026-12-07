/**
 * INSTAGRAM TANITIMI İÇİN EKRAN GÖRÜNTÜLERİ
 *
 * Öğretmenin isteği: SEKİZ'in Instagram tanıtımı için GERÇEK arayüzden
 * ekran görüntüleri — ve gerçek öğrenci/veli/not verisi kesinlikle
 * görünmesin (KVKK).
 *
 * GERÇEK VERİ HİÇBİR KOŞULDA KULLANILMAZ VE DEMO VERİ HİÇBİR YERE
 * YAZILMAZ. Uygulama gerçek sunucuya hiç bağlanmıyor: bütün RPC
 * çağrıları burada kesilip aşağıdaki KURGUSAL veriyle cevaplanıyor.
 * Supabase'e giden karşılanmamış her istek SAYILIYOR ve bir tane bile
 * çıkarsa betik çöküyor — "bağlanmadı" bir iddia değil, ölçüm.
 *
 * Canlı veritabanına demo sınıf eklemenin görsel bir kazancı olmazdı:
 * ekranda görünen piksel aynı. Bedeli ise demo öğrencilerin müdür
 * ekranlarına, proje raporuna ve okul bilgilendirme sayılarına
 * karışması olurdu. `tanitim-gorselleri.mjs` da yıllardır bu yolla
 * çekiyor; bu betik onun deseninin aynısı.
 *
 * BU BETİK UYGULAMA KODU DEĞİL, ÇEKİM ARACI. Bileşenlere, stillere,
 * migration'lara dokunmuyor.
 *
 * ÇALIŞTIRMA (depo kökünden):
 *   npm --prefix app run build
 *   setsid npx --prefix app http-server -c-1 -p 8788 . >/tmp/hs.log 2>&1 &
 *   node app/scripts/instagram-ekranlar.mjs
 *
 * Çıktı: instagram-ekranlar/NN-*.png — 1170×2532 (390×844 @3x).
 */
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { mkdir, rm } from 'node:fs/promises';

const KOK = new URL('../../instagram-ekranlar/', import.meta.url);
const ADRES = 'http://127.0.0.1:8788/yeni/';

const GENISLIK = 390;
const YUKSEKLIK = 844;
const OLCEK = 3;

/* ===========================================================================
   KURGUSAL VERİ — "Demo 10C"
   Adlar öğretmenin verdiği kurgusal adlar. Hiçbiri gerçek bir öğrenciye,
   veliye ya da nota karşılık gelmiyor.
   =========================================================================== */

/**
 * Tarihler ÇEKİM ANINA göreli.
 *
 * `tanitim-gorselleri.mjs`te ölçülmüş bir ders: sabit tarih yazılınca
 * ekran görüntüsünde "87 gün kaldı" çıkıyordu — etiketleri uygulama
 * gerçek saate göre hesaplıyor. Göreli üretince görüntü "2 gün kaldı"
 * diyor ve donmuş bir resimde bu kalıcı olarak makul kalıyor.
 */
const bugun = new Date();
const gun = (f) => new Date(bugun.getTime() + f * 86400000).toISOString().slice(0, 10);
const an = (f) => new Date(bugun.getTime() + f * 3600000).toISOString();

const SINIF = { id: 'c1', ad: 'Demo 10C' };
const OGRETMEN_ADI = 'Buket Öğretmen';

const DENIZ = 'Deniz A.';
const ECE = 'Ece K.';
const MERT = 'Mert Y.';
const ZEYNEP = 'Zeynep S.';

const TEST_ADI = 'Trigonometri Testi';
const ACIK_ADI = 'Trigonometri – Açık Uçlu';

/** Testin cevap anahtarı — teslim sonrası ekranda öğrencinin cevabıyla
 *  yan yana gösteriliyor. */
const ANAHTAR = {
  1: 'C', 2: 'A', 3: 'D', 4: 'B', 5: 'E',
  6: 'A', 7: 'C', 8: 'B', 9: 'D', 10: 'E',
};

/** Deniz'in cevapları: 4 ve 9 yanlış → 8 doğru, 80 puan. */
const DENIZ_CEVAPLAR = {
  1: 'C', 2: 'A', 3: 'D', 4: 'E', 5: 'E',
  6: 'A', 7: 'C', 8: 'B', 9: 'A', 10: 'E',
};

/**
 * SIRALAMA ÖNEMLİ: EN ÇOK EKSİK OLAN KONU EN ÜSTTE.
 *
 * Ekran bunu açıkça yazıyor ("En çok eksik olan konu en üstte") ve
 * sunucu listeyi o sırayla gönderiyor. İlk fikstürde en İYİ konu en
 * üstteydi; ekran kendi cümlesiyle çelişiyordu ve öğrenci ekranında
 * Ewalu "en çok Trigonometrik Oranlar konusunda takılmışsın" diyordu —
 * oysa o konu 15/16'ydı. Uydurma veri, ürünü yanlış gösteriyordu.
 */
const KONU_DOKUMU = [
  { konu: 'Birim Çember', toplam: 3, dogru: 2, yanlis: 1, bos: 0 },
  { konu: 'Trigonometrik Fonksiyonlar', toplam: 3, dogru: 2, yanlis: 1, bos: 0 },
  { konu: 'Trigonometrik Oranlar', toplam: 4, dogru: 4, yanlis: 0, bos: 0 },
];

/* ---------- ÖĞRENCİ (Deniz) ---------- */

/** Ödev bekliyor: teslim ekranı çözüm yükleme hâlinde açılsın. */
const ODEV_BEKLIYOR = {
  id: 'd1',
  baslik: TEST_ADI,
  aciklama: 'Birim çember ve temel trigonometrik oranlar.',
  tur: 'test',
  son_tarih: gun(2),
  soru_sayisi: 10,
  gec_teslim: true,
  sik_sayisi: 5,
  sinif_arsiv: false,
  odev_yolu: 'odev/d1.pdf',
  gonderim: null,
  konu_analizi: [],
  cevap_anahtari: null,
  anahtar_yolu: null,
};

/** Aynı ödevin PUANLANMIŞ hâli: puan + açılan cevap anahtarı. */
const ODEV_PUANLANDI = {
  ...ODEV_BEKLIYOR,
  son_tarih: gun(-2),
  gonderim: {
    id: 'g1',
    zaman: an(-50),
    durum: 'onaylandi',
    dogru: 8,
    yanlis: 2,
    bos: 0,
    puan: 80,
    ogretmen_puan: null,
    ogretmen_yorum: null,
    cevaplar: DENIZ_CEVAPLAR,
    gecikmeli: false,
  },
  konu_analizi: KONU_DOKUMU,
  cevap_anahtari: ANAHTAR,
  anahtar_yolu: 'anahtar/d1.pdf',
};

/**
 * GEÇMİŞ, PUANLANMIŞ BİR ÖDEV — panonun "Son puanın" kartı için.
 *
 * İlk çekimde öğrenci panosunda "Henüz puanlanmış ödevin yok." yazan
 * BOŞ DURUM vardı; ürün yeni kurulmuş gibi görünüyordu. Fikstürde
 * yalnız bekleyen ödevler olduğu için ekran doğruyu söylüyordu —
 * eksik olan veriydi.
 */
const ODEV_GECMIS = {
  id: 'd0',
  baslik: 'Açılar ve Yönlü Açılar',
  aciklama: null,
  tur: 'test',
  son_tarih: gun(-9),
  soru_sayisi: 10,
  gec_teslim: false,
  sik_sayisi: 5,
  sinif_arsiv: false,
  odev_yolu: 'odev/d0.pdf',
  gonderim: {
    id: 'g0', zaman: an(-220), durum: 'onaylandi',
    dogru: 9, yanlis: 1, bos: 0, puan: 90,
    ogretmen_puan: null, ogretmen_yorum: null,
    cevaplar: ANAHTAR, gecikmeli: false,
  },
  konu_analizi: [{ konu: 'Trigonometrik Oranlar', toplam: 10, dogru: 9, yanlis: 1, bos: 0 }],
  cevap_anahtari: ANAHTAR,
  anahtar_yolu: 'anahtar/d0.pdf',
};

const ODEV_ACIK = {
  id: 'd2',
  baslik: ACIK_ADI,
  aciklama: 'Çözümlerinizi adım adım yazın.',
  tur: 'acik',
  son_tarih: gun(5),
  soru_sayisi: null,
  gec_teslim: true,
  sik_sayisi: 4,
  sinif_arsiv: false,
  odev_yolu: 'odev/d2.pdf',
  gonderim: null,
  konu_analizi: [],
  cevap_anahtari: null,
  anahtar_yolu: null,
};

const ogrenciOdevleri = (odevler) => ({
  ogrenci: { id: 'o1', ad: DENIZ, sinif: SINIF.ad, tur: 'okul' },
  okunmamis_mesaj: 1,
  dersler: [],
  odevler,
});

/* ---------- ÖĞRETMEN ---------- */

const OGRETMEN_PANOSU = {
  ogrenci_sayisi: 24,
  odev_verilen_ogrenci: 24,
  acik_odev: 2,
  bekleyen_degerlendirme: 1,
  gecikmis_eksik: 1,
  son_gonderimler: [
    { ogrenci: DENIZ, odev: TEST_ADI, puan: 80, zaman: an(-2), gecikmeli: false },
    { ogrenci: ECE, odev: TEST_ADI, puan: 90, zaman: an(-4), gecikmeli: false },
    { ogrenci: MERT, odev: TEST_ADI, puan: null, zaman: an(-7), gecikmeli: false },
    { ogrenci: ECE, odev: ACIK_ADI, puan: 85, zaman: an(-26), gecikmeli: false },
  ],
};

/** Teslim panosu: yapan / yapmayan / puan bir arada. */
const ODEV_GONDERIMLERI = {
  odev: {
    id: 'd1',
    baslik: TEST_ADI,
    tur: 'test',
    sinif: SINIF.ad,
    son_tarih: gun(-2),
    soru_sayisi: 10,
    gec_teslim: true,
    yayinda: true,
  },
  ozet: { mevcut: 4, gonderen: 3, gecikmeli: 0, puan_bekleyen: 1 },
  konu_ozeti: KONU_DOKUMU,
  satirlar: [
    {
      ogrenci_id: 'o1', ogrenci: DENIZ, gonderim_id: 'g1', gonderdi: true,
      zaman: an(-50), gecikmeli: false, durum: 'onaylandi',
      dogru: 8, yanlis: 2, bos: 0, puan: 80,
      ogretmen_puan: null, ogretmen_yorum: null,
      yanlis_sorular: [4, 9], bos_sorular: [], foto_var: true,
    },
    {
      ogrenci_id: 'o2', ogrenci: ECE, gonderim_id: 'g2', gonderdi: true,
      zaman: an(-72), gecikmeli: false, durum: 'onaylandi',
      dogru: 9, yanlis: 1, bos: 0, puan: 90,
      ogretmen_puan: null, ogretmen_yorum: null,
      yanlis_sorular: [7], bos_sorular: [], foto_var: true,
    },
    {
      ogrenci_id: 'o3', ogrenci: MERT, gonderim_id: 'g3', gonderdi: true,
      zaman: an(-7), gecikmeli: false, durum: 'incelemede',
      dogru: null, yanlis: null, bos: null, puan: null,
      ogretmen_puan: null, ogretmen_yorum: null,
      yanlis_sorular: [], bos_sorular: [], foto_var: true,
    },
    {
      ogrenci_id: 'o4', ogrenci: ZEYNEP, gonderim_id: null, gonderdi: false,
      zaman: null, gecikmeli: false, durum: null,
      dogru: null, yanlis: null, bos: null, puan: null,
      ogretmen_puan: null, ogretmen_yorum: null,
      yanlis_sorular: [], bos_sorular: [], foto_var: false,
    },
  ],
};

const kova = (ek) => ({
  odev_sayisi: 2, test_sayisi: 1, gonderim: 3, ortalama: 85,
  konular: [
    { konu: 'Birim Çember', toplam: 12, dogru: 7, oran: 58, durum: 'calisilmali' },
    { konu: 'Trigonometrik Fonksiyonlar', toplam: 12, dogru: 9, oran: 75, durum: 'orta' },
    { konu: 'Trigonometrik Oranlar', toplam: 16, dogru: 15, oran: 94, durum: 'iyi' },
  ],
  ...ek,
});

const SINIF_ANALIZI = {
  sinif: SINIF,
  aralik: { baslangic: gun(-30), bitis: gun(0), varsayilan: true },
  esikler: { iyi: 85, calisilmali: 60, en_az_soru: 5 },
  mevcut: 4,
  haftalar: [
    kova({ baslangic: gun(-14), bitis: gun(-8) }),
    kova({ baslangic: gun(-7), bitis: gun(-1) }),
  ],
  aylar: [kova({ ay: gun(0).slice(0, 7) })],
  ozet: kova({
    iyi: ['Trigonometrik Oranlar'],
    calisilmali: ['Birim Çember'],
    en_eksik_uc: ['Birim Çember', 'Trigonometrik Fonksiyonlar'],
  }),
};

/**
 * Panonun "Okulun genel durumu" bölümü.
 *
 * İLK ÇEKİMDE BU BOŞTU ve bölüm başlıkla birlikte yarım kâğıt kadar boş
 * yer bırakıyordu — ekran "dolu ve düzgün" görünmüyordu. Fikstür `null`
 * bırakılınca ekran çökmüyor ama seyrek kalıyor; gözle bakılmasaydı
 * kapılardan geçip Instagram'a öyle giderdi.
 */
const OKUL_GENELI = {
  yil_baslangici: gun(-98),
  okul: {
    sinif_sayisi: 6, ogrenci_sayisi: 142, odev_sayisi: 38,
    soru_toplami: 1240, soru_sayisiz: 0, gonderim_orani: 91, ortalama: 83.4,
  },
  seviyeler: [],
  siniflar: [
    { id: 'c1', ad: SINIF.ad, seviye: 10, ogrenci_sayisi: 24, odev_sayisi: 8, soru_toplami: 210, gonderim_orani: 94, ortalama: 85.2 },
    { id: 'c2', ad: 'Demo 10D', seviye: 10, ogrenci_sayisi: 23, odev_sayisi: 8, soru_toplami: 198, gonderim_orani: 90, ortalama: 81.7 },
    { id: 'c3', ad: 'Demo 11A', seviye: 11, ogrenci_sayisi: 26, odev_sayisi: 7, soru_toplami: 224, gonderim_orani: 88, ortalama: 79.9 },
  ],
  aylar: [],
};

/* ---------- VELİ (Deniz'in velisi) ---------- */

const VELI_PANELI = {
  ogrenci: { ad: DENIZ, sinif: SINIF.ad, tur: 'okul' },
  genel_ortalama: 82.5,
  okunmamis_mesaj: 1,
  son_gorulme: an(-3),
  odemeler: [],
  mesajlar: [
    {
      kimden: 'ogretmen',
      metin: 'Deniz trigonometride istikrarlı ilerliyor; birim çemberi biraz daha çalışalım.',
      zaman: an(-26),
    },
  ],
  odevler: [
    {
      baslik: TEST_ADI,
      son_tarih: gun(-2),
      olusturma: gun(-9),
      gonderildi: true,
      gonderim_zamani: an(-50),
      puan: 80,
      durum: 'onaylandi',
      konu_analizi: KONU_DOKUMU,
      yanlis_sorular: [4, 9],
      bos_sorular: [],
    },
    {
      baslik: ACIK_ADI,
      son_tarih: gun(5),
      olusturma: gun(-1),
      gonderildi: false,
      gonderim_zamani: null,
      puan: null,
      durum: null,
      konu_analizi: [],
      yanlis_sorular: [],
      bos_sorular: [],
    },
  ],
};

/* ---------- ÖĞRENCİNİN KONU KARNESİ ---------- */

const KENDI_KARNEM = {
  kapsam: { ad: DENIZ, sinif: SINIF.ad },
  odev_sayisi: 5,
  genel_ortalama: 82.5,
  // En çok eksik olan en üstte (yukarıdaki KONU_DOKUMU ile aynı gerekçe).
  konular: [
    { konu: 'Birim Çember', toplam: 12, dogru: 7, yanlis: 4, bos: 1 },
    { konu: 'Trigonometrik Fonksiyonlar', toplam: 12, dogru: 9, yanlis: 3, bos: 0 },
    { konu: 'Trigonometrik Oranlar', toplam: 16, dogru: 15, yanlis: 1, bos: 0 },
  ],
  gelisim: [
    { odev: 'Açılar ve Yönlü Açılar', tarih: gun(-30), tur: 'test', deger: 68 },
    { odev: 'Birim Çember — alıştırma', tarih: gun(-20), tur: 'test', deger: 74 },
    { odev: ACIK_ADI, tarih: gun(-9), tur: 'acik', deger: 85 },
    { odev: TEST_ADI, tarih: gun(-2), tur: 'test', deger: 80 },
  ],
};

/* ---------- KABUĞUN KENDİ UÇLARI ----------
   Taklit edilmeyen bir uçta `{}` dönmek ekranı ÇÖKERTİYOR: dizi bekleyen
   yerlere nesne düşüyor. Bu liste `veli-cizelgesi-denetimi.mjs`te
   ölçülerek çıkarılmıştı; buraya olduğu gibi alındı. */
const KABUK = {
  ben_kimim: { id: 's1', ad: OGRETMEN_ADI, sahip: true, vekalet: false, vekil: null },
  anket_durumu: { acik: false },
  bildirim_sayilari: { okunmamis_mesaj: 1, puan_bekleyen: 1 },
  siniflar_listesi: [{
    id: SINIF.id, ad: SINIF.ad, seviye: 10, sube: 'C',
    ozel: false, arsiv: false, ogrenci_sayisi: 4,
  }],
  ogrenciler_listesi: { toplam: 0, sayfa: 1, boyut: 25, kayitlar: [] },
  ogrenci_duyurulari: [],
  ewalu_mesajlari: [],
  yazisma_listesi: { kanal: 'veli', toplam_okunmamis: 0, gruplar: [] },
  konu_onerileri: [],
  /* Sayfa sınırı: uç `{sayfa, tum_sayfalar}` döndürüyor (0078).
     Yedek uç `odev_sayfa_siniri` düz sayı. İkisi de verilmezse ekran
     "en fazla 1 sayfa" diyor; tanıtımda üç sayfalık bir çözüm daha
     gerçekçi. */
  odev_sayfa_kurali: { sayfa: 3, tum_sayfalar: 3 },
  odev_sayfa_siniri: 3,
};

/* ===========================================================================
   ÇEKİM
   =========================================================================== */

const OGRETMEN = { rol: 'ogretmen', token: 'g'.repeat(64) };
const OGRENCI = {
  rol: 'ogrenci', token: 'o'.repeat(64),
  ogrenci: { id: 'o1', ad: DENIZ, sinif: SINIF.ad, tur: 'okul' },
};
const VELI = {
  rol: 'veli', token: 'v'.repeat(64),
  ogrenci: { id: 'o1', ad: DENIZ, sinif: SINIF.ad, tur: 'okul' },
};

/**
 * EKRANI BOZUK ÇEKMENİN SESSİZ OLMASINI ENGELLEYEN LİSTE.
 *
 * Bu işin kusuru gürültüsüz: yüklenme iskeleti, boş durum ya da hata
 * kutusu taşıyan bir görüntü "çekildi" diye geçer ve Instagram'a öyle
 * gider. Aşağıdakilerden biri ekranda görünürse betik DURUYOR.
 */
const KUSUR_IZLERI = [
  'Yüklenemedi',
  'bir şeyler ters gitti',
  'Tekrar dene',
  'bulunamadı',
  'Henüz ödev yok',
  'Hiç öğrenci yok',
  'Henüz puanlanmış ödevin yok',
  /* FORM DOĞRULAMA HATALARI DA KUSUR.
     Cevap anahtarı ekranının ilk çekiminde form ilerlememişti ve
     görüntüde kırmızı "En az bir sınıf seçin." yazıyordu. Beklenen
     metin kapısı bunu yakalamadı, çünkü aradığım ifade önceki adımda
     da geçiyordu. Tanıtım görselinde kırmızı hata kabul edilemez. */
  'En az bir sınıf seçin',
  'Bu alan zorunlu',
  'Geçerli bir',
];

await rm(KOK, { recursive: true, force: true });
await mkdir(KOK, { recursive: true });

/* TARAYICININ KENDİ ARAYÜZÜ DE TÜRKÇE OLMALI.
   Dosya seçme alanları tarayıcının yerel metnini basıyor ve ilk
   çekimde cevap anahtarı ekranında "Choose File / No file chosen"
   yazıyordu. Sayfanın `locale`i bunu değiştirmiyor; bu metin tarayıcı
   arayüzünden geliyor ve yalnız başlatma bayrağıyla ayarlanıyor.
   Türkçe bir ürünün tanıtımında İngilizce düğme kabul edilemez. */
const tarayici = await chromium.launch({ args: ['--lang=tr-TR'] });
const ozet = [];

/**
 * @param {string} dosya   çıktı adı
 * @param {string} yol     uygulama içi rota (# sonrası)
 * @param {object} oturum  localStorage'a yazılacak oturum
 * @param {object} secenek { uclar, bekle, kaydir, hazirla }
 */
async function cek(dosya, yol, oturum, secenek = {}) {
  const { uclar = {}, bekle = [], kaydir = 0, hazirla = null, odakla = null } = secenek;
  /* TÜRKÇE YEREL AYAR ŞART. İlk çekimde son tarih "12/14/2026" diye
     Amerikan biçiminde çıktı — tarayıcının varsayılan yereli öyle.
     Ürün Türkçe; tanıtım görselinde Amerikan tarihi ürünü yabancı
     gösterir. Saat dilimi de İstanbul: "5 Aralık 16:50" gibi saatler
     öğretmenin gördüğüyle aynı olsun. */
  const sayfa = await tarayici.newPage({
    viewport: { width: GENISLIK, height: YUKSEKLIK },
    deviceScaleFactor: OLCEK,
    locale: 'tr-TR',
    timezoneId: 'Europe/Istanbul',
  });

  /* GERÇEK SUNUCUYA SIFIR İSTEK — VE BU ÖLÇÜLÜYOR.
     Playwright yönlendirmeleri kayıt sırasının TERSİNDEN eşleştiriyor:
     önce yakalayıcı, sonra RPC yolu kaydediliyor. RPC istekleri sahte
     cevabı alıyor; Supabase'e giden başka her istek yakalayıcıya düşüp
     iptal ediliyor ve sayılıyor. */
  let sahte = 0;
  let kacak = 0;
  await sayfa.route('**/*supabase.co/**', async (r) => { kacak += 1; await r.abort(); });
  await sayfa.route('**/rest/v1/rpc/*', async (r) => {
    const uc = r.request().url().split('/').pop().split('?')[0];
    sahte += 1;
    const govde = uc in uclar ? uclar[uc] : (uc in KABUK ? KABUK[uc] : {});
    await r.fulfill({
      status: 200, contentType: 'application/json', body: JSON.stringify(govde),
    });
  });

  await sayfa.addInitScript((o) => {
    localStorage.setItem('sekiz_oturum', JSON.stringify(o));
  }, oturum);

  await sayfa.goto(ADRES + '#' + yol, { waitUntil: 'networkidle' });
  await sayfa.waitForTimeout(1200);

  if (hazirla) {
    await hazirla(sayfa);
    await sayfa.waitForTimeout(600);
    /* FORM DOLDURMAK SAYFAYI KAYDIRIYOR: odaklanan alan görünür alana
       çekiliyor ve üstteki başlık kırpılmış kalıyordu. Kendi kadrajı
       olmayan ekranlar başa döndürülüyor. */
    if (!odakla && !kaydir) {
      await sayfa.evaluate(() => window.scrollTo(0, 0));
      await sayfa.waitForTimeout(300);
    }
  }
  /**
   * `odakla`: verilen metni taşıyan öğe çerçevenin ALTINA hizalanacak
   * şekilde kaydırır — yani onun ÜSTÜNDEKİ her şey kadraja girer.
   *
   * Gerekçesi ölçümle çıktı: teslim panosunun ilk çekiminde kadraja
   * yalnız özet ve konu dökümü giriyordu; öğretmenin asıl istediği
   * "kim yaptı, kim yapmadı, kaç puan" listesi çerçevenin altında
   * kalmıştı. Liste ekranda vardı — kapılar da geçmişti — ama
   * GÖRÜNTÜDE yoktu.
   */
  if (odakla) {
    const kaydirildi = await sayfa.evaluate((t) => {
      /* GÖRÜNMEYEN EŞLEŞME TUZAĞI: ilk yazımda metni taşıyan SON öğe
         alınıyordu ve o öğe gizli olunca dikdörtgeni 0×0 geliyordu;
         hesap eksiye düşüp sayfa hiç kaymıyordu — kadraj sessizce
         yanlış kalıyordu. Artık yalnız GÖRÜNEN eşleşmeler sayılıyor
         ve en alttaki seçiliyor. */
      const gorunur = [...document.querySelectorAll('body *')]
        .filter((x) => x.textContent?.includes(t))
        .map((x) => x.getBoundingClientRect())
        .filter((r) => r.height > 0 && r.width > 0);
      if (gorunur.length === 0) return -1;
      const alt = Math.max(...gorunur.map((r) => r.bottom));
      // 110 px: alt sekme çubuğu listenin son satırını örtmesin.
      const y = Math.max(0, alt + window.scrollY - window.innerHeight + 110);
      window.scrollTo(0, y);
      return y;
    }, odakla);
    if (kaydirildi < 0) {
      throw new Error(`${dosya}: odak metni ekranda görünmüyor — "${odakla}".`);
    }
    await sayfa.waitForTimeout(400);
  }
  if (kaydir) {
    await sayfa.evaluate((y) => window.scrollTo(0, y), kaydir);
    await sayfa.waitForTimeout(400);
  }

  const metin = await sayfa.evaluate(() => document.body.innerText);

  // DOKUM=04 gibi: o ekranın metnini dök. Kadrajı ayarlarken bölüm
  // sırasını görmek için; çekimi etkilemiyor.
  if (process.env.DOKUM && dosya.startsWith(process.env.DOKUM)) {
    console.log(`\n----- ${dosya} -----\n${metin}\n-----\n`);
  }

  for (const iz of KUSUR_IZLERI) {
    if (metin.includes(iz)) {
      throw new Error(`${dosya}: ekranda kusur izi var — "${iz}". Fikstür eksik olabilir.`);
    }
  }
  for (const b of bekle) {
    if (!metin.includes(b)) {
      throw new Error(`${dosya}: beklenen içerik ekranda yok — "${b}".`);
    }
  }

  const cikti = new URL(dosya, KOK);
  await sayfa.screenshot({ path: cikti.pathname, type: 'png' });
  const png = await sayfa.screenshot({ type: 'png' });
  await sayfa.close();

  if (kacak > 0) throw new Error(`${dosya}: Supabase'e karşılanmamış ${kacak} istek gitti!`);
  if (sahte === 0) throw new Error(`${dosya}: hiç veri çağrısı olmadı — ekran boş olabilir.`);

  // PNG başlığından gerçek ölçü (IHDR: 16. bayttan itibaren iki 32-bit sayı).
  const en = png.readUInt32BE(16);
  const boy = png.readUInt32BE(20);
  if (en !== GENISLIK * OLCEK || boy !== YUKSEKLIK * OLCEK) {
    throw new Error(`${dosya}: beklenmeyen ölçü ${en}×${boy}`);
  }

  ozet.push({ dosya, en, boy, kb: Math.round(png.length / 1024), sahte });
  console.log(`  ✓ ${dosya.padEnd(32)} ${en}×${boy}  ${String(Math.round(png.length / 1024)).padStart(4)} KB`);
}

console.log('--- ÖĞRETMEN ---');
await cek('01-ogretmen-ana-sayfa.png', '/ogretmen', OGRETMEN, {
  uclar: { ogretmen_panosu: OGRETMEN_PANOSU, okul_geneli: OKUL_GENELI },
  bekle: [DENIZ, ECE, SINIF.ad],
});

/** Ödev sihirbazının 1. adımını eksiksiz doldurur.
 *  SINIF SEÇMEK ŞART: seçilmezse "Devam" ilerlemiyor ve ekranda kırmızı
 *  "En az bir sınıf seçin." kalıyor — ilk çekimde tam bu oldu. */
const formuDoldur = async (s) => {
  await s.getByLabel('Başlık').fill(TEST_ADI);
  /* Sınıf bir ONAY KUTUSU (etiketin içinde), düğme değil; üstelik
     görsel olarak "+" rozetinin altında kalıyor ve normal tıklama
     "+ işareti tıklamayı engelliyor" diye zaman aşımına uğruyor.
     `force` ile doğrudan işaretleniyor — ölçülen şey formun ilerlemesi,
     rozetin tıklanabilirliği değil. */
  await s.getByRole('checkbox', { name: new RegExp(SINIF.ad) })
    .first().check({ force: true });
  await s.getByRole('textbox', { name: /Son tarih/ }).fill(gun(7));
  await s.getByLabel('Soru sayısı').fill('10');

  /* FORM GERÇEKTEN DOLDU MU — KAYNAĞINDAN ÖLÇÜLÜYOR.
     Girdi alanlarının DEĞERİ `innerText`e girmiyor, yani "ekranda
     başlık yazıyor mu" diye bakan bir kapı boş formu da onaylardı;
     nitekim ilk denemede kapı yanlış yerden baktı ve kırmızı yandı —
     ürün doğruydu, ölçüm yanlıştı. */
  const baslik = await s.getByLabel('Başlık').inputValue();
  if (baslik !== TEST_ADI) throw new Error(`form boş kaldı — başlık: "${baslik}"`);
};

await cek('02-ogretmen-odev-olustur.png', '/ogretmen/odevler/yeni', OGRETMEN, {
  bekle: ['Başlık', 'Son tarih', 'Soru sayısı', SINIF.ad],
  hazirla: formuDoldur,
});

/**
 * CEVAP ANAHTARI — SİHİRBAZIN 3. ADIMI, 2. ADIMI DEĞİL.
 *
 * 2. adım (Dosyalar) anahtarın PDF'ini yüklediğimiz yer ve ilk çekim
 * oradan alınmıştı; ama o ekranda iki tane TARAYICIYA AİT dosya seçme
 * alanı var ve kaptaki Chromium'da Türkçe dil paketi olmadığı için
 * "Choose File / No file chosen" yazıyor. Bu metin uygulamadan değil
 * tarayıcıdan geliyor; uygulama koduna dokunmadan düzeltilemez ve
 * Türkçe bir ürünün tanıtımında İngilizce düğme kabul edilemez.
 * (Öğretmenin kendi telefonunda Türkçe çıkar — kusur üründe değil,
 * çekim ortamında.)
 *
 * 3. adım anahtarın KENDİSİ: her sorunun şıkkı tek tek görünüyor,
 * tamamı Türkçe ve anlatmak istenen şeyi daha iyi gösteriyor.
 */
await cek('03-ogretmen-cevap-anahtari.png', '/ogretmen/odevler/yeni', OGRETMEN, {
  bekle: ['Cevap anahtarı'],
  hazirla: async (s) => {
    await formuDoldur(s);
    await s.getByRole('button', { name: 'Devam' }).first().click();
    await s.waitForTimeout(400);
    await s.getByRole('button', { name: 'Anahtarı elle gireceğim' }).click();
    await s.waitForTimeout(400);
    /* ANAHTAR DOLDURULUYOR. Boş bırakılınca ekranın tepesinde kehribar
       renkli "0/10 cevap girildi · 10 eksik" uyarısı duruyordu —
       tanıtım görseli ürünü yarım bırakılmış gibi gösterirdi. */
    for (const [no, sik] of Object.entries(ANAHTAR)) {
      await s.getByRole('button', { name: `${no}. soru, ${sik} şıkkı` }).click();
    }
  },
});

await cek('04-ogretmen-teslim-panosu.png', '/ogretmen/odevler/d1/gonderimler', OGRETMEN, {
  uclar: { odev_gonderimleri: ODEV_GONDERIMLERI },
  bekle: [DENIZ, ECE, MERT, ZEYNEP],
  /* Ekranın sırası: özet → konu dökümü → puan verme → GÖNDERMEYENLER →
     GÖNDERENLER. Öğretmenin istediği "yapan / yapmayan / puan" bu son
     iki bölüm; kadraj listenin sonundaki Ece'ye hizalanınca ikisi de
     ve puanlar çerçeveye giriyor. */
  odakla: ECE,
});

console.log('--- ÖĞRENCİ ---');
await cek('05-ogrenci-ana-sayfa.png', '/ogrenci', OGRENCI, {
  uclar: { ogrenci_odevleri: ogrenciOdevleri([ODEV_BEKLIYOR, ODEV_ACIK, ODEV_GECMIS]) },
  bekle: [TEST_ADI, '90'],
});

/**
 * ÇÖZÜM FOTOĞRAFI YÜKLEME — EKRANIN ALT YARISI.
 *
 * İlk çekimde kadraja yalnız cevap kâğıdı (A–E ızgarası) girmişti;
 * öğretmenin istediği "çözüm fotoğrafı yükleme" bölümü çerçevenin
 * altında kalıyordu. Kadraj "Ödevi gönder"e hizalandı: çözüm
 * sayfaları alanı, dürüstlük taahhüdü ve gönder düğmesi bir arada.
 *
 * Cevap kâğıdı da DOLDURULUYOR: boş bırakılınca ekranın tepesinde
 * "0/10 soru işaretlendi" yazıyordu ve ödev hiç başlanmamış gibi
 * duruyordu.
 */
await cek('06-ogrenci-cozum-yukleme.png', '/ogrenci/odev/d1', OGRENCI, {
  uclar: { ogrenci_odevleri: ogrenciOdevleri([ODEV_BEKLIYOR, ODEV_ACIK]) },
  bekle: ['Çözüm sayfaları', 'Ödevi gönder'],
  hazirla: async (s) => {
    for (const [no, sik] of Object.entries(DENIZ_CEVAPLAR)) {
      await s.getByRole('button', { name: `${no}. soru, ${sik} şıkkı` }).click();
    }
  },
  odakla: 'Ödevi gönder',
});

await cek('07-ogrenci-puan-ve-anahtar.png', '/ogrenci/odev/d1', OGRENCI, {
  uclar: { ogrenci_odevleri: ogrenciOdevleri([ODEV_PUANLANDI, ODEV_ACIK]) },
  bekle: ['80'],
});

/**
 * AÇILAN CEVAP ANAHTARI — AYRI EKRAN, ÇÜNKÜ AYNI KADRAJA SIĞMIYOR.
 *
 * Öğretmen 7. ekranda "puan VE açılan cevap anahtarı" istedi. İkisi
 * ekranda alt alta iki ayrı kart: puan kartı en üstte, anahtar
 * karşılaştırması en altta. Tek çerçeveye sıkıştırmak ikisini de
 * yarım gösterirdi; puan kendi ekranında, anahtar burada.
 *
 * Anahtar YALNIZ TESLİMDEN SONRA açılıyor (Kural 6 / Part XXI) —
 * bu ekran o kuralın görsel kanıtı.
 */
await cek('12-ogrenci-acilan-cevap-anahtari.png', '/ogrenci/odev/d1', OGRENCI, {
  uclar: { ogrenci_odevleri: ogrenciOdevleri([ODEV_PUANLANDI, ODEV_ACIK]) },
  bekle: ['doğrusu'],
  odakla: 'Çözümlü anahtarı aç',
});

console.log('--- VELİ ---');
await cek('08-veli-ana-sayfa.png', '/veli', VELI, {
  uclar: { veli_paneli: VELI_PANELI },
  bekle: [DENIZ],
});

await cek('09-veli-odev-detay.png', '/veli/odevler', VELI, {
  uclar: { veli_paneli: VELI_PANELI },
  bekle: [TEST_ADI],
});

console.log('--- KONU / PERFORMANS ---');
await cek('10-ogretmen-sinif-analizi.png', `/ogretmen/siniflar/${SINIF.id}/analiz`, OGRETMEN, {
  uclar: { sinif_analizi: SINIF_ANALIZI },
  bekle: ['Birim Çember', 'ödev analizi'],
  /* Ekranın tepesinde "Dönem seçin" tarih formu var ve o iki alan
     tarayıcının kendi tarih denetimi: kaptaki Chromium'da "mm/dd/yyyy"
     yazıyor (uygulamadan değil tarayıcıdan gelen metin). Hem onu
     kadrajdan çıkarmak hem de öğretmenin istediği KONU ANALİZİNİ
     göstermek için sayfa analize kaydırılıyor. */
  kaydir: 560,
});

await cek('11-ogrenci-konularim.png', '/ogrenci/konularim', OGRENCI, {
  uclar: { kendi_karnem: KENDI_KARNEM, ogrenci_odevleri: ogrenciOdevleri([ODEV_PUANLANDI]) },
  bekle: ['Birim Çember'],
});

await tarayici.close();
console.log(`\n${ozet.length} ekran hazır — kurgusal veriyle, gerçek sunucuya sıfır istek.`);
