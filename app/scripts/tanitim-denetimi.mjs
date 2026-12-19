/**
 * Tanıtım sayfası denetimi (Faz 9).
 *
 * BU DENETİMİN ASIL İŞİ: sayfanın KENDİ İDDİALARINI ölçmek.
 *
 * Tanıtım sayfası okuyucusuna üç somut söz veriyor — "bu sayfa hiçbir
 * çerez kullanmıyor", "ziyaretçi takibi yapmıyor", "veritabanına hiçbir
 * istek göndermiyor". Bunlar pazarlama cümlesi değil, ölçülebilir
 * iddialar. Ölçülmeyen bir gizlilik iddiası, iddia değil temennidir.
 *
 * Ayrıca video: giriş ekranındaki kural burada da geçerli — 2,5 MB'lik
 * dosya sayfa açılışında İNMEMELİ.
 *
 * ÇALIŞTIRMA (depo kökünden):
 *   npm --prefix app run build
 *   setsid npx --prefix app http-server -p 8788 -s . > /tmp/hs.log 2>&1 < /dev/null &
 *   node app/scripts/tanitim-denetimi.mjs
 */
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';

const TANITIM = 'http://127.0.0.1:8788/yeni/tanitim/';
const GIRIS = 'http://127.0.0.1:8788/yeni/';

let olcum = 0;
let kusur = 0;

/**
 * Türkçe farkında küçültme — VE BU BİR ÖZENTİ DEĞİL, ÖLÇÜLMÜŞ BİR TUZAK.
 *
 * Sayfa bazı etiketleri CSS `text-transform: uppercase` ile çiziyor ve
 * `innerText` DÖNÜŞMÜŞ hâli döndürüyor: "Matematik Öğretmeni" ekrana
 * "MATEMATİK ÖĞRETMENİ" olarak geliyor.
 *
 * JavaScript'in `/…/i` bayrağı basit kıvrım (simple case folding)
 * kullanıyor ve U+0130 (İ) için 'i' karşılığı YOK. Yani
 * `/matematik öğretmeni/i` bu metinle EŞLEŞMİYOR — ölçüm sessizce
 * "cümle sayfada yok" diyor. Bu tuzak bu turda gerçekten yakalandı;
 * 0024'te `toLowerCase()`'in "ALİ"yi birleşen noktalı `ali̇` yapması da
 * aynı ailedendi.
 *
 * `toLocaleLowerCase('tr')` doğru dönüşümü yapıyor (İ → i, I → ı).
 * Büyük/küçük harfe duyarsız arama BU fonksiyondan geçirilerek
 * yapılıyor, `/…/i` ile değil.
 */
function kucult(s) {
  return s.toLocaleLowerCase('tr');
}

function bak(baslik, kosul, ayrinti = '') {
  olcum += 1;
  if (kosul) {
    console.log(`  ✓ ${baslik}${ayrinti ? ' — ' + ayrinti : ''}`);
  } else {
    kusur += 1;
    console.log(`  ✗ ${baslik}${ayrinti ? ' — ' + ayrinti : ''}`);
  }
}

const tarayici = await chromium.launch();

/* ============================================================
   1 — GİZLİLİK İDDİALARI
   ============================================================ */
console.log('\n1. Sayfanın kendi gizlilik iddiaları');
{
  const baglam = await tarayici.newContext();
  const sayfa = await baglam.newPage();

  const disIstekler = [];
  sayfa.on('request', (r) => {
    const u = new URL(r.url());
    if (u.hostname !== '127.0.0.1' && u.protocol !== 'data:') disIstekler.push(r.url());
  });

  await sayfa.goto(TANITIM, { waitUntil: 'networkidle' });
  await sayfa.waitForTimeout(800);

  bak(
    'Üçüncü tarafa hiç istek gitmiyor',
    disIstekler.length === 0,
    disIstekler.length ? disIstekler.join(', ') : '0 dış istek',
  );

  const supabase = disIstekler.filter((u) => /supabase/.test(u));
  bak('Veritabanına hiç istek gitmiyor', supabase.length === 0, `${supabase.length} istek`);

  const cerezler = await baglam.cookies();
  bak('Hiç çerez yazılmıyor', cerezler.length === 0, `${cerezler.length} çerez`);

  const depolama = await sayfa.evaluate(() => ({
    local: localStorage.length,
    session: sessionStorage.length,
  }));
  bak(
    'localStorage / sessionStorage boş',
    depolama.local === 0 && depolama.session === 0,
    `local=${depolama.local} session=${depolama.session}`,
  );

  await baglam.close();
}

/* ============================================================
   2 — VİDEO AÇILIŞTA İNMİYOR
   ============================================================ */
console.log('\n2. Video yükü');
{
  const sayfa = await tarayici.newPage();
  const videoIstekleri = [];
  sayfa.on('request', (r) => {
    if (/\.mp4/.test(r.url())) videoIstekleri.push(r.url());
  });

  await sayfa.goto(TANITIM, { waitUntil: 'networkidle' });
  await sayfa.waitForTimeout(1200);

  bak(
    'Sayfa açılışında .mp4 indirilmiyor',
    videoIstekleri.length === 0,
    `${videoIstekleri.length} istek`,
  );

  const preload = await sayfa.getAttribute('video', 'preload');
  bak('video preload="none"', preload === 'none', `preload=${preload}`);

  await sayfa.close();
}

/* ============================================================
   3 — TAŞMA VE DOKUNMA HEDEFLERİ
   ============================================================ */
console.log('\n3. Üç genişlikte taşma, dokunma hedefi, görsel alt metni');
for (const genislik of [360, 768, 1280]) {
  const sayfa = await tarayici.newPage({ viewport: { width: genislik, height: 900 } });
  await sayfa.goto(TANITIM, { waitUntil: 'networkidle' });
  await sayfa.waitForTimeout(600);

  const olcumler = await sayfa.evaluate(() => {
    const tasma = document.documentElement.scrollWidth - document.documentElement.clientWidth;

    // Görünür ve dokunulabilir her öğe 44 px'i geçmeli.
    //
    // ATLAMA BAĞLANTISI HARİÇ — ve bu bir muafiyet değil, ayrı bir ölçüm.
    // "İçeriğe geç" bağlantısı `sr-only` ile 1×1 px'e indirilmiş: gözle
    // görünmüyor, yalnız klavyeyle odaklanınca açılıyor. Gizli hâlinin
    // yüksekliğini dokunma hedefi diye ölçmek yanlış soruyu sormak olurdu;
    // doğru soru "odaklanınca 44 px oluyor mu" ve o aşağıda ayrıca
    // ölçülüyor. Kalıp genel: 1×1 px'e sıkıştırılmış öğeler görsel değil.
    const kucuk = [];
    for (const el of document.querySelectorAll('a[href], button')) {
      if (!el.checkVisibility()) continue;
      const k = el.getBoundingClientRect();
      if (k.width <= 1 && k.height <= 1) continue;
      if (k.height < 44) kucuk.push((el.textContent || '').trim().slice(0, 30) + ` (${Math.round(k.height)}px)`);
    }

    // Her görselin anlamlı bir alt metni olmalı; dekoratif olanlar
    // aria-hidden ile zaten ağaçtan çıkmış oluyor.
    const altsiz = [];
    for (const img of document.querySelectorAll('img')) {
      if (img.closest('[aria-hidden="true"]')) continue;
      if (!img.getAttribute('alt')?.trim()) altsiz.push(img.getAttribute('src'));
    }

    const basliklar = [...document.querySelectorAll('h1, h2, h3')].map((h) => h.tagName);

    return { tasma, kucuk, altsiz, basliklar };
  });

  bak(`${genislik}px yatay taşma 0`, olcumler.tasma === 0, `${olcumler.tasma}px`);
  bak(
    `${genislik}px 44px altı dokunma hedefi yok`,
    olcumler.kucuk.length === 0,
    olcumler.kucuk.join(' · ') || '0 öğe',
  );
  bak(
    `${genislik}px alt metni olmayan görsel yok`,
    olcumler.altsiz.length === 0,
    olcumler.altsiz.join(', ') || '0 görsel',
  );

  if (genislik === 360) {
    const h1 = olcumler.basliklar.filter((t) => t === 'H1').length;
    bak('Sayfada tam bir h1 var', h1 === 1, `${h1} adet`);

    // ATLAMA BAĞLANTISI — yukarıda ölçümden çıkarılan öğenin ASIL testi.
    // Klavyeyle sekmelendiğinde görünür ve tıklanabilir olmalı; olmazsa
    // klavye kullanan biri her seferinde üst çubuğu geçmek zorunda kalır.
    await sayfa.keyboard.press('Tab');
    const atlama = await sayfa.evaluate(() => {
      const el = document.activeElement;
      const k = el.getBoundingClientRect();
      return { metin: (el.textContent || '').trim(), en: k.width, boy: k.height };
    });
    bak(
      'Atlama bağlantısı odaklanınca açılıyor',
      atlama.metin === 'İçeriğe geç' && atlama.boy >= 44 && atlama.en > 1,
      `${atlama.metin} · ${Math.round(atlama.en)}×${Math.round(atlama.boy)}px`,
    );
  }

  await sayfa.close();
}

/* ============================================================
   4 — EKRAN GÖRÜNTÜLERİ GERÇEKTEN YÜKLENİYOR
   ============================================================ */
console.log('\n4. Ekran görüntüleri');
{
  const sayfa = await tarayici.newPage({ viewport: { width: 768, height: 900 } });
  const bozuk = [];
  sayfa.on('response', (r) => {
    if (/tanitim-ekranlar/.test(r.url()) && r.status() >= 400) bozuk.push(r.url());
  });

  await sayfa.goto(TANITIM, { waitUntil: 'networkidle' });
  // Görseller lazy: hepsi görünene kadar sayfayı gez.
  await sayfa.evaluate(async () => {
    for (const img of document.querySelectorAll('img[loading="lazy"]')) {
      img.scrollIntoView();
      await new Promise((r) => setTimeout(r, 250));
    }
  });
  await sayfa.waitForTimeout(800);

  const durum = await sayfa.evaluate(() =>
    [...document.querySelectorAll('img[src*="tanitim-ekranlar"]')].map((i) => ({
      src: i.getAttribute('src'),
      yuklendi: i.complete && i.naturalWidth > 0,
      en: i.naturalWidth,
      boy: i.naturalHeight,
      // Yer tutucu ölçüsü gerçek ölçüyle aynı mı: değilse metin zıplar.
      bildirilenEn: Number(i.getAttribute('width')),
      bildirilenBoy: Number(i.getAttribute('height')),
    })),
  );

  bak(
    'Altı ekran görüntüsü de sayfada',
    durum.length === 6,
    `${durum.length} görsel`,
  );
  bak('Hiçbiri 404 değil', bozuk.length === 0, bozuk.join(', ') || '0 hata');
  for (const g of durum) {
    const ad = g.src.split('/').pop();
    bak(`${ad} yüklendi`, g.yuklendi, `${g.en}×${g.boy}`);
    bak(
      `${ad} bildirilen ölçü gerçek ölçüyle aynı`,
      g.en === g.bildirilenEn && g.boy === g.bildirilenBoy,
      `bildirilen ${g.bildirilenEn}×${g.bildirilenBoy}`,
    );
  }

  await sayfa.close();
}

/* ============================================================
   5 — İDDİA DENETİMİ: SAYFA ÜRÜNÜN YAPMADIĞI BİR ŞEYİ SÖYLEMİYOR
   ============================================================ */
