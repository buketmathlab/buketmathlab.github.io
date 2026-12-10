/**
 * SEKİZ — bildirim gönderici (Supabase Edge Function)
 *
 * NEDEN BU FONKSİYON VAR
 * Web Push göndermek VAPID imzası ve push servisine giden bir HTTP
 * isteği gerektiriyor; ikisi de SQL'den yapılamaz. Ama KİME ne
 * gideceğine burası karar vermiyor.
 *
 * İŞ BÖLÜMÜ — `dosya-url` ile birebir aynı:
 *   1. Fonksiyon veritabanına SORAR: `bildirim_kuyrugu_al()`
 *   2. Dönen satırları gönderir ve sonucu `bildirim_isaretle` ile yazar
 *
 * Yani fonksiyon karar vermiyor, yalnız gönderiyor. Kapsam kuralları
 * (arşiv sınıf, pasif öğrenci, taslak ödev, bayat bildirim) 0093'te,
 * tek yerde.
 *
 * SERVICE_ROLE ve VAPID GİZLİ ANAHTARI yalnız bu fonksiyonun ortam
 * değişkenlerinde durur. Tarayıcıya asla gitmez.
 *
 * -----------------------------------------------------------------------------
 * KİM ÇAĞIRABİLİR — İKİ YOL
 *
 * Bu uç açık bırakılsaydı, eline anon anahtarı geçen biri onu durmadan
 * çağırıp ücretsiz plandaki çağrı hakkını tüketebilirdi. İçerik
 * kuyruktan geldiği için SAHTE BİLDİRİM üretemezdi ama sistemi
 * durdurabilirdi. İki meşru yol var:
 *
 *   • `x-sekiz-anahtar` başlığı — zamanlanmış süpürme (GitHub Actions)
 *     bu yolu kullanır; anahtar depoda değil, GitHub secret'ında.
 *   • `jeton` gövdesi — HERHANGİ BİR ROLÜN oturum jetonu (0096). Olay
 *     olur olmaz tarayıcı burayı dürtsün diye. Öğretmen ödev yayınlar,
 *     öğrenci mesaj yazar — ikisi de kendi tarayıcısından dürtebilmeli,
 *     yoksa karşı tarafın bildirimi süpürmeye kadar bekler. Jeton
 *     `oturum_gecerli_mi` ile doğrulanıyor.
 *     Dürtme reddedilse bile bildirim kaybolmaz; süpürme yine gönderir.
 */

import { createClient } from 'jsr:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-sekiz-anahtar',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const yanit = (govde: unknown, durum = 200) =>
  new Response(JSON.stringify(govde), {
    status: durum,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });

