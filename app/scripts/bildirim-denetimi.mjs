/**
 * BİLDİRİM KARTI DENETİMİ — öğrenci panosu (Chromium, taklit ortam)
 *
 *  B1. İzin DOKUNUŞ OLMADAN hiç istenmiyor (sayfa açılışında çağrı sayısı 0).
 *  B2. iOS Safari sekmesinde kurulum adımları var, "aç" düğmesi YOK.
 *  B3. Açılabilir hâlde düğme var; basınca izin isteniyor ve
 *      `push_abone_ol`a gidiyor.
 *  B4. İzin reddedilmişse düğme YOK, açıklama VAR (ölü düğme olmasın).
 *  B5. Açık hâlde "kapat" var; basınca `push_aboneligi_birak`a gidiyor.
 *  B6. Derin bağlantı `#` taşıyor — taşımasaydı 404 olurdu (ölçülüyor).
 *  B7. KVKK metninde bildirim maddesi var.
 *  B8. Kart panonun ALTINDA: ödev akışını yerinden oynatmıyor.
 *
 * BU DENETİMİN ÖLÇEMEDİĞİ: bildirimin telefona DÜŞTÜĞÜ. Konteynerde
 * gerçek push servisi ve cihaz yok. Ölçülen, kartın KARARLARI.
 *
 * ÇALIŞTIRMA: depo kökünden `http-server -p 8788 -c-1` açıkken,
 *   node app/scripts/bildirim-denetimi.mjs
 */
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

let hata = 0;
const tamam = (m) => console.log(`  ✓ ${m}`);
const bozuk = (m) => {
  hata++;
  console.log(`  ✗ ${m}`);
};

const { chromium } = await import('/opt/node22/lib/node_modules/playwright/index.mjs');
const kok = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SUNUCU = 'http://127.0.0.1:8788';
const KOK = `${SUNUCU}/yeni/#`;

const gun = (d) => {
  const t = new Date();
  t.setDate(t.getDate() + d);
  return t.toISOString().slice(0, 10);
};
const ODEV = {
  id: 'a1', baslik: 'Üslü Sayılar', aciklama: null, tur: 'test', son_tarih: gun(2),
  soru_sayisi: 20, gec_teslim: true, sik_sayisi: 5, sinif_arsiv: false, odev_yolu: null,
  gonderim: null, konu_analizi: [], cevap_anahtari: null, anahtar_yolu: null,
};

/**
 * Tarayıcıyı taklit ortamla açar.
 *
 * `pushVar:false` → `PushManager` kaldırılıyor (iOS Safari sekmesi).
 * `abone:true`    → `getSubscription` bir abonelik döndürüyor.
 * `izin`          → `Notification.permission`ın okuyacağı değer.
 *
 * `__izinCagrisi` sayacı B1'in ölçüsü: sayfa kendiliğinden izin istedi mi.
 */
