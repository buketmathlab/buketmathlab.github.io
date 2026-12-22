/**
 * İŞARETLENEN CEVAPLAR CİHAZDA SAKLANIYOR — saf mantık.
 *
 * OLAY. 9C'den bir öğrenci öğretmene yazdı: *"Ödevimi işaretledim
 * sayfalarıda yükledim, 78 soruda kendi boşlarım hariç hepsi işaretli
 * ama gönder demeden önce 78 boşun var diyo… 3 kere denedim kabul
 * etmiyor."* 78, o ödevin TOPLAM soru sayısı; yani uygulama hiçbir
 * işareti görmüyordu.
 *
 * KÖK SEBEP. `cevaplar` yalnız React durumundaydı. Sayfa bir kez
 * yeniden yüklenince hepsi siliniyordu. iPhone, fotoğraf seçicisi
 * açıkken arka plandaki sekmeyi bellekten atabiliyor; öğrenci dönünce
 * sayfa sıfırdan kuruluyor. Fotoğrafların durması bunu çürütmüyor,
 * DOĞRULUYOR: onları yenilenmeden SONRA seçmiş.
 *
 * Kusur biliniyormuş: boş cevap uyarısının metni "sayfa yenilenmiş
 * olabilir; geri dönüp yeniden işaretle" diyor. Özür yazılmış,
 * düzeltme yazılmamış. Bu dosya düzeltmenin kendisi.
 *
 * -----------------------------------------------------------------------------
 * DEPOLAMA KAPALIYSA SESSİZCE GEÇİLİYOR
 *
 * Gizli sekmede ya da site verisi kapatılmış bir tarayıcıda
 * `localStorage` okuma/yazma HATA FIRLATIR. Bir taslağın tutulamaması
 * ödev göndermeyi engellememeli (Part VIII: eksik veri ekranı
 * bozmamalı). Her çağrı kendi korumasında ve başarısızlığı sessiz.
 *
 * -----------------------------------------------------------------------------
 * BAYAT TASLAK ALINMIYOR
 *
 * Kayıt zaman damgası taşıyor. Öğrenci ödevi bir ay önce yarım bırakıp
 * bugün açarsa, o günün işaretlerini "senin işaretlerin" diye geri
 * yüklemek yanlış olurdu — arada ödev yeniden açılmış, soru iptal
 * edilmiş olabilir. Eski kayıt okunmuyor ve siliniyor.
 *
 * -----------------------------------------------------------------------------
 * FOTOĞRAFLAR SAKLANMIYOR — VE SAKLANAMAZ
 *
 * Tarayıcı `File` nesnesini sonraki oturuma taşımıyor. Yani yenilenme
 * sonrası fotoğraflar yine seçilecek. Çözülmüş gibi yapılmıyor: asıl
 * emek 78 soruyu işaretlemekte ve kurtarılan o.
 */

/** Anahtar ödev başına: bir ödevin taslağı ötekine karışmasın. */
const ONEK = 'sekiz_teslim_';

/** Bundan eski taslak okunmuyor. */
const OMUR_MS = 30 * 24 * 60 * 60 * 1000;

type Kayit = {
  /** Soru numarası (1'den başlar) → seçilen şık. */
  cevaplar: Record<number, string>;
  /** `Date.now()` — bayatlık ölçüsü. */
  zaman: number;
};

function anahtar(odevId: string): string {
  return ONEK + odevId;
}

/**
 * Kaydedilmiş işaretler. Hiçbir koşulda FIRLATMAZ: okunamayan,
 * bozulmuş ya da bayat kayıt boş nesne olarak döner.
 */
export function taslakOku(odevId: string): Record<number, string> {
  if (!odevId) return {};
  let ham: string | null = null;
  try {
    ham = localStorage.getItem(anahtar(odevId));
  } catch {
    return {};
  }
  if (!ham) return {};

  let k: unknown;
  try {
    k = JSON.parse(ham);
  } catch {
    // Yarım yazılmış ya da elle kurcalanmış kayıt. Temizleyip boş dönüyoruz;
    // bırakmak her açılışta aynı hatayı tekrarlatırdı.
    taslakSil(odevId);
    return {};
  }

  if (typeof k !== 'object' || k === null) return {};
  const kayit = k as Partial<Kayit>;
  if (typeof kayit.zaman !== 'number' || !Number.isFinite(kayit.zaman)) return {};
  if (Date.now() - kayit.zaman > OMUR_MS) {
    taslakSil(odevId);
    return {};
  }
  if (typeof kayit.cevaplar !== 'object' || kayit.cevaplar === null) return {};

  /*
   * HER GİRDİ TEK TEK SÜZÜLÜYOR. Depodan gelen veri güvenilir değil:
   * başka bir sürüm başka bir biçim yazmış olabilir. Yalnız "pozitif
   * tam sayı → boş olmayan metin" çiftleri alınıyor, gerisi düşüyor.
   * Süzgeç olmasaydı bozuk bir çift `odev_gonder`e kadar gidebilirdi.
   */
  const temiz: Record<number, string> = {};
  for (const [k2, v] of Object.entries(kayit.cevaplar)) {
    const no = Number(k2);
    if (!Number.isInteger(no) || no < 1) continue;
    if (typeof v !== 'string' || v.length === 0) continue;
    temiz[no] = v;
  }
  return temiz;
}

/**
 * İşaretleri yazar. Boş nesne gelirse kayıt SİLİNİYOR: öğrenci bütün
 * işaretlerini kaldırdıysa, bir sonraki açılışta eskiler geri gelmemeli.
 */
export function taslakYaz(odevId: string, cevaplar: Record<number, string>): void {
  if (!odevId) return;
  if (Object.keys(cevaplar).length === 0) return taslakSil(odevId);
  try {
    const kayit: Kayit = { cevaplar, zaman: Date.now() };
    localStorage.setItem(anahtar(odevId), JSON.stringify(kayit));
  } catch {
    /* Depolama kapalı ya da dolu. Taslak tutulamaz; gönderim etkilenmez. */
  }
}

export function taslakSil(odevId: string): void {
  if (!odevId) return;
  try {
    localStorage.removeItem(anahtar(odevId));
  } catch {
    /* yok sayılır */
  }
}