Deno.serve(async (istek) => {
  if (istek.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  const ADRES = Deno.env.get('SUPABASE_URL')!;
  const SERVIS = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const VAPID_ACIK = Deno.env.get('VAPID_PUBLIC');
  const VAPID_GIZLI = Deno.env.get('VAPID_PRIVATE');
  const VAPID_KIMLIK = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:sekiz@sekizkyal.com';
  const TETIK_ANAHTARI = Deno.env.get('PUSH_TETIK_ANAHTARI');

  if (!VAPID_ACIK || !VAPID_GIZLI) {
    // Anahtar kurulmadan çağrılırsa SESSİZ KALMIYOR: kurulum eksikse
    // bunu bilmek gerekiyor, bildirimlerin neden gelmediğini aramak değil.
    return yanit({ hata: 'VAPID anahtarları kurulmamış' }, 500);
  }
  webpush.setVapidDetails(VAPID_KIMLIK, VAPID_ACIK, VAPID_GIZLI);

  const db = createClient(ADRES, SERVIS);

  /* ---- Çağıran kim? ---- */
  let govde: { jeton?: string; adet?: number } = {};
  try {
    govde = await istek.json();
  } catch {
    govde = {};
  }

  const anahtarDogru =
    !!TETIK_ANAHTARI && istek.headers.get('x-sekiz-anahtar') === TETIK_ANAHTARI;

  if (!anahtarDogru) {
    if (!govde.jeton) return yanit({ hata: 'Yetkisiz' }, 401);
    /*
     * 0096'DA DEĞİŞTİ: jeton artık `oturum_gecerli_mi` ile doğrulanıyor,
     * `bildirim_sayilari` ile değil.
     *
     * Sebep: o uç YALNIZ ÖĞRETMENE açık. Ama gelen mesaj öğretmenin
     * tarayıcısından doğmuyor — öğrencinin ya da velinin tarayıcısından
     * doğuyor. Eski kapıyla o taraf dürtemiyordu ve öğretmenin bildirimi
     * akşamki süpürmeye kadar bekliyordu.
     *
     * Kapı gevşemiyor, yerini değiştiriyor: hâlâ GEÇERLİ BİR OTURUM
     * gerekiyor. Kuyruğu boşaltmak içerik üretmiyor (içerik kuyruktan
     * geliyor ve kimin neyi alacağına 0093–0096 karar veriyor); korunan
     * şey ücretsiz plandaki çağrı hakkının tüketilmesi.
     */
    const { data, error } = await db.rpc('oturum_gecerli_mi', { p_token: govde.jeton });
    if (error || (data as { gecerli?: boolean } | null)?.gecerli !== true) {
      return yanit({ hata: 'Yetkisiz' }, 401);
    }
  }

  /* ---- Son tarih hatırlatmaları — YALNIZ SÜPÜRMEDE ---- */
  /*
   * Bu çağrı olmadan dört olaydan biri HİÇ ÇALIŞMAZ. Diğer üçü
   * (yeni ödev · puan · mesaj/duyuru) öğretmenin bir eyleminden doğuyor
   * ve tetikleyici kuyruğa yazıyor. "Son tarih yarın" ise bir eylemden
   * değil, ZAMANIN GEÇMESİNDEN doğuyor; onu kuyruğa koyacak bir
   * tetikleyici olamaz, çağıran birine ihtiyacı var.
   *
   * NEDEN YALNIZ ANAHTARLI ÇAĞRIDA. Jetonla gelen dürtme, öğretmen her
   * ödev yayınladığında ya da her puan girdiğinde çalışıyor. Hatırlatma
   * üretimini oraya koysaydık, günde bir kez olması gereken iş günde
   * onlarca kez koşardı. Kuyruktaki tekillik ikinci bildirimi düşürürdü,
   * yani öğrenci zarar görmezdi — ama veritabanı boşuna çalışırdı ve
   * "günde bir" kuralı kodda hiçbir yerde yazılı olmazdı.
   *
   * Hata DURDURMUYOR: hatırlatma üretilemese bile kuyrukta bekleyen
   * öteki bildirimler gitmeli.
   */
  if (anahtarDogru) {
    const { error } = await db.rpc('son_tarih_hatirlatmalarini_kuyrukla');
    if (error) console.error('Son tarih hatırlatmaları kuyruklanamadı:', error.message);
  }

  /* ---- Kuyruğu al ---- */
  const { data: kuyruk, error: kuyrukHatasi } = await db.rpc('bildirim_kuyrugu_al', {
    p_adet: Math.min(Math.max(Number(govde.adet ?? 100), 1), 200),
  });
  if (kuyrukHatasi) return yanit({ hata: kuyrukHatasi.message }, 500);

  const satirlar = (kuyruk ?? []) as Array<{
    id: string;
    baslik: string;
    metin: string;
    yol: string;
    // 0097: servis işçisi BENZERSİZ ETİKET kurabilsin diye.
    tur: string;
    kaynak: string;
    // 0098: o kişinin görülmemiş haber sayısı — rozete yazılacak sayı.
    // Servis işçisi bunu KENDİ hesaplayamaz: `getNotifications()` yalnız
    // ekranda duranı sayıyor, "okunmamış"ı bilen tek yer sunucu.
    rozet: number;
    abonelikler: Array<{ endpoint: string; p256dh: string; auth: string }>;
  }>;

  const basarili: string[] = [];
  const basarisiz: string[] = [];
  const cihazsiz: string[] = [];
  const olenler: string[] = [];
  const ulasilan: string[] = [];

  for (const s of satirlar) {
    /*
     * ABONELİĞİ OLMAYAN SATIR BAŞARILI SAYILIYOR: kişi bildirimi
     * açmamış demektir ve o satır sonsuza kadar denenmemeli.
     *
     * 0097: AMA AYRI SAYILIYOR. Önce `basarili` ile aynı kovaya
     * giriyordu, yani çıktıdaki `gonderilen` hem "gerçekten gitti" hem
     * "kimsenin cihazı yoktu" demek olabiliyordu. Teşhis sırasında bu
     * belirsizlik zaman kaybettirdi: süpürme "gonderilen: 3" diyordu
     * ama hiçbir telefon çalmamıştı.
     */
    if (!s.abonelikler || s.abonelikler.length === 0) {
      cihazsiz.push(s.id);
      continue;
    }

    const yuk = JSON.stringify({
      baslik: s.baslik,
      metin: s.metin,
      yol: s.yol,
      tur: s.tur,
      kaynak: s.kaynak,
      rozet: s.rozet,
    });
    let enAzBiri = false;

    for (const a of s.abonelikler) {
      try {
        await webpush.sendNotification(
          { endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } },
          yuk,
          { TTL: 12 * 60 * 60 },
        );
        enAzBiri = true;
        ulasilan.push(a.endpoint);
      } catch (e) {
        const kod = (e as { statusCode?: number }).statusCode;
        // 404/410: cihaz artık yok. Listede tutmak her süpürmede boşuna
        // ağ harcamak olurdu.
        if (kod === 404 || kod === 410) olenler.push(a.endpoint);
      }
    }

    (enAzBiri ? basarili : basarisiz).push(s.id);
  }

  /* ---- Sonuçları yaz ---- */
  if (basarili.length || cihazsiz.length) {
    await db.rpc('bildirim_isaretle', {
      p_idler: [...basarili, ...cihazsiz],
      p_basarili: true,
    });
  }
  if (basarisiz.length) {
    await db.rpc('bildirim_isaretle', { p_idler: basarisiz, p_basarili: false });
  }
  if (ulasilan.length) {
    // 0097: ULAŞILAN CİHAZA DAMGA. `son_basari` dolu bir abonelik, o
    // cihaza gerçekten gidildiğinin kanıtı — sayıların yorumlanmasına
    // gerek kalmıyor.
    await db.rpc('push_basari_yaz', { p_endpointler: [...new Set(ulasilan)] });
  }
  for (const endpoint of olenler) {
    await db.rpc('push_abonelik_sil', { p_endpoint: endpoint });
  }

  return yanit({
    bakilan: satirlar.length,
    gonderilen: basarili.length,
    cihazsiz: cihazsiz.length,
    basarisiz: basarisiz.length,
    silinen_cihaz: olenler.length,
  });
});