async function ac({ standalone, pushVar = true, izin = 'default', abone = false, en = 390,
                    rol = 'ogrenci', sunucuAbone = null } = {}) {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: en, height: 900 } });
  p.on('pageerror', (e) => bozuk(`sayfa hatası: ${e.message}`));

  const rpcler = [];
  await p.route('**/rest/v1/rpc/*', (r) => {
    const uc = r.request().url().split('/').pop().split('?')[0];
    rpcler.push(uc);
    const govde = {
      ogrenci_odevleri: {
        ogrenci: { id: 'o1', ad: 'Ada Yıldırım', sinif: '9A', tur: 'okul' },
        odevler: [ODEV], dersler: [], okunmamis_mesaj: 0,
      },
      ogrenci_duyurulari: [],
      push_abone_ol: { abone: true },
      push_aboneligi_birak: { birakildi: true },
      // Kart cihazdaki aboneliğin KENDİNE ait olup olmadığını sunucuya
      // soruyor; taklit, fikstürdeki `abone` değerini döndürüyor.
      // `sunucuAbone`, tarayıcıdaki abonelikten AYRI: devredilmiş cihazda
      // tarayıcı "abonelik var" der ama sunucu "benim değil" der.
      push_abone_mi: { abone: sunucuAbone === null ? abone : sunucuAbone },
      ogretmen_panosu: {
        ogrenci_sayisi: 0, odev_verilen_ogrenci: 0, acik_odev: 0,
        bekleyen_degerlendirme: 0, gecikmis_eksik: 0, son_gonderimler: [],
      },
      bildirim_sayilari: { okunmamis_mesaj: 0, puan_bekleyen: 0 },
      veli_paneli: {
        ogrenci: { ad: 'Ada Yıldırım', sinif: '9A', tur: 'okul' },
        odevler: [], mesajlar: [], ogretmenler: [], okunmamis_mesaj: 0,
        odemeler: [], son_gorulme: null, genel_ortalama: null,
      },
    }[uc] ?? {};
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(govde) });
  });

  await p.addInitScript(
    ({ standalone, pushVar, izin, abone }) => {
      window.__izinCagrisi = 0;

      if (standalone !== undefined) {
        Object.defineProperty(Navigator.prototype, 'standalone', {
          get: () => standalone,
          configurable: true,
        });
      }

      if (!pushVar) {
        delete window.PushManager;
      }

      const sahteAbonelik = {
        endpoint: 'https://ornek.push/abc',
        toJSON: () => ({ keys: { p256dh: 'P', auth: 'A' } }),
        unsubscribe: () => Promise.resolve(true),
      };
      const sahteKayit = {
        scope: '/yeni/',
        pushManager: {
          getSubscription: () => Promise.resolve(abone ? sahteAbonelik : null),
          subscribe: () => Promise.resolve(sahteAbonelik),
        },
      };
      Object.defineProperty(Navigator.prototype, 'serviceWorker', {
        get: () => ({
          getRegistration: () => Promise.resolve(sahteKayit),
          register: () => Promise.resolve(sahteKayit),
          ready: Promise.resolve(sahteKayit),
          addEventListener: () => {},
        }),
        configurable: true,
      });

      // `Notification` sınıfı yerine sayaçlı bir taklit.
      window.Notification = {
        get permission() {
          return izin;
        },
        requestPermission: () => {
          window.__izinCagrisi += 1;
          return Promise.resolve(izin === 'default' ? 'granted' : izin);
        },
      };
    },
    { standalone, pushVar, izin, abone },
  );

  await p.addInitScript((rol) =>
    localStorage.setItem(
      'sekiz_oturum',
      JSON.stringify({
        rol,
        token: 't'.repeat(64),
        ogrenci: { id: 'o1', ad: 'Ada Yıldırım', tur: 'okul', sinif: '9A' },
      }),
    ),
    rol,
  );

  await p.goto(`${KOK}/${rol}`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(600);
  return { b, p, rpcler };
}

const kart = (p) => p.locator('div').filter({ has: p.getByRole('heading', { name: 'Bildirimler', level: 2 }) }).last();

// ---------------------------------------------------------------------------
console.log('\nB1 — İZİN DOKUNUŞ OLMADAN İSTENMİYOR');
{
  const { b, p } = await ac({ standalone: undefined });
  const sayi = await p.evaluate(() => window.__izinCagrisi);
  (sayi === 0 ? tamam : bozuk)(`sayfa açılışında izin çağrısı: ${sayi} (0 olmalı)`);
  await b.close();
}

// ---------------------------------------------------------------------------
console.log('\nB2 — iOS SAFARİ SEKMESİ: ÖNCE ANA EKRANA EKLE');
{
  const { b, p } = await ac({ standalone: false, pushVar: false });
  const k = kart(p);
  ((await k.count()) > 0 ? tamam : bozuk)('kart görünüyor');
  const m = (await k.count()) ? await k.innerText() : '';
  (/ana ekrana eklenmiş uygulamada çalışır/.test(m) ? tamam : bozuk)('kurulum gerekçesi yazılı');
  (/Ana Ekrana Ekle/.test(m) ? tamam : bozuk)('kurulum adımları görünüyor');
  ((await p.getByRole('button', { name: 'Bildirimleri aç' }).count()) === 0 ? tamam : bozuk)(
    'çalışmayacak "aç" düğmesi GÖSTERİLMİYOR',
  );
  await b.close();
}

