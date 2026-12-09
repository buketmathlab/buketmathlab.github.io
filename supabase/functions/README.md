# Edge Function — imzalı dosya URL'i

## Ne işe yarar

Storage bucket'ı private. Bir dosyaya erişmek için kısa ömürlü **imzalı URL**
gerekiyor ve bunu üretmek Storage API istiyor — SQL'den yapılamıyor.

Ama yetki kararını buraya taşımıyoruz. İş bölümü:

1. Fonksiyon veritabanına sorar: `dosya_erisim_izni(token, yol)`
2. Cevap `true` ise `service_role` ile imzalı URL üretir

Yani **karar SQL'de, imza burada**. Yetki kuralları değişirse tek yerde,
veritabanında değişir.

`service_role` anahtarı yalnız fonksiyonun ortam değişkeninde durur;
tarayıcıya hiçbir zaman gitmez.

## Kurulum

Supabase panelinde **Edge Functions → Deploy a new function**:

```
https://supabase.com/dashboard/project/oymueccauhprkgdrbqtv/functions
```

1. Fonksiyon adı: **`dosya-url`** (tire ile, birebir böyle)
2. `index.ts` içeriğini yapıştırın — dosya bu klasörde
3. Deploy

**0054'te değişti — aynı adımlarla yeniden yükleyin** (mevcut fonksiyonu
açıp `index.ts`'i güncel hâliyle değiştirin). Yüklenmezse sistem çalışmaya
devam eder; yalnız yarım kalmış bir gönderimin yeniden denemesi, yükleme
adresi aşamasında "zaten var" hatasıyla düşebilir.

### Ortam değişkenleri

`SUPABASE_URL` ve `SUPABASE_SERVICE_ROLE_KEY` Supabase tarafından Edge
Function'lara **otomatik sağlanır**; elle eklemenize gerek yok.

> **Uyarı:** `service_role` anahtarını başka hiçbir yere yazmayın —
> `app/.env` dosyasına, istemci koduna, mesajlara. O anahtar tüm güvenlik
> katmanını atlar. Yalnız Edge Function ortamında kalmalı.

## Doğrulama

Kurulumdan sonra yetkisiz bir istek **403** dönmeli:

```bash
curl -s -X POST \
  "https://oymueccauhprkgdrbqtv.supabase.co/functions/v1/dosya-url" \
  -H "Content-Type: application/json" \
  -H "apikey: <anon anahtarı>" \
  -d '{"token":"gecersiz-jeton-123456789012345678901234567890","yol":"a/b.jpg"}'
```

Beklenen: `{"hata":"Oturumunuz sona erdi. Tekrar giriş yapın."}` (401)
ya da `{"hata":"Bu dosyaya erişim izniniz yok."}` (403).

**200 ve bir URL dönerse durun ve bana haber verin** — bu, yetki kontrolünün
çalışmadığı anlamına gelir.

## Ne zaman gerekli

Dosya akışları bu fonksiyon kurulmadan çalışmaz:

- Ödev sorusu ve cevap anahtarı PDF'i yükleme (öğretmen)
- Çözüm fotoğrafı yükleme (öğrenci)
- Yüklenen dosyaları görüntüleme

Faz 2A'da (giriş, pano, sınıflar, öğrenciler) bu akışların hiçbiri
kullanılmıyor — yani kurulumu Faz 2B'ye kadar erteleyebilirsiniz. Kurmadan
önce dosyalara kimse erişemez; güvenli taraf.

## Tasarım notları

- İmzalı URL ömrü **60 saniye**. Bağlantı paylaşılsa bile hızla ölür.
- Yol doğrulaması: `..` içeren veya `/` ile başlayan yollar reddedilir.
- Yetkisiz istekte dosyanın var olup olmadığı **sızdırılmaz** — hem yok hem
  yetkisiz durumda aynı cevap döner.