console.log('\n5. Metindeki iddialar');
{
  const sayfa = await tarayici.newPage();
  await sayfa.goto(TANITIM, { waitUntil: 'networkidle' });
  const metin = (await sayfa.locator('body').innerText()).replace(/\s+/g, ' ');

  /* BULUNMASI GEREKENLER — ürünün gerçek güvenceleri metinde duruyor mu.
   *
   * BU LİSTE BU TURDA YENİLENDİ ve gevşetilmedi. Öğretmenin yeni brief'i
   * savunmacı/olumsuz cümleleri yasakladığı için eski dört desen artık
   * sayfada olmayan cümleleri arıyordu ("…erişemez", "…öğretmende kalır").
   * Her birinin OLUMLU KİPTEKİ karşılığı aşağıda duruyor; yani ölçülen
   * güvence aynı, aranan cümle değişti.
   *
   *   eski: "Ödevini teslim etmeden cevap anahtarına erişemez"
   *   yeni: "Teslimden sonra açılan çözümler"          (Kural 6 / Part XXI)
   *
   *   eski: "son değerlendirme öğretmen tarafından yapılır"
   *   yeni: "Açık uçlu ödevlerde pedagojik değerlendirme kontrolü" (Kural 5)
   */
  /* KURAL 6 GÜVENCESİ — ÖLÇÜM YİNE TAŞINDI, İDDİA AYNI VE DAHA AÇIK.
   * Öğretmen cümleyi genişletti: artık yalnız "ne zaman açılıyor"u
   * değil, NİÇİN açıldığını da söylüyor. Desen iki yarıyı birden
   * arıyor — "önce kapalı" ve "hemen sonra açık" — çünkü kuralın özü
   * o ikisinin BİRLİKTE doğru olması. */
  bak(
    'anahtarın yalnız teslimden sonra açıldığı yazıyor',
    /ödev tesliminden önce erişime kapalıdır/.test(metin) &&
      /teslimin hemen ardından açıl/.test(metin),
  );
  bak(
    'açık uçluda son puanı öğretmenin verdiği yazıyor',
    /nihai puan öğretmen tarafından verilir/.test(metin),
  );
  /* ⚠ TEST PUANLAMA ÖLÇÜMÜ BU TURDA KALDIRILDI — öğretmenin kararı.
   *
   * Eskiden burada "Test türündeki ödevler, önceden belirlenmiş kurallar
   * doğrultusunda sistem tarafından otomatik olarak değerlendirilir."
   * cümlesi ölçülüyordu. Öğretmen "Değerlendirme, öğrenmeyi görünür
   * kılar." bölümünü komple kaldırttı; cümleyi ayrıca sordum, "Kalksın"
   * dedi.
   *
   * KURAL 5 GÜVENCESİ KALKMADI — ölçüldü ve HEMEN AŞAĞIDA duruyor:
   * "nihai puan öğretmen tarafından verilir" (Öğretmen bölümünde).
   * Yani puanlamayı kimin yaptığı sayfada yazılı ve kilitli. Kalkan tek
   * şey, testin SABİT KURALLARLA puanlandığının yazılı olması. */
  bak(
    'çözüm fotoğrafının zorunlu olduğu yazıyor (0078: her sayfa)',
    /eksik sayfayla teslim tamamlanmaz/.test(metin),
  );
  /* Bu bir süsleme değil, ÖLÇÜLMÜŞ bir sınır: `kendi_karnem` ve
   * `veli_paneli` sınıf ortalamasını, sıralamayı ve başka öğrencinin
   * verisini bilerek döndürmüyor (0026/0029) — testleri de bunu
   * doğruluyor. Sayfa o sınırı söylüyor; denetim söylediğini ölçüyor. */
  bak(
    'kıyaslama olmadığı yazıyor',
    /başka öğrencilerin puanları veya sıralamaları gösterilmez/.test(metin),
  );
  /* ⚠ "8 RAKAMI" ÖLÇÜMÜ BU TURDA KALDIRILDI — VE BU BİR KAYIP.
   *
   * Eskiden burada şu ölçüm vardı:
   *   bak('8 → sonsuzluk bağı 8 RAKAMI üzerinden kuruluyor', /8 rakam/…)
   *
   * Öğretmen felsefe bölümünün GÖVDESİNİ tamamen kaldırttı ("altındaki
   * yazı tamamen çıksın"). "8 rakamından alır" cümlesi o gövdedeydi ve
   * sayfada başka hiçbir yerde geçmiyor — yani ölçümün TAŞINACAK BİR
   * YERİ YOK.
   *
   * Vurgu cümlesindeki "8'in kesintisiz akışı" zaten AYRI bir ölçümle
   * kilitli (aşağıda, "felsefe vurgu cümlesi yerinde"). Aynı dizeyi
   * ikinci bir ad altında ölçmek sayıyı şişirir, güvenceyi artırmaz —
   * geçen tur bir ölçümü tam bu sebeple taşımak yerine kaldırmıştım.
   *
   * KAYBOLAN: "bağ SAYI üzerinden anlatılıyor" iddiasının ölçülmesi.
   * DURAN: `8 şeklinden|şeklinden alır`, `yan yat`,
   * `sonsuzluk işareti|sembolü` yasakları aynen yerinde — şekil
   * üzerinden bir bağ sessizce geri gelemez. Ayrıca yeni başlık
   * ("SEKİZ ismini matematiğin sonsuzluk düşüncesinden alır.") bölüm
   * sıra listesinde birebir ölçülüyor, yani ismin arkasındaki bağın
   * sayfada durduğu hâlâ kilitli. */
  /* GELECEK VİZYONU HÂLÂ SAYFADA — AMA ARTIK AYRI BİR BÖLÜM DEĞİL.
   * "SEKİZ gelişmeye devam ediyor." başlığı bu turda kalktı; içeriği
   * birleşik bölümün üçüncü paragrafına girdi. Ölçüm o paragrafın
   * çekirdek ifadesine TAŞINDI — iddia aynı: sayfa ürünün gelişmeye
   * devam edeceğini söylüyor mu. */
  bak(
    'gelecek vizyonu sayfada',
    /sürekli gelişmeye, büyümeye devam edecek dinamik bir yapıdır/.test(metin),
  );

  /* "SEKİZ NEDEN VAR?" BÖLÜMÜ KALKTI — ÖLÇÜM SİLİNMEDİ, TERSİNE ÇEVRİLDİ.
   *
   * Bir tur önce bölümün VARLIĞI ölçülüyordu (brief'in maddesiydi);
   * öğretmen sayfayı canlıda okuyup "tamamen çıkar" dedi. Ölçümü
   * kaldırmak yerine yönünü çevirmek, bölümün sessizce geri gelmesini
   * de engelliyor — geri alma kanıtı bunu ayrıca gösteriyor. */
  /* KALKAN BEŞ BAŞLIK — ÖLÇÜMLER SİLİNMEDİ, YÖNÜ ÇEVRİLDİ.
   *
   * Bu sayfanın kurulu deseni: öğretmen bir bölümü kaldırttığında
   * ölçümü silmek yerine tersine çeviriyoruz. Böylece bölüm sessizce
   * geri gelemez ve geri alma kanıtı her birini tek tek gösterebiliyor.
   *
   * Beşi de öğretmenin açık kararı; ikisi bu turda birleşerek
   * ("Öğretmen Deneyimiyle Şekillenen, Sürekli Gelişen Platform"),
   * üçü tamamen kalkarak, biri de sloganına indirgenerek çıktı. */
  const kalkanBasliklar = [
    ['SEKİZ neden var?', /SEKİZ neden var/],
    ['Bir öğretmenin sınıf deneyiminden doğdu.', /Bir öğretmenin sınıf deneyiminden doğdu/],
    ['SEKİZ gelişmeye devam ediyor.', /SEKİZ gelişmeye devam ediyor/],
    ['Sonuç, öğrenmenin bir sonraki adımını gösterir.', /Sonuç, öğrenmenin bir sonraki adımını/],
    ['Değerlendirme, öğrenmeyi görünür kılar.', /Değerlendirme, öğrenmeyi görünür kılar/],
    ['Puanın ötesinde, gelişim.', /Puanın ötesinde, gelişim/],
  ];
  for (const [ad, kalip] of kalkanBasliklar) {
    bak(`kalkan başlık geri gelmemiş: "${ad}"`, !kalip.test(metin));
  }

  /* BİRLEŞİK BÖLÜM — ÖĞRETMENİN METNİ, BİREBİR.
   * Üç paragrafın her birinden bir çekirdek ifade ölçülüyor: bir metin
   * turunda paragraf kaybolması sessiz olur, üçü ayrı ayrı kilitli. */
  bak(
    'birleşik bölüm başlığı öğretmenin yazdığı gibi',
    /Öğretmen Deneyimiyle Şekillenen, Sürekli Gelişen Platform/.test(metin),
  );
  /* 1. PARAGRAFIN SONU SADELEŞTİ — ÖĞRETMENİN KARARI, İKİ YÖNLÜ KİLİT.
   *
   * Eski hâli: "…karşılaştığı DOĞRUDAN ihtiyaçlara yanıt vermek üzere
   * SIFIRDAN tasarlandı." Öğretmen iki vurguyu da attırdı.
   *
   * Ölçüm iki yönlü: yeni cümle var VE atılan iki kelime geri gelmemiş.
   * Yalnız yeniyi aramak yetmezdi — "sıfırdan" geri konsa bile eşleşme
   * bozulur, ama bunu açıkça söyleyen bir satır olsun. */
  bak(
    'birleşik bölüm 1. paragraf: ihtiyaçlara yanıt vermek üzere tasarlandı',
    /karşılaştığı ihtiyaçlara yanıt vermek üzere tasarlandı/.test(metin),
  );
  bak(
    'birleşik bölüm 1. paragraf: "doğrudan" ve "sıfırdan" geri gelmemiş',
    !/doğrudan ihtiyaçlara/.test(metin) && !/sıfırdan tasarlandı/.test(metin),
  );
  bak(
    'birleşik bölüm 2. paragraf: kendi ritmiyle tamamlar',
    /eksiklerini kendi ritmiyle tamamlar/.test(metin),
  );
  /* KÜNYE SATIRI HERO'DAN KALKTI — İKİ YÖNLÜ KİLİT.
   *
   * Bir tur önce hero'da "Fikir, pedagojik tasarım ve yazılım
   * geliştirme" duruyordu ve VARLIĞI ölçülüyordu; öğretmen bu turda
   * kaldırılmasını istedi.
   *
   * Ölçüm silinmedi, TERSİNE ÇEVRİLDİ ve ikiye ayrıldı: hero'da
   * olmadığı VE künye bölümünde durduğu ayrı ayrı ölçülüyor. Yalnız
   * "hero'da yok" ölçseydik cümle sayfadan tamamen silinebilirdi;
   * yalnız "künyede var" ölçseydik hero'ya geri gelebilirdi. */
  const heroMetni = await sayfa.evaluate(
    () => (document.querySelector('main section')?.innerText ?? '').replace(/\s+/g, ' '),
  );
  bak(
    'hero künye satırı KALKTI',
    heroMetni.length > 0 && !/Fikir, pedagojik tasarım/.test(heroMetni),
    `${heroMetni.length} karakter`,
  );
  bak(
    'aynı cümle künye bölümünde DURUYOR',
    /fikir, pedagojik tasarım ve yazılım geliştirme/i.test(metin),
  );

  /* HERO'NUN TEK TANIM CÜMLESİ — öğretmenin kendi cümlesi. */
  bak(
    'hero tanım cümlesi: dijital eğitim platformu',
    /dijital eğitim platformudur/.test(metin),
  );

  /* -------------------------------------------------------------------
   * BRIEF'İN KENDİ CÜMLELERİ SAYFADA MI.
   *
   * Metin turlarının sessiz riski şu: cümle bir tur yazılır, sonraki
   * turda bir yeniden düzenlemede kaybolur ve kimse fark etmez.
   * Aşağıdakilerin her biri brief'in bir bölümünün ÇEKİRDEĞİ.
   * ----------------------------------------------------------------- */
  /* BRIEF'İN ALT BAŞLIĞI ÇIKTI — öğretmenin talimatı ("bu cümle hiç
   * olmasın"). H1 de "…için tasarlandı." ile bittiği için art arda aynı
   * bitişi okutuyordu. Yasak olarak yazılıyor ki geri gelmesin. */
  bak(
    'kalkan alt başlık geri gelmemiş',
    !/şeffaf, yönetilebilir ve anlamlı verilerle/.test(metin),
  );
  /* ⚠ "TAHTA BAŞI" ÖLÇÜMÜ BU TURDA KALDIRILDI — VE SEBEBİ AYNI İDDİA.
   *
   * Eskiden burada şu vardı:
   *   bak('künye anlatısı: masa başı teorisi değil, tahta başı',
   *       /tahta başındaki gerçek sınıf dinamiğiyle/…)
   *
   * Öğretmen hikâye bölümünün metnini beğenmedi ("yazısı tamamen çok
   * kötü olmuş") ve yeniden yazmamı istedi. Yeni metin aynı iddiayı
   * TEK cümlede taşıyor ("SEKİZ bir yazılım şirketinin ürünü değil") ve
   * o cümle aşağıda ayrıca ölçülüyor. İki ad altında aynı iddiayı
   * ölçmek ölçüm sayısını şişirir, güvenceyi artırmaz. */
  bak(
    'öğretmenin zaman kazancı anlatılıyor',
    /Bürokratik ödev kontrolü/.test(metin),
  );
  bak(
    'öğretmen iki ölçekte birden: sınıf ritmi + bireysel gelişim',
    /sınıfın genel ritmini, öğrencinin bireysel gelişimini görür/i.test(metin),
  );
  bak(
    'nokta atışı müdahale: bireysel ihtiyaçlar',
    /öğrencilerin bireysel ihtiyaçlarını anında tespit etme imkânı/.test(metin),
  );
  /* BAŞLIK OLARAK "YANLIŞ" YOK — öğretmenin açık talimatı. Kelime
   * GÖVDEDE duruyor ve yukarıdaki "yanlış yaptığı sorular" ölçümü onu
   * ayrıca arıyor; yasaklanan şey onu bir başlığa çıkarmak. */
  const rolBasliklari = await sayfa.evaluate(() =>
    [...document.querySelectorAll('li span.font-semibold')].map((e) => e.textContent ?? ''),
  );
  bak(
    'hiçbir madde başlığı "yanlış" ile başlamıyor',
    rolBasliklari.length > 0 && !rolBasliklari.some((b) => kucult(b).includes('yanlış')),
    `${rolBasliklari.length} madde başlığı`,
  );

  /* ÖĞRENCİ: gönderdikten sonra ne gördüğü — öğretmenin bu turdaki
   * açık isteği (puan, doğru/yanlış, genel ortalama, konu alanları). */
  bak(
    'öğrenci gönderdikten sonra puanını ve gelişimini görüyor',
    /Ödevini gönderdikten sonra aldığı puanı/.test(metin) &&
      /tüm ödevlerden genel başarı ortalamasını/.test(metin),
  );
  /* "KARMAŞIK GRAFİKLER YERİNE" ÇIKTI — öğretmenin talimatı: olumsuz
   * bir örnek üzerinden anlatma. Ölçüm kalan olumlu yarıya taşındı ve
   * kalkan yarı ayrıca yasaklandı. */
  bak(
    'velinin gördüğü: somut, anlık ve yapıcı veri',
    /Süreci anlaşılır, somut ve anlık verilerle yapıcı bir şekilde takip eder/.test(metin),
  );
  bak(
    'olumsuz örnek ("karmaşık grafikler") geri gelmemiş',
    !/karmaşık grafik/i.test(metin),
  );

  /* TÜRKÇE YAZIM DÜZELTMELERİNİN KİLİDİ.
   *
   * Brief "sıfır Türkçe yazım hatası" istiyor ama kendi metninde iki
   * hata taşıyordu: "Motive" (isim gerekiyor) ve "imkanı" (şapkasız).
   * Düzeltmeler ölçülmezse bir sonraki kopyala-yapıştırda geri gelir. */
  bak('yazım: "Motivasyon" (Motive değil)', /Süreç Odaklı Motivasyon/.test(metin));
  bak('yazım: "imkânı" (şapkalı)', /tespit etme imkânı/.test(metin) && !/imkanı/.test(metin));
  /* KÜNYE BÖLÜMÜNÜN KENDİ METNİ ÖLÇÜLÜYOR, sayfanın tamamı değil.
   *
   * Sayfada bir yerde "matematik öğretmeni" geçmesi yetmez — hikâye
   * bölümü zaten öyle diyor ve o ölçüm ayrıca duruyor. Burada sorulan
   * şey künye bloğunun gerçekten künye olup olmadığı: ad, unvan ve
   * rolün kapsamı bir arada mı.
   *
   * Unvan `uppercase` ile çiziliyor ve `innerText` dönüşmüş hâli
   * döndürüyor; ölçüm o yüzden büyük/küçük harfe bakmıyor. */
  const kunyeMetni = await sayfa.evaluate(() => {
    const b = [...document.querySelectorAll('h2')].find((h) =>
      /arkasındaki yaklaşım/.test(h.textContent || ''),
    );
    // `innerText` satır sarmalarını \n olarak döndürüyor; boşluk
    // normalize edilmezse aranan cümle kelimenin ortasından bölünmüş
    // hâlde geliyor ve ölçüm sessizce yanlış sonuç veriyor.
    return (b?.closest('section')?.innerText ?? '').replace(/\s+/g, ' ');
  });
  bak(
    'künyede ad, unvan ve rolün kapsamı bir arada',
    /Buket Topuzoğlu/.test(kunyeMetni) &&
      kucult(kunyeMetni).includes('matematik öğretmeni') &&
      kucult(kunyeMetni).includes('fikir, pedagojik tasarım ve yazılım geliştirme'),
    `${kunyeMetni.length} karakter`,
  );

  /* META AÇIKLAMA SAYFAYLA AYNI ŞEYİ SÖYLEMELİ.
   *
   * ÖLÇÜLEN BİR ÇELİŞKİYDİ: `tanitim/index.html` SEKİZ'i "matematik
   * ödevleri için kurulmuş bir uygulama" diye tanıtıyordu, oysa sayfanın
   * ilk cümlesi bunu değil bir öğrenme platformunu anlatıyor. Arama
   * sonucunda ve paylaşım kartında görünen cümle burasıdır; sayfayla
   * ayrıştığı anda ziyaretçi iki farklı ürün okumuş olur.
   *
   * `innerText` meta etiketlerini görmez, o yüzden ayrıca okunuyor. */
  const metalar = await sayfa.evaluate(() => ({
    aciklama: document.querySelector('meta[name="description"]')?.content ?? '',
    og: document.querySelector('meta[property="og:description"]')?.content ?? '',
    baslik: document.title,
  }));
  bak(
    'meta açıklama "öğrenme platformu" diyor',
    /öğrenme platformu/i.test(metalar.aciklama),
    metalar.aciklama.slice(0, 60) + '…',
  );
  bak(
    'meta açıklama eski konumlandırmayı taşımıyor',
    !/ödevleri için kurulmuş bir uygulama/i.test(metalar.aciklama),
  );
  bak(
    'og açıklamasında veli SÜRECE DAHİL olan taraf',
    /sürece dahil olur/i.test(metalar.og) && !/gidişatını izler/i.test(metalar.og),
    metalar.og.slice(0, 60) + '…',
  );
  bak('sayfa başlığı korundu', metalar.baslik.startsWith('SEKİZ nedir?'), metalar.baslik);
  bak(
    'ekran görüntülerinin temsilî olduğu yazıyor',
    /isimler ve puanlar temsilidir/.test(metin),
  );

  /* ÇEREZ CÜMLESİ ARTIK ARANMIYOR — ve bu bir gevşetme değil.
   *
   * Öğretmen "Eğitimde güven" bölümünü tamamen kaldırdı; içindeki
   * "çerez kullanmaz ve ziyaretçi takibi yapmaz" cümlesi de onunla
   * birlikte gitti. Ama GÜVENCE yerinde: bu denetimin 1. grubu çerez
   * sayısını ve sayfanın attığı dış istekleri DAVRANIŞ olarak ölçüyor
   * ve sıfır olmadığı anda kırılıyor.
   *
   * Yani sayfa artık bir şey söylemiyor, ama söylenmeyen şey hâlâ
   * doğru ve hâlâ ölçülüyor. Kaldırılan tek şey cümle. */

  /* BULUNMAMASI GEREKENLER — bugün YAPILMAYAN şeyler. */
  /* ⚠ "BİLDİRİM GÖNDERME VAADİ" YASAĞI KALDIRILDI — ÖMRÜ DOLDU.
   *
   * Satır şuydu ve bu listede DOĞRU duruyordu:
   *
   *     ['bildirim gönderme vaadi', /bildirim gönder/i],
   *
   * Listenin adı "bugün YAPILMAYAN şeyler". Yasak, olmayan bir özelliği
   * vaat etmeyi engelliyordu. 0093–0098 ile bildirim gerçekten yapıldı
   * ve canlıda çalışıyor (öğretmen doğruladı: bildirim de geliyor, ana
   * ekrandaki sayı da yazıyor). Yani yasağın dayandığı gerçek değişti.
   *
   * KİLİT GEVŞEMİYOR, YER DEĞİŞTİRİYOR. Yasağı silip yerine hiçbir şey
   * koymamak, "sayfa bildirimden söz ediyor ama YANLIŞ söylüyor" hâlini
   * ölçüsüz bırakırdı — ki yanlış vaat, vaat etmemekten kötüdür.
   * Karşılığında aşağıya (8. bölüm) ROLE GÖRE KAPSAM ölçümü geldi:
   * sayfa bildirimden söz ediyorsa, her rol için ürünün gerçekten
   * gönderdiğini yazmak zorunda.
   *
   * `çevrimdışı` yasağı DURUYOR: öyle bir şey hâlâ yok. */
  const yasakli = [
    ['çevrimdışı', /çevrimdışı/i],
    ['yapay zekâ destekli', /yapay zekâ destekli|AI destekli/i],
    ['otomatik konu önerisi', /konuları otomatik|yapay zekâ.{0,20}öner/i],
  ];
  for (const [ad, kalip] of yasakli) {
    bak(`"${ad}" iddiası YOK`, !kalip.test(metin));
  }

  /* -------------------------------------------------------------------
   * EDİTORYAL KURALLAR — öğretmenin brief'inde AÇIKÇA yasakladıkları.
   *
   * Yazılı ama ölçülmeyen bir kural, ilk aceleci düzenlemede geri gelir.
   * Üçü de brief'te "kesinlikle kullanma" diye geçiyor.
   * ----------------------------------------------------------------- */
  const yasakliMarka = [
    ['yan yat', /yan yat/i],
    ['yan çevir', /yan çevir/i],
    ['sonsuzluk işareti', /sonsuzluk işaret/i],
    ['sonsuzluk sembolü', /sonsuzluk sembol/i],
    ['ufukların ötesi', /ufuk(ların|un) ötesi/i],
    ['sınırsız yolculuk', /sınırsız yolculuk/i],
    ['sonsuz keşifler', /sonsuz keşif/i],
    // "Veli süreci görür, öğrencinin yerine geçmez." — brief: KULLANMA.
    ['velinin yerine geçmez kalıbı', /yerine geçmez/i],
    // Negatif Ewalu paragrafı — brief: yazma.
    ['negatif Ewalu kalıbı', /Ewalu (ödev değerlendirmez|puan vermez|karar vermez)/i],
  ];
  for (const [ad, kalip] of yasakliMarka) {
    bak(`editoryal: "${ad}" geçmiyor`, !kalip.test(metin));
  }

  /* -------------------------------------------------------------------
   * BU TURUN BEŞ KARARINI KİLİTLEYEN YASAKLAR.
   *
   * Hepsi öğretmenin bu turda verdiği kararlar. Yazılı ama ölçülmeyen bir
   * karar, ilk aceleci düzenlemede geri gelir.
   * ----------------------------------------------------------------- */
  const turKararlari = [
    // "İsveç merkezli Supabase" iddiası ÖLÇÜLDÜ ve doğrulanmadı: bölge
    // Zürih (eu-central-2), yani İSVİÇRE. Yasak olan yanlış ülke.
    ['İsveç', /İsveç(?!re)/],
    // GÜVEN BÖLÜMÜ KALKTI. Öğretmen barındırma altyapısını, bölgeyi ve
    // yetkili erişim notunu tanıtım sayfası için gereksiz buldu. Yasak
    // kararı kilitliyor: bir gün "biraz teknik güven verelim" diye geri
    // eklenirse denetim kırılır.
    //
    // NOT — bu karar bir tur boyunca ters yönde durmuştu (o turda cümle
    // bilerek yazdırılmıştı). Fikir değişirse kaldırılacak yer bu üç
    // satır; sessizce geri gelmesin diye buraya yazıldı.
    ['barındırma altyapısı adı', /Supabase/i],
    ['barındırma bölgesi', /Zürih|İsviçre/i],
    ['kalkan güven bölümü', /Eğitimde güven/i],
    // Öğretmenin kelime kararı: "bütünleşik" değil "bütünsel".
    ['bütünleşik', /bütünleşik/i],
    // Ekran altyazısında "uydurma" profesyonel durmuyor: "temsilidir".
    ['uydurmadır', /uydurmadır/i],
    // SAVUNMACI KALIP. "Veri öğretmenin yerini almaz" cümlesi kaldırıldı;
    // sayfa verinin ne YAPMADIĞINI değil ne yaptığını söylüyor.
    ['veri yerini almaz kalıbı', /yerini alma/i],
    // Ewalu bir çizim + puan aralığına göre cümle seçen kural kümesi;
    // yapay zekâ değil (Kural 5). "AI üzerinden pazarlama" da yasak.
    ['akıllı maskot/asistan', /akıllı\s+(maskot|asistan)/i],
    // Kural 18: kullanıcıya görünen metin Türkçe.
    ['Bosphorus', /Bosphorus/i],
    // Sistemde üç rol var. Dördüncü bir giriş vaat edilmiyor.
    ['dördüncü bir giriş vaadi', /(okul yönetimi|yönetici|kurum)\s+girişi|kurum panosu/i],
  ];
  for (const [ad, kalip] of turKararlari) {
    bak(`tur kararı: "${ad}" geçmiyor`, !kalip.test(metin));
  }

  /* -------------------------------------------------------------------
   * PROFESYONELLEŞTİRME TURUNUN YASAKLARI.
   *
   * Hepsi öğretmenin bu turdaki brief'inde AÇIKÇA yazılı. İkisi
   * özellikle önemli:
   *
   *  1. "Sonsuzluk bir varış değil, bir yöndür" — bu cümleyi bir önceki
   *     turda ben taslak olarak yazmıştım ve öğretmen ONAYLAMIŞTI.
   *     Şimdi açıkça geri çekti. Onaylanmış bir cümlenin geri çekilmesi
   *     tam olarak sessizce geri gelebilecek türden bir karardır; bu
   *     yüzden yasaklı desen olarak buraya yazıldı.
   *
   *  2. "8 şeklinden" — bağ bir çizim benzerliğinden değil, sayının
   *     matematikteki çağrışımından kuruluyor. Yukarıdaki olumlu ölçüm
   *     ("8 rakam") ile birlikte iki yönlü çalışıyor: bağ VAR ama şekil
   *     üzerinden DEĞİL.
   * ----------------------------------------------------------------- */
  /* ÖNEMLİ — BU LİSTE BU TURDA GEVŞETİLMEDİ.
   *
   * Öğretmen brief'in iki cümlesini ("8'in kesintisiz akışı…" ve
   * "…sonsuz bir yolculuğa dönüştürür") aynen istedi; ikisinin de
   * bugüne kadarki kurallarla RUHEN çakıştığını söylemiştim
   * (şekil bilgisi verme, yolculuk klişesi).
   *
   * Desenleri tek tek ölçtüm: hiçbiriyle eşleşmiyorlar. Yani tek bir
   * yasak bile kaldırılmadı — sayfa artık o iki cümleyi taşıyor VE
   * aşağıdaki liste hâlâ tamamen yürürlükte. Bu blok geçtiği sürece
   * kanıt da duruyor. */
  const briefYasaklari = [
    ['geri çekilen felsefe cümlesi', /Sonsuzluk bir varış değil/i],
    ['8 şeklinden', /8\s*şeklinden|şeklinden (alır|esinlen|ilham)/i],
    // Abartılı pazarlama sıfatları — brief: "kesinlikle kullanma".
    ['devrim dili', /devrim|çığır açan|benzersiz|oyunun kurallarını değiştiren/i],
    ['geleceği ilan eden dil', /geleceğin eğitimi|eğitimde yeni çağ|dünyayı değiştiren/i],
    ['mükemmellik iddiası', /mükemmel|eşsiz/i],
    // Öğretmeni öven sıfat. Yazarlık anlatılıyor, öğretmen övülmüyor.
    ['vizyoner/benzersiz öğretmen', /(vizyoner|benzersiz|geleceği değiştiren)\s+(öğretmen|eğitimci)/i],
    // Klişe. Brief: "Öğrenme bir yolculuktur" gibi ifadeler kullanılmayacak.
    ['yolculuk klişesi', /öğrenme bir yolculuk/i],
    // Kapanışta OLUMSUZ TANIMLAMA yasak: SEKİZ ne OLDUĞUYLA anlatılıyor.
    ['olumsuz kapanış tanımı', /sadece bir ödev takip uygulaması değil/i],
    // Veliye seslenirken "çocuğunuzun eksikleri" çağrışımı yasak.
    ['çocuğunuzun eksikleri', /çocuğunuzun eksik/i],
    /* KÜNYENİN KAPANIŞ CÜMLESİ BU TURDA KALKTI — öğretmenin talimatı.
     * "SEKİZ bu ölçüyle tasarlandı; her yeni özellik de aynı ölçüyle
     * değerlendiriliyor." bir "ölçü"ye atıf yapıyordu ama o ölçüyü
     * tarif eden paragraf bir tur önce zaten künyeden kalkmıştı.
     * Kaldırılan cümleyi yasak olarak yazmak, sessizce geri gelmesini
     * engelliyor — bu turun deseni. */
    ['künyenin kalkan ölçü cümlesi', /bu ölçüyle tasarlandı/i],
  ];
  for (const [ad, kalip] of briefYasaklari) {
    bak(`brief: "${ad}" geçmiyor`, !kalip.test(metin));
  }

  /* -------------------------------------------------------------------
   * DİL KURALI: GERÇEĞİ GİZLEME · ÖĞRENCİYİ ETİKETLEME · GELİŞİMİ GÖSTER
   *
   * İKİ YÖNLÜ ÖLÇÜM ve ikinci yön en az birincisi kadar önemli.
   *
   * Öğretmen ilk brief'inde "yanlış" ve "eksik" kelimelerini de
   * yumuşatmamı istemiş, sonra bunu AÇIKÇA geri almıştı: "Yanlış
   * kelimesini her durumda daha yumuşak bir ifadeyle değiştirmeye
   * çalışma." ve "Eksikliği tamamen gizleyen ... metinler
   * kullanılmayacak."
   *
   * Bu yüzden aşağıda hem yasaklı etiketler aranıyor HEM DE gerçeği
   * söyleyen kelimelerin sayfada DURDUĞU ölçülüyor. Biri bir gün
   * "daha pozitif olsun" diye onları silerse denetim kırılır.
   * ----------------------------------------------------------------- */
  const etiketler = [
    ['başarısız', /başarısız/i],
    ['yetersiz', /yetersiz/i],
    ['zayıf', /zayıf/i],
    ['kaygı', /kaygı/i],
    ['baskı', /baskı(?![a-zçğıöşü])/i],
  ];
  for (const [ad, kalip] of etiketler) {
    bak(`etiket yok: "${ad}"`, !kalip.test(metin));
  }

  /* ⚠⚠ İKİ "GERÇEK KORUNUYOR" KİLİDİ BU TURDA KALDIRILDI.
   *
   * Bu, bu sayfadaki en ağır kaldırma ve gizlenmiyor. İkisi de şu
   * cümleyi ölçüyordu (silinen koyu banttaki):
   *
   *   "SEKİZ öğrencinin yalnızca puanını göstermez. Yanlış yaptığı
   *    soruları ve eksik olduğu konu alanlarını da görünür hâle getirir."
   *
   * Öğretmen "Sonuç, öğrenmenin bir sonraki adımını gösterir." bölümünü
   * komple kaldırttı. SORDUM ve sonucu birebir gösterdim: "yanlış
   * yaptığı soruları" ifadesinin sayfada BAŞKA HİÇBİR YERDE geçmediğini
   * ölçtüm, ve kendi kalıcı kuralını hatırlattım ("Yanlış kelimesini her
   * durumda daha yumuşak bir ifadeyle değiştirmeye çalışma."). Kararı:
   * "Kalksın."
   *
   * KURAL ÜRÜNÜN İÇİNDE AYNEN DURUYOR — bu tur hiçbir ürün ekranına
   * dokunulmadı; veli ekranı hâlâ "Teslim edilmedi" diyor, öğrencinin
   * sonuç kartı hâlâ yanlış sayısını gösteriyor.
   *
   * İKİNCİSİ İÇİN AYRICA: "eksik olduğu konu alanları" GERÇEĞİ sayfadan
   * kalkmadı. Veli bölümü hâlâ "Öğrencinin eksik olduğu veya daha fazla
   * çalışabileceği konu alanları veli tarafından da görülebilir." diyor
   * ve bu KENDİ ölçümüyle kilitli (aşağıda, "veli bölümünde konu
   * alanları cümlesi duruyor"). Eski deseni o cümleye uyarlamak, aynı
   * dizeyi ikinci bir ad altında ölçmek olurdu — bu sayfada iki tur
   * boyunca tam bu sebeple ölçüm kaldırıldı. */

  /* TAMAMLANMAMIŞ ÖDEV — ÖLÇÜM TAŞINDI, GEVŞETİLMEDİ.
   *
   * Brief iki cümleyi birden düzeltti:
   *   öğrenci:  "…teslim edilmeyi bekleyenleri takip eder."
   *          →  "…tamamlaması gereken ve sıradaki çalışmalarını…"
   *   öğretmen: "…hangi ödevin henüz teslim edilmediğini görür."
   *          →  "…hangi ödevlerin henüz tamamlanmadığını görür."
   *
   * Eski desen (`teslim edilmedi|teslim edilmeyi bekleyen`) artık
   * sayfada olmayan bir cümleyi arıyordu. İDDİA AYNI ve kalıcı dil
   * kuralının sayfadaki kilidi olmayı sürdürüyor: tamamlanmamış ödev
   * gizlenmiyor, iki ayrı yerde AÇIKÇA anlatılıyor. İkisi de ayrı ayrı
   * ölçülüyor ki biri silinince öbürü örtmesin. */
  /* YAPILMAMIŞ ÖDEV — ÖLÇÜMLER TAŞINDI, İDDİA AYNI VE HÂLÂ İKİ YERDE.
   *
   * Öğretmen bu turda iki BAŞLIĞI kaldırdı ("Tamamlanmamış Çalışma",
   * "Tamamlanmamış Ödev"): olumsuzu ayrı bir başlık olarak öne
   * çıkarmaya gerek görmedi ve bilgi zaten başka maddelerin içinde
   * duruyordu. Kalkan şey BAŞLIK, gerçek değil.
   *
   * Kalıcı dil kuralı ("Teslim edilmemiş ödev gizlenmez") bu yüzden
   * gevşemedi; desenler gerçeğin şu an yazılı olduğu iki cümleye
   * taşındı ve yine AYRI AYRI ölçülüyor ki biri silinince öbürü
   * örtmesin:
   *   öğretmen → "yalnızca ödevin yapılıp yapılmadığını değil…"
   *   veli     → "yaptığı ve yapmadığı ödevleri…" */
  bak(
    'gerçek korunuyor: yapılmayan ödev öğretmene anlatılıyor',
    /ödevin yapılıp yapılmadığını/.test(metin),
  );

  /* ⚠ VELİ TARAFINDAKİ İKİNCİ ÖLÇÜM BU TURDA KALDIRILDI — sessizce
   * değil, gerekçesiyle.
   *
   * Veli maddesi öğretmenin yeni metniyle değişti:
   *   eski: "öğrencinin YAPTIĞI VE YAPMADIĞI ödevleri…"
   *   yeni: "öğrencisinin ÖDEV DURUMUNU…"
   *
   * "Ödev durumu" yapılmayan ödevi kapsıyor ama onu AÇIKÇA söylemiyor.
   * Bu yüzden ölçümü yeni cümleye "taşımadım": taşısaydım daha zayıf
   * bir iddiayı eski adıyla ölçüyor olurdum ve kilit kendini kandırırdı.
   *
   * KALICI DİL KURALI YİNE DE AYAKTA, ÜÇ AYRI YERDE:
   *   • öğretmen maddesi — "ödevin yapılıp yapılmadığını" (yukarıda
   *     ölçülüyor)
   *   • veli maddesi — "eksik olduğu veya daha fazla çalışabileceği
   *     konu alanları" (aşağıda ölçülüyor)
   *   • ÜRÜNÜN KENDİSİ — veli ekranı hâlâ "Teslim edilmedi" diyor ve bu
   *     turda ürünün hiçbir ekranına dokunulmadı
   *
   * Öğretmene bildirildi; veli maddesine açık ifadeyi geri koymak
   * isterse tek satırlık iş. */

  /* VELİ BÖLÜMÜNDE "EKSİK" YOK — AMA SAYFADA VAR. İKİ YÖNLÜ KİLİT.
   *
   * Öğretmenin kararı bir KAPSAM kararı, bir dil değişikliği değil:
   * "Yalnız veli bölümünde kalksın." Veliye seslenen cümlelerde
   * "çocuğunuzun eksikleri" çağrışımı istemiyor; ama öğrenciyi anlatan
   * koyu banttaki "eksik olduğu konu alanları" kalıcı dil kuralının
   * kapsamında ve AYNEN duruyor.
   *
   * Tek yönlü ölçmek yetmez ve bu bilerek böyle kuruldu:
   *   • yalnız "veli bölümünde eksik yok" ölçseydik, biri bir gün
   *     kelimeyi sayfanın HER YERİNDEN silerdi ve denetim geçerdi;
   *   • yalnız "sayfada eksik var" ölçseydik, veli bölümüne geri
   *     gelmesi fark edilmezdi.
   * İkisi birlikte kararı tam olarak kilitliyor. Yukarıdaki
   * "eksik olduğu konu alanları" ölçümü bu çiftin ikinci yarısı. */
  const veliMetni = await sayfa.evaluate(() => {
    const b = [...document.querySelectorAll('h2')].find((h) =>
      /Öğrenme sürecine aile de eşlik eder/.test(h.textContent || ''),
    );
    // `innerText` satır sarmalarını \n olarak döndürüyor; boşluk
    // normalize edilmezse aranan cümle kelimenin ortasından bölünmüş
    // hâlde geliyor ve ölçüm sessizce yanlış sonuç veriyor.
    return (b?.closest('section')?.innerText ?? '').replace(/\s+/g, ' ');
  });
  bak(
    'veli bölümü gerçekten bulundu',
    /Öğrenme sürecine aile de eşlik eder/.test(veliMetni),
    `${veliMetni.length} karakter`,
  );
  /* ⚠ BU ÖLÇÜM BU TURDA TERSİNE ÇEVRİLDİ — ve gerekçesi kayda geçiyor.
   *
   * İki tur önce öğretmene sormuştum, cevabı "yalnız veli bölümünde
   * kalksın" olmuştu ve burada "veli bölümünün kendi metninde `eksik`
   * YOK" diye kilitlenmişti. Bu turda öğretmen cümleyi kelimesi
   * kelimesine geri yazdırdı. Son talimat geçerli.
   *
   * GEVŞEME DEĞİL, YÖN DEĞİŞİKLİĞİ: cümlenin sayfada DURDUĞU ölçülüyor.
   * Asıl kural — brief'in yasağı — zaten ayrı bir desende ve yürürlükte:
   * `çocuğunuzun eksik…`. Yani veliye "sizin çocuğunuzun eksikleri"
   * diye seslenmek hâlâ imkânsız.
   *
   * `kucult` KULLANILIYOR: `/eksik/i` Türkçe "EKSİK" ile eşleşmez
   * (U+0130 tuzağı, yukarıdaki açıklama). */
  bak(
    'veli bölümünde konu alanları cümlesi duruyor',
    kucult(veliMetni).includes('eksik olduğu veya daha fazla çalışabileceği'),
    veliMetni.slice(0, 60) + '…',
  );

  /* -------------------------------------------------------------------
   * BİLDİRİM KAPSAMI ROLE GÖRE DOĞRU — kaldırılan yasağın yerine geçen
   * ölçüm. Yukarıda (`yasakli` listesinin başındaki not) gerekçesi
   * yazılı: bildirim artık var, o yüzden "söyleme" yasağı yerini
   * "DOĞRU söyle" şartına bıraktı.
   *
   * ÜÇ KAPSAM BİRBİRİNDEN FARKLI ve bu bilerek (0093–0096):
   *
   *   öğrenci  → beş olay
   *   veli     → YALNIZ öğretmen mesajı, içeriği GÖRÜNMEDEN
   *   öğretmen → gelen mesaj, AD ve içerik GÖRÜNMEDEN
   *
   * Bir rolün kapsamını ötekine yazmak, gelmeyecek bildirim için söz
   * vermek olur. Ölçüm bu yüzden hem "var mı" hem "fazlası var mı" diye
   * bakıyor.
   * ----------------------------------------------------------------- */
  const bolumMetni = (desen) =>
    sayfa.evaluate((d) => {
      const b = [...document.querySelectorAll('h2')].find((h) =>
        new RegExp(d).test(h.textContent || ''),
      );
      return (b?.closest('section')?.innerText ?? '').replace(/\s+/g, ' ');
    }, desen);

  const ogrenciMetni = await bolumMetni('Kendi gelişim yolculuğunun farkında');
  const ogretmenMetni = await bolumMetni('sınıfın genel ritmini');

  bak(
    'öğrenci ve öğretmen bölümleri bulundu',
    ogrenciMetni.length > 200 && ogretmenMetni.length > 200,
    `${ogrenciMetni.length} / ${ogretmenMetni.length} karakter`,
  );

  /* ÖĞRENCİ — BEŞ OLAYIN HEPSİ YAZILI.
   * Liste ürünün gerçekten kuyrukladıklarıyla birebir: yeni ödev
   * (0093), son tarih (0093), puan (0093), mesaj (0093), duyuru (0094).
   * Biri silinirse öğrenci gelen bildirimi beklemiyor olur; altıncısı
   * eklenirse gelmeyen bildirim beklenir. */
  const ogrenciOlaylari = [
    // Cümle başında olduğu için büyük harf: desen ikisini de kabul
    // ediyor. İlk yazımda yalnız küçük harf vardı ve ölçüm kırmızı
    // döndü — metin doğruydu, desen yanlıştı.
    ['yeni ödev', /[Yy]eni ödev verildiğinde/],
    ['son tarih', /son tarih yaklaştığında/],
    ['puan', /puanı hesaplandığında/],
    ['mesaj ve duyuru', /mesaj ya da duyuru geldiğinde/],
  ];
  for (const [ad, kalip] of ogrenciOlaylari) {
    bak(`öğrenci bildirimi: "${ad}" yazılı`, kalip.test(ogrenciMetni));
  }

  /* ANA EKRAN KOŞULU — KISITIN KENDİSİ ÖLÇÜLÜYOR.
   * iPhone'da bildirim yalnız ana ekrana eklenmiş uygulamada çalışıyor.
   * Bunu yazmamak, gelmeyen bildirimi aratmak olurdu; "daha temiz
   * dursun" diye silinmesin diye ölçülüyor. */
  bak(
    'ana ekrana ekleme koşulu öğrenci bölümünde yazılı',
    /ana ekranına eklendiğinde çalışır/.test(ogrenciMetni),
  );
  bak(
    'ana ekrana ekleme koşulu veli bölümünde de yazılı',
    /ana ekranına eklendiğinde çalışır/.test(veliMetni),
  );

  /* VELİ — KAPSAM DAR, İÇERİK GİZLİ.
   * İkinci ölçüm ödeme gizliliği kuralının da karşılığı: kilit
   * ekranında okunabilen mesaj, yanındaki kişinin de okuyabileceği
   * mesajdır. */
  bak(
    'veli bildirimi: öğretmen mesajı yazılı',
    /Öğretmen mesaj yazdığında velinin telefonuna bildirim gelir/.test(veliMetni),
  );
  /* ⚠ "MESAJIN KENDİSİ GÖRÜNMEZ" ÖLÇÜMÜ KALDIRILDI — öğretmenin
   * talimatı: "Detayına gerek yok."
   *
   * Satır şuydu:
   *     /Mesajın kendisi bildirimde görünmez/.test(veliMetni)
   *
   * GÜVENCE ÖLÇÜSÜZ KALMIYOR, ÖLÇÜLDÜĞÜ YER DEĞİŞMİYOR BİLE: mesaj
   * metni hâlâ bildirime girmiyor ve bu, velinin izin verdiği yerde —
   * uygulamadaki Bildirimler kartında — yazılı. Kilidi orada duruyor:
   * `bildirim-denetimi.mjs` → "mesaj metninin gelmeyeceği yazılı".
   *
   * Kalkan şey yalnız tanıtım sayfasındaki tekrar. Aşağıdaki
   * "bildirimde mesaj metni imâsı" YASAĞI duruyor, yani sayfa bir gün
   * TERSİNİ söylerse denetim yine kırılır. */
  /* CÜMLE BAŞI BÜYÜK HARF — PROVANIN YAKALADIĞI KÖR NOKTA.
   *
   * Desen önce yalnız küçük harfliydi. Provada veli maddesini
   * "Yeni ödev verildiğinde velinin telefonuna bildirim gelir." diye
   * değiştirdim: ölçüm İKİ kusur vermesi gerekirken BİR verdi — yani
   * tam da yasakladığı cümle, büyük harfle yazıldığı için yasağın
   * altından geçiyordu.
   *
   * `/i` bayrağı KULLANILMIYOR: Türkçede 'ı' ↔ 'I' eşleşmesi JavaScript'te
   * yanlış kurulur (U+0130 tuzağı, dosyanın başındaki `kucult` notu).
   * Yalnız ilk harf için sınıf yazmak hem kesin hem dar. */
  bak(
    'veli bölümü öğrencinin olaylarını VAAT ETMİYOR',
    !/[Yy]eni ödev verildiğinde|[Ss]on tarih yaklaştığında|[Pp]uanı hesaplandığında/.test(
      veliMetni,
    ),
  );

  /* ÖĞRETMEN — AD DA İÇERİK DE YOK (0096, öğretmenin kendi kararı). */
  bak(
    'öğretmen bildirimi: gelen mesaj yazılı',
    /mesaj yazdığında öğretmenin telefonuna bildirim gelir/.test(ogretmenMetni),
  );
  /* ⚠ "AD VE İÇERİK GÖRÜNMEZ" ÖLÇÜMÜ KALDIRILDI — aynı talimat.
   *
   * Satır şuydu:
   *     /Kimden geldiği ve mesajın içeriği bildirimde görünmez/
   *       .test(ogretmenMetni)
   *
   * Ürün değişmedi (0096: ad da içerik de bildirime girmiyor) ve
   * güvencenin kilidi `bildirim-denetimi.mjs` içinde duruyor:
   * "ad ve metnin görünmeyeceği önden söyleniyor". Tanıtım sayfası bir
   * kullanım yönergesi değil; yönerge, izin verilen ekranda. */

  /* BASILI ÇİZELGE — veli bölümünde ve gerçeği söylüyor (0091–0092):
   * öğrenci başına bir A4, altında veli kodu ve kurulum yönergesi. */
  bak('veli bölümünde Ödev Çizelgesi maddesi var', /Ödev Çizelgesi/.test(veliMetni));
  bak(
    'çizelgenin veli kodu taşıdığı yazılı',
    /velinin giriş kodu/.test(veliMetni),
  );

  /* YENİ YASAKLAR — bildirimin TAŞIMADIĞI şeyler.
   * Sayfa bir gün "ödeme hatırlatması da gider" ya da "kimden geldiğini
   * görürsünüz" derse, ürün öyle çalışmadığı için yanlış söylemiş olur. */
  const bildirimYasaklari = [
    ['bildirimde ödeme imâsı', /ödeme.{0,30}bildirim|bildirim.{0,30}ödeme/i],
    ['bildirimde gönderenin adı imâsı', /bildirimde.{0,20}(kimden geldiği|gönderenin adı) görün(ür|ebilir)/i],
    ['bildirimde mesaj metni imâsı', /mesaj(ın|ı)? (içeriği|kendisi).{0,20}bildirimde görün(ür|ebilir)/i],
  ];
  for (const [ad, kalip] of bildirimYasaklari) {
    bak(`"${ad}" YOK`, !kalip.test(metin));
  }

  /* -------------------------------------------------------------------
   * BİRLEŞİK BÖLÜM — İKİ BÖLÜM TEK BAŞLIKTA.
   *
   * "Bir öğretmenin sınıf deneyiminden doğdu." ve "SEKİZ gelişmeye devam
   * ediyor." bu turda tek bölüm oldu; metnini öğretmen yazdı ve birebir
   * verdi. Bir önceki turun iki kilidi ("ilk cümle yenilenme sözü
   * veriyor" ve "geliş- kökü yığılmıyor") o metne aitti ve metin
   * tamamen değişti — YERLERİNE, yeni metnin kendi kilitleri geldi.
   *
   * Bölümün üç paragrafı yukarıda ayrı ayrı ölçülüyor; burada ölçülen
   * şey YAPI: slogan gerçekten bu bölümün altında mı, ve tam bir kez mi
   * geçiyor.
   * ----------------------------------------------------------------- */
  const birlesikMetni = await sayfa.evaluate(() => {
    const b = [...document.querySelectorAll('h2')].find((h) =>
      /Öğretmen Deneyimiyle Şekillenen/.test(h.textContent || ''),
    );
    return (b?.closest('section')?.innerText ?? '').replace(/\s+/g, ' ');
  });
  bak(
    'birleşik bölüm gerçekten bulundu',
    /Öğretmen Deneyimiyle Şekillenen/.test(birlesikMetni),
    `${birlesikMetni.length} karakter`,
  );
  bak(
    'birleşik bölüm 3. paragraf: dinamik bir yapıdır',
    /sürekli gelişmeye, büyümeye devam edecek dinamik bir yapıdır/.test(birlesikMetni),
  );
  /* SLOGAN BU BÖLÜMÜN ALTINDA — öğretmenin talimatı: "bu yazının hemen
   * altına da slogan olarak … gelsin". Bölümün KENDİ metninde ölçülüyor,
   * sayfa genelinde değil; yoksa slogan başka bir yere kaysa da geçerdi. */
  bak(
    'slogan birleşik bölümün altında',
    /SEKİZ’in kesintisiz akışı, öğrenmenin bitmeyen doğası/.test(birlesikMetni),
  );

  /* VELİ "DAHİL OLAN" TARAFTIR — iki yerde, ikisi de ölçülüyor.
   *
   * Öğretmenin gerekçesi kelime tercihinden ibaret değil: veli
   * öğretmenden pay alan ya da onun yerine geçen biri gibi
   * görünmemeli. "Destek olur" bu izlenimi veriyordu. Biri bir gün
   * eski hâline döndürürse denetim kırılır. */
  bak('hero: velinin sürece DAHİL olduğu yazıyor', /velinin sürece dahil olduğu/.test(metin));
  bak('rol satırı: veli sürece DAHİL olur', /sürece dahil olur/.test(metin));

  /* Öğretmen iki ölçekte birden görüyor: sınıf VE tek tek öğrenci.
   * Ürün ikisini de veriyor (`konu_karnesi`, 0023). */
  bak('öğretmen her öğrencinin gelişimini de görüyor', /her öğrencinin gelişimini/.test(metin));

  /* MARKA CÜMLESİ TAM BİR YERDE — YALNIZ KAPANIŞTA.
   *
   * Üçtü, ikiye indi, bu turda BİRE indi: öğretmen hero başlığı olarak
   * kendi cümlesini yazdı ve H1 olmasını istedi.
   *
   * SAYI YİNE TAM ÖLÇÜLÜYOR ve bu bir gevşetme değil: cümle ne
   * düşebilir (kapanıştan silinirse kırılır) ne çoğalabilir (ikinci
   * bir yere serpiştirilirse kırılır). Değişen yalnız kararın kendisi.
   * Bir tur önce `2` yazıyordu; geri istenirse değiştirilecek yer bu
   * satır ve hero'daki `h1`. */
  const markaAdet = (metin.match(/Öğrenmenin sonu yok\./g) || []).length;
  bak('marka cümlesi tam bir yerde (kapanış)', markaAdet === 1, `${markaAdet} kez`);

  /* SLOGAN — öğretmenin isteği: "Sekiz'den sonsuza sloganı bir yerde
   * yazsın." Dört yerin biri bu sayfa.
   *
   * İKİSİ YARIŞMIYOR, İŞ BÖLÜMÜ VAR. Slogan markanın adının yanında
   * durur (küçük punto, kimlik); "Öğrenmenin sonu yok." sayfanın
   * VARDIĞI YERDİR (büyük punto, kapanış). Marka cümlesi üç yerdeyken
   * bire indirilmişti; onu ikinci bir büyük cümleyle paylaştırmak o
   * kararı geri almak olurdu. Üstteki sayım o kararı zaten koruyor;
   * bu satır sloganın da sayfada durduğunu ölçüyor.
   *
   * ŞEKİL İDDİASI YASAĞI DEĞİŞMEDİ: aşağıdaki `yan yat` /
   * `sonsuzluk işareti` ölçümleri aynen yerinde ve slogan onlara
   * takılmıyor — şekil değil YÖN söylüyor.
   *
   * AD ÇAKIŞMASI: bu dosyada `sloganAdet` zaten var ve BAŞKA bir
   * cümleyi sayıyor ("SEKİZ'in kesintisiz akışı…"). Öğretmenin bu
   * turda istediği marka sloganı ondan ayrı; adı da ayrı tutuluyor. */
  const markaSloganiAdet = (metin.match(/SEKİZ'den sonsuza/g) || []).length;
  bak('marka sloganı sayfada', markaSloganiAdet >= 1, `${markaSloganiAdet} kez`);

  /* FELSEFE VURGU CÜMLESİ — ÖLÇÜM TAŞINDI.
   *
   * Bir önceki tur "Sonsuzluk bir varış değil, bir yöndür…" cümlesini
   * ölçüyordu; öğretmen bu turda o cümleyi açıkça geri çekti ve yerine
   * geçen cümle ölçülüyor. Eski cümle ayrıca YASAKLI desen olarak
   * duruyor — yani bu iki ölçüm birlikte hem yeninin durduğunu hem
   * eskinin geri gelmediğini kilitliyor.
   *
   * Şekil bilgisi yok: "yan yat", "sonsuzluk işareti", "8 şeklinden"
   * hepsi yasaklı desen olarak ayrıca aranıyor. */
  /* VURGU CÜMLESİ ARTIK ÖĞRETMENİN — ÖLÇÜM TAŞINDI.
   * Bir önceki tur buraya benim taslağımı ("Çözülen her problem…")
   * yazmıştım; brief kendi manifesto cümlesini getirdi. */
  /* SLOGAN TAM BİR YERDE — ÖLÇÜM TAŞINDI VE SAYIYA ÇEVRİLDİ.
   *
   * Bugüne kadar yalnız VARLIĞI ölçülüyordu ("felsefe vurgu cümlesi
   * yerinde"). Bu turda slogan felsefe bölümünden birleşik bölüme
   * taşındı ve o bölüm kalktı; taşınırken ikinci bir kopya bırakmak tam
   * da sessizce olabilecek türden bir hata. Bu yüzden ölçüm marka
   * cümlesindeki desenin aynısına çevrildi: sayı TAM ölçülüyor, yani
   * slogan ne düşebilir ne çoğalabilir. */
  const sloganAdet = (metin.match(/SEKİZ’in kesintisiz akışı, öğrenmenin bitmeyen doğası/g) || [])
    .length;
  bak('slogan tam bir yerde', sloganAdet === 1, `${sloganAdet} kez`);

  /* SLOGANIN ESKİ BAŞI GERİ GELMEMİŞ — İKİ YÖNLÜ KİLİDİN ÖBÜR YARISI.
   *
   * Cümle "8'in kesintisiz akışı…" diye başlıyordu; öğretmen rakamı
   * kaldırıp "SEKİZ'in" yaptırdı. Yalnız yeni hâli saymak yetmez: biri
   * eski satırı yanına geri koyarsa sayaç yine 1 der ve sayfada iki
   * slogan birden durur. */
  bak('sloganın eski hâli ("8’in kesintisiz akışı") geri gelmemiş',
    !/8’in kesintisiz akışı/.test(metin));

  /* OKUL ADI ARTIK GÖRÜNÜR METİNDE DEĞİL — MÜHÜRÜN ALT METNİNDE.
   *
   * Öğretmenin kararı: "Mühür yeter, yazı kalksın." Mührün kendi
   * halkasında okul adı ve BEŞİKTAŞ zaten yazılı, yani kurum görsel
   * olarak tanınıyor.
   *
   * Ama halkadaki yazı bir GÖRSEL; ekran okuyucu onu okuyamaz. Bu
   * yüzden mühür artık `dekoratif` değil ve `alt` okulun tam adını
   * taşıyor. Ölçüm oraya taşındı: iddia aynı ("bu sayfa okulu
   * tanıtıyor"), ölçülen yer değişti.
   *
   * `innerText` alt metnini görmez, o yüzden ayrıca okunuyor. */
  const muhurAlt = await sayfa.evaluate(
    () => document.querySelector('img[src*="okul-muhru"]')?.getAttribute('alt') ?? '',
  );
  bak(
    'okul adı mührün alt metninde',
    /Arnavutköy Korkmaz Yiğit Anadolu Lisesi/.test(muhurAlt),
    muhurAlt || '(boş)',
  );
  /* Ve mühür DEKORATİF DEĞİL. Biri bir gün `dekoratif` propunu geri
   * koyarsa `alt` boşalır, `aria-hidden` gelir ve okul adı ekran
   * okuyucudan SESSİZCE düşer — sayfada başka hiçbir yerde yazmadığı
   * için de kimse fark etmez. Bu ölçüm tam olarak onu yakalıyor. */
  const muhurGizli = await sayfa.evaluate(
    () => document.querySelector('img[src*="okul-muhru"]')?.getAttribute('aria-hidden') ?? null,
  );
  bak('mühür ekran okuyucudan gizlenmiyor', muhurGizli === null, `aria-hidden=${muhurGizli}`);
  /* "Matematik Öğretmeni" başlığı hero'dan kalktı (mühürün altında ada
   * ikinci kez yer vermek tekrardı). Kimlik hâlâ sayfada ve hâlâ
   * ölçülüyor — hikâye bölümü "matematik öğretmeni Buket Topuzoğlu"
   * diyor. Ölçüm küçük harfe de bakıyor; iddia aynı, yeri değişti. */
  bak(
    'öğretmen kimliği sayfada',
    /Buket Topuzoğlu/.test(metin) && kucult(metin).includes('matematik öğretmeni'),
  );

  /* YAZARLIK — sayfanın söylemesi gereken şey. Öğretmenin isteği:
   * SEKİZ'i tasarlayanın bir yazılım şirketi değil kendisi olduğu
   * anlaşılsın. Cümle silinirse denetim kırılır. */
  /* YAZARLIK — İKİ ÖLÇÜM DE YİNE TAŞINDI, GEVŞETİLMEDİ.
   *
   * Hikâye bölümü bu turda birleşik bölüme dönüştü ve metnini öğretmen
   * kendi yazdı. İddiaların ikisi de yeni metinde duruyor:
   *
   *   eski (benim taslağım): "SEKİZ bir yazılım şirketinin ürünü değil."
   *                          "Fikrinden kod satırlarına kadar Buket
   *                           Topuzoğlu tarafından tasarlandı."
   *   yeni (öğretmenin):     "SEKİZ, bir yazılım ofisinde değil; bir
   *                           matematik öğretmeninin, Buket Topuzoğlu'nun
   *                           uzun yıllara dayanan sınıf deneyiminde
   *                           şekillendi."
   *
   * Öğretmenin cümlesi ikisini tek cümlede söylüyor; yine de İKİ AYRI
   * desen olarak ölçülüyor ki biri cümleden düşerse öbürü örtmesin. */
  bak(
    'bir yazılım şirketinin ürünü olmadığı yazıyor',
    /bir yazılım ofisinde değil/.test(metin),
  );
  bak(
    'SEKİZ\'i kimin tasarladığı yazıyor',
    /Buket Topuzoğlu’nun\s+uzun yıllara dayanan sınıf deneyiminde şekillendi/.test(
      metin.replace(/\s+/g, ' '),
    ),
  );

  await sayfa.close();
}

/* ============================================================
   6 — BÖLÜM RİTMİ VE GÖRSEL DAĞILIMI

   Öğretmenin brief'i yalnız metinleri değil SIRAYI da belirliyor
   (20. madde): felsefe → öğrenci → öğretmen → veli → Ewalu → gelişim →
   gelecek → kurucusu → kapanış. Sıra bir tercih değil anlatının kendisi;
   biri bir bölümü yukarı taşırsa sayfa başka bir şey anlatmaya başlar.
   Bu yüzden sıra ÖLÇÜLÜYOR, gözle bırakılmıyor.
   ============================================================ */
console.log('\n6. Bölüm ritmi ve görsel dağılımı');
{
  const sayfa = await tarayici.newPage({ viewport: { width: 1280, height: 900 } });
  await sayfa.goto(TANITIM, { waitUntil: 'networkidle' });
  await sayfa.waitForTimeout(400);

  /* BU TURDA SIRA 12 → 14 BÖLÜM. Üç değişiklik, üçü de brief'in maddesi:
   *   1. Başa "SEKİZ neden var?" girdi — problemi anlatan kısa bölüm.
   *      Ziyaretçi çözümü okumadan önce soruyu okuyor.
   *   2. "Bir öğretmenin gerçek sınıf deneyiminden doğdu." başlığı
   *      "Sınıftan doğdu." oldu. Bölüm yerinde, yalnız başlık kısaldı.
   *   3. Sona "SEKİZ'in arkasındaki yaklaşım" künyesi eklendi.
   *
   * Liste GEVŞETİLMEDİ, uzadı: sıra hâlâ birebir ölçülüyor. */
  /* BU TURDA SIRA 13 → 8 BÖLÜM. Öğretmenin isteği sadeleştirmek;
   * kendi ifadesi: "tek bir başlıkta daha sade, kafa karışıklığı
   * olmadan."
   *
   *   1. "Bir öğretmenin sınıf deneyiminden doğdu." + "SEKİZ gelişmeye
   *      devam ediyor." → tek başlık: "Öğretmen Deneyimiyle Şekillenen,
   *      Sürekli Gelişen Platform" (metni öğretmen yazdı)
   *   2. "Sonuç, öğrenmenin bir sonraki adımını gösterir." kalktı
   *   3. "Değerlendirme, öğrenmeyi görünür kılar." kalktı
   *   4. "Puanın ötesinde, gelişim." kalktı (tek cümlesi taşındı)
   *   5. "SEKİZ ismini matematiğin sonsuzluk düşüncesinden alır."
   *      bölüm olmaktan çıkıp HERO'DA slogan oldu
   *
   * BAŞLIK YAZIMI ÖĞRETMENİN: Title Case ve noktasız. Sayfanın diğer
   * yedi başlığı cümle düzeninde ve noktalı; farkı sordum, "yazdığınız
   * gibi kalsın" dedi. Ölçüm o yüzden birebir dizeyi arıyor.
   *
   * Liste GEVŞETİLMEDİ, kısaldı: sıra hâlâ birebir ölçülüyor ve sayı
   * TAM. Bir bölüm eklenirse de silinirse de kırılır. */
  const BEKLENEN = [
    'Öğretmen Deneyimiyle Şekillenen, Sürekli Gelişen Platform',
    'Ödevden gelişime, öğrenmenin tamamı tek yerde.',
    'Kendi gelişim yolculuğunun farkında.',
    'Öğretmen sınıfın genel ritmini, öğrencinin bireysel gelişimini görür.',
    'Öğrenme sürecine aile de eşlik eder.',
    'Öğrenme, iletişimle güçlenir.',
    "SEKİZ'in öğrenme sürecindeki dijital yüzü.",
    "SEKİZ'in arkasındaki yaklaşım",
  ];

  const basliklar = await sayfa.evaluate(() =>
    [...document.querySelectorAll('h2')].map((h) => (h.textContent || '').trim()),
  );

  bak('Bölüm sayısı beklenen', basliklar.length === BEKLENEN.length,
    `${basliklar.length} h2 (beklenen ${BEKLENEN.length})`);
  const sirali = basliklar.length === BEKLENEN.length &&
    BEKLENEN.every((b, i) => basliklar[i] === b);
  bak('Bölümler beklenen SIRADA', sirali,
    sirali ? 'birebir' : `ilk sapma: ${basliklar.find((b, i) => b !== BEKLENEN[i]) ?? '—'}`);

  /* HERO'DA TEK BÜYÜK CÜMLE: marka cümlesi h1. Brief 20. madde ilk
   * ekranda yalnız birkaç temel şeyin görünmesini istiyor. */
  /* H1 ARTIK MARKA CÜMLESİ DEĞİL — ÖLÇÜM TAŞINDI.
   *
   * Brief hero başlığı olarak "Sınıfın Gerçek İhtiyacından Doğan
   * Pedagojik Takip Sistemi: SEKİZ" istiyordu; öğretmen ikisini de
   * seçmedi ve kendi cümlesini yazdı. İddia aynı: hero'nun tek büyük
   * cümlesi ne olduğu ÖLÇÜLÜYOR, gözle bırakılmıyor. */
  const h1 = (await sayfa.locator('h1').innerText()).trim();
  bak(
    'Hero başlığı öğretmenin cümlesi',
    h1 === 'Sonsuz bir öğrenme döngüsü için tasarlandı.',
    h1,
  );

  /* İSİM SLOGANI HERO'DA — VE ARTIK BÖLÜM BAŞLIĞI DEĞİL.
   *
   * "SEKİZ ismini matematiğin sonsuzluk düşüncesinden alır." bir tur
   * önce kendi bölümünün `h2`siydi. Öğretmen o bölümü kaldırdı ama
   * cümlenin "uygun bir yere slogan gibi" yazılmasını istedi; yerini
   * sorduğumda hero'yu seçti.
   *
   * İKİ YÖNLÜ ÖLÇÜM ve ikinci yön şart:
   *   • yalnız "cümle hero'da" ölçseydik, biri bir gün onu yeniden bölüm
   *     başlığı yapabilirdi ve iki yerde birden dururdu;
   *   • yalnız "h2 değil" ölçseydik cümle sayfadan tamamen düşebilirdi.
   * Bölüm sırası listesi zaten 8 başlığı birebir sayıyor; bu çift onun
   * tamamlayıcısı. */
  const heroSloganMetni = await sayfa.evaluate(
    () => (document.querySelector('main section')?.innerText ?? '').replace(/\s+/g, ' '),
  );
  bak(
    'isim sloganı hero\'da',
    /SEKİZ ismini matematiğin sonsuzluk düşüncesinden alır\./.test(heroSloganMetni),
  );
  const sloganH2 = await sayfa.evaluate(() =>
    [...document.querySelectorAll('h2')].some((h) =>
      /SEKİZ ismini matematiğin sonsuzluk/.test(h.textContent || ''),
    ),
  );
  bak('isim sloganı bölüm BAŞLIĞI değil', sloganH2 === false);

  /* KURUM KİMLİĞİ SAYFANIN İLK ŞEYİ — ve bu bir yerleşim tercihi değil,
   * öğretmenin açık talimatı: "en üstte logo, altında öğretmen ismi ve
   * okul ilçe il adı olmalı."
   *
   * Metnin sayfada BİR YERDE geçmesi yetmez (5. grup onu ölçüyor);
   * burada ölçülen KONUM: üçü de ilk bölümün içinde mi. Biri künyeye
   * geri taşınırsa 5. grup geçmeye devam eder, bu ölçüm kırılır. */
  const ilkBolum = await sayfa.evaluate(
    () => document.querySelector('main section')?.textContent ?? '',
  );
  /* Ad hero'da HÂLÂ var — ama artık ayrı bir satır olarak değil,
   * `SekizWordmark`ın altındaki "Buket Topuzoğlu · Matematik" olarak.
   * Ölçüm ayakta: marka bloğu bir gün adsız bırakılırsa kırılır.
   *
   * OKUL ADI VE KONUM ÖLÇÜMLERİ BURADAN KALKTI — metin olarak artık
   * hero'da yok (öğretmenin kararı: "Mühür yeter, yazı kalksın").
   * Karşılıkları 5. grupta duruyor: ad mührün `alt` metninde ölçülüyor
   * ve mührün gizlenmediği ayrıca kontrol ediliyor. Sessizce
   * gevşetilmiş bir ölçüm yok. */
  bak('Hero: öğretmen adı ilk bölümde', /Buket Topuzoğlu/.test(ilkBolum));

  /* Mühür de ilk bölümde — metin ölçümü onu yakalamaz (görsel). */
  const heroMuhur = await sayfa.evaluate(
    () => document.querySelectorAll('main section:first-of-type img[src*="okul-muhru"]').length,
  );
  bak('Hero: okul mührü ilk bölümde', heroMuhur === 1, `${heroMuhur} adet`);

  /* MÜHÜR TAM BİR KEZ. Künyeden kalktı, hero'ya geçti. İkisinde birden
   * durursa tekrar öğesine dönüşür; hiç durmazsa kurum kimliği kaybolur.
   * Kural 8: mühür yeniden çizilmiyor, yalnız yeri değişiyor. */
  const muhurAdet = await sayfa.evaluate(
    () => document.querySelectorAll('img[src*="okul-muhru"]').length,
  );
  bak('Okul mührü tam bir kez', muhurAdet === 1, `${muhurAdet} adet`);

  /* GÖRSEL DAĞILIMI. Altı ekranın üçe bölünmesi anlatının parçası:
   * her rol bölümünde iki ekran. Hepsi tek bir yere yığılsaydı
   * öğretmen ve veli bölümleri metin duvarı olarak kalırdı. */
  const dagilim = await sayfa.evaluate(() =>
    [...document.querySelectorAll('section')]
      .map((b) => b.querySelectorAll('img[src*="tanitim-ekranlar"]').length)
      .filter((n) => n > 0),
  );
  bak('Üç bölümde ekran var', dagilim.length === 3, `${dagilim.length} bölüm`);
  bak('Her birinde ikişer ekran', dagilim.every((n) => n === 2), dagilim.join('/'));

  /* GERÇEK ÜRÜN GÖSTERİLİYOR — ve olmayan bir ekran uydurulmuyor:
   * sayfadaki her görsel `tanitim-gorselleri.mjs`'in ürettiği dosya. */
  const dosyalar = await sayfa.evaluate(() =>
    [...document.querySelectorAll('img[src*="tanitim-ekranlar"]')].map((i) =>
      (i.getAttribute('src') || '').split('/').pop(),
    ),
  );
  const BEKLENEN_DOSYA = [
    'ogrenci.webp', 'ogrenci-sonuc.webp',
    'ogretmen.webp', 'ogretmen-sinif.webp',
    'veli.webp', 'ogrenci-konular.webp',
  ].sort();
  bak('Görseller üretilen altı dosya', 
    JSON.stringify([...dosyalar].sort()) === JSON.stringify(BEKLENEN_DOSYA),
    dosyalar.join(', '));

  await sayfa.close();
}

/* ============================================================
   7 — GİRİŞ EKRANIYLA BAĞ
   ============================================================ */
console.log('\n7. Giriş ekranı bağlantısı');
{
  const sayfa = await tarayici.newPage({ viewport: { width: 360, height: 900 } });
  await sayfa.goto(GIRIS, { waitUntil: 'networkidle' });
  await sayfa.waitForTimeout(500);

  const bag = sayfa.locator('a[href="/yeni/tanitim/"]');
  const adet = await bag.count();
  bak('Giriş ekranında tanıtım bağlantısı var', adet === 1, `${adet} adet`);

  if (adet === 1) {
    const kutu = await bag.boundingBox();
    const formKutu = await sayfa.locator('form').boundingBox();
    const formSonu = formKutu.y + formKutu.height;
    const mesafe = Math.round(kutu.y - formSonu);
    bak(
      'Bağlantı giriş formunun AŞAĞISINDA',
      kutu.y > formSonu,
      `bağlantı ${Math.round(kutu.y)}px · form sonu ${Math.round(formSonu)}px`,
    );

    /* BAĞLANTI DÜĞMEYE YAKIN — ve bu bir estetik tercih değil, ölçülmüş
     * bir kusurun düzeltmesi. Eskiden sayfanın en altındaydı: videonun
     * da altında, "Giriş yap" düğmesinden ~600 px aşağıda. Öğretmenin
     * ifadesi: "çok küçük kalıyor, insanlar bunu görmez."
     *
     * Sınır 120 px: düğmenin hemen altındaki bir dipnotu geçirir, ama
     * bağlantı bir gün tekrar videonun altına kayarsa denetim kırılır.
     * Bu, bir sayı değil bir kararın kilidi. */
    bak(
      'Bağlantı "Giriş yap" düğmesine YAKIN',
      mesafe <= 120,
      `form sonuna ${mesafe}px`,
    );
    bak('Bağlantı 44px dokunma hedefi', kutu.height >= 44, `${Math.round(kutu.height)}px`);
  }

  // Tanıtım sayfasından giriş ekranına dönüş yolu
  const geri = await sayfa.goto(TANITIM, { waitUntil: 'networkidle' });
  bak('Tanıtım sayfası 200 dönüyor', geri.status() === 200, String(geri.status()));
  const donus = await sayfa.locator('a[href="/yeni/"]').count();
  bak('Tanıtımdan girişe dönüş bağlantısı var', donus >= 1, `${donus} adet`);

  await sayfa.close();
}

/* ============================================================
   8 — SESSİZ TAZELEME (bayat önbellek)

   Öğretmen yeni tasarımı göremedi. Ölçüm: sayfa yayında doğruydu, ama
   GitHub Pages HTML'i `max-age=600` ile gönderdiği için tarayıcı 10
   dakika eski HTML'i veriyordu ve o HTML dosya adı hash'li ESKİ paketi
   çağırıyordu.

   Uygulamada bu iş `SurumSeridi` ile çözülmüştü; tanıtım sayfası
   uygulamadan hiçbir şey içe aktarmadığı için buraya bağlanmamıştı.
   Aşağısı yeni davranışın gerçekten çalıştığını ölçüyor — ve en önemlisi,
   SONSUZ DÖNGÜYE girmediğini.
   ============================================================ */
console.log('\n8. Sessiz tazeleme');
{
  const { readFile } = await import('node:fs/promises');
  const kendiSurum = JSON.parse(
    await readFile(new URL('../../yeni/surum.json', import.meta.url), 'utf8'),
  ).surum;

  /** Sayfayı açar; `surum` verilirse surum.json onu döndürür (yoksa 404). */
  async function ac(surum) {
    const s = await tarayici.newPage();
    const belgeler = [];
    // Ana belge isteklerini sayıyoruz: tazelemenin KAÇ KEZ olduğu bu.
    s.on('request', (r) => {
      if (r.resourceType() === 'document') belgeler.push(r.url());
    });
    await s.route('**/surum.json', (r) =>
      surum === undefined
        ? r.fulfill({ status: 404, body: 'yok' })
        : r.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ surum }),
          }),
    );
    await s.goto(TANITIM, { waitUntil: 'networkidle' });
    // Tazeleme olacaksa ilk saniyede olur; ikinci bir tur için pay bırak.
    await s.waitForTimeout(2500);
    return { s, belgeler };
  }

  /* AYNI SÜRÜM → HİÇ YÖNLENDİRME YOK.
     Bu ölçüm olmadan diğerleri boş: her koşulda yönlendiren bir kod da
     "farklı sürümde yenileniyor" testini geçerdi. */
  {
    const { s, belgeler } = await ac(kendiSurum);
    const adres = s.url();
    bak(
      'Aynı sürümde tazeleme YOK',
      !adres.includes('?s=') && belgeler.length === 1,
      `${belgeler.length} belge · ${adres.split('/yeni')[1]}`,
    );
    await s.close();
  }

  /* FARKLI SÜRÜM → BİR KEZ TAZELENİYOR, sayfa açık kalıyor. */
  {
    const { s, belgeler } = await ac('99999999999999');
    const adres = s.url();
    bak(
      'Farklı sürümde adres ?s ile tazeleniyor',
      adres.includes('s=99999999999999'),
      adres.split('/yeni')[1],
    );
    /* SONSUZ DÖNGÜ KİLİDİ. surum.json ISRARLA farklı dönüyor (yayın yarım
       kalmış gibi). Kilit olmasaydı sayfa kendini sonsuza kadar yeniden
       yüklerdi; belge sayısı 2'de kalmalı. */
    bak(
      'SONSUZ DÖNGÜ YOK — en fazla bir tazeleme',
      belgeler.length === 2,
      `${belgeler.length} belge yüklemesi`,
    );
    const basliklar = await s.locator('h1').count();
    bak('Tazelemeden sonra sayfa açık', basliklar === 1, `${basliklar} h1`);
    await s.close();
  }

  /* surum.json OKUNAMIYOR → sayfa normal açılıyor.
     Çevrimdışı olmak normal bir durum, hata değil. */
  {
    const { s, belgeler } = await ac(undefined);
    const basliklar = await s.locator('h1').count();
    bak(
      'surum.json 404 iken sayfa normal açılıyor',
      basliklar === 1 && belgeler.length === 1 && !s.url().includes('?s='),
      `${belgeler.length} belge · ${basliklar} h1`,
    );
    await s.close();
  }

  /* DEPOLAMA KULLANILMIYOR. Uygulamadaki "Şimdi değil" tercihi
     localStorage'a yazıyor; burada kapatılacak şerit olmadığı için o yola
     hiç girilmiyor. Sayfanın "çerez kullanmaz, takip yapmaz" cümlesi
     tazelemeden SONRA da doğru olmalı. */
  {
    const { s } = await ac('99999999999999');
    const depo = await s.evaluate(() => ({
      local: localStorage.length,
      session: sessionStorage.length,
    }));
    bak(
      'Tazelemeden sonra da depolama boş',
      depo.local === 0 && depo.session === 0,
      `local=${depo.local} session=${depo.session}`,
    );
    await s.close();
  }
}

await tarayici.close();

console.log(`\n${'='.repeat(52)}`);
console.log(`TANITIM DENETİMİ — ${olcum} ölçüm, ${kusur} kusur`);
console.log('='.repeat(52));
process.exit(kusur === 0 ? 0 : 1);