// ---------------------------------------------------------------------------
console.log('\nB3 — AÇMA AKIŞI');
{
  const { b, p, rpcler } = await ac({ standalone: undefined, izin: 'default' });
  const dugme = p.getByRole('button', { name: 'Bildirimleri aç' });
  ((await dugme.count()) === 1 ? tamam : bozuk)('"Bildirimleri aç" düğmesi var');

  const m = await kart(p).innerText();
  // Neye izin verildiği SAYILIYOR; belirsiz söz izin koparmak olurdu.
  for (const [r, ad] of [
    [/Yeni ödev verildiğinde/, 'yeni ödev'],
    [/son tarih yaklaştığında/, 'son tarih'],
    [/puanın verildiğinde/, 'puan'],
    [/mesaj ya da duyuru/, 'mesaj ve duyuru'],
  ]) (r.test(m) ? tamam : bozuk)(`ne geleceği yazılı: ${ad}`);

  await dugme.click();
  await p.waitForTimeout(700);
  const sayi = await p.evaluate(() => window.__izinCagrisi);
  (sayi === 1 ? tamam : bozuk)(`dokunuşla izin istendi (çağrı: ${sayi})`);
  (rpcler.includes('push_abone_ol') ? tamam : bozuk)('push_abone_ol çağrıldı');
  ((await p.getByRole('button', { name: 'Bildirimleri kapat' }).count()) === 1 ? tamam : bozuk)(
    'açıldıktan sonra kapatma düğmesi geliyor',
  );
  await b.close();
}

// ---------------------------------------------------------------------------
console.log('\nB4 — REDDEDİLMİŞ İZİN: ÖLÜ DÜĞME YOK');
{
  const { b, p } = await ac({ standalone: undefined, izin: 'denied' });
  const m = await kart(p).innerText();
  (/daha önce reddedilmiş/.test(m) ? tamam : bozuk)('durum açıkça yazılı');
  (/ayarlarından/.test(m) ? tamam : bozuk)('ne yapılacağı söyleniyor');
  ((await p.getByRole('button', { name: 'Bildirimleri aç' }).count()) === 0 ? tamam : bozuk)(
    'basılınca hiçbir şey olmayacak düğme yok',
  );
  await b.close();
}

// ---------------------------------------------------------------------------
console.log('\nB5 — KAPATMA AKIŞI');
{
  const { b, p, rpcler } = await ac({ standalone: undefined, izin: 'granted', abone: true });
  const m = await kart(p).innerText();
  (/Bu cihazda bildirimler açık/.test(m) ? tamam : bozuk)('açık olduğu yazılı');
  const dugme = p.getByRole('button', { name: 'Bildirimleri kapat' });
  ((await dugme.count()) === 1 ? tamam : bozuk)('kapatma düğmesi var');
  await dugme.click();
  await p.waitForTimeout(700);
  (rpcler.includes('push_aboneligi_birak') ? tamam : bozuk)('push_aboneligi_birak çağrıldı');
  ((await p.getByRole('button', { name: 'Bildirimleri aç' }).count()) === 1 ? tamam : bozuk)(
    'kapandıktan sonra tekrar açılabiliyor',
  );
  await b.close();
}