- Hata ayrıntıları yalnız sunucu günlüğüne yazılır, kullanıcıya gitmez.
- **Üzerine yazma kapalı** (`upsert` yok). "Gönderim değiştirilemez" kuralı
  depoda buna dayanıyor: imzalı yükleme adresi saatlerce geçerli olduğu
  için üzerine yazma açılsaydı, gönderimden önce alınmış bir adresle
  gönderilmiş fotoğraf değiştirilebilirdi (0054'te değerlendirilip reddedildi).
- **"Zaten var" ayrı söylenir** (0054): 409 `{ hata, mevcut: true }`. İstemci
  bunu yalnız öğrenci çözüm sayfasında başarı sayıp mevcut dosyayı kullanıyor
  (`cozumSayfasiYukle`). Tanıma dar tutuldu — başka hataları "zaten var"
  saymak, dosyası yüklenmemiş gönderimi kabul ettirirdi.

---

# Edge Function — bildirim gönderici (`push-gonder`)

## Ne işe yarar

Öğrencinin telefonuna bildirim gönderir. **Kime gideceğine karar
vermez** — onu veritabanı söyler (`0093_bildirimler.sql`). Fonksiyon
kuyruğu alır, gönderir, sonucu yazar.

`dosya-url` ile aynı iş bölümü: **karar SQL'de, gönderim burada.**

## Kurulum

### 1. Önce SQL

`supabase/panel-icin/0093_bildirimler_kisa.sql` panelde çalıştırılmış
olmalı. Çalıştırılmadan fonksiyon yüklenirse bir şey bozulmaz, yalnız
"kuyruk yok" der.

### 2. Fonksiyonu yükleyin

Supabase panelinde **Edge Functions → Deploy a new function**:

1. Fonksiyon adı: **`push-gonder`** (tire ile, birebir böyle)
2. `index.ts` içeriğini yapıştırın — dosya bu klasörde
3. Deploy

### 3. Ortam değişkenleri

Edge Functions → **Secrets** bölümüne üç satır:

| Ad | Değer |
|---|---|
| `VAPID_PUBLIC` | açık anahtar (gizli değil, uygulamada da duruyor) |
| `VAPID_PRIVATE` | **gizli anahtar — yalnız burada** |
| `PUSH_TETIK_ANAHTARI` | zamanlanmış süpürmenin kullanacağı parola |

`SUPABASE_URL` ve `SUPABASE_SERVICE_ROLE_KEY` Supabase tarafından
otomatik sağlanır; elle eklemeyin.

**Gizli anahtar depoya girmez.** Bu depo herkese açık; anahtar yalnız
panelin Secrets bölümünde durmalı.

## Kim çağırabilir

İki meşru yol var; ikisi de `index.ts`in başında gerekçesiyle yazılı:

- `x-sekiz-anahtar` başlığı → zamanlanmış süpürme
- gövdede öğretmenin oturum jetonu → ödev yayınlandıktan hemen sonra
  tarayıcının dürtmesi

Dürtme reddedilse bile bildirim kaybolmaz: kuyruk veritabanında durur ve
süpürme gönderir.

## Zamanlanmış süpürme — son tarih hatırlatması

`.github/workflows/bildirim-supurme.yml` her akşam 19:23'te (İstanbul)
fonksiyonu `x-sekiz-anahtar` başlığıyla çağırır.

Bu iş yalnız "kaçan dürtmeleri toplamak" değil: **dört olaydan biri
olmadan hiç çalışmaz.** "Son tarih yaklaşıyor" bir eylemden değil,
zamanın geçmesinden doğuyor; onu kuyruğa koyacak bir tetikleyici
olamaz. Fonksiyon, ANAHTARLA çağrıldığında kuyruğu boşaltmadan önce
`son_tarih_hatirlatmalarini_kuyrukla()` çalıştırır. Jetonla gelen
dürtmede çalıştırmaz — yoksa öğretmen her ödev yayınladığında günde bir
olması gereken iş onlarca kez koşardı.

GitHub tarafına tek bir secret gerekiyor:

- Depo → **Settings → Secrets and variables → Actions → New repository
  secret**
- Ad: `PUSH_TETIK_ANAHTARI`
- Değer: Supabase panelindeki aynı adlı secret'la **birebir aynı**

Ayrışırsa fonksiyon 401 döner ve iş kırmızı yanar; sessizce bozulmaz.

> **0094'te `index.ts` değişti.** Yukarıdaki hatırlatma çağrısı eklendi.
> Fonksiyon daha önce yüklendiyse panelden bir kez daha yüklenmeli;
> yoksa süpürme çalışır ama hatırlatma üretmez.

## Dürüst sınır

Bildirimin cihaza DÜŞTÜĞÜ ancak gerçek bir telefonda görülebilir.
Buradaki ölçüm gönderim akışını kapsar, teslimi değil.