// ---------------------------------------------------------------------------
console.log('\nB6 — DERİN BAĞLANTI `#` TAŞIYOR (404 provası)');
{
  const sw = await readFile(join(kok, 'yeni', 'sw.js'), 'utf8');
  (/new URL\('#'\s*\+\s*yol/.test(sw) ? tamam : bozuk)("sw.js adresi '#' ile kuruyor");

  // GERÇEK ÖLÇÜM: '#'siz adres sunucuda yok, '#'li adres uygulamaya düşüyor.
  const hashsiz = await fetch(`${SUNUCU}/yeni/ogrenci/odev/5`).then((r) => r.status);
  (hashsiz === 404 ? tamam : bozuk)(`'#'siz derin adres ${hashsiz} veriyor (404 bekleniyor)`);
  const hashli = await fetch(`${SUNUCU}/yeni/`).then((r) => r.status);
  (hashli === 200 ? tamam : bozuk)(`'#'li adresin sunucuya giden kısmı ${hashli}`);
}

// ---------------------------------------------------------------------------
console.log('\nB7 — KVKK METNİNDE BİLDİRİM MADDESİ');
{
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto(`${SUNUCU}/yeni/aydinlatma/`, { waitUntil: 'networkidle' });
  const m = await p.innerText('body');
  (/cihazın bildirim adresi/.test(m) ? tamam : bozuk)('hangi veri işleniyor yazılı');
  (/Veliye bildirim gönderilmesi: yalnız öğretmenin/.test(m) ? tamam : bozuk)('veli kapsamı ayrıca yazılı');
  (/Öğretmene bildirim gönderilmesi/.test(m) ? tamam : bozuk)('öğretmen kapsamı yazılı');
  (/öğrencinin adı bildirimde yer almaz/.test(m) ? tamam : bozuk)('adın konmadığı yazılı');
  (/Mesajların kendisi hiçbir bildirimde yer almaz/.test(m) ? tamam : bozuk)('mesaj metninin konmadığı yazılı');
  (/kişinin kendi açmasıyla başlar/.test(m) ? tamam : bozuk)('onamın kişiye ait olduğu yazılı');
  (/reklam amacıyla kullanılmaz/.test(m) ? tamam : bozuk)('reklam dışlanmış');
  await b.close();
}

// ---------------------------------------------------------------------------
console.log('\nB8 — KART PANONUN ALTINDA');
{
  const { b, p } = await ac({ standalone: undefined });
  const sira = await p.evaluate(() => {
    const baslik = [...document.querySelectorAll('h2')].find(
      (h) => h.textContent?.trim() === 'Bildirimler',
    );
    const metin = (t) => [...document.querySelectorAll('p')].find((e) => e.textContent?.trim() === t);
    const once = (a, b2) =>
      !!a && !!b2 && !!(a.compareDocumentPosition(b2) & Node.DOCUMENT_POSITION_FOLLOWING);
    return {
      yaklasanOnce: once(metin('Yaklaşan ödev'), baslik),
      var: !!baslik,
    };
  });
  (sira.var ? tamam : bozuk)('kart panoda');
  (sira.yaklasanOnce ? tamam : bozuk)('"Yaklaşan ödev" karttan ÖNCE — ödev akışı yerinde');

  const tasma = await p.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  (tasma <= 0 ? tamam : bozuk)(`390px: yatay taşma ${tasma} px`);
  await b.close();
}

// ---------------------------------------------------------------------------
console.log('\nB9 — VELİ PANOSU (0095)');
{
  const { b, p } = await ac({ standalone: undefined, rol: 'veli' });
  const k = kart(p);
  ((await k.count()) > 0 ? tamam : bozuk)('kart veli panosunda da var');
  const m = (await k.count()) ? await k.innerText() : '';

  // DİL: veliye "siz". Tek metin iki role verilseydi burada senli bir
  // cümle kalırdı.
  (/telefonunuza haber düşer/.test(m) ? tamam : bozuk)('veliye "siz" diliyle yazıyor');
  (/\bsana\b|\bdene\b|\bokuyabilirsin\b/.test(m) ? bozuk : tamam)('senli cümle kalmamış');

  // KAPSAM: veliye YALNIZ mesaj gidiyor. Öğrencinin beş olayını veli
  // ekranına yazmak, gelmeyecek bildirimler için söz vermek olurdu.
  (/Öğretmen size mesaj yazdığında/.test(m) ? tamam : bozuk)('kapsam: yalnız öğretmen mesajı');
  (/Yeni ödev verildiğinde/.test(m) ? bozuk : tamam)('öğrencinin olayları veliye SÖZ VERİLMİYOR');
  (/bildirimde görünmez/.test(m) ? tamam : bozuk)('mesaj metninin gelmeyeceği yazılı');

  ((await p.getByRole('button', { name: 'Bildirimleri aç' }).count()) === 1 ? tamam : bozuk)(
    'veli de açabiliyor',
  );
  await b.close();
}

// ---------------------------------------------------------------------------
console.log('\nB10 — DEVREDİLMİŞ CİHAZDA KART YALAN SÖYLEMİYOR (0095)');
{
  // Bir tarayıcı bir origin için TEK abonelik tutabilir. Aynı telefonda
  // önce öğrenci, sonra veli giriş yaparsa kayıt veliye geçer; tarayıcı
  // hâlâ "abonelik var" der ama o abonelik artık ötekinin.
  //
  // Sunucuya sorulmasaydı kart "bildirimler açık" derdi, hiçbir bildirim
  // gelmezdi ve kimse sebebini anlamazdı.
  const { b, p, rpcler } = await ac({
    standalone: undefined, izin: 'granted', abone: true, sunucuAbone: false,
  });
  (rpcler.includes('push_abone_mi') ? tamam : bozuk)('kart sunucuya soruyor');
  ((await p.getByRole('button', { name: 'Bildirimleri aç' }).count()) === 1 ? tamam : bozuk)(
    'sunucu "benim değil" deyince kart KAPALI gösteriyor',
  );
  ((await p.getByRole('button', { name: 'Bildirimleri kapat' }).count()) === 0 ? tamam : bozuk)(
    '"açık" yalanı ekranda yok',
  );
  await b.close();
}

// Sunucu "benim" dediğinde açık gösteriyor — B10'un karşı kutbu, yoksa
// yukarıdaki kapı her şeye "kapalı" diyen bir kartla da geçerdi.
{
  const { b, p, rpcler } = await ac({
    standalone: undefined, izin: 'granted', abone: true, sunucuAbone: true,
  });
  (rpcler.includes('push_abone_mi') ? tamam : bozuk)('bu durumda da soruyor');
  ((await p.getByRole('button', { name: 'Bildirimleri kapat' }).count()) === 1 ? tamam : bozuk)(
    'sunucu "benim" deyince AÇIK gösteriyor',
  );
  await b.close();
}

// ---------------------------------------------------------------------------
console.log('\nB11 — ÖĞRETMEN PANOSU (0096)');
{
  const { b, p } = await ac({ standalone: undefined, rol: 'ogretmen' });
  const k = kart(p);
  ((await k.count()) > 0 ? tamam : bozuk)('kart öğretmen panosunda da var');
  const m = (await k.count()) ? await k.innerText() : '';

  // KAPSAM: öğretmene YALNIZ gelen mesaj. Öğrencinin ya da velinin
  // kapsamını buraya yazmak, gelmeyecek bildirimler için söz vermek olurdu.
  (/Bir öğrenci ya da veli size mesaj yazdığında/.test(m) ? tamam : bozuk)(
    'kapsam: gelen mesaj',
  );
  (/Yeni ödev verildiğinde/.test(m) ? bozuk : tamam)('öğrencinin olayları söz verilmiyor');

  // AD DA MESAJ DA GÖRÜNMEYECEK — öğretmenin kendi kararı. Kartın bunu
  // ÖNCEDEN söylemesi gerekiyor, yoksa "kimden geldiğini neden
  // görmüyorum" diye aranır.
  (/Kimden geldiği ve mesajın kendisi bildirimde görünmez/.test(m) ? tamam : bozuk)(
    'ad ve metnin görünmeyeceği önden söyleniyor',
  );
  (/\bsana\b|\bokuyabilirsin\b/.test(m) ? bozuk : tamam)('senli cümle yok');

  ((await p.getByRole('button', { name: 'Bildirimleri aç' }).count()) === 1 ? tamam : bozuk)(
    'öğretmen de açabiliyor',
  );
  await b.close();
}

// ---------------------------------------------------------------------------
console.log('\nB12 — HER OLAY KENDİ ETİKETİNİ ALIYOR (0097)');
{
  /*
   * CANLIDA YAŞANAN KUSUR. Etiket `yol` iken bütün mesaj bildirimleri
   * aynı etiketi taşıyordu ve ikincisi birincinin üstüne SESSİZCE
   * yazılıyordu: bir süpürme üç bildirim gönderdi, öğretmen bir tane
   * gördü ve "bildirim gelmedi" dedi.
   *
   * Servis işçisi gerçek bir worker'da koşturulamadığı için kaynağı
   * sayfaya yükleyip `push` olayı taklit ediliyor; `showNotification`
   * yakalanıyor. Ölçülen şey kaynak metni değil, DAVRANIŞ.
   */
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto(`${SUNUCU}/yeni/`, { waitUntil: 'domcontentloaded' });
  const swKaynak = await readFile(join(kok, 'yeni', 'sw.js'), 'utf8');

  const sonuc = await p.evaluate(async (kaynak) => {
    const yakalanan = [];
    // Servis işçisi kapsamının taklidi.
    self.registration = {
      showNotification: (baslik, ayar) => {
        yakalanan.push({ baslik, tag: ayar.tag, renotify: ayar.renotify });
        return Promise.resolve();
      },
      getNotifications: async () => yakalanan,
    };
    self.clients = { claim: async () => {}, matchAll: async () => [] };
    self.skipWaiting = () => {};
    new Function(kaynak)();

    const durt = async (yuk) => {
      const ev = new Event('push');
      ev.data = { json: () => yuk };
      const bekleyen = [];
      ev.waitUntil = (s) => bekleyen.push(s);
      self.dispatchEvent(ev);
      await Promise.all(bekleyen);
    };

    // AYNI YOL, FARKLI İKİ OLAY — tam olarak canlıda olan şey.
    await durt({ baslik: 'Yeni mesaj var', metin: 'a', yol: '/ogretmen/mesajlar',
                 tur: 'mesaj', kaynak: 'olay-1' });
    await durt({ baslik: 'Yeni mesaj var', metin: 'b', yol: '/ogretmen/mesajlar',
                 tur: 'mesaj', kaynak: 'olay-2' });
    // Kaynağı olmayan yük: yutulmamalı, yine benzersiz olmalı.
    await durt({ baslik: 'Duyuru', metin: 'c', yol: '/ogrenci' });
    await durt({ baslik: 'Duyuru', metin: 'd', yol: '/ogrenci' });

    return yakalanan;
  }, swKaynak);

  (sonuc.length === 4 ? tamam : bozuk)(`dört olay da gösterildi (${sonuc.length})`);
  const etiketler = new Set(sonuc.map((x) => x.tag));
  (etiketler.size === 4 ? tamam : bozuk)(
    `dört ayrı etiket üretildi (${etiketler.size}) — ikincisi birincinin üstüne yazmıyor`,
  );
  (sonuc.every((x) => x.renotify === true) ? tamam : bozuk)('renotify açık (sessiz değişim yok)');
  (sonuc.every((x) => !String(x.tag).startsWith('/')) ? tamam : bozuk)(
    'etiket YOL değil (paylaşılan değer kullanılmıyor)',
  );
  await b.close();
}

console.log(hata === 0 ? '\n→ BİLDİRİM DENETİMİ GEÇTİ' : `\n→ ${hata} KUSUR`);
process.exit(hata === 0 ? 0 : 1);
