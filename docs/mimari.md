# Mimari

## Neden yeniden kurulum

Mevcut ürün tek bir 713 satırlık `index.html`: build yok, tip kontrolü yok,
test yok, bileşen yok, tüm durum global değişkenlerde. 200 öğrenci ölçeğinde
sayfalama, arama, analitik ve denetim izi eklemek bu yapıda mümkün değil.

SEKİZ bunu sıfırdan değil, **mevcut sistemi bozmadan yanına** kuruyor.

## Yayın modeli

```
/index.html      ← MEVCUT UYGULAMA. Canlı, öğrenciler kullanıyor. DOKUNULMAZ.
/tetik.txt       ← dokunulmaz
/app/            ← SEKİZ kaynak kodu (yayınlanmaz, derlenir)
/yeni/           ← build çıktısı — GitHub Pages buradan servis eder
/docs/           ← teknik dokümanlar
/.nojekyll       ← Pages'in Jekyll işlemesini kapatır
```

Kök adres eski uygulamada kalır; SEKİZ `/yeni/` altında gelişir. Öğretmen
onay verdiğinde kök adrese taşınır. Böylece dönem ortasında hiçbir öğrenci
ödev gönderemez duruma düşmez.

**Kaynak neden `/app` altında:** Vite, çalıştığı dizindeki `index.html`'i
giriş noktası sayar. Kaynak kökte olsaydı mevcut uygulamanın `index.html`'i
ile çakışırdı. Bu bir tercih değil, teknik zorunluluk.

**Build çıktısı neden depoda:** GitHub Pages'in varsayılan "deploy from
branch" ayarı depodaki dosyaları servis eder. Çıktıyı commit etmek, repo
ayarı değiştirmeden yayın yapmayı sağlar. Faz 10'da GitHub Actions'a
taşınabilir.

## Teknoloji

| Katman | Seçim | Gerekçe |
|---|---|---|
| Derleyici | Vite 6 | Hızlı, yapılandırması az |
| Arayüz | React 19 | Bileşen modeli, ekip bilgisi yaygın |
| Tip | TypeScript strict | `noUncheckedIndexedAccess` ve `exactOptionalPropertyTypes` dahil |
| Stil | Tailwind 4 | Tokenlar CSS'te `@theme` ile; ayrı config dosyası yok |
| Test | Vitest + Testing Library | Vite ile aynı dönüşüm hattı |
| Veri | `@supabase/supabase-js` | Mevcut altyapı |

**Eklenmeyenler:** UI kit yok, animasyon kütüphanesi yok, ikon paketi yok,
durum yönetimi kütüphanesi yok. Hepsi gerektiğinde eklenir; şimdi eklemek
paket boyutunu ve bakım yükünü karşılıksız artırır.

`react-router-dom` de bilinçli olarak **yok** — Faz 0'da gerçek rota yok.
Faz 2'de öğretmen/öğrenci/veli ekranları gelince eklenecek.

## Dizin düzeni

```
app/src/
  components/ui/      Genel primitifler (Button, Card, Field, Tabs…)
  components/brand/   Markaya özel (Sekiz8Mark, OctagonFrame, EwaluFigure…)
  pages/              Tam ekranlar
  hooks/              Paylaşılan davranış
  lib/                Saf mantık — tokenlar, geometri, kontrast hesabı
  services/           Supabase erişimi (Faz 1'de dolacak)
  types/              Paylaşılan tipler
  styles/             Tokenlar ve fontlar
  test/               Test kurulumu
app/scripts/          Varlık işleme hattı
app/kaynak-varliklar/ İşlenmemiş orijinaller (yayınlanmaz)
app/public/           Yayınlanan statik varlıklar
```

**Ayrım ilkesi:** `lib/` içindeki her şey saf ve test edilebilir olmalı —
React'e, tarayıcıya, ağa bağımlı olmamalı. Geometri oranları ve kontrast
hesabı bu yüzden orada.

## Varlık hattı

`npm run varliklar` → `kaynak-varliklar/` okur, `public/` üretir.

- Ewalu: 4 poz × (3 portre + 2 tam figür) = 20 WebP
- Okul mührü: dairesel maskeli, şeffaf, 3 WebP + 1 PNG
- Video posteri: 1 WebP

Hat tekrarlanabilir: `public/ewalu` ve `public/marka` silinip yeniden
üretilebilir. Kırpma kutuları scriptte açıkça yazılıdır ve gözle
doğrulanmıştır.

**Yalnız WebP üretiliyor** (mühürde bir PNG türevi hariç). WebP 2020'den beri
tüm hedef tarayıcılarda destekli; JPEG yedeği depoyu iki katına çıkarır ve
karşılık vermez.

## Performans

Faz 0 ölçümü:

| Varlık | Boyut | gzip |
|---|---|---|
| JS | 224 KB | 71 KB |
| CSS | 22 KB | 5 KB |
| Font (4 dosya) | 110 KB | — |

Fontlar self-host ve **alt kümelenmiş**: `@fontsource`'un hazır CSS'i
Vietnamca/Kiril/Yunan alt kümelerini de getiriyordu. `@font-face`'ler elle
yazılıp yalnız latin + latin-ext bırakıldı — Türkçe'nin tamamı bu ikisinde
(`ç ö ü` latin'de, `ğ ı İ ş` latin-ext'te). 9 dosya → 4, ~44 KB tasarruf.

Faz 10'da kod bölme ve PDF görüntüleyicinin tembel yüklenmesi gelecek.

## Arşiv

Sınıf **silinmez, arşivlenir** — geçmiş ödevler, gönderimler ve notlar sınıfa
bağlı; silmek tarihi bozar.

`arsiv` başlangıçta yalnız `siniflar_listesi`'nin süzgeciydi. Öğretmen bunu
fark etti ("bir yerde arşivlediğimde artık o sınıf başka bir yerde
görünmemeli") ve ölçüm onu doğruladı: arşivdeki sınıf Pano sayılarında,
Pano listelerinde, Ödevler'de ve Öğrenciler'de duruyordu; öğrenci hâlâ ödev
gönderebiliyordu. **0016** bunu ürün kuralına çevirdi.

**Süzülenler** — arşivdeki sınıf hiçbirinde görünmez:
`ogretmen_panosu` (dört sayı ve son gönderimler), `pano_detay` (dört türün
hepsi), `odevler_listesi`, `ogrenciler_listesi`.

**Süzülmeyen iki uç, bilerek:** `sinif_ogrencileri(p_sinif_id)` ve
`odev_gonderimleri(p_id)`. İkisi de listeleme değil, kimlikle çağrılıyor ve
**arşivden geri dönüş yolunun üzerindeler** — öğretmen Sınıflar'da
"Arşivdekileri de göster" deyip eski sınıfın karnesine bakabilmeli.

**Gönderim de kapanıyor.** `odev_gonder` arşivdeki sınıfı `22023` ile
reddediyor. Sebep: arşivden sonra ödev öğretmenin hiçbir ekranında
görünmüyor; gönderimi açık bıraksaydık öğrenci ödev yollar, ödev hiçbir yere
düşmez ve kimse fark etmez. Öğrenci **ödevlerini ve puanlarını görmeye devam
ediyor** (`ogrenci_odevleri` `sinif_arsiv` bayrağıyla nedenini söylüyor);
gizlenen bir şey yok, kapanan yalnız yeni gönderim.

**Hiçbir veri silinmiyor.** Geri alındığı anda dört liste de, gönderim de
aynen dönüyor — `arsiv_testleri.sql` 7. grubu bunu ölçüyor.

`_sinif_arsivde(uuid)` yardımcısı NULL'ı `false` sayar: `ogrenciler.sinif_id`
boş olabildiği için (sınıfa bağlanmamış özel ders öğrencisi) düz `not
s.arsiv` yazmak LEFT JOIN'de NULL üretir ve o öğrenciyi **sessizce** listeden
düşürürdü.

## Giriş kodları

Öğrenci ve veli kodları birer **şifredir**. Üç kural:

1. **Hiçbir liste ucu kod taşımaz.** `ogrenciler_listesi`, `sinif_ogrencileri`,
   `pano_detay` — hiçbiri. `kodlar_testleri.sql` 5. grubu bunu ölçüyor ve
   denetimin kendisinin işe yaradığını da ayrıca kanıtlıyor.
2. **Kodun tek çıkış kapısı `ogrenci_kodlari(p_token, p_id)`** — öğrenci
   başına. Bir sınıfın ya da tümünün kodlarını döndüren uç **yok**.
3. **Arayüz kodu ekran açılırken çekmez.** Kodlar sekmesinde sınıf açılınca
   yalnız isimler görünür; kod, dokunulan öğrenci için o an istenir. Aynı
   anda tek öğrencinin kodu açık kalır — ikinci bir isme dokunmak öncekini
   hem ekrandan hem state'ten düşürür.

**0017 bu yüzden geri alındı.** İlk sürümde `sinif_kodlari` bir sınıfın tüm
kodlarını tek yanıtta döndürüyordu. Öğretmenin isteği — "bir öğrenciye
kodunu gösterirken diğerlerininki görünmesin" — bunu hem gereksiz hem yanlış
kıldı: ekranda birini gösterip diğerlerini gizlemek, kodları ağ yanıtında ve
bellekte bırakırdı. Cevap anahtarında en baştan reddettiğimiz desenin
aynısı (Part XXI). `0018` fonksiyonu kaldırdı.

Ölçüldü: sınıf açıldığında kod isteği **0**; bir öğrenciye dokununca **tam
bir** istek ve gövdesinde yalnız o öğrencinin kimliği; ikinciye geçince
öncekinin kodu **DOM'da bile kalmıyor**.

Pasif öğrencinin kodu yoktur: `ogrenci_pasiflestir` `giris_kodlari`
satırlarını siler ve oturumlarını iptal eder.

## Veli ve mesajlaşma

Öğretmenin kararı: **veliye mesaj uygulama içinde gider** — SMS ya da
WhatsApp yok. Bunun doğrudan sonucu, veli ekranının da olması: mesaj
yazılıp hiçbir yere düşmemesi olmaz.

**Veliler sekmesi iki soruya birden cevap veriyor.** Üstte *Yanıt
bekleyenler* (sınıf ayrımı olmadan, en uzun süredir cevapsız duran üstte),
altında sınıf listesi. Diğer sekmelerdeki "önce sınıf" deseni korunuyor ama
acil olan yukarı çıkıyor; sınıfların altına gömseydik öğretmen bekleyen bir
veliyi ancak o sınıfa girerse görürdü.

**Okunmamış sayımı:** veliden gelen ve öğretmenin o yazışmayı en son
okuduğu andan sonra yazılmış mesajlar. Yazışma ekranı açılınca
`ogretmen_okudu` kendiliğinden çağrılıyor — ayrı bir "okundu işaretle"
düğmesi öğretmene iş çıkarmaktan başka bir şey yapmazdı.

**Mesaj metni listelerde yok**, yalnız sayı ve zaman. Kod listesindeki
kuralın aynısı: ortak bir ekranda bütün velilerin yazdıkları yan yana
durmasın.

### Şema kusuru — 0019'da düzeltildi

`okundu` tablosunun birincil anahtarı yalnız `ogrenci_id`'ydi; bir öğrenci
için tek satır vardı ve veli okuduğunda öğrencinin kaydı, öğrenci
okuduğunda velininki eziliyordu. Öğretmenin okuma durumuna ise hiç yer
yoktu. Bugüne kadar görünmemesinin sebebi basit: `okundu_isaretle` Faz
1'den beri **hiç çağrılmamıştı**. Anahtar `(ogrenci_id, rol)` yapıldı ve
`ogretmen` rolü eklendi.

Bu değişiklik `veli_paneli`'ni **kırdı**: `son_gorulme` alt sorgusu rol
süzgeci olmadığı için üç satır dönüp fonksiyonu çökertti. Bunu tahmin değil
test yakaladı; onarım aynı migration'da duruyor ki biri uygulanıp öbürü
unutulmasın.

### Kural 6 sınırı

**Veliye cevap anahtarı hiçbir koşulda gitmez.** `veli_paneli` anahtarı,
anahtar dosya yolunu ve anahtarın içeriğini döndürmüyor; veli
`dosya_erisim_izni` ile anahtar PDF'ini de açamıyor.
`veliler_testleri.sql` 7. grubu dördünü **ayrı ayrı** ölçüyor ve denetimin
kendisinin çalıştığını öğretmen ucuyla karşılaştırarak kanıtlıyor. En sert
durum seçildi: ödev yayında, süresi dolmuş, öğrenci teslim etmemiş.

Velinin gördüğü şey **süreç**: çocuğu ödevini yapmış mı, kaçını kaçırmış,
aldığı puan ne. Çözümler değil.

## Konu analizi ve yanlış soru numaraları (0020)

Öğretmenin iki isteği: *"hangi konuda eksiği olduğu, yani hangi konuya
çalışması gerektiği bildirilmeli"* ve *"öğretmen de hangi soruları yanlış
yaptığını görsün, veli de görebilsin."*

**Eşleme öğretmenden geliyor, tahmin edilmiyor.** `odevler.konular` soru
numarasını konu adına bağlıyor (`{"1":"Türev","2":"Türev"}`). Arayüz girişi
aralıkla kolaylaştırıyor ("1–5: Türev") ama saklama biçimi soru başına:
aralık saklansaydı tek bir sorunun konusunu değiştirmek aralığı bölmek
demek olurdu. Konu **zorunlu değil** — girilmemiş ödev eskisi gibi çalışır,
yalnız analiz çıkmaz.

**Analiz sunucuda hesaplanıyor; bu bir tercih değil zorunluluk.** Veli de
konu analizini görüyor, ama veliye cevap anahtarı gitmiyor (yukarıdaki
Kural 6 sınırı). Tarayıcıda hesaplasaydık anahtarı göndermek gerekirdi.

**`_konu_analizi` ve `_soru_dokumu`, `_puanla` ile birebir aynı dallanmayı
uyguluyor:** boş cevap boş sayılır, anahtarı olmayan soru öğrenciyi
cezalandırmaz. Ayrışsalardı öğrenci 100 alıp "şu konuda eksiğin var"
uyarısı görebilirdi. Migration kendi denetiminde bunu her uygulamada
yeniden ölçüyor; `konu_testleri.sql` 2. grubu da analizin toplamını
gönderimde **saklanan** puanla karşılaştırıyor.

**Soru numarası kime ne kadar gidiyor:**

| Kim | Ne görüyor |
|---|---|
| Öğrenci | Kendi cevabı, anahtar (teslimden sonra), konu analizi — hepsi zaten vardı |
| Öğretmen | Yanlış ve boş soru **numaraları**, öğrenci başına; sınıfın konu özeti |
| Veli | Yalnız **numara** — `Yanlış: 3, 7` |

Veliye numara gidiyor, **şık gitmiyor**: ne çocuğun işaretlediği ne de
doğru olan. Numara "hangi soruda takıldı" der ve velinin işine yarar; dört
şıklı bir soruda şıkkı göndermek anahtara doğru atılmış bir adım olurdu.
`konu_testleri.sql` 12. grubu velinin yanıtında iki şıkkın da geçmediğini
ayrı ayrı ölçüyor.

### Ödev PDF'inden okunanlar — ve neden AI yok

Öğretmen konuların AI ile tahmin edilmesini istedi. Gerçek bir ödev PDF'i
(`10C_uslu_koklu_SORULAR.pdf`) ölçüldü ve sonuç isteği **teknik olarak
imkânsız** kıldı: PDF'te metin katmanı var, ama **soruların metni yok**.
Sorular görsel olarak gömülü (4 sayfada 14 görsel, soru başına bir resim);
metin katmanında yalnız çerçeve duruyor. AI'ya gönderilecek soru metni diye
bir şey yok.

Öğretmenin kararı: **"Önce AI'sız, AI sonra."** Bu yüzden `lib/odev-pdf-ozeti.ts`
AI kullanmıyor, yalnız okunabilen çerçeveyi okuyor:

| Okunan | Nereden |
|---|---|
| Soru sayısı | Puan tablosu (`SORU 1 2 … 10 TOPLAM`) **ve** soru başlıkları (`01 10 Puan`) |
| Ödevin konusu | Başlık satırının ilk `·` parçası |
| Sınıf | Alt bilgideki `· 10C ·` |

**İki bağımsız soru sayısı sinyali birbirini denetliyor. Çelişirlerse
hiçbiri seçilmez** — ekran ikisini de gösterip kararı öğretmene bırakıyor.
Sessizce birini seçmek yanlış soru sayısı demek, yanlış soru sayısı da
cevap anahtarının kırpılması demek (`odev_guncelle`).

**Hiçbir alan kendiliğinden dolmuyor.** Kutu ne bulunduğunu söylüyor,
uygulayan öğretmen. Onayladığı konu yalnız konu ALANINI dolduruyor; hiçbir
soruya konu yazmıyor — öğretmen aralığı belirleyip "Ata"ya basana kadar
kayıt değişmiyor. Sinyal bulunamazsa ya da PDF okunamazsa kutu hiç çıkmıyor
ve ekran bugünkü gibi çalışıyor.

Testler tek bir PDF'e uydurulmadı: öğretmenin gerçek 37 satırı sabit veri
olarak duruyor, ama yanında taranmış PDF, tanınmayan şablon, çelişkili
sinyal, ardışık olmayan numaralar ve düz metinde geçen "SORU" tuzağı da
ölçülüyor. Gerekçe kayıtlı bir hata: cevap anahtarı turunda kendi ürettiğim
örneklere uyan bir desen, gerçek PDF'te 0/10 çıkmıştı.

## Özel ders: dersler ve ödemeler (0021)

Özel ders öğrencisi için ders programı ve ödeme takibi. `ders_ekle`,
`ders_sil`, `odeme_ekle`, `odeme_degistir`, `odeme_sil` 0004'ten beri
yazılıydı ve yetkileri verilmişti, ama **üçü `p_id` istiyor ve öğretmenin
o id'yi öğrenebileceği hiçbir uç yoktu**. Yani ödeme "ödendi"
işaretlenemiyor, ders silinemiyordu. 0021 tek bir okuma ucu
(`ozel_ders_detay`) ekleyerek beş yazma ucunu kullanılabilir kıldı; yeni
yazma ucu açılmadı.

### Kimin neyi gördüğü

Öğretmenin kuralı: **"Ödeme detaylarını öğrenci görmesin. Yani özel ders
öğrencim."** Para velinin ve öğretmenin meselesi; çocuk ödevine çalışırken
borç bilgisiyle karşılaşmamalı.

| | Ders programı | Ödeme tutarı | Ödeme `id` |
|---|---|---|---|
| Öğretmen — `ozel_ders_detay` | geçmiş **ve** gelecek | var | **var** |
| Veli — `veli_paneli` | yok | var | **yok** |
| Öğrenci — `ogrenci_odevleri` | yalnız gelecek | **yok** | yok |

Üç satırın gerekçesi ayrı ayrı:

- **Öğretmene geçmiş dersler de dönüyor** — "kaç ders yaptık" sorusunu o
  soruyor. Öğrenciye yalnız gelecek dönüyor, çünkü onun işine yarayan o.
- **Veliye `id` gitmiyor.** Veli parayı görmeli (ödeyen o) ama
  yönetmemeli; id göndermek silme/değiştirme yoluna açık kapı bırakırdı.
- **Öğrenciye ödemeyle ilgili hiçbir alan gitmiyor** — tutar da, alan adı
  da yok.

Sınır **sunucuda**: ayrı uçlar ve rol denetimi. Arayüzde gizlemek değil —
gizlenen veri gönderilmiş veridir (Part XXI, cevap anahtarındaki kuralın
aynısı). Öğrenci ve veli `ozel_ders_detay`'ı çağırdığında `42501` alıyor.

### Kural iki bağımsız katmanda zorlanıyor

Yazılı olmayan bir kural sessizce bozulur. Bu yüzden iki ayrı yerde
ölçülüyor:

1. **Migration'ın kendi denetimi** — `0021` uygulanırken
   `ogrenci_odevleri`'nin gövde metninde `tutar|odendi|odemeler` arıyor;
   bulursa **hata verip dağıtımı durduruyor**. Yani öğrencinin ucuna ödeme
   alanı ekleyen bir migration canlıya çıkamaz.
2. **Çalışma anı testi** — `ozel_ders_takibi_testleri.sql` 4. grubu, en
   sert durumu kuruyor (özel ders öğrencisi, ödenmemiş 800 TL borcu, dersi
   var) ve öğrencinin yanıtında hem **alan adını** hem **tutar değerini**
   ayrı ayrı arıyor. Denetimin işe yaradığı, aynı tutarın öğretmenin
   ucunda **bulunduğu** gösterilerek kanıtlanıyor — aksi hâlde boş bir
   metinde arıyor olurduk.

3. **Sayım denetimi** — yukarıdaki ikisi *bilinen* uçları koruyor. Üçüncüsü
   soruyu tersine çeviriyor: anon'un çağırabildiği, gövdesinde ödeme alanı
   geçen **her** fonksiyon ya öğretmen ya veli şartı taşımalı. Bugün altı uç
   var (`disa_aktar`, `odeme_ekle/degistir/sil`, `ozel_ders_detay` öğretmen
   şartlı; `veli_paneli` veli şartlı) ve öğrenci altısında da `42501` alıyor.

Birincisi devre dışı kalsa ikincisi yakalar. Üçüncüsü ise **yarın yazılacak**
uçlar için: paraya dokunan yeni bir uç eklendiğinde test kırılır ve yazan kişi
"öğrenci bunu görmeli mi?" sorusunu cevaplamak zorunda kalır. Kuralın yazılı
olmadığı yerde sessizce bozulmasını engelleyen şey budur.

## Ana ekrana ekleme ve sürüm denetimi

SEKİZ telefonda ana ekrana eklenebiliyor: kendi simgesi, tam ekran açılış,
adres çubuğu yok. `public/manifest.webmanifest` + `apple-touch-icon`.

**Simge marka işareti, okul mührü değil.** Mühür yalnız ≥96 px bağlamlarda
kullanılıyor (Kural 8); 48 px'lik bir ana ekran simgesinde halka yazısı ve
köprü çizgileri okunmazdı. Üç çıktı üç ayrı sebeple üretiliyor: `any`
(tarayıcının olduğu gibi kullandığı), `maskable` (Android simgeyi daireye
kırpar — çizim iç %80'e sığdırılıyor), ve iOS için **şeffaflığı olmayan**
180 px PNG (iOS şeffaf pikselleri siyah basar).

`scope` ve `start_url` **`/yeni/`** ile sınırlı: kök adresteki eski
uygulama hiçbir koşulda bu uygulamanın kapsamına girmiyor.

### `?y=N` zahmetinin sonu

GitHub Pages HTML'i `cache-control: max-age=600` ile gönderiyor (ölçüldü).
Yeni sürüm yayınlandıktan sonra 10 dakika boyunca tarayıcı eskisini
gösterebiliyordu; öğretmen bunu adres çubuğuna elle `?y=N` yazarak
aşıyordu.

Artık her yapı bir sürüm damgası alıyor (`vite.config.ts` → `surumDamgasi`).
Damga hem pakete gömülüyor hem `surum.json`'a yazılıyor. Çalışan uygulama o
dosyayı **`cache: 'no-store'`** ile okuyor — o bayrak isteğin tarayıcı
önbelleğini atlamasını sağlıyor, yani HTML eski olsa bile yeni sürüm
saniyeler içinde fark ediliyor. Açılışta, sekmeye dönüşte ve yarım saatte
bir bakılıyor.

Fark varsa üstte bir şerit çıkıyor: *"Yeni sürüm hazır · Yenile"*. Toast
değil — toast 4 saniyede kaybolur ve kaçırılırdı. "Yenile" `reload()`
yapmıyor (o yine önbellekteki HTML'i getirebilirdi), adrese `?s=<sürüm>`
ekleyip geçiyor: **öğretmenin elle yaptığı şeyin aynısı, artık uygulama
kendi yapıyor.**

### SERVICE WORKER YAZILMADI — bilinçli karar

Service worker cihaza yerleşir ve sayfayı kendisi sunmaya başlar. Hatalı
yazılırsa eski sürümü sonsuza kadar servis eder ve kullanıcı bunu
temizleyemez. Ölçüldü ki getirisi de yok:

| İstenen | SW gerekli mi | Nasıl karşılandı |
|---|---|---|
| Ana ekrana ekleme, tam ekran, simge | hayır | manifest + `apple-touch-icon` |
| Yeni sürümü fark etme | hayır | `surum.json`, `no-store` |
| Çevrimdışı çalışma | evet — **ama anlamsız** | bütün veri Supabase'den geliyor |

Tek kayıp: Android Chrome'un "Uygulamayı yükle" kutusu SW istiyor. SW'siz
de menüden "Ana ekrana ekle" çalışıyor ve manifest'e uyuyor.

`npm run pwa-denetim` **hiçbir service worker kaydedilmediğini** ölçüyor —
"eski uygulama etkilenmez" iddiasının kanıtı bu.

### Bilinen sınırlar

- Ana ekrana ekledikten sonra **bir kez daha giriş** gerekiyor: iOS'ta tam
  ekran uygulama, Safari'den ayrı bir depolama alanı kullanıyor.
- Uzun süre açılmayan uygulamada iOS oturumu düşürebilir.
- Çevrimdışı çalışmıyor; bu bilinçli.

## Bildirimler — kabuktaki rozetler (0022)

Öğretmen veliden mesaj geldiğini eskiden ancak Veliler sekmesine girerek,
puan bekleyen gönderimi ancak Pano'ya bakarak öğreniyordu. Artık iki sekmede
rozet duruyor: **Veliler** → okunmamış veli mesajı, **Ödevler** → puan
bekleyen gönderim.

| Sayı | Ölçüt |
|---|---|
| `okunmamis_mesaj` | veliden gelen, öğretmenin o yazışmayı en son okumasından **sonra** yazılmış mesajlar |
| `puan_bekleyen` | açık uçlu ödevin `durum = 'incelemede'` gönderimleri |

Arşivdeki sınıf ve pasif öğrenci **sayılmıyor**: öğretmenin hiçbir
listesinde görünmeyen bir öğrenci için rozet göstermek, tıklayınca boş
ekrana götüren bir sayı üretirdi (0016 kuralı).

**Ayrı bir uç yazıldı** (`bildirim_sayilari`) çünkü rozet her ekranda
duruyor ve aralıklı yokleniyor. `veliler_listesi` bütün aktif öğrencileri
dolaşıp her biri için iki alt sorgu çalıştırıyor — 300 öğrencide her
yoklamada 600 alt sorgu demek.

Ölçütler o iki uçtan **kopyalandı**, uçlar çağrılmadı: yeni imza açmak 0007
tuzağını davet ederdi. İki yerde iki farklı sayı çıkmasın diye test,
rozetin Pano ve Veliler sekmesiyle **birebir aynı** olduğunu ayrıca
ölçüyor.

**Rozet sıfırda hiç çizilmiyor** ve 99'dan büyük sayı `99+` oluyor. Rozet
`aria-hidden`; sayı sekmenin `aria-label`'ında geçiyor ("Veliler, 3
okunmamış mesaj") — ekran okuyucu kullanan biri rozeti göremez.

**Öğrenci ve velide rozet yok.** İkisinin de kabuğu tek ekran; rozetin
duracağı bir sekme çubuğu yok. Bilgi zaten yüzeyde: öğrencinin ödev listesi
her satırda puanı ya da "Değerlendiriliyor"u gösteriyor, veli paneli
açılınca mesajları gösterip `okundu_isaretle`'yi çağırıyor.

**Uç çalıştırılmamışsa arayüz bozulmuyor:** `bildirim_sayilari` yoksa
sayılar sıfır kalır, rozet çizilmez, hata mesajı çıkmaz ve oturum düşmez.

## Toplu öğrenci ekleme (0024)

Öğrenci eklemenin tek yolu tek tek diyalogdu: **12 sınıf × ~30 öğrenci =
360 kez**. Karnelerin, rozetlerin, konu analizinin hiçbiri öğrenci
girilmeden bir şey göstermediği için bu, bütün ürünün önündeki tıkaçtı.

**Uç: `ogrenciler_toplu_ekle(p_token, p_tur, p_sinif_id, p_adlar jsonb)`**
— öğretmene özel, en fazla 200 ad, dönen: her öğrenci için `id`, `ad` ve
iki kod. (0043'te beşinci bir parametre eklendi ve eski imza düştü:
aşağıya bakın.)

**Neden yeni uç — istemciden döngü yetmez.** 30 ayrı `ogrenci_ekle` çağrısı
30 ayrı işlem demek: ağ 17. öğrencide koparsa 16 öğrenci eklenmiş, 14'ü
eksik ve öğretmen hangisinin girdiğini bilmiyor. Tek uç tek işlem:
**hepsi ya da hiçbiri.** Geçersiz tek bir ad bütün partiyi reddediyor ve
kaçıncı satır olduğunu söylüyor.

Kod üretimi kopyalanmıyor: `_yeni_kod()` (0003) çağrılıyor — ikinci bir
üretici bir gün iki farklı alfabe ya da iki farklı uzunluk demek olurdu.

**Mükerrer ad reddedilmiyor.** Şemada `ogrenciler.ad` üzerinde UNIQUE yok
ve olmamalı: bir okulda aynı adda iki öğrenci gerçekten olur. Sunucu
ekliyor; **uyarı arayüzde**, karar öğretmenin. Arayüz hem yapıştırılan
listenin kendi içindeki hem o sınıfta zaten kayıtlı olan adları işaretliyor.

### Türkçe büyük/küçük harf tuzağı — ölçüldü

e-Okul listeleri BÜYÜK HARF geliyor. Düzeltme `lib/ogrenci-listesi.ts`
içinde ve **düz `toLowerCase()` kullanılamaz**:

```
ALİ YILMAZ IŞIK   toLowerCase()           → "ali̇ yilmaz işik"   ✗ (23 karakter)
ALİ YILMAZ IŞIK   toLocaleLowerCase('tr') → "ali yılmaz ışık"   ✓ (22 karakter)
```

Düz yol `i` harfinin ardına ayrı bir **birleşen nokta** (U+0307) ekliyor ve
`I` harfini `i` yapıyor — "IŞIK" adı "Işik" diye kaydedilirdi. Ekranda
neredeyse aynı görünür; arama tutmaz, sıralama bozulur, çocuğun adı sessizce
bozuk kalır. Testte birleşen noktanın **çıkmadığı** ayrıca ölçülüyor.

Düzeltme açılıp kapatılabiliyor; varsayılanı ölçüme göre: satırların
%80'inden fazlası tamamen büyük harfse açık geliyor. Önizlemede her zaman
**kaydedilecek hâl** görünüyor.

### Kodların dağıtımı — 0018 ile denge

Öğretmenin kararı "ikisi de olsun": sonuç ekranında hem tablo hem
indirilebilir CSV. 0018'de "bir öğrenciye kodunu gösterirken diğerlerininki
görünmesin" kuralını koymuştuk; toplu tablo o kapıyı bilerek aralıyor, o
yüzden ekranda uyarı ve tek dokunuşluk **"Kodları gizle"** var (gizleme
tabloyu DOM'dan kaldırıyor, yalnız görsel değil — testte ölçülüyor).

CSV **UTF-8 BOM** ile başlıyor ve **noktalı virgülle** ayrılıyor: BOM'suz
Excel dosyayı Windows-1254 sanıp "Çobanoğlu"yu "Ãobanoğlu" yapıyor, virgülle
ayrılsa Türkçe Excel'de her şey tek sütuna düşüyor.

**Kodlar bir kez gösteriliyor.** Sayfadan çıkınca kayboluyor; sonradan
Kodlar sekmesinden öğrenci öğrenci alınıyor (0018 yolu).

### PDF yolu buraya bağlanacak

Metin katmanlı e-Okul PDF'i geldiğinde `pdfSatirlariniOku`'nun döndürdüğü
satırlar aynı `listeyiCoz`'e verilecek; ikinci bir ayrıştırıcı yazılmayacak.
Bugün elde olan liste PDF'i taranmış bir görüntü ve o hattan sıfır satır
okunuyor — bu yüzden bu tur yapıştırmayla çalışıyor.

## Konu karnesi — dönem geneli (0023)

`konu_ozeti` (0020) **tek bir ödevin** dökümüdür; `sinif_ogrencileri` (0013)
iki ortalama verir ama konu da zaman da taşımaz. Yani *"sınıfım dönem
boyunca hangi konuda zayıf?"* sorusu 0023'e kadar hiçbir ekranda
sorulamıyordu.

**Tek uç: `konu_karnesi(p_token, p_sinif_id, p_ogrenci_id)`** — öğretmene
özel. İkisinden **tam olarak biri** verilir; ikisi birden ya da hiçbiri
`22023` ile reddedilir. Sessizce birini seçmek, öğretmenin baktığını
sandığı şeyle ekranda gösterileni ayırırdı.

| Alan | İçerik |
|---|---|
| `kapsam` | `{ tur: 'sinif' \| 'ogrenci', ad, sinif, mevcut }` |
| `odev_sayisi` | değerlendirilmiş ödev sayısı |
| `konular` | `{konu, toplam, dogru, yanlis, bos}` — **en zayıf başta** |
| `gelisim` | `{odev, tarih, tur, deger, gonderen, mevcut}` — kronolojik |

**Ölçütler kopyalanıyor, uçlar çağrılmıyor** (0022'deki desen).
"Değerlendirilmiş ödev" = yayında **ve** süresi dolmuş — `sinif_ogrencileri`
ile birebir aynı. Konu toplama `konu_ozeti` ile aynı `_konu_analizi`
çağrısını ve aynı sıralamayı kullanıyor; test eşitliği ayrıca ölçüyor.
Mevcut uçların gövdesine dokunulmuyor, imzalarına parametre eklenmiyor
(0007 tuzağı).

**Konu dökümü yalnız test ödevlerinden; `gelisim`'e açık uçlu da giriyor.**
Açık uçlunun cevap anahtarı yok — konu dökümüne girseydi her soru "boş"
sayılır ve öğretmene uydurma bir eksik listesi çıkardı. Ama puanı var,
dolayısıyla gelişimden çıkarmak resmin yarısını silerdi.

**Gönderilmeyen ödevde `deger` `null`, 0 değil.** Sıfır yazmak "sıfır aldı"
demektir; göndermemek başka bir şeydir. Kaç kişinin gönderdiği ayrı alanda.

**Hiçbir eğilim iddiası yok** — ne ok, ne "yükseliyor", ne "düşüyor". Üç
ödevden yön çıkarmak ölçülemeyecek bir iddia olurdu ve o iddia yanlışsa
öğretmen bir çocuk hakkında yanlış bir cümle kurar.

**Arşiv ve pasif — sorulan şeye göre.** Sınıf karnesinde pasif öğrenci
sayılmıyor (`sinif_ogrencileri` ile aynı). Ama uç bir liste değil, kimlikle
çağrılıyor: pasif bir öğrencinin ya da arşivlenmiş bir sınıfın karnesi
istendiğinde **yine dönüyor** — tam olarak 0016'nın `sinif_ogrencileri` ve
`odev_gonderimleri` için bilerek bıraktığı geri dönüş yolu. Bunun bilinen
bir sonucu var: `konu_ozeti` gönderimleri hiç süzmediği için pasif
öğrencinin gönderimi orada sayılır, karnede sayılmaz. Test bu farkı
gizlemiyor, beklenen büyüklükte olduğunu ölçüyor.

**Öğrenci ve veli çağıramıyor.** Dönem geneli "zayıf konular" listesini bir
çocuğa göstermek ayrı bir karardır — hangi tonda, hangi eşikten sonra,
kimin ağzından? Öğretmen istemedi.

**Ölçülen maliyet.** Uç her soruyu jsonb'den okuyor, yani tahmin edilmedi:

| Yük | Sınıf karnesi | Öğrenci karnesi |
|---|---|---|
| 30 öğrenci × 20 ödev × 10 soru | 38–45 ms | 2,7 ms |
| 35 öğrenci × 40 ödev × 20 soru (bir yıl) | **169 ms** | 6,6 ms |

Karşılaştırma: aynı veride `sinif_ogrencileri` 1,8–3,9 ms,
`odev_gonderimleri` 5 ms. Karne belirgin olarak daha pahalı; bu yüzden
**ayrı yükleniyor** (`KonuKarnesiBolumu`'nun kendi `useVeri`'si var) ve
sayfanın geri kalanı onu beklemiyor. Rozetlerin aksine yoklanmıyor: yalnız
öğretmen o sayfayı bilerek açtığında bir kez çalışıyor.

**Uç çalıştırılmamışsa ekran bozulmuyor:** PostgREST'in İngilizce
`schema cache` hatası gösterilmiyor; yerine "0023'ün panelde çalıştırılması
gerekiyor" yazan sakin bir kart çıkıyor ve sayfanın geri kalanı çalışmaya
devam ediyor.

## İki ayrı yazışma ve rol sekmeleri (0025)

Öğretmenin isteği: *"Mesajlar kısmında öğrenci öğretmenle, veli öğretmenle
olacak şekilde"*, ve öğrenci/veli girişlerine sekmeler.

### Sınır ŞEMADA, arayüzde değil

0025'e kadar `mesajlar` tablosunda öğrenci başına **tek** akış vardı.
Öğrenciye o akışı olduğu gibi açsaydık çocuk, velisinin öğretmenle
yazdıklarını okurdu — *"Ali son zamanlarda çok tembelleşti, ne
yapmalıyız?"* gibi cümleleri. Bu bir görünürlük tercihi değil; gizlenen
veri gönderilmiş veridir (Part XXI).

Bu yüzden `mesajlar.kanal` sütunu geldi (`'veli'` / `'ogrenci'`) ve
okuma uçları o sütuna göre süzüyor:

| Uç | Kime | Hangi kanal |
|---|---|---|
| `ogrenci_mesajlari` | öğrenci | yalnız `ogrenci` |
| `veli_paneli.mesajlar` | veli | yalnız `veli` |
| `mesajlar_ogretmen(…, p_kanal)` | öğretmen | seçtiği kanal |

**Rol kanalı belirliyor, parametre değil.** `mesaj_gonder`'de veli her
zaman `veli`, öğrenci her zaman `ogrenci` kanalına yazıyor; parametre
yalnız öğretmen için anlamlı. Yani veli `p_kanal='ogrenci'` göndererek
çocuğunun yazışmasına giremiyor.

### `okundu` anahtarı neden üç sütun oldu

Öğretmenin artık öğrenci başına **iki** okuma işareti var. Anahtar
`(ogrenci_id, rol)` kalsaydı veli yazışmasını okumak öğrenci yazışmasını
da okunmuş sayardı ve **çocuğun mesajı sessizce kaybolurdu** — 0019'un
bir kez düzelttiği hatanın aynısı. Anahtar `(ogrenci_id, rol, kanal)`.

### PL/pgSQL tuzağı — değişken adı sütun adıyla aynı olmamalı

`okundu_isaretle`'de yerel değişkeni `kanal` diye yazmıştım.
`insert … on conflict (ogrenci_id, rol, kanal)` hedefinde PostgreSQL
değişkenle sütunu ayıramıyor:

```
ERROR: column reference "kanal" is ambiguous
DETAIL: It could refer to either a PL/pgSQL variable or a table column.
```

Değişkenler `v_kanal` oldu. Kural: sütun adını yerel değişken adı olarak
kullanma.

### Sekmeler

| Giriş | Sekmeler |
|---|---|
| Öğrenci (okul) | Pano · Ödevler · Mesajlar |
| Öğrenci (özel ders) | Pano · Ödevler · Mesajlar |
| Veli (okul) | Pano · Ödevler · Mesajlar |
| Veli (özel ders) | Pano · Ödevler · **Ödemeler** · Mesajlar |

Üç kabuk da `components/layout/SekmeCubugu.tsx`'i kullanıyor; öğretmen
kabuğunun görünümü değişmedi. Öğrenci ve veli geniş ekranda **yatay**
sekme satırı kullanıyor, öğretmendeki gibi yan menü değil: ikisinin de
düzeni ortalanmış 880 px'lik tek sütun.

**Ödemeler sekmesi yalnız özel derste.** Rotası okul velisinde de tanımlı
(adresi elle yazan veli beyaz ekranla kalmasın), yalnız sekmesi
çizilmiyor; veri zaten sunucudan boş geliyor.

**Öğrenci ekranlarında para bilgisi yok** — öğretmenin kalıcı kuralı.
Sınır sunucuda: `ogrenci_odevleri` tutar/ödendi diye bir alan hiç
göndermiyor. `app/scripts/kabuk-denetimi.mjs` bunu üç öğrenci ekranında
hem ekran metninden hem **ağ yanıtından** ölçüyor, ve aramanın çalıştığını
aynı desenin velinin ödeme ekranında eşleştiğini göstererek kanıtlıyor.

**Ewalu yalnız öğrenci Panosunda ve ödev sonucu ekranında.** Sekmeler
gelince `Odevlerim`'deki Ewalu kaldırıldı; her sekmede karakter
göstermek Part VII'nin açıkça uyardığı şey.

### Öğretmen tarafı

Öğrenci yazışmaları **Öğrenciler** sekmesinde (öğretmenin kararı):
listenin üstünde "Yanıt bekleyen öğrenciler", öğrenci detayında Mesajlar
düğmesi. Veliler sekmesi aynen kaldı. Rozet **tek**: iki ayrı sayı
öğretmene iki ayrı yer aratırdı.

### Mesaj satırı: ad ve mesaj aynı satırda

İlk sürümde gönderen etiketi kendi satırındaydı, mesaj balonu altındaydı.
Öğretmen bunu bildirdi: *"Öğrenciden gelen mesaj öğrencinin isminin
yanında olmalı. Ayrı bir satırda olmamalı o mesajlar."*

Artık ad balonun **içinde** kalın bir ön ek, mesaj hemen yanında, saat en
sonda küçük ve soluk. Saat neden adın yanında değil: 360 px'de ad + saat +
mesaj tek satıra sığmıyor ve metin satırlarca aşağı iniyordu.

Öğretmen ekranında etiket artık **öğrencinin gerçek adı**
(`mesajlar_ogretmen.ogrenci.ad`). **Veli tarafında ad yok ve
uydurulmuyor** — şemada veli adı diye bir alan yok, yalnız veli KODU var;
orada "Veli" yazıyor.

Kim yazdı bilgisi hâlâ **renkle değil yazıyla da** veriliyor; ön ek bu
güvenceyi koruyor.

`kabuk-denetimi.mjs` bunu sınıf adına ya da HTML yapısına bakarak değil,
adın ve mesajın `getBoundingClientRect().top` değerlerini karşılaştırarak
ölçüyor — ekranda gerçekten aynı hizada mı, sorulan bu.

**Dürüst sınır:** çok uzun tek bir kelimeyle başlayan bir mesaj yine alt
satıra sarar. Bu normal metin akışı; verilen güvence "ad kendi satırına
zorlanmıyor", "hiçbir mesaj hiçbir zaman sarmaz" değil.

## Öğrenci ve veli kendi konu karnesini görüyor (0026)

0023'te konu karnesi **yalnız öğretmene** açılmıştı ve sebebi yazılıydı:
dönem geneli "zayıf konular" listesini bir çocuğa göstermek ayrı bir
karardı. Öğretmen bu turda kararı verdi.

### Yeni uç PARAMETRE ALMIYOR — ve asıl güvence bu

`kendi_karnem(p_token)`. `p_ogrenci_id` alsaydı "başkasının karnesini
isteyemez" bir DENETİM olurdu: yazılır, unutulur, bir düzenlemede düşer.
Parametre hiç olmayınca başkasının karnesini istemek **yapı gereği**
imkânsız — sorulacak bir kimlik yok, öğrenci oturumdan geliyor.
(`ogrenci_mesajlari` ve `veli_paneli` ile aynı desen.) Test, kimlik alan
bir ikinci imzanın açılmadığını ayrıca ölçüyor.

`konu_karnesi`'ye dokunulmadı: imzası ve öğretmen şartı 0023'teki gibi.

### Ne gitmiyor ve neden

| Gitmeyen | Sebep |
|---|---|
| sınıf mevcudu, ortalaması | bir çocuğa "sınıfın neresindesin" demek bu ekranın işi değil |
| başka öğrencinin verisi | sorgu kendi `ogrenci_id`'sine bağlı |
| `gelisim`'de `gonderen`/`mevcut` | sınıf bilgisi; kıyas kapısını açardı |
| cevap anahtarı | Kural 6 — `_konu_analizi` yalnız sayı döndürüyor |
| ödeme | öğretmenin kalıcı kuralı |

Öğrenci ve veli **aynı** karneyi görüyor (aynı çocuk); test bunu da
ölçüyor. Sayıların öğretmenin `konu_karnesi` çıktısıyla **birebir** aynı
olduğu bağlanmış durumda — ayrışırlarsa test kırılıyor.

### Sekme adı "Karnem" değil "Konularım"

Türkiye'de "karne" okulun resmî not karnesidir; o sekmeye basan bir çocuk
notlarını bekler, oysa içeride konu dökümü var. Etiket tek satırlık bir
değişiklik.

### Cümle taslak ve tek dosyada

`lib/karne-sozu.ts` — üç durum (veri yok / hepsi tam / eksik var), her
biri öğrenci ve veli sesiyle. `lib/ewalu-puan.ts`'teki desen: cümleler
öğretmenindir, buradakiler taslaktır ve tek dosyadan değişir.

Üçünde de **kıyas yok, eğilim iddiası yok**, çocuğu değil işi işaret
ediyor ("takılmışsın", "zayıfsın" değil) ve her cümle bir sonraki adımla
bitiyor. Test yasaklı kelime listesini üç durumda da tarıyor.

**Ewalu yalnız öğrenci karnesinde ve Panoda** — velinin ekranında yok,
onun Panosunda zaten var.

### Ölçümde düzeltilen üç kendi hatam

1. **Geri alma kanıtı hiçbir şey ölçmüyordu.** Altı zayıflatmanın altısı
   da "yakalandı" göründü, ama hepsi AYNI hatayla düşüyordu: test dosyası
   tekrar çalıştırılabilir değildi ve her koşuda sınıfa iki ödev daha
   ekleniyordu. Temizlik eklendi; sayım testi ancak temiz zeminde bir şey
   ölçer.
2. **`d.tur='test'` süzgeci normal veriyle ölçülemiyordu** (0023'teki
   aynı durum): açık uçlu ödev normal yoldan konu taşıyamıyor. Bozuk
   satırı artık test kendisi üretiyor.
3. **Yalnız sqlstate'e bakmak kördü:** rol şartını kaldırınca öğretmen bu
   kez `ogrenci_id is null` duvarına takılıp yine `42501` dönüyordu.
   Türkçe mesaj da ölçülüyor.

Tarayıcı tarafında da iki ölçüm hatası düzeltildi: sayfanın tamamındaki
ağ yanıtlarını taramak yanlıştı (öğrenci teslimden sonra anahtarı meşru
olarak alıyor — 0007), ölçüm karne ucuna daraltıldı; ve konu adını
aramak kördü, çünkü ad Ewalu'nun cümlesinde de geçiyor — listenin kendi
başlığı da aranıyor.

## Faz sırası

| Faz | Kapsam | Durum |
|---|---|---|
| 0 | Mimari + tasarım sistemi | **tamamlandı** |
| 1 | Veritabanı + güvenlik | **tamamlandı** — 0001–0023 canlıda, **0024 öğretmenin çalıştırmasını bekliyor** |
| 2 | Öğretmen: sınıf, öğrenci, ödev, cevap anahtarı | **tamamlandı** |
| 2C–2D | Öğrenci teslim ekranı, gönderim takibi, açık uçlu puanlama | **tamamlandı** |
| 3 | Pano detayları, arşiv, kodlar, veliler, mesajlaşma | **tamamlandı** |
| 3F | Konu analizi, yanlış soru numaraları, PDF'ten öneri | **tamamlandı** |
| — | Yedekleme ve geri yükleme | **tamamlandı** — `docs/yedekleme.md` |
| — | PIN değiştirme | **tamamlandı** — `/ogretmen/ayarlar` |
| — | Özel ders: dersler ve ödemeler (0021) | **tamamlandı** — `/ogretmen/ogrenciler/:id` |
| — | Ana ekrana ekleme ve sürüm denetimi | **tamamlandı** |
| — | Uygulama içi bildirimler (0022) | **tamamlandı** — kabuktaki rozetler |
| — | Konu karnesi: dönem geneli döküm ve gelişim (0023) | **tamamlandı** — sınıf ve öğrenci sayfalarında |
| — | Toplu öğrenci ekleme (0024) | **tamamlandı** — `/ogretmen/ogrenciler/toplu` |
| 5 | Deterministik test puanlama | `_puanla` canlıda; birim testleri Faz 11'de genişletilecek |
| 6 | Açık uçlu değerlendirmede AI desteği | **ölçüldü, ertelendi** — soru PDF'lerinde metin katmanı var ama soru metni yok; sorular görsel. Görsel okuyan AI ayrı bir tur, API anahtarı gerekiyor |
| 7 | Analitik | **kısmen** — dönem geneli konu karnesi ve gelişim geldi (0023). Kalan: öğrenci/veliye dönük döküm ve sınıflar arası bakış, ikisi de ayrı karar |
| 8 | Telefona düşen bildirim | **açık karar** — dar kapsamlı bir service worker gerektiriyor |
| 9 | Landing + Ewalu deneyimi | sırada |
| 10–12 | PWA, güvenlik denetimi, son QA | sırada |

**Arayüze bağlanmamış uçlar.** Uçlar tarandığında üç gerçek boşluk
çıkmıştı — `disa_aktar` (yedek), `pin_degistir` (PIN) ve özel ders yazma
uçları. **Üçü de kapatıldı**; bugün yazılıp yetkisi verilmiş ama ekranı
olmayan uç kalmadı.

Bilerek bağlı olmayan tek uç `dosya_erisim_izni`: onu tarayıcı değil Edge
Function çağırıyor.

Veli panelindeki ödeme bölümü artık dolabiliyor — öğretmen ödemeyi
`/ogretmen/ogrenciler/:id` ekranından giriyor.

## Video varlığı

`app/public/marka/ewalu-tanitim.mp4` — Ewalu'nun okul önünde, üniformayla
kendini tanıttığı 15 saniyelik tanıtım. Giriş ekranında **kalıcı** olarak
bulunur (öğretmen kararı; Faz 9'da tanıtım sayfası gelse bile kaldırılmaz).

| Konu | Değer |
|---|---|
| Yayınlanan | 2.4 MB, H.264 CRF 26, faststart, AAC 96k |
| Orijinal | 8.5 MB — `kaynak-varliklar/ewalu-tanitim-orijinal.mp4` |
| Süre / çözünürlük | 15.0 sn / 1168×784, 24 fps |
| Poster | 87 KB WebP, 1200×805 — **öğretmenin seçtiği kadraj**, videonun oranına kırpılmış |

Sıkıştırma kararı ölçülerek verildi: CRF 26 ve CRF 30 karşılaştırıldı, okul
tabelasındaki yazı ve kürk dokusu üzerinde gözle fark bulunamadı. CRF 30
1.6 MB'ye iniyordu ama marka varlığı olduğu için kalite payı bırakıldı;
`preload="none"` sayesinde 900 KB fark zaten talep anında iniyor.

**Poster geçmişi — kayda değer bir hata.** İlk sürümde ffmpeg bulunmadığı
için poster olarak Ewalu'nun Paris sokağındaki görseli konmuştu. Video ise
okul önünde üniformalı Ewalu'yu gösteriyor; yani poster videoyu yanlış
tanıtıyordu. Öğretmen fark etti. Ders: yer tutucu varlık, temsil ettiği
şeyden görsel olarak farklıysa "marka açısından tutarlı" savunması geçerli
değildir — ya gerçeği çıkarılır ya da eksik olduğu açıkça söylenir.

Sonraki sürümde poster videonun 2. saniyesinden çıkarılmış gerçek bir
kareydi. **Bugünkü poster o da değil:** öğretmen kendi seçtiği kadrajı
gönderdi (`kaynak-varliklar/ewalu-tanitim-kare.jpg`, 1792×1008) ve posterin
bu görsel olmasını istedi. Karesinde Atatürk büstü, Türk bayrağı, okul
binası, tabelanın tam metni ve üniformalı Ewalu birlikte görünüyor.

**Kırpma öğretmenin kararı.** Kaynak 16:9 (1.778), video ise 1168×784
(1.490). Görsel olduğu gibi konsaydı tarayıcı onu video kutusuna
sığdırırken üstte ve altta bant bırakırdı. Öğretmen "kırparak hazırla"
dedi; hat kaynağı ortadan videonun oranına kırpıyor (1200×805, 1.491).
Giden kısım yalnızca kenarlardaki ağaç ve zemin — sayılan hiçbir öğe
kaybolmuyor.

ffmpeg bu ortamda `imageio-ffmpeg` paketiyle sağlandı
(`python3 -c "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())"`).
Varlık hattı ffmpeg'e bağımlı değil: poster kaynağı depoda duruyor.

## Tanıtım sayfası (Faz 9)

Adres **`/yeni/tanitim/`** — herkese açık, giriş gerektirmeyen tek sayfa.
Hedef okuyucu okul müdürü, veli ve ürünü ilk kez duyan biri; öğrenci
değil (öğrencinin ihtiyacı giriş kutusudur ve o ekran ayrı kalıyor).

### Neden ikinci bir Vite girişi

Öğretmenin kararı adresin `#` içermemesiydi: bağlantı bir veli mesajına
ya da okul panosuna yazılacak ve bazı uygulamalar `#`ten sonrasını
bağlantıya dahil etmiyor. Uygulama `HashRouter` kullandığı için rota
olarak eklemek `/yeni/#/tanitim` üretirdi.

Bu yüzden `vite.config.ts`'e ikinci bir giriş noktası kondu:

```
index.html          → /yeni/            uygulama
tanitim/index.html  → /yeni/tanitim/    tanıtım
```

**Ölçülen yan etki: uygulamanın yükü artmadı.** İki giriş noktası Rollup'ı
ortak parça üretmeye itiyor; öğrencinin indirdiği toplam ham 406.176 →
405.277 bayt, gzip 118.869 → 118.858 bayt. Fark 11 bayt, yani yok.

Ayrıca `App.tsx:59`'daki yapı bozulmadan kaldı: giriş yapılmamışken
uygulama hâlâ doğrudan `GirisEkrani`'ni döndürüyor, `Routes`'a hiç
girmiyor. Tanıtım sayfası ayrı bir HTML olduğu için o dalı açmak
gerekmedi.

### Sayfa sunucuya hiç bağlanmıyor

`src/tanitim.tsx` ne `HashRouter`, ne oturum sağlayıcı, ne Supabase
istemcisi içe aktarıyor. Sonuç ölçülüyor (`scripts/tanitim-denetimi.mjs`
1. grup): sıfır dış istek, sıfır çerez, boş `localStorage`. Sayfa bunu
okuyucuya da yazıyor — ve yazdığı için ölçülmesi şart: ölçülmeyen bir
gizlilik iddiası iddia değil temennidir.

### Ekran görüntüleri uydurma veriyle

`scripts/tanitim-gorselleri.mjs` uygulamayı Playwright ile açıp bütün RPC
çağrılarını kesiyor ve uydurma veriyle cevaplıyor. Gerçek öğrenci verisi
hiçbir aşamada kullanılmıyor ve sayfa bunu okuyucuya açıkça söylüyor.

Betikte iki ölçüm hatası çıktı ve ikisi de kayda değer:

1. **Sahte "sızıntı" alarmı.** Gerçek sunucuya giden istekleri
   `page.on('request')` ile saymıştım; denetim "2 gerçek istek" dedi. Oysa
   o olay `route.fulfill()` ile karşılanan istekler için de tetikleniyor ve
   o istekler tarayıcıdan hiç çıkmıyor. Doğru ölçüm iki katmanlı: önce
   Supabase'e giden her şeyi yakalayıp iptal eden bir yol, sonra (kayıt
   sırasının tersinden eşleştiği için üstte kalan) RPC yolu. Böylece
   "karşılanmamış istek" sayısı gerçekten sıfır ölçülüyor.
2. **"87 gün kaldı".** Sahte son tarihleri sabit bir güne yazmıştım ama
   etiketleri uygulama gerçek saate göre hesaplıyor; iki gün sonrası için
   "87 gün kaldı" yazan bir ekran ürünü bozuk gösterirdi. Tarihler artık
   çekim anına göreli.

### Metindeki iddialar denetleniyor

Denetimin 5. grubu sayfanın metnini okuyup iki yönlü ölçüyor:
**bulunması gerekenler** (anahtarın yalnız teslimden sonra açıldığı, açık
uçlu değerlendirmenin öğretmende olduğu, kıyaslama yapılmadığı,
görsellerin uydurma olduğu, çerez/takip yapılmadığı) ve **bulunmaması
gerekenler** (çevrimdışı çalışma, bildirim gönderme, "yapay zekâ
destekli", otomatik konu önerisi — dördü de bugün YAPILMAYAN şeyler),
üstüne editoryal yasaklar.

Bir gün bu sayfaya ürünün yapmadığı bir vaat eklenirse denetim kırılır.

## Tanıtım sayfası — altı bölümlük yeniden kurulum

Öğretmen sayfa için yeni ve tam bir brief verdi: dört danışmanlı bir kurul
çerçevesi, altı bölüm ve her bölümün metni yazılmış hâlde. Üç ton kuralı
kesin — **savunmacı/olumsuz cümle yok**, **kurum adı gururla geçer**,
**yoğun paragraf yok**. Sayfa 13 paragraf ağırlıklı bölümden 6 taranabilir
bölüme indi; rol bölümleri paragraf değil **üçer madde**.

| # | Bölüm |
|---|---|
| 1 | Hero — kurum rozeti, H1 "Öğrenmenin Sürekliliği, Gelişimin Netliği.", iki çağrı |
| 2 | Felsefe — "Sadece Puan Değil, Süreç Odaklı Akademik Rutin" + üç kart |
| 3 | Ekosistem — Öğrenci / Öğretmen / Veli + Okul Yönetimi |
| 4 | Ewalu |
| 5 | Güvenilir Altyapı, Sorumlu Teknoloji |
| 6 | Künye ve kapanış |

### Ölçümle karara bağlanan beş nokta

Brief satır satır ürüne karşı ölçüldü; beş yerde ayrışma çıktı ve beşini de
öğretmen karara bağladı.

**1. Satıcı adı ve ülke sayfada geçmiyor.** Brief "İsveç merkezli …
Supabase" diyordu. Ölçüm doğrulamadı: proje bölgesi **Zürih
(eu-central-2)**, yani İsviçre; sağlayıcı şirket de İsveç merkezli değil.
Doğrulanmamış bir iddiayı yayımlamaktansa (Kural 15) öğretmenin kararıyla
**hiçbiri yazılmıyor** — ne İsveç, ne Zürih, ne İsviçre, ne satıcı adı.
Bölge bilgisi `docs/kvkk-notlari.md` içinde duruyor; kalkan yalnız tanıtım
sayfasındaki cümle.

**2. "Öğrenmenin sonu yok." tam bir kez.** Yeni H1 öğretmenin başlığı;
marka cümlesi eskiden üç yerdeydi, artık yalnız kapanışta. Denetim **kaç
kez geçtiğini** sayıyor.

**3. Okul Yönetimi bloğu ekransız ve girişsiz.** Sistemde üç rol var —
`ogretmen`, `ogrenci`, `veli`. Okul yönetimi girişi, kurum panosu ya da
idari rapor **yok**. Öğretmenin üç maddesi birebir duruyor ve zaten bir
özellik vaat etmiyor; ama diğer üç rolle birebir aynı kalıpta dursaydı
dördüncü bir giriş varmış gibi okunurdu. Çözüm bir savunmacı cümle yazmak
değil, **bloğu farklı kurmak** oldu: ekran görüntüsü yok, giriş bağlantısı
yok. Denetimin 6. grubu bunu DOM'dan ölçüyor.

**4. Cevap anahtarı güvencesi olumlu kipte.** "Ödevini teslim etmeden
cevap anahtarına erişemez" → **"Teslimden sonra açılan çözümler ve kişisel
analiz."** Aynı güvence (Kural 6 / Part XXI), tek bir olumsuz sözcük
kullanmadan. Sunucudaki kural değişmedi.

**5. Ewalu "akıllı" değil.** Ewalu bir çizim ve puan aralığına göre cümle
seçen bir kural kümesi (`lib/ewalu-puan.ts`) — yapay zekâ değil ve Kural 5
gereği testleri hiçbir zaman yapay zekâ puanlamayacak. Öğretmen aynı sıfatı
bir önceki turda video altyazısından da kendisi çıkarmıştı.

Ayrıca üç yazım düzeltmesi: "Bosphorus hattının" → **"Boğaz hattının"**
(Kural 18), bölüm numaraları 1-2-4-4 → 1-2-3-4, "imkanı" → "imkânı".

**Beş kararın beşi de denetimde kilitli.** `scripts/tanitim-denetimi.mjs`
İsveç, satıcı adı, bölge adı, "akıllı maskot/asistan", "Bosphorus" ve
dördüncü bir giriş vaadini yasaklı desen olarak arıyor; marka cümlesini
sayıyor; yönetim bloğunun görsel ve bağlantı sayısını ölçüyor. Kararların
ölçülerek uygulandığı, dokuz yamanın tek tek geri alınmasıyla kanıtlandı
(**9/9 kırıldı**).

### Bilerek dışarıda bırakılan

**Ödeme takibi.** Özel ders ödemeleri üründe var ama tanıtım sayfasında
anlatılmıyor: sayfa okulun mührünü taşıyor ve okul kimliğiyle özel ders
ücretlendirmesini aynı sayfada yan yana koymak doğru olmazdı. Karar
öğretmenin; istenirse eklenir.

### Giriş ekranına eklenen tek satır

Videonun da altında, kod kutusunun çok aşağısında bir "SEKİZ nedir?"
bağlantısı. Öğretmenin belirlediği sekiz maddelik sıraya eklenen dokuzuncu
öğe ve bilerek en altta — her gün giriş yapan öğrencinin önüne çıkmıyor.
Denetim bunu sınıf adıyla değil, bağlantının form kutusundan **aşağıda**
olduğunu ölçerek doğruluyor.

## Genel ortalama (0029)

Tanıtım sayfasının nihai metni iki yerde "genel ortalamasını takip
edebilir" diyordu. **Ölçüldü: böyle bir ekran yoktu.** `kendi_karnem`
yalnız konu dökümü ve ödev ödev değerler döndürüyordu.

Öğretmenin kararı: metne dokunma, eksik özelliği yap. 0029 `kendi_karnem`
ve `veli_paneli` gövdelerine tek alan ekliyor: `genel_ortalama`.

**Kapsam dar ve bilinçli — yalnız çocuğun KENDİ ortalaması.** Sınıf
ortalaması, sıralama ve başka öğrencinin verisi bu iki uçtan hâlâ
çıkmıyor; 0026'daki karar değişmedi.

`round(avg(coalesce(ogretmen_puan, puan)), 1)` — arayüzdeki ve
`sinif_ogrencileri`'ndeki hesabın aynısı. **Gönderilmeyen ödev 0 olarak
girmiyor:** puanlanmamış bir işi ortalamaya sıfırla katmak, öğrenciyi
yapmadığı bir sınavdan kalmış gibi gösterirdi. Pencere
`kendi_karnem.odev_sayisi` ile aynı (yayında + süresi dolmuş), yani
ekrandaki "N değerlendirilmiş ödev üzerinden" satırıyla aynı şeyden söz
ediyor. Değerlendirilmiş gönderim yoksa `null` ve satır hiç çizilmiyor.

**Gövdeler ezberden yazılmadı.** 0016'da `create or replace` için gövdeyi
yeniden yazmak iki hataya yol açmıştı; 0029 gövdeleri kaynak
migration'lardan birebir kopyalayan bir betikle üretildi ve diff'i
ölçüldü: **sıfır satır silinmiş**, yalnız 29'ar satır eklenmiş.

### 0026'nın denetimi daraltıldı, gevşetilmedi

`kendi_karnem_testleri.sql` 3c "ortalama" alt dizesini toptan
yasaklıyordu ve 0029 eklenince tetikledi. Denetim haklıydı ama ölçtüğü
şey niyetinden genişti: yasaklanan **kıyas**tır, çocuğun kendi ortalaması
değil. İzinli tek anahtar metinden çıkarılıp kalan her "ortalama" hâlâ
yakalanıyor — `sinif_ortalama`, `ortalama_tum`, `ortalama_yapan` ve
`siralama` için tek tek ölçülerek doğrulandı.

## Aynı ödevi birden çok sınıfa (0030)

Ölçüldü: `odev_olustur` tek sınıf alıyordu (`p_sinif_id uuid`). 9A, 9B ve
9C'ye aynı ödevi vermek için üç adımlı akıştan **üç kez** geçmek, iki
PDF'i **üç kez** yüklemek ve cevap anahtarını **üç kez** girmek
gerekiyordu. 12 sınıf var ve aynı seviyenin şubeleri aynı müfredatı
görüyor.

### Kopya, ortak ödev değil

`odevler.sinif_id` `not null` ve neredeyse her uç ona göre süzüyor (0013,
0016, 0020, 0023, 0026, 0029). "Tek ödev – çok sınıf" şeması o uçların
tamamını elden geçirmek demekti. Bunun yerine her sınıfın **kendi ödevi**
oluşuyor: kendi gönderimleri, kendi karnesi, kendi ortalaması.
Aralarındaki tek bağ `odevler.grup_id`; tek sınıfa verilen ödevde `null`.

### PDF bir kez yükleniyor — ve bu güvenlik sorusu doğuruyor

Dosya yolu ödevin id'sinden bağımsız üretiliyor
(`odev/<rastgele-uuid>/<tur>.pdf`, `services/dosya.ts`), dolayısıyla
kopyalar **aynı yüklenmiş dosyayı paylaşıyor**. Tarayıcıda ölçüldü: üç
sınıf, iki PDF → imzalı adres **2 kez** istendi, dosya **2 kez**
yüklendi (`coklu-sinif-denetimi.mjs`).

Paylaşılan **cevap anahtarı** ise Kural 6'yı ilgilendiriyor:
`dosya_erisim_izni` öğrenciye erişimi `d.anahtar_url = p_yol` eşleşmesi
üzerinden veriyor. Üç ödev aynı yolu taşıdığında bir sınıfın teslimi
diğerlerine anahtarı açar mıydı? **Açmıyor** — eşleşme öğrencinin KENDİ
gönderimi üzerinden kuruluyor. Bu varsayılmadı, `coklu_sinif_testleri.sql`
7. grubunda dört durumla ölçüldü: teslim etmemiş öğrenci `false`, teslim
eden `true`, başka sınıfın öğrencisi (kendi teslimi yokken) `false`,
**veli her koşulda `false`**.

### Atomiklik ve arıza enjeksiyonu

`odevler_coklu_olustur` ön denetimden sonra döngüde mevcut
`public.odev_olustur`'u **çağırıyor** — ikinci bir insert yazsaydık iki
yol bir gün ayrışırdı. Tek işlem: hepsi ya da hiçbiri.

Testin ölçtüğü şey burada dikkat istiyor: ön denetim bozuk sınıfı baştan
elediği için "geçersiz sınıf" denemesi döngünün atomikliğini **hiç
sınamaz**. Bu yüzden 4. grup ikinci sınıfın insert'inde patlayan geçici
bir tetikleyici kuruyor; birinci sınıf yazılıyor, ikincisi patlıyor ve
hiçbir satırın kalmadığı ölçülüyor. Denetim `do` bloğunun **dışında**
(0024'te öğrenilen tuzak: `exception` taşıyan blok kendi alt işlemini
açar ve fonksiyon yarım yazsa bile test geçerdi).

### Kardeşler bağımsız — ve bu ekranda yazıyor

Kopyalar oluştuktan sonra birbirinden bağımsız: cevap anahtarı
düzeltmesi yalnız düzenlenen sınıfı etkiliyor. Sessiz bırakmak, iki
sınıfta yanlış notu görünmez kılardı — 0008'in otomatik yeniden
puanlaması tam olarak bunun için yazılmıştı. Bu yüzden `odev_detay` ve
`odevler_listesi` `kardesler` alanını taşıyor; düzenleme ekranı
"buradaki değişiklik yalnız 9B'yi etkiler" diyor, liste satırı
"9A · +2 sınıf" gösteriyor.

**Düzeltmeyi kardeşlere yaymak 0030'da YAPILMADI**; tehlike gizlenmedi,
görünür kılındı. 0031 o boşluğu kapatıyor (aşağıdaki bölüm).

### 0030 çalıştırılmamışsa

Ekran bozulmuyor: uç yoksa ve tek sınıf seçiliyse eski `odev_olustur`'a
düşülüyor, çok sınıf seçiliyse Türkçe ve anlaşılır bir cümle çıkıyor
(Part VIII). Bu yüzden sürümün 0030'dan önce yayına girmesi güvenli.

### Yol boyunca bulunan iki ölçüm hatası (kendi hatalarım)

1. **Erişilebilirlik denetimi ödev OLUŞTURMA ekranını hiç gezmiyordu.**
   En çok alanı olan ekranlardan biri her turda ölçüm dışında kalmıştı;
   listeye eklendi (32 ekran).
2. **"21 sınıf reddediliyor" testi tavanı ölçmüyordu.** Aynı sınıfı 21
   kez gönderiyordum; tavan kaldırılınca mükerrer denetimi devreye girip
   test yine geçiyordu. Geri alma kanıtı yakaladı; test 21 **gerçek ve
   ayrı** sınıfla yeniden yazıldı.

## Düzeltmeyi kardeş ödevlere yayma (0031)

0030 kopyaları bağımsız bıraktı ve düzeltmeyi yaymayı **bilerek** dışarıda
bıraktı. Ölçülen sonucu şuydu: öğretmen 10U'da bir anahtar hatasını
düzeltince 10V ve 10W'de **yanlış notlar sessizce kalıyordu**. Ekran bunu
söylüyordu ("diğerlerini ayrı ayrı düzenleyin") ama bir çıkış yolu
vermiyordu. 0031 o yolu açıyor.

Tek yeni uç: **`odev_kardeslere_yay(p_token, p_id)`** — öğretmene özel.
Kaynak ödevin içeriğini aynı `grup_id`'yi paylaşan kardeşlere kopyalıyor
ve her birinin gönderimlerini yeniden puanlıyor.

### Ne taşınıyor, ne taşınmıyor — ve bu kilitli

Öğretmenin kararı: **içerik + başlık**.

| Taşınır | Taşınmaz |
|---|---|
| `cevap_anahtari`, `soru_sayisi`, `sik_sayisi` | `son_tarih` |
| `konular` | `gec_teslim` |
| `anahtar_url`, `odev_url` | `yayinda` |
| `baslik`, `aciklama` | `sinif_id`, `grup_id` |

Sağ sütun gerekçeli: **her sınıfın kendi programı var.** 10W'ye bilerek
verilen uzun süre, bir anahtar düzeltmesiyle bozulmamalı.

Bu karar yorumda bırakılmadı, **migration'ın kendi denetimi** olarak
yazıldı: gövdede `son_tarih|gec_teslim|yayinda|sinif_id` alanlarından
birine `= d.` ile atama yapılırsa migration patlıyor. Biri bir gün kapsamı
sessizce genişletemiyor. Test de aynı şeyi çalışma anında ölçüyor
(5. grup).

### `odev_guncelle`'ye DOKUNULMADI — bilinçli

İmzasına bir `p_kardeslere_yay` parametresi eklemek 0007 tuzağını davet
ederdi: eski imza `grant`'iyle birlikte ayakta kalır ve arayüz sessizce
eski davranışa düşebilirdi. Ayrı uç hem o tuzağı hiç açmıyor hem de
"kaydettikten sonra ayrı bir karar" akışının doğal karşılığı.

### Arşivdeki kardeş atlanıyor — ve raporda yazıyor

0016'nın kuralı: arşivdeki sınıf öğretmenin hiçbir listesinde yok.
Görünmeyen bir sınıfın notunu sessizce değiştirmek o kuralı delerdi. O
kardeş atlanıyor, raporda `atlandi: 'arsiv'` olarak dönüyor ve ekranda
"Atlandı — bu sınıf arşivde" diye yazıyor. Düğmenin metni de yalnız
yayılabilecek sınıfları sayıyor; yayılmayacak bir sınıfı düğmede vaat
edip raporda "atlandı" göstermek şaşırtırdı.

### Rapor yalnız GERÇEKTEN değişen puanları taşıyor

`yeniden_puanlanan`'a bir öğrenci ancak `yeni.puan is distinct from
g.puan` ise giriyor. Testte Zeynep bilerek her iki anahtarda da yanlış
olan bir cevap veriyor: puanı değişmiyor ve **raporda yer almıyor**.
"Her öğrenciyi rapora yaz" hatası böyle yakalanıyor.

Denetim izi iki katmanlı (Part XLIII): her kardeş ödev için
`kardeslere_yayildi` (eski/yeni gövdeyle), puanı değişen her gönderim
için mevcut `yeniden_puanlandi` kaydı. "Hangi düzeltme nereden geldi"
izden okunabiliyor.

### `odev_detay`: `kardes_detay` eklendi, `kardesler` AYNEN duruyor

`kardesler` yalnız sınıf **adı** dizisi döndürüyor ve yayma düğmesi için
yetmiyor. Yeni `kardes_detay` her kardeş için `id`, `sinif`,
`gonderim_sayisi`, `anahtar_ayni` ve `arsiv` taşıyor. `kardesler`'in
**şekli değişmedi**: `Odevler.tsx` onu dizi olarak kullanıyor,
değiştirmek o ekranı kırardı.

### Arayüz: onay olmadan hiçbir not değişmiyor

Kart, kaydettikten sonra ekranda kalıyor (kardeşi olan ödevde listeye
dönülmüyor — düğme tam gerektiği anda kaybolurdu). Düğme bir onay
diyaloğu açıyor; diyalog taşınacakları ve **taşınmayacakları** tek tek
yazıyor. Denetim bunu "düğme var mı" diye değil, **onaylanmadan ağa tek
bir yayma çağrısı gitmediğini sayarak** ölçüyor.

### 0031 çalıştırılmamışsa

`odev_detay` `kardes_detay` alanını hiç döndürmüyor; yayma kartı ve
düğmesi **hiç çizilmiyor** ve 0030'un bugünkü uyarısı yerinde kalıyor
(`ucYok` deseni, Part VIII). Bu yüzden sürümün 0031'den önce yayına
girmesi güvenli.

### Geri alma kanıtında bulunan iki gerçek kusur (kendi hatalarım)

1. **`kardes_detay` alanı tamamen kaldırıldığında test GEÇİYORDU.**
   `jsonb_array_length(NULL)` NULL döner ve `NULL <> 3` de NULL'dur —
   yani `if` hiç tetiklenmiyordu. Aynı NULL tuzağı geri yükleme
   betiğinde de yaşanmıştı (`docs/yedekleme.md`). Denetimler
   `is distinct from` ve `jsonb_typeof(...) is distinct from 'array'`
   ile yeniden yazıldı.
2. **Migration'ın kendi denetimi de boştu.** `pg_get_functiondef(...)
   not like '%kardes_detay%'` deseni, alan `kardes_detay_yok` diye
   yeniden adlandırıldığında da eşleşiyordu. Anahtar adı artık
   tırnaklarıyla aranıyor.

İkisi de yalnız her denetim tek tek geri alındığı için görüldü.

## Ewalu'nun cümlelerini öğretmen yazsın (0032)

Ewalu'nun puana göre söylediği beş cümle koda gömülüydü
(`lib/ewalu-puan.ts`); bir kelimesini değiştirmek bir geliştirme turu
gerektiriyordu. 0032 o kapıyı öğretmene açıyor.

### Sözleşme: varsayılanlar kodda kalıyor

**Yeni tablo BOŞ başlıyor** ve yalnız "öğretmen bu bandı DEĞİŞTİRDİ"
bilgisini taşıyor. Üç sonucu var:

1. Migration hiçbir metni sahiplenmiyor; cümlelerin tek doğruluk kaynağı
   `lib/ewalu-puan.ts` olmayı sürdürüyor. İki yerde iki "varsayılan"
   oluşup zamanla ayrışmıyor.
2. **0032 çalıştırılmasa bile ekran bugünkü gibi çalışıyor** — uç yoksa
   istemci varsayılana düşüyor (`ucYok` deseni, Part VIII).
3. **"Varsayılana dön" satırı SİLMEK demek.** Ayrı bir bayrak ya da
   varsayılan metni tabloya geri yazmak gerekmiyor: `ewalu_mesaj_yaz`'a
   `p_cumle = null` gitmesi yeterli.

### Neden `ayarlar`'a KONMADI — ölçülerek karar verildi

`disa_aktar` sekiz tabloyu yediliyordu ve **`ayarlar` aralarında yoktu**.
Cümleleri oraya koysaydım öğretmenin kendi yazdığı metinler yedeğe hiç
girmez, bir geri yüklemede **sessizce kaybolurdu**. `ayarlar`'ı yedeğe
eklemek de yanlış olurdu: içinde `ogretmen_pin_hash` var ve
`docs/yedekleme.md` PIN'in yedekte **bulunmamasını** açık bir güvence
olarak yazıyor — yedek dosyası kişisel buluta ve e-postaya gidiyor.

Ayrı tablo ikisini birden çözüyor. Yedek zinciri **üç yerde birden**
güncellendi: `disa_aktar`, `geri-yukle.sql`'in `tablolar` dizisi ve
felaket provası (özel cümle yedeklenip geri yükleniyor, parmak izinde
birebir karşılaştırılıyor).

**Eski yedekler de geri yüklenebiliyor.** `geri-yukle.sql`'in yapı
denetimi dizideki her tablonun dosyada bulunmasını şart koşuyordu; 0032
öncesi bir yedekte `ewalu_mesajlari` anahtarı yok ve kural sıkı
uygulansaydı öğretmenin elindeki mevcut yedek **felaket gününde
reddedilirdi**. Bu yüzden 0032 ve sonrası tablolar "isteğe bağlı": yoksa
boş sayılıyor — ki doğru sonuç zaten bu, özel cümle yoksa varsayılanlar
söylenir. Sekiz çekirdek tablo isteğe bağlı DEĞİL.

### `ogrenci_odevleri`'ne dokunulmadı

Cümleyi o yanıta eklemek 300 satırlık bir gövdeyi birebir kopyalamayı
gerektirirdi ve 0016'da ezberden gövde yazmak iki hataya yol açmıştı;
üstelik `ogrenci_odevleri` öğrencinin en kritik ucu. Ayrı ve küçük bir
okuma ucu (`ewalu_mesajlari`) yazıldı — 0031'de `odev_guncelle`'ye
dokunmama kararının aynısı.

Öğrencinin ekranında bu ucun **hatası bilerek yutuluyor**: bir ayar
ucunun ulaşılamaz olması, çocuğun sonuç kartını bozmamalı.

### Kim ne yapabiliyor

| | okuma | yazma |
|---|---|---|
| Öğretmen | ✓ | ✓ |
| Öğrenci | ✓ (kartındaki cümleyi o görüyor) | ✗ |
| Veli | ✗ | ✗ |

Veli sınırı ölçülmüş bir gerekçeye dayanıyor: bu cümle yalnız öğrencinin
teslim sonucu kartında çıkıyor ve "sen" diye sesleniyor; velinin hiçbir
ekranında yok. En dar yetki.

`guvenlik_denetimi.sql`'in beyaz listesi rol ayrımı yapmadığı için
`ewalu_mesajlari` oraya girdi; velinin reddedildiği daha dar kural
`ewalu_mesaj_testleri.sql` 4. grubunda ayrıca ölçülüyor. **Muafiyet dar
tutuldu:** yazma ucu `ewalu_mesaj_yaz` listede yok, yani öğretmene özel
olduğu orada ölçülmeye devam ediyor.

### Değişmeyenler — ve nedeni

- **Puan aralıkları sabit** (0–49 / 50–69 / 70–84 / 85–99 / 100).
  Aralıkları da açmak, çakışmama ve 0–100'ü boşluksuz kaplama
  denetimlerini sunucuda zorlamayı gerektirir; ayrı bir tur.
- **Poz seçilemiyor:** `kutlama` yalnız 85 ve üstünde. Öğretmenin kendi
  kararıydı; ekran onu gevşetmiyor ve `puanMesaji`'de `ozel` pozu
  etkilemiyor (testte ayrıca ölçülüyor).
- **Sistem cümlesi** ("Ödevin alındı ve puanlandı.") düzenlenemiyor —
  o "ne oldu"yu söyleyen sabit bilgi, Ewalu'nun sözü değil.

### Yasaklı kelime UYARIR, ENGELLEMEZ

Liste `lib/karne-sozu.ts`'teki `YASAKLI_KELIMELER` — ikinci bir liste
yazılmadı (aynı hata `eslint.config.js`'te iki kez yaşandı).
Engellememesi bilinçli: kural öğretmenin kendi kuralı ve kendi ürününün
metnini yazarken onu bloke etmek haddimiz değil. Denetim bunu ayrıca
ölçüyor — uyarı çıkıyor **ve** Kaydet düğmesi etkin kalıyor.

### Denetim izi

Her değişiklik `ewalu_mesaji_degisti`, her geri alma
`ewalu_mesaji_varsayilana_dondu` olarak **eski ve yeni cümleyle birlikte**
yazılıyor. Bu metin her çocuğun okuduğu metin; "ne zaman ne yazıldı,
öncesi neydi" izsiz kalmamalı (Part XLIII ruhu).

## Kod fişleri — kesilip dağıtılmak üzere (yeni SQL yok)

Okullar açılırken ~720 öğrenciye giriş kodu dağıtılacak. Ölçüldü: bugüne
kadar tek yol ya `Kodlar` sekmesinde öğrencileri **tek tek** açmak
(0018'in bilinçli kararı) ya da toplu eklerken indirilen CSV'yi saklamış
olmaktı; depoda yazdırma altyapısı hiç yoktu.

### Öğrenci fişi ve veli fişi AYRI sayfa — ölçülmüş bir zorunluluk

Tek fişe iki kodu basmak iki kuralı birden çiğniyordu:

1. `veli_paneli` özel ders öğrencisinde **ödemeleri** döndürüyor. Veli
   kodunu eline alan öğrenci borç bilgisini görürdü — öğretmenin kalıcı
   kuralı bunu yasaklıyor.
2. **0025'in bütün varlık sebebi** veli↔öğretmen yazışmasını öğrenciden
   ayırmaktı. Veli kodunu alan öğrenci o yazışmayı okurdu.

Bu yüzden iki ayrı sayfa var ve aynı anda yalnız biri **çiziliyor** —
gizlenmiyor, DOM'a hiç girmiyor. `kod-fisi-denetimi.mjs` 3. ve 4. grubu
bunu alan adına değil **gerçek kod değerlerine** bakarak ölçüyor;
denetimin işe yaradığı, aynı değerlerin kendi sayfasında bulunduğu
gösterilerek kanıtlanıyor.

### 0018 geri alınmadı

0017'nin bir sınıfın tüm kodlarını **tek yanıtta** döndüren ucu 0018'de
kaldırılmıştı. Fiş ekranı onu geri getirmiyor: `ogrenci_kodlari` öğrenci
öğrenci çağrılıyor (N istek, her biri yalnız kendi kimliğiyle) ve denetim
`sinif_kodlari`'nın çağrılmadığını ayrıca ölçüyor. **Yeni SQL yok**,
öğretmenin panelde çalıştıracağı bir dosya yok.

**Dürüst sınır:** yazdırma doğası gereği bütün sınıfın kodunu tarayıcıya
indiriyor. Bu gizlenmiyor — onay kapısı ne olacağını söylüyor, kodlar
hiçbir yere kaydedilmiyor (`localStorage`/`sessionStorage` denetimde
ayrıca ölçülüyor) ve onaylanmadan tek bir istek bile gitmiyor.

Kod görüntülemenin **denetim izi bırakmaması** bugün de böyle
(`ogrenci_kodlari` `_denetim` yazmıyor). Bu tur o açığı ne açıyor ne
kapatıyor; güvenlik turuna not.

### Kâğıt ölçüsü

A4'e 2 sütun × 5 satır = **10 fiş**, ölçüler `mm` cinsinden (`px`
yazsaydık yazıcı ölçeğine göre kayar, kesme çizgisi tutmazdı). Kabuk
yazdırmada `display:none` — bu, denetim gerçekten `media: 'print'`
kipinde bakınca "Çıkış" düğmesinin kâğıda çıktığı **ölçüldüğü için**
eklendi.

### Kendi ölçüm hatam

Ekrandan çıkınca kodları temizleyen bir `useEffect` yazmıştım. Geri alma
kanıtı onu bozduğunda **hiçbir ölçüm kırılmadı** — çünkü React zaten
unmount'ta state'i atıyor; o satır hiçbir iş yapmıyordu. Süs kod
kaldırıldı ve ölçüm gerçek bir riske çevrildi: kodların tarayıcı
deposuna yazılması.

## Tanıtım sayfası — editoryal tur (kurum kimliği başa, güven bölümü kalktı)

Öğretmen sayfayı canlıda baştan sona okuyup madde madde düzeltme verdi.
Tur kod değil **metin, sıra ve iki davranış** turuydu; hiçbir özellik ve
hiçbir SQL değişmedi.

### Sıra değişti — ve sıra denetimde kilitli

Sayfanın ilk şeyi artık **okul mührü**. Ondan sonra SEKİZ işareti, marka
cümlesi ve ürünün tanımı geliyor.

Mührün altında önce *Buket Topuzoğlu · Matematik Öğretmeni*, sonra da okul
adı ve konum duruyordu; ikisi de birer tur sonra öğretmenin kararıyla
kalktı ve sebebi aynı: **tekrardı.** Adı hemen aşağıdaki `SekizWordmark`
zaten yazıyor; okul adı da mührün kendi halkasında yazılı ("ARNAVUTKÖY
KORKMAZ YİĞİT ANADOLU LİSESİ · BEŞİKTAŞ"). Okul adı ve konum bu biçimiyle
**giriş ekranına** taşındı — orada mührün altında görünür metin olarak
duruyor.

**Mühür bu yüzden `dekoratif` DEĞİL** ve bu bir ayrıntı değil. O prop
yalnız "okul adı zaten yanında görünür metin" durumu için var; o metin
kalkınca prop yanlış bilgi verir, `alt` boşalır ve **okul adı ekran
okuyucudan sessizce düşer** — halkadaki yazı bir görsel, okunamaz. Sayfada
başka hiçbir yerde yazmadığı için kimse de fark etmez. Denetim iki şeyi
birden ölçüyor: adın mührün `alt` metninde olduğunu ve mührün
`aria-hidden` ile gizlenmediğini. Giriş ekranında durum tersine: orada ad
görünür metin, mühür `dekoratif`.

**"Bir öğretmenin gerçek sınıf deneyiminden doğdu."** künyeden ikinci
bölüme taşındı. Eskiden sayfanın en altındaydı; oraya kadar inen az kişi
ürünün kimin işi olduğunu öğreniyordu.

**Mühür tam bir yerde.** Künyeden kalktı, hero'ya geçti; iki kez durursa
tekrar öğesine dönüşür. Denetim sayıyor (`img[src*="okul-muhru"]` = 1) ve
ilk bölümün içinde olduğunu ayrıca ölçüyor — metnin sayfada bir yerde
geçmesi yetmez, KONUM ölçülüyor.

### "Eğitimde güven, sistemin temelidir." bölümü tamamen kalktı

Üç cümlesi de (barındırma altyapısının adı, Zürih/İsviçre bölgesi, yetkili
erişim notu, çerez notu) öğretmene tanıtım sayfası için gereksiz teknik
ayrıntı geldi.

**Güvence kalkmadı, yalnız cümle kalktı.** Sayfa hâlâ tek çerez yazmıyor ve
sunucuya tek istek atmıyor; `scripts/tanitim-denetimi.mjs` 1. grubu bunu
DAVRANIŞ olarak ölçmeye devam ediyor. Kaldırılan ölçüm yalnız "bu cümle
sayfada duruyor mu" idi. Söylenmeyen ama ölçülen bir güvence, söylenip
ölçülmeyenden güçlüdür.

Karar denetimde kilitli: `Supabase`, `Zürih|İsviçre` ve `Eğitimde güven`
artık yasaklı desen. Bu karar bir tur boyunca ters yönde durmuştu (o turda
cümle bilerek yazdırılmıştı); fikir yine değişirse kaldırılacak yer o üç
satır.

### Veli "destek olan" değil "dahil olan"

Öğretmenin gerekçesi kelime tercihinden ibaret değil: **veli, öğretmenden
pay alan ya da onun yerine geçen taraf gibi görünmemeli.** Yapılan şey
ödevde şeffaflık — veli sürece dahil ediliyor.

Aynı sebeple savunmacı cümleler de kalktı: *"Veri öğretmenin yerini
almaz."* silindi, yerine verinin ne YAPTIĞI yazıldı. Denetim iki yönlü
ölçüyor — `sürece dahil ol` aranıyor, `yerini alma` yasaklanıyor.

### Kelime kararları

| Eski | Yeni | Sebep |
|---|---|---|
| bütünleşik bir eğitim platformu | **bütünsel** | öğretmenin kelime tercihi |
| adlar ve puanlar **uydurmadır** | **temsilidir** | "uydurma" profesyonel durmuyor |
| Sınıfın gelişimini görür | **Sınıfın ve her öğrencinin** gelişimini görür | ürün ikisini de veriyor (`konu_karnesi`, 0023) |

Marka cümlesi **üç yerden ikiye** indi: hero ve kapanış. Felsefe
bölümündeki üçüncü tekrarı kalktı ("en üstte zaten kullandık"), yerine
sonsuzluğa bağlanan pedagojik bir cümle geldi. Sayı ölçülüyor.

### Yazarlık — sayfanın söylemesi gereken şey

Öğretmenin isteği: SEKİZ'i tasarlayanın bir yazılım şirketi değil kendisi
olduğu anlaşılsın, ama göze sokulmadan. Metin bunu söylüyor ve **"vizyoner"
kelimesi bilerek yazılmıyor** — vizyon kendini ilan ederek değil, son
paragraftaki bakışla anlaşılır. Cümle silinirse denetim kırılır.

### İki davranış değişikliği

**"SEKİZ nedir?" bağlantısı yukarı çıktı.** Giriş ekranında videonun da
altındaydı; öğretmenin ölçümü net: "çok küçük kalıyor, insanlar bunu
görmez". Artık "Giriş yap" düğmesinin hemen altında. Yine de düğme gibi
durmuyor — her gün giriş yapan öğrenci için bu bir yol ayrımı değil,
dipnot. Denetim **düğmeye uzaklığını** ölçüyor (≤ 120 px); bağlantı bir gün
tekrar aşağı kayarsa kırılır.

**8 → ∞ dönüşü yavaşladı ve doğru anda oynuyor.** Süre `700ms` → `1500ms`;
eğri `--ease-sk` (bir ease-OUT, başta hızlı) yerine yeni
`--ease-sk-yumusak`. Ama asıl kusur hız değildi: kapanıştaki işaret
`acilistaDonsun` ile sayfa YÜKLENİRKEN dönüyordu, yani okuyucu oraya
kaydırdığında hareket çoktan bitmiş oluyordu. Yeni `gorununceDonsun` propu
(`IntersectionObserver`, tek seferlik, eşik 0.6) işareti ekrana girdiğinde
oynatıyor. Gözlemci yoksa doğrudan dönüyor — işaret hiçbir koşulda 8
olarak donup kalmıyor (Part VIII). Hareket azaltma tercihi açıkken davranış
aynı: dönüş yok, doğrudan ∞.

### Ekran görüntüleri artık kendi doğruluğunu ölçüyor

`ogrenci-sonuc.webp` ESKİ Ewalu cümlesini gösteriyordu: görseller
`lib/ewalu-puan.ts` düzeltilmeden önce çekilmişti ve görsel donmuş bir
kopya olduğu için kodla birlikte güncellenmiyordu. Kimse fark etmedi.

`scripts/tanitim-gorselleri.mjs` içine `BEKLENEN_METIN` tablosu eklendi:
çekilen ekranda beklenen cümle parçası yoksa betik **çöküyor**. Yani
görseli yenilemeyi unutmak artık sessiz bir hata değil.

## Tanıtım sayfası — profesyonelleştirme turu (12 → 14 bölüm)

Öğretmen ayrıntılı bir marka ve içerik brief'i verdi. Turun tek cümlelik
kuralı onun kendi ifadesi: **"Redesign değil, refinement."** Arka plan,
renkler, tipografi, sekizgen doku, 8 → ∞ hareketi ve `Bolum` /
`EkranliBolum` / `Maddeler` düzeni değişmedi; değişen içerik, hiyerarşi
ve belirli cümleler. **Ürünün hiçbir ekranına dokunulmadı**, yeni SQL yok.

### İki yeni bölüm

**"SEKİZ neden var?"** (1. bölüm) problemi anlatıyor, çözümü değil:
ödev, teslim, sonuç ve gelişim ayrı kanallara dağıldığında öğrenme süreci
görünmez oluyor. Ziyaretçi çözümü okumadan önce soruyu okuyor.

**"SEKİZ'in arkasındaki yaklaşım"** (14. bölüm) tam künye: ad, unvan ve
rolün kapsamı. İki koyu bandın (Gelecek ve kapanış) arasında açık zemin
olarak duruyor; konumu ritim kararı.

Hero'ya adın kendisi ikinci kez girmedi. Brief hero'da tam künyeyi
istiyordu ama `SekizWordmark` adı zaten yazıyor ve öğretmen bir önceki
turda mührün altındaki ikinci ad satırını bilerek kaldırmıştı. Hero'ya
yalnız **yeni bilgi** girdi: *"Fikir, pedagojik tasarım ve yazılım
geliştirme"*.

### 8 rakamı — "8 şeklinden" değil

Öğretmenin açık talimatı: bağ bir çizim benzerliğinden değil **sayının**
matematikteki çağrışımından kurulacak. Denetim iki yönlü çalışıyor: bağın
kurulduğu (`8 rakam`) ölçülüyor ve `8 şeklinden` yasaklı desen.

**Bir önceki turun onaylanmış vurgu cümlesi geri çekildi.** *"Sonsuzluk
bir varış değil, bir yöndür…"* benim taslağımdı ve öğretmen onaylamıştı;
bu turda kullanılmamasını istedi. Yerine *"Çözülen her problem, sorulacak
yeni bir soruyu mümkün kılar."* geldi. Geri çekilen cümle **yasaklı desen
olarak** yazıldı — onaylanmış bir cümlenin geri çekilmesi tam olarak
sessizce geri gelebilecek türden bir karar.

### "Eksik" — kapsam kararı, dil değişikliği değil

Brief veli bölümünde "çocuğunuzun eksikleri" çağrışımını yasaklıyor; ama
kalıcı dil kuralı ("Yanlış kelimesini her durumda daha yumuşak bir
ifadeyle değiştirmeye çalışma") hâlâ yürürlükte. Öğretmenin kararı
çelişkiyi kapsam ayrımıyla çözdü: **"Yalnız veli bölümünde kalksın."**

Yani veliye seslenen cümlede yumuşak dil, öğrenciyi anlatan cümlede ve
ürünün kendi ekranlarında gerçek olduğu gibi. Koyu banttaki *"Yanlış
yaptığı soruları ve eksik olduğu konu alanlarını da görünür hâle
getirir."* aynen duruyor.

Denetim bunu **iki yönlü** kilitliyor ve tek yön yetmezdi:

| Ölçüm | Ne yakalıyor |
|---|---|
| Veli bölümünün KENDİ metninde `eksik` **yok** | kelimenin oraya geri gelmesi |
| Sayfada `eksik olduğu konu alanları` **var** | kelimenin her yerden silinmesi |

Yalnız birincisi ölçülseydi biri bir gün kelimeyi sayfanın tamamından
siler ve denetim geçerdi. Geri alma kanıtında ikisi **ayrı ayrı** bozulup
kırıldıkları gösterildi.

### Tamamlanmamış ödev — ölçüm taşındı, gevşetilmedi

Brief iki cümleyi düzeltti: *"teslim edilmeyi bekleyenler"* →
*"tamamlaması gereken"*, ve *"hangi ödevin henüz teslim edilmediğini"* →
*"hangi ödevlerin henüz tamamlanmadığını"*. Eski desen artık sayfada
olmayan bir cümleyi arıyordu; iddia aynı kaldı ve **iki ayrı ölçüme**
bölündü ki biri silinince öbürü örtmesin.

### Meta etiketler sayfayla çelişiyordu

Ölçülen bir çelişkiydi: `tanitim/index.html` SEKİZ'i *"matematik ödevleri
için kurulmuş bir uygulama"* diye tanıtıyordu, oysa brief bu
konumlandırmayı açıkça reddediyor. `description`, `og:description` ve
`noscript` bloğu sayfanın diline çekildi; `title`, favicon, `viewport` ve
`og:url` değişmedi. Denetim artık meta etiketleri de okuyor.

### Türkçe büyük harf tuzağı — denetimde yakalandı

Künye unvanı CSS `text-transform: uppercase` ile çiziliyor ve `innerText`
dönüşmüş hâli döndürüyor: "MATEMATİK ÖĞRETMENİ". JavaScript'in `/…/i`
bayrağı **basit kıvrım** kullanıyor ve U+0130 (İ) için `i` karşılığı yok —
yani `/matematik öğretmeni/i` bu metinle **eşleşmiyor** ve ölçüm sessizce
"cümle sayfada yok" diyor.

0024'te `toLowerCase()`'in "ALİ"yi birleşen noktalı `ali̇` yapması aynı
aileden bir tuzaktı. Denetime `kucult()` yardımcısı eklendi
(`toLocaleLowerCase('tr')`); büyük/küçük harfe duyarsız arama artık ondan
geçiyor. Veli bölümünün `eksik` kilidi de aynı yoldan geçiyor — bir
YOKLUK ölçtüğü için tuzak orada en tehlikeli hâlinde: yanlış eşleşme
sessizce "temiz" derdi.

### Geri alma kanıtı

`scripts/geri-alma-tanitim.mjs` (`npm run tanitim-geri-alma`) — 15 yama,
15'i de yakalandı. Betik **derleme kırılırsa duruyor** ve bu turda o
koruma gerçekten iş gördü: iki yama bir bileşenin JSX çağrısını silince
TS6133 ("kullanılmayan bileşen") derlemeyi kırdı ve ölçüm yapılamadı.
Koruma olmasaydı denetim sessizce ESKİ paketi ölçer, iki yama da
"yakalandı" görünürdü — 0030'da tam olarak bu yaşanmıştı. Yamalar
`{false && <Bolum />}` biçimine çevrildi: bölüm DOM'dan gerçekten kalkıyor,
bileşene yapılan başvuru duruyor.

## Tanıtım sayfası — öğretmenin yeni brief'i (metin turu)

Hero, felsefe, üç rol ve gelecek bölümlerinin metinleri birebir yazılmış
bir brief geldi. Ürünün hiçbir ekranı, hiçbir SQL ve hiçbir tasarım
tokenı değişmedi.

### Brief'i sayfaya karşı ölçtüm — beş çakışma, dördü öğretmenin kararı

| Çakışma | Kararı |
|---|---|
| Brief'in hero başlığı ile kilitli marka cümlesi | **İkisi de değil** — kendi cümlesini yazdı: *"Sonsuz bir öğrenme döngüsü için tasarlandı."*, H1 olsun |
| Brief dört bölüm, sayfa 14 bölüm | **Mevcut bölümler kalsın** |
| *"sonsuz bir yolculuğa"* ve *"8'in kesintisiz akışı"* kendi yasaklarına takılıyor | **Cümleler aynen girsin** |
| Üç rol "interactive tabs" ile isteniyor | **Mevcut madde yapısı kalsın** |

**Üçüncü kararın ölçülen sonucu.** Yasakların *desenlerini* tek tek
kontrol ettim — `öğrenme bir yolculuk`, `sınırsız yolculuk`,
`8 şeklinden|şeklinden alır`, `yan yat`, `sonsuzluk işareti`. Brief'in
iki cümlesi hiçbiriyle eşleşmiyor. **Tek bir yasak bile
gevşetilmedi**; çakışan şey kuralın ruhu, harfi değil. Denetimin
yasaklı-desen bloğu geçtiği sürece bu kanıt da duruyor.

### Marka cümlesi ikiden bire indi

H1 artık marka cümlesi olmadığı için *"Öğrenmenin sonu yok."* yalnız
kapanışta. Denetimdeki sayı kilidi `2` → **`1`**.

Bu bir gevşetme değil: sayı yine **tam** ölçülüyor, yani cümle ne
düşebilir ne çoğalabilir. Geri alma kanıtı ikisini de ayrı ayrı
gösteriyor — H1'i eski cümleye döndürünce bir ölçüm, cümleyi ikinci bir
bölüme serpiştirince başka bir ölçüm kırılıyor. Bir tur önce tersi
seçilmişti; değiştirilecek yer hero'daki `h1` ve o sayı.

### Maddeler ekleniyor, güvenceler silinmiyor

Brief'in rol maddeleri **fayda** anlatıyor; bugünkü maddeler ürünün
**ölçülen sınırlarını**. İkisi birbirinin yerini tutmuyor, bu yüzden
her rol listesi = brief'in üç maddesi + korunan güvence maddeleri:

| Korunan | Neden |
|---|---|
| "Teslimden önce açılmaz; teslimden hemen sonra açılır." | Kural 6 / Part XXI |
| "…fotoğraf yüklenmeden teslim tamamlanmaz." | ölçülen ürün davranışı |
| "…**tamamlaması gereken**…" | kalıcı dil kuralı |
| "…**henüz tamamlanmadığını** görür." | kalıcı dil kuralı |

Dördü de geri alma kanıtında **ayrı ayrı** bozulup kırıldı.

`Maddeler` bileşeni `[giriş, metin]` ikilisini de kabul ediyor; giriş
`font-semibold` çiziliyor. Yeni renk, ikon ya da kutu yok.

### Brief'in üç UX talimatı uygulanmadı — gerekçeleriyle

**Yazı tipi değişmedi.** Brief "Inter / Plus Jakarta Sans" öneriyor;
Fraunces + Manrope Faz 0'dan beri markanın kendisi ve KVKK gerekçesiyle
CDN'den değil kendi sunucumuzdan servis ediliyorlar. Brief'in kendi
üçüncü maddesi de "maintain existing background/brand aesthetics" diyor
— talimat kendi içinde çelişiyordu, marka tarafı korundu.

**`border-indigo-500` kullanılmadı.** Indigo palette'te yok; renkler okul
mührünün laciverdinden ve Ewalu'nun paletinden türetildi ve 18 token
çifti WCAG AA'dan **bir küme olarak** geçti. Dışarıdan bir renk eklemek
o denetimi anlamsız kılardı.

**Sekme kurulmadı** (öğretmenin kararı): sekme aynı anda iki rolü gizler,
altı ekran görüntüsünün üçe bölünmüş dağılımını bozar ve sayfayı arama
motoruna tek rol olarak gösterirdi.

### Türkçe düzeltmeler — brief'in kendi kuralı

Brief "sıfır Türkçe yazım hatası" istiyordu ama kendi metninde iki hata
taşıyordu: **"Motive"** (isim gerekiyor → *Motivasyon*) ve **"imkanı"**
(şapkasız → *imkânı*). Ayrıca başlıklar İngilizce Title Case yazılmıştı;
Türkçe'de bu bir çeviri izi ve sayfanın bütün başlıkları cümle
düzeninde. Üçü de düzeltildi ve **düzeltmeler ölçülüyor** — bir sonraki
kopyala-yapıştırda geri gelmesinler diye.

### Bu turda kırılan dört ölçüm — ve hepsi benim yeniden yazımım

Denetim ilk koşuda dört kusur verdi ve dördü de gerçekti: cevap anahtarı
güvencesi kalın girişli maddeye taşınınca deseni tutmadı, veli bölümünün
seçicisi eski `h2`'yi arıyordu, yazarlık cümlesi brief'in cümlesiyle
değişmişti. Dördü de **taşındı, gevşetilmedi**; yazarlık ölçümü ikiye
bölündü (kimin tasarladığı + bir yazılım şirketinin ürünü olmadığı).

### Öğretmenin madde madde düzeltmesi (aynı turun ikinci yarısı)

Sayfa yayımlanmadan önce öğretmen metni okuyup madde madde düzeltti.
Üçü **kendi önceki kararını geri alıyor** ve bu yüzden kayda geçiyor.

**Hero sadeleşti.** "Fikir, pedagojik tasarım ve yazılım geliştirme"
satırı ve brief'in alt başlığı ("…şeffaf, yönetilebilir ve anlamlı
verilerle görünür kılmak için tasarlandı.") kalktı; yerine tek tanım
cümlesi geldi:

> SEKİZ; öğrencinin öğrenme sürecini takip ettiği, öğretmenin gelişimi
> gördüğü ve velinin sürece dahil olduğu dijital eğitim platformudur.

Bu, H1'in de "…için tasarlandı." ile bitmesinden doğan tekrarı çözüyor —
bir tur önce dürüst not olarak yazmıştım, öğretmen cümleyi tamamen
kaldırarak çözdü.

Künye satırı **silinmedi, tek yerde toplandı**: aynı cümle sayfanın
sonundaki künye bölümünde duruyor. Denetim **iki yönlü** kilitliyor —
hero'da OLMADIĞI ve künyede DURDUĞU ayrı ayrı ölçülüyor.

**⚠ "eksik" veli bölümüne geri geldi.** İki tur önce açıkça sormuştum ve
cevabı *"yalnız veli bölümünde kalksın"* olmuştu; cümle çıkarılmış ve
"veli bölümünün kendi metninde `eksik` YOK" diye kilitlenmişti. Bu turda
öğretmen cümleyi kelimesi kelimesine geri yazdırdı:

> Öğrencinin eksik olduğu veya daha fazla çalışabileceği konu alanları
> veli tarafından da görülebilir.

Son talimat geçerli; **kilidin o yarısı tersine çevrildi** (artık
cümlenin DURDUĞU ölçülüyor). Asıl kural gevşemedi: `çocuğunuzun eksik…`
hâlâ yasaklı desen, yani veliye "sizin çocuğunuzun eksikleri" diye
seslenmek hâlâ imkânsız. Kalıcı dil kuralıyla da uyumlu — cümle gerçeği
söylüyor ve öğrenciyi etiketlemiyor.

**İki "tamamlanmamış" başlığı kalktı, gerçek kalktı sanılmasın.**
Öğretmen olumsuzu ayrı bir BAŞLIK olarak öne çıkarmak istemedi. Bilgi
zaten iki maddenin gövdesinde duruyor ve denetim **ikisini de ayrı ayrı**
ölçmeye devam ediyor:

| Nerede | Cümle |
|---|---|
| Öğretmen | "yalnızca **ödevin yapılıp yapılmadığını** değil…" |
| Veli | "öğrencinin **yaptığı ve yapmadığı** ödevleri…" |

Kalkan şey başlık, gerçek değil — kalıcı dil kuralı ("teslim edilmemiş
ödev gizlenmez") yerinde.

**Başlık olarak "yanlış" yasak, gövdede serbest.** Öğretmenin talimatı:
"yanlışlar ve konular" gibi bir madde başlığı olmasın. Kelime gövdede
duruyor ("doğru ve yanlış yaptığı sorular") ve o ayrıca ölçülüyor.
Denetim artık **bütün madde başlıklarını** tarayıp hiçbirinin "yanlış"
içermediğini kontrol ediyor — tek bir desen değil, kural.

Diğer düzeltmeler: öğretmen başlığı iki ölçeği birden söylüyor ("sınıfın
genel ritmini, öğrencinin bireysel gelişimini"); veli başlığı eski hâline
döndü; "Pozitif İletişim" maddesi kalktı (iletişim okulla değil
öğretmenle kuruluyor — `mesaj_gonder` yalnız veli↔öğretmen kanalı, 0025);
"karmaşık grafikler yerine" çıktı (olumsuz örnekle anlatma); "Gördükleri"
başlığı üç somut başlığa bölündü.

## Tanıtım sayfası — öğretmenin beş düzeltmesi (14 → 13 bölüm)

Öğretmen birleştirilen sayfayı canlıda okudu ve beş düzeltme verdi.
Dördü kesindi; belirsiz olanı ("bir öğretmenin sınıf deneyiminden doğdu —
yazısı tamamen çok kötü olmuş") sordum, kararı **bölüm kalsın, metni
yeniden yaz** oldu.

| Düzeltme | Sonucu |
|---|---|
| "SEKİZ neden var?" bölümü | **tamamen kalktı** — sayfa Hero'dan sonra doğrudan hikâyeyle açılıyor |
| Hikâye gövdesi | tek uzun paragraf → iki kısa paragraf |
| Felsefe başlığı | "İsmini matematiğin…" → **"SEKİZ ismini matematiğin…"** (cümlenin öznesi yoktu) |
| Felsefe gövdesi | **tamamen kalktı**; bölüm artık başlık → ayraç → vurgu cümlesi |
| Gelecek gövdesi | yeniden yazıldı (aşağıda) |
| Künyedeki "SEKİZ bu ölçüyle tasarlandı…" | **kalktı** |

### Kalkan iki şey ölçüme yasak olarak geri döndü

Bu turun deseni: kaldırılan bir cümlenin ölçümü **silinmiyor, yönü
çevriliyor**. "SEKİZ neden var?" başlığının sayfada **olmadığı** ve
künyenin ölçü cümlesinin geçmediği artık ölçülüyor. Böylece ikisi de
sessizce geri gelemez ve geri alma kanıtı bunu tek tek gösteriyor.

### Gelecek bölümü — şikâyet ölçülebilir hâle getirildi

Öğretmenin üç düzeltmesi vardı: "geliş-" kökü çok sık ve yan yana
kullanılmıştı (tek paragrafta üç kez), "SEKİZ tamamlanıp dondurulmuş…"
cümlesi en başta olmasındı, ve ilk cümle geliştirmenin süreceğini
söylemeliydi.

Metin düzeltmesi ölçülmezse ilk aceleci düzenlemede geri gelir. Bu
yüzden ikisi de kilitlendi: **ilk paragraf** "SEKİZ yenilenmeye devam
edecek." ile başlıyor **ve** "dondurulmuş" içermiyor (iki yönlü), ve
**gövdede "geliş-" kökü hiç geçmiyor**. Kelime yalnız başlıkta ve
öğretmenin kendi kapanış cümlesinde kalıyor — ölçüm o ikisini bilerek
dışarıda bırakıyor, aksi hâlde kilit hiçbir zaman tutmazdı.

### Bir kilit zayıfladı — ve gizlenmiyor

`8 → sonsuzluk bağı 8 RAKAMI üzerinden kuruluyor` ölçümü **kaldırıldı**.
Sebebi taşınacak yer olmaması: "8 rakamından alır" cümlesi öğretmenin
kaldırttığı felsefe gövdesindeydi ve sayfada başka hiçbir yerde
geçmiyor. Vurgu cümlesindeki "8'in kesintisiz akışı" zaten ayrı bir
ölçümle kilitli; aynı dizeyi ikinci bir ad altında ölçmek sayıyı
şişirir, güvenceyi artırmaz.

**Kaybolan:** "bağ sayı üzerinden anlatılıyor" iddiasının ölçülmesi.
**Duran:** `8 şeklinden|şeklinden alır`, `yan yat`,
`sonsuzluk işareti|sembolü` yasakları — şekil üzerinden bir bağ sessizce
geri gelemez, ve geri alma kanıtı başlığı "8 şeklinden alır" hâline
çevirip bunu gösteriyor.

Aynı sebeple ikinci bir ölçüm de kaldırıldı: hikâye bölümündeki
"tahta başındaki gerçek sınıf dinamiğiyle", yeniden yazımdan sonra
"SEKİZ bir yazılım şirketinin ürünü değil" ölçümüyle **aynı iddiayı**
ölçüyordu.

## Tanıtım sayfası — sadeleştirme (13 → 8 bölüm)

Öğretmenin isteği, kendi ifadesiyle: *"tek bir başlıkta daha sade, kafa
karışıklığı olmadan."*

| Değişiklik | Sonucu |
|---|---|
| "Bir öğretmenin sınıf deneyiminden doğdu." + "SEKİZ gelişmeye devam ediyor." | **tek bölüm**: "Öğretmen Deneyimiyle Şekillenen, Sürekli Gelişen Platform" — metnin üç paragrafını öğretmen yazdı ve birebir verdi |
| Slogan "8'in kesintisiz akışı…" | felsefe bölümünden **bu bölümün altına taşındı** |
| "SEKİZ ismini matematiğin sonsuzluk düşüncesinden alır." | bölüm olmaktan çıkıp **hero'da slogan** oldu |
| "Sonuç, öğrenmenin bir sonraki adımını gösterir." | **kalktı** |
| "Değerlendirme, öğrenmeyi görünür kılar." | **kalktı** |
| "Puanın ötesinde, gelişim." | **kalktı** — tek cümlesi taşındı |

Kıyaslama cümlesi ("Öğrenciye ve veliye başka öğrencilerin puanları veya
sıralamaları gösterilmez…") "Ödevden gelişime…" bölümüne taşındı; yeri
öğretmenin seçimi — üç rolü birden anlatan bölüm, cümle de hem
öğrenciden hem veliden söz ediyor.

### Başlık yazımı bir istisna ve bilinçli

Yeni başlık Title Case ve noktasız; sayfanın diğer yedi başlığı cümle
düzeninde ve noktalı. Farkı sordum, **"yazdığınız gibi kalsın"** dedi.
Denetim o yüzden birebir dizeyi arıyor.

### Koyu bant kalmadı — ve bu bir karar

Sayfada iki koyu bant vardı: biri silinen "Sonuç, öğrenmenin bir sonraki
adımını gösterir." bölümü, öbürü birleşen "SEKİZ gelişmeye devam
ediyor." bölümü. Birleşik bölümü koyu yapmayı düşündüm ama metin 180
kelime; 360 px'de ters kontrastlı 180 kelime okuma yükü ve hero'nun
hemen ardında iki tam genişlik bloğu üst üste gelirdi. İstenen şey
"sade". **Sonuç: sayfada artık orta yerde koyu bant yok**, yalnız
kapanış koyu. Tek satırlık bir değişiklik.

### ⚠ ÜÇ KİLİT KALKTI — üçü de öğretmenin açık kararıyla

Bu sayfada bugüne kadarki en ağır kaldırma ve gizlenmiyor.

**1–2. "Yanlış yaptığı soruları…" ve "eksik olduğu konu alanları".**
Silinen koyu banttaki cümle şuydu:

> SEKİZ öğrencinin yalnızca puanını göstermez. **Yanlış yaptığı
> soruları** ve **eksik olduğu konu alanlarını** da görünür hâle getirir.

Sordum ve sonucu birebir gösterdim: "yanlış yaptığı soruları" ifadesinin
sayfada **başka hiçbir yerde geçmediğini** ölçtüm, ve kendi kalıcı
kuralını hatırlattım — *"Yanlış kelimesini her durumda daha yumuşak bir
ifadeyle değiştirmeye çalışma."* Kararı: **"Kalksın."**

**Kural ürünün içinde aynen duruyor.** Bu tur hiçbir ürün ekranına
dokunulmadı: veli ekranı hâlâ "Teslim edilmedi" diyor, öğrencinin sonuç
kartı hâlâ yanlış sayısını gösteriyor. Kalkan şey yalnız tanıtım
sayfasındaki cümle.

İkincisi için ayrıca: **"eksik olduğu konu alanları" gerçeği sayfadan
kalkmadı.** Veli bölümü hâlâ "Öğrencinin eksik olduğu veya daha fazla
çalışabileceği konu alanları veli tarafından da görülebilir." diyor ve
bu **kendi ölçümüyle kilitli**. Eski deseni o cümleye uyarlamak, aynı
dizeyi ikinci bir ad altında ölçmek olurdu.

**3. "Test türündeki ödevler, önceden belirlenmiş kurallar…"**
Sordum, "Kalksın" dedi. **Kural 5 güvencesi kalkmadı — ölçüldü:**
Öğretmen bölümü zaten "Açık uçlu ödevlerde öğrencinin çözümü öğretmen
tarafından kontrol edilir ve **nihai puan öğretmen tarafından verilir**"
diyor ve denetim onu ayrıca ölçüyor. Kalkan tek şey, testin **sabit
kurallarla** puanlandığının yazılı olması.

### Kalkan başlıklar yasak oldu

Bu sayfanın kurulu deseni: bir bölüm kaldırıldığında ölçümü **silinmiyor,
yönü çevriliyor**. Altı başlığın da sayfada olmadığı ölçülüyor, geri alma
kanıtı dördünü tek tek geri koyup denetimin kırıldığını gösteriyor.

Slogan da artık **sayıyla** kilitli (tam bir yerde) — taşınırken ikinci
bir kopya bırakmak tam da sessizce olabilecek türden bir hataydı. İsim
sloganı iki yönlü: hero'da **var** ve bölüm başlığı **değil**.

## Kök adres — `/yeni/`'ye yönlendirme

**Olay.** Öğretmen 15 Eylül'de ~720 öğrenciye adres verecekti ve özel bir
alan adı (`sekiz.com` gibi) alıp alamayacağını sordu. İkisini ölçerken
gerçek bir arıza çıktı:

| Ölçüm | Sonuç |
|---|---|
| `buketmathlab.github.io/` | `200` — açılıyor, **eski uygulama** (713 satır) |
| Eski uygulamanın veritabanı `udrzjlvjkolzqtjtpkgi` | **`http=000`, DNS çözülmüyor** — Ağustos'ta silinen proje |
| `buketmathlab.github.io/yeni/` | `200`, veritabanı `oymueccauhprkgdrbqtv` → canlı |

Yani sondaki `/yeni/` kısmını yazmayı unutan herkes **çalışıyor görünen
ama hiç kimsenin giremediği** bir giriş ekranına düşüyordu. Kodunu yazıp
"olmuyor" diyecek olan 720 öğrenciydi.

Özel alan adı için de ön koşuldu: alan adı deponun **köküne** bağlanır,
yani `sekizokulu.com` alınsa bugünkü hâliyle yine ölü uygulamaya düşerdi.

### En sert kural bu turda kalktı

**"Kök `index.html` hiç değişmeyecek (md5 `6571fd91…`)"** Faz 0'dan beri
yürürlükteydi ve her turda elle doğrulanıyordu. Öğretmene üç seçenek
sundum (yönlendir / olduğu gibi bırak / yönlendir ama eskiyi `/eski/`'de
tut); kararı **yönlendirme, eski uygulama kalksın** oldu.

Eski uygulama silinmedi, git geçmişinde duruyor:
`git show c2e11dd:index.html`. Ama açık olalım — veritabanı silindiği
için geri getirilse de çalışmaz.

### Üç katman, çünkü biri yetmez

1. `<meta http-equiv="refresh">` — **JavaScript kapalıyken** çalışan tek katman
2. `location.replace('/yeni/')` — hızlı; `href` DEĞİL, çünkü `href`
   geçmişe kayıt bırakır ve geri tuşu kullanıcıyı buraya döndürüp yeniden
   yönlendirir, yani geri tuşu çalışmaz hâle gelir
3. Görünür bağlantı — ikisi de engellenirse (bazı kurumsal tarayıcılar
   meta yenilemeyi engelliyor) elle tıklanır

**Dışarıya sıfır istek — ölçülen bir iyileştirme.** Eski kök sayfa Google
Fonts, jsDelivr ve cdnjs yüklüyordu; oraya düşen herkesin IP'si üç ayrı
üçüncü tarafa gidiyordu. Yeni sayfa hiçbir dış kaynak yüklemiyor.

### Elle kontrol yerine otomatik denetim

**Ölçülen boşluk:** kök dosyanın md5'i depoda **hiçbir betikte**
kontrol edilmiyordu — yalnız `docs/mevcut-sistem-envanteri.md`'de bir
cümle olarak yazılıydı ve kontrolü her tur ben elle yapıyordum.
Alışkanlık kırıldığı gün kimse fark etmezdi.

`app/scripts/kok-denetimi.mjs` (`npm run kok-denetim`) 13 ölçüm yapıyor;
en önemlileri: dosya 4 KB'nin altında kalıyor (yeniden bir uygulamaya
dönüşemez), hedef iki katmanda da `/yeni/`, üçüncü taraf kaynak yok,
tarayıcıda gerçekten düşüyor ve **JavaScript kapalıyken de düşüyor**.

Sonuncusu tek başına önemli: `location.replace` çalışmazsa geriye yalnız
meta yenileme kalıyor. Ölçülmezse, biri bir gün o satırı silince
JavaScript'i kapalı kullanıcı **sessizce** kaybolur — geri alma kanıtı
(`npm run kok-geri-alma`, 7/7) tam olarak bunu gösteriyor.

### Özel alan adı — teknik engel kalmadı

Ölçülen durum: `sekiz.com`, `sekiz.net`, `sekiz.org`, `sekiz.app` ve
`sekizapp.com` **alınmış**; `sekizokulu.com`, `sekizplatform.com`,
`sekizogrenme.com` ve `buketmathlab.com` boşta görünüyor.

Alan adı satın alındığında yapılacaklar tek tur: `CNAME` dosyası + dört
DNS kaydı + GitHub sertifikasının beklenmesi. `CNAME` şimdiden
konmuyor — elde gerçek bir alan adı yokken anlamsız.

## Projeyi uyanık tutan zamanlayıcı (yeni SQL yok)

**Olay.** 2026 Ağustos'unda Supabase, ücretsiz plandaki projeyi 7 günlük
hareketsizlik sonrası **duraklattı**. Yaz tatiliydi, kimse girmedi. Site
açık görünüyordu (GitHub Pages 200 dönüyor) ama her veri çağrısı ölü
adrese gidiyordu: ne öğretmen, ne öğrenci, ne veli giriş yapabiliyordu.

Okul 15 Eylül'de açılıyor. O sabah sistemin kapalı olması kabul edilemez.

### Ölçüm — "birileri siteye bakar" neden yetmiyor

| Ne yapılıyor | Supabase'e istek |
|---|---|
| Tanıtım sayfasını açmak | **yok** — sayfa istemciyi hiç içe aktarmıyor |
| `/yeni/` açıp giriş ekranını görmek | **yok** — açılışta çağrılan uç yok |
| Sürüm denetimi (`surum.json`) | **yok** — GitHub Pages'e gidiyor |
| Kod yazıp "Giriş yap"a basmak | **var** (`giris`) |

Yani sayfayı açmak sayacı sıfırlamıyor; gerçek bir veritabanı çağrısı
gerekiyor.

### Yoklamanın neden zararsız olduğu — üçü de kaynaktan ölçüldü

`.github/workflows/uyanik-tut.yml`, üç günde bir `bildirim_sayilari`
ucunu **64 karakterlik geçersiz bir jetonla** çağırıyor.

1. **Yazma yok.** `_oturum`, geçersiz jetonda `oturumlar`'a tek SELECT
   atıp `28000` fırlatıyor; `update … son_gorulme` satırına hiç
   ulaşılmıyor (`0003_guvenlik_fonksiyonlari.sql`).
2. **Kilit sayacı kirlenmiyor.** `_deneme_kaydet` yalnız `giris` içinden
   çağrılıyor (0003 ve 0028). Öğretmen kendi kilidine takılmıyor.
3. **Sahte öğrenci yok.** Öğrenci eklemek `ogrenciler`, `giris_kodlari`
   ve `denetim_izi`'ne gerçek satırlar yazardı ve 720 gerçek öğrencinin
   arasında unutulmuş test kayıtları bırakırdı.

Jetonun 32 karakterden **uzun** olması bilinçli: `_oturum` kısa jetonu
veritabanına hiç gitmeden reddediyor. Uzun jeton gerçek bir sorgu
attırıyor — istenen tam olarak bu.

### Aynı dosya bir nöbetçi

Başarı ölçütü **gövdedeki `28000`**; bağlantısızlık, `5xx`, zaman aşımı
ve `PGRST202` (uç yok) başarısızlık. Yani proje yine duraklarsa ya da bir
uç kaybolursa GitHub e-posta atıyor — sorun 15 Eylül sabahı öğrencilerden
değil, üç gün içinde öğreniliyor.

**ÖLÇÜT ÖNCE YANLIŞ YAZILDI.** İlk hâli "HTTP 400 + 28000" idi. Proje
uyandıktan sonra canlıya karşı ölçüldü: Supabase `28xxx` sqlstate'ini
HTTP **403**'e eşliyor. Yani sağlıklı bir projede iş akışı her koşuda
"başarısız" diyecek, üç günde bir yanlış alarm üretecek ve öğretmeni
alarma güvenmemeye alıştıracaktı — sessiz kalan nöbetçi kadar zararlı.

Doğru sinyal HTTP kodu değil, veritabanının fonksiyonu gerçekten
çalıştırıp jetonu reddettiğinin kanıtı olan `28000`. Ölçüt buna
taşındı; Supabase eşlemeyi yarın yine değiştirse de ayakta kalır.

Karar mantığının beş yönü simüle edilerek ölçüldü (403+28000, 400+28000,
000, 521, PGRST202); ayrıca duraklamış projede nöbetçinin **öttüğü**,
uyanmış projede **sustuğu** gerçek koşuyla görüldü.

### Dürüst sınırlar

- Bu, ücretsiz planın duraklatma mekanizmasını **dolanıyor**. Supabase
  "hareket" tanımını değiştirirse çalışmayabilir; garanti yok. Pro planı
  tam olarak bu ihtiyacın karşılığı ve üstüne günlük otomatik yedek
  veriyor.
- **Duraklamış projeyi uyandırmaz.** Önce panelden uyandırılması gerekir.
- **Yedek yerine geçmez.** Uyanık kalmak, veri kaybına karşı koruma
  değil — bu depo bir veritabanını zaten bir kez kaybetti.
- GitHub, 60 gün hareketsiz depolarda zamanlanmış işleri durdurur.

## Çok öğretmenli SEKİZ — sahiplik, kapsam ve vekâlet (0033)

Zümre başkanları toplantısından sonra matematik zümresindeki üç arkadaşı
SEKİZ'i kullanmak istedi. Model "eşit öğretmenler" değil: **bir SAHİP ve
onun altında çalışan öğretmenler.** Ürünün sahibi bunu kendi cümleleriyle
tarif etti — fikir de tasarım da kendisine ait, kontrol her zaman onda
kalmalı.

### Veri neyin altında

| Okul düzeyinde (ortak) | Öğretmen düzeyinde (kapsamlı) |
|---|---|
| `siniflar`, `ogrenciler`, `giris_kodlari` | `odevler`, `mesajlar`, `dersler`, `odemeler` |

Bu ayrım bilinçli. **Öğrenci tek koda sahip**: bir çocuk dört öğretmenin
ödevini tek girişle görüyor, dört ayrı şifre taşımıyor. Sınıf ve öğrenci
ortak olduğu için, ileride diğer zümreler açıldığında canlı öğrenci
verisi yeniden taşınmayacak — genişleme bir `ogretmen_siniflari` satırı.

Kapsam mantığı **tek yerde**: `_ogretmenin_ogrencisi`,
`_ogretmenin_sinifi`, `_odev_sahibi`, `_ogrenci_sahibi`. 41 uç bu
yardımcıları çağırıyor; kural değişirse tek dosyada değişiyor.

### Sahip — şemadan zorlanan üç kural

- **Tam bir sahip olabilir.** Kısmi benzersiz indeks
  (`on ogretmenler((true)) where yonetici`) ikinci sahibi yasaklıyor.
- **Sahip pasifleştirilemez, sahipliği düşürülemez.** Aksi hâlde tek bir
  hata sistemi sahipsiz bırakırdı.
- **Sahibin PIN'i taşındı**, değişmedi: öğretmen aynı PIN'le girmeye
  devam ediyor.

### Özel ders TAMAMEN sahipte

Öğretmenin açık kuralı. Yedi uç `_yonetici` istiyor: `ders_ekle`,
`ders_sil`, `odeme_ekle`, `odeme_degistir`, `odeme_sil`,
`ozel_ders_detay`, `ogrenci_ekle(p_tur='ozel')`.

Bunun teknik bir sebebi de var: özel ders öğrencilerinin hepsi **tek bir
paylaşılan sınıfta** yaşıyor (`siniflar_tek_ozel`). Sahiplik sınıf
üzerinden kurulsaydı, o sınıfa erişen her öğretmen bütün özel ders
ödemelerini görürdü. Denetim bunu **gerçek tutar değeri** arayarak
ölçüyor, alan adına bakarak değil.

### Vekâlet — sahip başka bir öğretmenin hesabına geçiyor

`ogretmen_olarak_gir` yeni bir oturum açıyor; `oturumlar.vekil_id`
gerçekte giren kişiyi tutuyor. `_ogretmen` hedef öğretmenin kimliğini
döndürdüğü için **41 ucun hiçbiri değişmeden** doğru kapsamı görüyor.

- **Yazmak yasak, okumak serbest.** `mesaj_gonder` vekâletli oturumda
  reddediyor. Bir veli, o öğretmenin yazdığını sandığı bir mesajı
  başkasından almış olmamalı.
- **Denetim izi vekâleti taşıyor**: `_aktor` `Sahip <id> → Öğretmen <id>`
  üretiyor (Part XLIII).
- **Ekranda sessiz değil.** Kabukta kapatılamayan bir şerit duruyor. Bir
  "×" düğmesi koysaydım en çok ihtiyaç duyulan anda kapatılmış olurdu.

### Çıkarma = pasifleştirme

`aktif = false` açık oturumları düşürüyor ve PIN'i çalışmaz kılıyor;
**ödevler, notlar ve yazışmalar silinmiyor.** Sahip görmeye devam ediyor,
geri alma tek dokunuş.

### Yedek zinciri — taşıma provasında ölçülerek düzeltildi

`supabase/testler/tasima-provasi.sh` (0032 → 0033) yazılırken **gerçek
bir kusur çıktı**: `disa_aktar` satırlara `ogretmen_id`/`ekleyen_id`
yazıyor ama **kadroyu yedeğe koymuyordu**. Yani 0033'ten sonra alınan bir
yedek boş bir projeye geri yüklenemiyordu — yabancı anahtar kısıtından
düşüyordu. Yedek zinciri tam da işe yarayacağı gün kopmuş olurdu.

- `disa_aktar` artık `ogretmenler` ve `ogretmen_siniflari` yazıyor,
  **`pin_hash` hariç**: yedek öğretmenin bilgisayarına inen düz bir
  dosya, içinde dört öğretmenin PIN hash'i olmamalı.
- `geri-yukle.sql` kadroyu en başta yüklüyor ve **şemada olmayan tabloyu
  atlıyor**, böylece 0033 çalıştırılmamış bir projeye de yüklenebiliyor.
- **Öğretmenin bugün elinde duran yedek** (0033 öncesi) 0033'lü bir
  projeye yüklendiğinde artık reddedilmiyor: 0033'ün veri taşımasının
  aynısı uygulanıp tek öğretmenli sisteme çevriliyor.

Prova, dolu bir 0032 veritabanının üstünden 0033'ü geçiriyor ve
öğretmenin **uçlardan gördüğü 25 satırlık parmak izinin** birebir aynı
kaldığını ölçüyor — ham `count(*)` değil, çünkü asıl risk satırların
kaybolması değil **kapsam dışında kalması**.

### Bilerek yapılmayanlar ve kalan risk

- **Diğer zümreler açılmadı.** Şema hazır, kapsam matematik zümresi.
- **Sahip kendi panosunda herkesin verisini görmüyor.** Kendi kapsamını
  görüyor, başkasınınkine vekâletle geçiyor; aksi hâlde panosu dört
  öğretmenin gürültüsüne dönerdi.
- **Öğretmenler birbirinin ödevini göremiyor** (ortak havuz ayrı tur).
- **KALAN RİSK — öğrenci kodları sınıf düzeyinde. BU BİR KARAR, GÖZDEN
  KAÇMIŞ AÇIK DEĞİL.** Kendi sınıfındaki öğrencinin kodunu her öğretmen
  görebiliyor ve kod, öğrenci gibi giriş yapmaya yarıyor. Somut sonucu:
  o kodu alan meslektaş, çocuğun **başka öğretmenlerden** aldığı ödevleri
  ve **sahiple yazışmasını** okuyabilir (`ogrenci_mesajlari` öğretmene
  göre süzmüyor; ölçüldü).

  Risk ürünün sahibine anlatıldı, kodları sahibe kilitleyen bir uç
  (0034) yazıldı ve **sahibin kararıyla geri alındı** — depoya hiç
  girmedi. Gerekçesi kendi cümlesiyle: *"her öğretmen kendi sınıfının
  kodlarını kendi versin. Çok özel bir durum değil bu. Sonuçta tüm yetki
  bende. Ben onların her şeyini görebiliyorum. Onların sistemlerine
  girebiliyorum."* Dört tanıdık meslektaş, üstüne sahibin tam görünürlüğü
  ve vekâlet yetkisi.

  **Bu maddeyi "düzeltmeyin".** Kilit bilerek yok. Yeniden açılma koşulu
  tek: **başka zümreler eklenirse** — 20 öğretmende tanımadığınız biri
  bir öğrencinin kimliğine bürünebiliyor olmamalı. O gün kapatılacak yer
  belli: `ogrenci_kodlari`, kapısı `_ogrenci_sahibi` yerine `_yonetici`.
- **ÖLÇEK SINIRI.** Beş zümre × ~20 öğretmen × ~3.000 öğrenci olduğunda
  her gönderimin bir fotoğraf taşıması depolamayı ücretsiz planın üstüne
  çıkarır. Zümreler açılmadan önce plan ve maliyet ayrıca ölçülmeli.

## Soru kâğıdı künyesi — Claude'da üretileni içeri almak (yeni SQL yok)

Öğretmenin Claude Projects'te hazırladığı bir soru kâğıdı skill'i var;
çıktısı PDF/Word. Bunu SEKİZ'e bağlarken iki yol vardı ve **ürüne yapay
zekâ koymama** kararı verildi.

### Neden ürüne yapay zekâ konmadı

Maliyet konuşuldu ve engel o değildi: dört öğretmen ayda 20 kâğıt üretse
API ücreti ayda ~$2–8. Engel üç başka şeydi:

- **API anahtarı tarayıcıya konulamaz** (Bölüm XIV/XX) — sunucu tarafında
  yeni bir parça, yeni bir saldırı yüzeyi ve harcama tavanı gerekirdi.
- Claude aboneliği API'yi **karşılamıyor**; ayrı hesap, ayrı kart.
- **5. kuralla gerilim:** *"notlandırmada asla yapay zekâ kullanma."*
  Cevap anahtarını yapay zekâ üretirse notu fiilen o belirler.

Kâğıt Claude'da üretilmeye devam ediyor; SEKİZ yalnız **çıktıyı içeri
alıyor.** Üründe yapay zekâ, API anahtarı ve fatura yok.

### Kapatılan asıl boşluk: soru başına KONU

| Alan | Önce | Şimdi |
|---|---|---|
| Sorular PDF'i | yükleniyor | değişmedi |
| Anahtar PDF'i | yükleniyor | değişmedi |
| `cevap_anahtari` | anahtar PDF'inin metninden çıkarılmaya çalışılıyor | künyeden de dolabiliyor |
| `konular` | **her ödevde elle giriliyor** | künyeden tek dokunuşla doluyor |

Konu, öğretmenin PDF'lerinden **çıkarılamıyor**: sorular görsel olarak
gömülü, metin katmanında yok (`odev-pdf-ozeti.ts`'teki ölçüm). Oysa konu
karnesi (`konu_karnesi`) tamamen o alana dayanıyor. Kâğıdı üreten Claude
bu bilgiyi zaten biliyor; künye onu yolda kaybetmemek için var.

**Biçimi SEKİZ dayatıyor, skill ona uyuyor** — `docs/soru-kagidi-kunyesi.md`.
Böylece skill'in kendisi hiç görülmeden iki taraf anlaşıyor. Biçim
Word'deki cevap anahtarı tablosunun doğal hâli seçildi (`1  A  Türev`);
JSON daha kesin olurdu ama tek kırık tırnak bütün yapıştırmayı düşürür ve
öğretmen neyin bozuk olduğunu gözle göremezdi.

`odev_olustur` bu iki alanı zaten parametre olarak alıyordu: **panelde
çalıştırılacak yeni SQL yok.**

### Öneri, otomatik doldurma değil (Bölüm XXVIII)

Yapıştırmak hiçbir şeyi değiştirmiyor; önizleme ne okunduğunu söylüyor,
uygulayan öğretmen. 5. kuralın korunma noktası burası: anahtarı yapay
zekâ önerse de yayına öğretmen onayıyla gidiyor, ve `odev_yayinla` eksik
anahtarlı ödevi zaten reddediyor.

### Cevap anahtarının açılma anı değişmedi

Öğretmenin şartı — *"öğrenciye gönderilirken anahtar olmayacak, teslimden
sonra açılacak"* — künyeden bağımsız olarak zaten platformun kuralı:
`ogrenci_odevleri` teslim yoksa `cevap_anahtari` ve `anahtar_yolu`
alanlarını `null` döndürüyor (0025). Gerçek veritabanına karşı ölçülüyor:
`guvenlik_testleri.sql` 8. ve 10. bölümler.

### Ölçüm ve bir kör nokta

`kunye-denetimi.mjs` 22 ölçüm yapıyor. En değerlisi, sunucuya giden
istekte `p_konular`'ın **gerçekten dolu** olduğu — turun bütün sebebi o.

Geri alma kanıtı iki kör nokta buldu:

1. "Uygula'ya basılmadan bir şey değişmiyor" ölçümü `select` öğelerini
   sayıyordu; ızgarada `select` yok, sayaç hep 0 dönüyordu ve ölçüm her
   koşulda geçiyordu. Izgaranın kendi sayacı ("3/5 cevap girildi")
   okunacak şekilde yeniden yazıldı.
2. **Derleme sessizce düşerse denetim eski paketi ölçüyor.** `p_konular`
   yaması bir import'u boşta bıraktı (`error TS6133`), `npm run build`
   düştü, `yeni/` eski hâlinde kaldı ve denetim yamayı hiç görmeden
   22/0 geçti. 0030'da migration için öğrenilen dersin arayüz hâli;
   uyarı betiğin başına yazıldı.

## Veli onamı — uygulama içi açık rıza (0034)

Öğretmen sordu: *"Onam formu hazır mı?"* Değildi — hiç istenmemişti.
Kararları: onam **kâğıt değil, uygulama içinde**; muhatabı **veli**;
onaylamayan veli **giremesin**; geri çekme **şimdilik yok**.

### Kapı nerede

**Sunucuda.** Bir sınır `display:none` ile kurulmaz (Part XXI). Veli
jetonu kabul eden RPC'ler `grant execute ... to anon` verilmiş 60
fonksiyonun her birinin **en son tanımı okunarak** sayıldı — tahminle
değil — ve beşi çıktı:

| Uç | Karar |
|---|---|
| `kendi_karnem` · `okundu_isaretle` · `mesaj_gonder` · `dosya_erisim_izni` | `_onam_kapisi()` → `42501` |
| `veli_paneli` | hata **değil**, erken dönüş: `{onam_gerekli, surum}` |
| `cikis` | kapı **yok**, bilerek |

`veli_paneli` neden istisna: o da hata verseydi veli kabuğu
(`useKendiOzet('veli_paneli')`) çöker, veli onam metnini bile göremeden
beyaz ekranda kalırdı. Onam yokken çocuğa ait **tek bir alan bile
okunmuyor** — `select ... into ogr` hiç çalışmıyor.

`cikis` neden muaf: onaylamak istemeyen veliyi ekranda kilitlemek olurdu.

`_onam_kapisi` **yalnız veli rolünde** ısırıyor. `kendi_karnem` ve
`okundu_isaretle` öğrenci tarafından da kullanılıyor; kapıyı role bakmadan
kursaydık onam, **öğrencinin karnesini de kapatırdı**.
`onam_testleri.sql` 7. grup bunu ayrı bir negatif kontrol olarak ölçüyor.

### Metnin ikinci turu — öğretmen okuyunca iki eksik çıktı

İlk taslak (`2026-09-1`) yayına hiç çıkmadı. Öğretmen okuyunca iki şey
istedi: metin, velinin **çocuğun öğrenci uygulamasını kullanmasına** izin
verdiğini de söylesin; ad, soyad, ödev ve **not** açıkça sayılsın.

Üçüncü isteği — "okul adının depolanacağını kabul eden" — kontrol edilince
**yanlış çıktı**: `siniflar` yalnız `seviye` ve `sube` tutuyor, `ad` onlardan
türetiliyor ve şemada okul adı diye bir alan yok. Metne "okul adınız
saklanır" yazmak veliye yanlış bilgi vermek olurdu; metin bunun yerine
saklanmadığını söylüyor. `onam-metni.test.ts` ikisini birden tutuyor:
ileride gerçekten bir okul adı alanı eklenirse o test kırmızı olup metnin
de güncellenmesi gerektiğini söylüyor.

**Öğrencinin girişine kapı KONMADI** (öğretmenin kararı). Metin izni
kapsıyor ama çocuğun girişi teknik olarak durmuyor; bu boşluk metinde
açıkça yazıyor ve veliye gerçek bir yol veriyor: *"Çocuğunuzun uygulamayı
kullanmasını istemiyorsanız öğretmene söyleyin, hesabı kapatılır."*
Alternatifi — onam gelene kadar çocuğu da kilitlemek — hiç giriş yapmayan
tek bir veli yüzünden çocuğun ödev yapamaz hâle gelmesi demekti.

### Metin depoda, sürümü veritabanında

Metin `app/src/lib/onam-metni.ts` (statik site, ek istek yok, geçmişi
git'te). Kayda giren şey **sürüm**. Metin değişip sürüm sabit kalsaydı
eski onaylar yeni metni sessizce kapsardı — veli okumadığı bir şeyi
onaylamış sayılırdı. `onam-metni.test.ts` metnin hash'ini sürümle
kilitliyor ve migration dosyasını **gerçekten okuyarak** sunucu sürümüyle
eşleştiğini ölçüyor: ikisi ayrışsa veli düğmeye basar, hata alır ve
döngüde kalırdı.

### Bu turda ölçümlerin yakaladıkları

1. **`revoke` unutuldu.** PostgreSQL yeni fonksiyonun EXECUTE hakkını
   varsayılan olarak PUBLIC'e verir; `anon` da PUBLIC'tedir. Yani "grant
   yazmadım, demek ki kapalı" yanlıştır. `guvenlik_denetimi.sql` 1a
   yakaladı: `_onam_kapisi → HATA VERMEDİ`. İki `revoke` satırı eklendi,
   migration artık `has_function_privilege` ile kendini de denetliyor.
2. **Felaket provasında sessiz bir yanlış geçiş.** Onamsız `veli_paneli`
   `mesajlar` alanını hiç döndürmüyor; `jsonb_array_length(null) <> 1`
   NULL olduğu için `if` ateşlemiyordu ve prova **ölçmeden** geçiyordu.
   Tohuma gerçek bir onam satırı konuldu, `onam_gerekli` kontrolü eklendi;
   tohum geçici olarak kaldırılınca prova kırmızı oluyor (kanıtlandı).
3. **26 yerde eski testler onamsız veli kullanıyordu.** Elle sayım
   `bildirim_testleri.sql`'deki dört girişten üçünü kaçırmıştı; yama
   "giriş yapan ve veli kodu kullanan her atama" desenine çevrildi.

### Ölçüm

`onam_testleri.sql` 9 grup — 9. grubu varsayılan-ret: `anon`'a açık **her**
uç, beyaz liste (`giris`, `cikis`, `onam_ver`, `veli_paneli`, `pin_ayarla`)
dışındaysa onamsız veli jetonunu reddetmek zorunda. Yarın kapısız yeni bir
veli ucu eklenirse test kendiliğinden kırmızı oluyor.

`onam-denetimi.mjs` 32 ölçüm — sekmeler çizilmiyor, metnin asıl maddeleri
ekranda, doğru sürümle gönderiliyor, onaydan sonra panel açılıyor. İki
negatif kontrol: onamlı veli ekranı **hiç** görmüyor ve **0034
çalıştırılmamış** bir panelde arayüz kapıyı **uydurmuyor** (yoksa veliler
sunucuda karşılığı olmayan bir ekranda kilitlenirdi).

### Sürüm 3 — öğretmenin dört düzeltmesi

Metin yayına girdikten sonra öğretmen okudu ve üç şeyi **kaldırttı**: özel
derse ait *"ders planı ve ödeme kaydı"* satırı, *"cevap anahtarı veliye
hiçbir zaman gösterilmez"* cümlesi ve **yapay zekâ bölümünün tamamı.**

Dördüncüsü bir **hata düzeltmesi**: metin *"matematik zümresindeki
öğretmenler — dört kişi"* diyordu. Bu **yanlıştı** — 0033'ün kapsam kuralı
her öğretmeni kendi sınıflarıyla sınırlıyor (`_ogretmenin_ogrencisi`;
özel ders öğrencisini yalnız `yonetici` görüyor). Veliye "dört kişi
görüyor" demek ürünün yaptığından fazlasını söylemekti. Metin artık
"çocuğunuzun dersine giren öğretmen … her öğretmen yalnız kendi
sınıflarındaki öğrencileri görüyor" ve "platformu yöneten öğretmen,
yönetim için sistemin tamamını görebiliyor" diyor. Yönetici **isimsiz**
geçiyor (öğretmenin seçimi).

**Bilinen boşluk, sessizce geçilmedi:** ödeme satırının kalkması gerçek
bir eksiklik — `odemeler` özel ders öğrencilerinde tutuluyor ve veli
ödemeleri kendi panelinde görüyor. Öğretmene bu sonuç söylendi, kararını
tekrarladı; kayıt `docs/kvkk-notlari.md`'de.

**Kaldırma iddiası ÖLÇÜLÜYOR.** "Sildim" ölçülmemiş bir iddia olurdu; hem
vitest hem tarayıcı denetimi artık metinde/ekranda "yapay zekâ", "cevap
anahtarı", "ödeme kaydı"/"ders planı" ve yanlış olan "dört kişi"
ifadelerinin **geçmediğini** ayrıca ölçüyor. Tarayıcı tarafındaki ölçüm
daha değerli: derleme sessizce düşse "var mı" ölçümleri eski paketle yine
yeşil yanardı, "yok mu" ölçümleri yanmazdı.

### 0035 neden ayrı bir dosya

0034 **canlıda çalıştırılmıştı.** Çalışmış bir migration'ı düzenlemek,
dosyayla veritabanı arasında sessiz bir ayrışma bırakırdı. Sürüm sabiti
bu yüzden `0035_onam_metni_v3.sql` içinde `create or replace` ile
değişiyor; yeni tablo, yeni yetki, yeni kapı yok.

Sürüm testi de artık **0034'e çivili değil**: `_gecerli_onam_surumu`'nü
tanımlayan en yüksek numaralı migration'ı bulup onu okuyor. Çivili
kalsaydı 0035 sürümü yükselttiği anda test yanlış dosyaya bakardı.

### Yayın sırası — iki pencerenin küçüğü seçildi

Sürüm hem sitede hem sunucuda değişiyor; eşleşmedikleri sürece veli onay
veremiyor (`22023`).

| Sıra | Pencerede ne olur |
|---|---|
| **Önce site, sonra 0035** ← seçilen | Yalnız henüz onay vermemiş veli "metin güncellendi" uyarısı görür; onaylamış veliler çalışmaya devam eder (sunucu hâlâ v2). |
| Önce 0035, sonra site | **Bütün** veliler kapının arkasında kalır. |

0035'in çalıştığı an v2'yi onaylamış velilerin metni bir kez daha görmesi
**tasarımın kendisi**, kusur değil — ve varsayılmadı: 0034'lü bir
veritabanında onay verilip 0035 çalıştırıldı, veli yeniden soruldu, eski
onay satırı **silinmedi**, yeni metni onaylayınca panel açıldı.

### Sürüm 4 — ürünün sahibini yanıltan cümle

Öğretmen metni okuyup sordu: *"Çözüm fotoğrafları 60 saniye geçerli bir
bağlantıyla açılıyor — yani öğretmen ödev kâğıdına sadece altmış saniye mi
bakabilecek?"*

Cevap hayır: o süre **bağlantının ömrü**, bakma süresi değil. Ekranlar
fotoğrafı her açışta yeniden adresliyor (`dosyaAdresi()`), adres hiçbir
yerde saklanmıyor, öğretmen dilediği kadar bakıyor.

**Ama cümlenin kusuru gerçek.** Ürünü tasarlayan kişi yanıldıysa veli de
yanılır — ve onam metninin tek işi doğru anlaşılmak. Rakam çıkarıldı
(veliye bir şey anlatmıyordu) ve cümle ne olduğunu **ve ne olmadığını**
birlikte söyler hâle getirildi: *"Öğretmenin fotoğrafa ne kadar
bakabildiğiyle ilgisi yok — dilediği zaman, dilediği kadar açabiliyor."*

İki ölçüm kilitliyor: metinde `60 saniye`/`altmış saniye` **geçmiyor** ve
"ne kadar bakabildiğiyle ilgisi yok" cümlesi **duruyor** — hem vitest hem
tarayıcı denetiminde.

### 0035 bu kez YERİNDE düzeltildi

0034'ü düzenlememiştim çünkü **canlıda çalışmıştı**. 0035 ise hiç
çalıştırılmamıştı — ne canlıda ne öğretmende. Kural "dosya yayınlandı mı"
değil, **"bir veritabanı onu uyguladı mı"**: uygulanmamış bir migration
yerinde düzeltilebilir ve öğretmen tek SQL çalıştırır. Dosya
`0035_onam_metni_v3.sql` → `0035_onam_metni_v4.sql` olarak yeniden
adlandırıldı; eski ad depoda bırakılsaydı hangisinin yapıştırılacağı
karışırdı.

Sürüm testi dosya adına bağlı değil (sabiti tanımlayan en yüksek numaralı
migration'ı buluyor), yeniden adlandırma onu bozmadı.

### Yarım kalmış yayının bıraktığı pencere

Bu turda canlıda şöyle bir ara durum oluştu ve **kapatılması bu turun
aciliyeti oldu**: site `2026-09-3`'ü gösteriyor, veritabanı hâlâ
`2026-09-2` bekliyordu (SQL çalıştırılmamıştı). İkisi eşleşmediği için
onam **vermemiş** veliler onaylayamıyordu; onaylamış veliler
etkilenmiyordu.

Ders: sürüm yükselten bir tur, **site + SQL birlikte tamamlanana kadar
bitmiş sayılmaz.** Sıra doğruydu (önce site) ama arada beklemek pencereyi
açık tutuyor.

### Sürüm 5 — ölçüm yanlış bir cümleyi kilitlemişti

Öğretmen sordu: *"Onam metninde okulun adı saklanmıyor diyor ama logoda
var okulun adı."* **Haklıydı.**

`SchoolCrest.tsx:13` mührün `alt` metninde okulun tam adını taşıyor;
`GirisEkrani.tsx` giriş ekranında, mührün hemen altında adı **görünür
metin** olarak yazıyor. Yani okulun adı her velinin **ilk gördüğü
ekranda** duruyor.

Doğru gözlem şuydu: şemada okul adı alanı yok, yani ad **çocuğun kaydına**
yazılmıyor. Ben bunu metne *"hiçbir yerde saklanmıyor"* diye geçirdim.
"Çocuğun kaydında yok" ile "uygulamada hiçbir yerde yok" aynı şey değil.

**Asıl ders ölçümde.** Test şunu kilitliyordu:

```ts
expect(ONAM_METNI).toContain('Okulun adı SEKİZ'de hiçbir yerde saklanmıyor');
```

Yani ölçüm **yanlış iddiayı koruyordu**. Böyle bir test kusuru bulmaz,
gizler: cümle düzeltilmeye çalışılsa test kırmızı yanar ve yanlış olan
geri konur. Turun kalıcı çıktısı, testin şeklinin değişmesi:

```ts
// metnin SÖZLERİ değil, ÜRÜNLE ÇELİŞMEMESİ ölçülüyor
const tamAd = /TAM_AD = '([^']+)'/.exec(readFileSync('SchoolCrest.tsx'))?.[1];
expect(tamAd).toMatch(/Lisesi/);                       // ürünün gerçeği
expect(ONAM_METNI).not.toMatch(/hiçbir yerde saklanmıyor/i);  // metin inkâr edemez
expect(ONAM_METNI).toContain('giriş ekranında zaten');        // nerede olduğunu söylemeli
```

Geri alma kanıtı alındı: yanlış cümle geri konunca **iki** test kırmızı
oluyor (hash kilidi + çelişki testi), geri alınınca 25/25 yeşil.

**Ve bir kez daha o tuzak:** bu turda `cd app && npm run build` sessizce
düştü, denetim ESKİ paketi ölçtü ve 9 kusur bildirdi. Kusur kodda değil,
derlemedeydi. `✓ built` görülmeden denetim sonucuna bakılmaz — ne yeşiline
ne kırmızısına.

### Sürüm 6 — kuyruk kalktı, ve "hangi migration çalıştı" belirsizliği

Öğretmen okul adı maddesinin sonundaki *"çocuğunuza ait bir kayıt değil"*
kuyruğunu kaldırttı. Cümle zaten "kaydına yazılmıyor" diye başlıyordu;
kuyruk aynı şeyi ikinci kez söylüyordu.

**Asıl not, migration tarafında.** Bu tur başladığında 0036'nın canlıda
çalıştırılıp çalıştırılmadığı **bilinmiyordu** — sunucu sürümü dışarıdan
okunamıyor, çünkü `_gecerli_onam_surumu` bilerek `anon`'a kapalı.

Belirsizlikte doğru hamle, eskiye dokunmayıp **yeni dosya** yazmaktı:
0037'nin tek yaptığı sürüm sabitini `create or replace` ile yazmak, yani
sunucu 0034'te de olsa 0035'te de 0036'da da sonuç aynı. Öğretmen yine
**tek** dosya çalıştırıyor.

Bu varsayılmadı, **ölçüldü** — iki ayrı veritabanı kurulup ikisinde de
yalnız 0037 çalıştırıldı:

| Başlangıç | 0037 sonrası |
|---|---|
| 0035'te duran zincir (`2026-09-4`) | `2026-09-6` ✓ |
| 0036 çalışmış zincir (`2026-09-5`) | `2026-09-6` ✓ |

Kural netleşti: **"dosya yayınlandı mı" değil, "bir veritabanı onu
uyguladı mı"** — ve uygulanıp uygulanmadığı bilinmiyorsa, uygulanmış
kabul edilir.

## Onam dökümü ve onayı verenin adı (0038)

Öğretmen: *"Velilerin onay verdiklerini PDF olarak, her sınıfın velisinin
onayını toplu bir şekilde alabilmeliyim"* ve *"veli onay verirken adını
soyadını yazıp onaylayabilsin; ben de hem öğrencinin hem onay veren
velisinin adını göreyim."*

### PDF için kütüphane eklenmedi

Ürün PDF'i zaten tarayıcıdan üretiyor: kod fişleri `window.print()` +
`@media print` ile basılıyor, öğretmen yazdırma penceresinde "PDF olarak
kaydet" seçiyor. Onam dökümü aynı yolu kullanıyor. Bir PDF kütüphanesi
pakete yüzlerce KB bindirirdi ve karşılığında hiçbir şey kazandırmazdı.

### İmza değişti — 0007 tuzağı

`onam_ver` artık üç parametre alıyor. PostgreSQL'de imza değişikliği
**yeni bir fonksiyon** demektir; eskisi kendiliğinden kalkmaz. İki
parametreli sürüm bırakılsaydı **adı yazmadan onay vermenin yolu açık
kalırdı** — üstelik arayüz değil, doğrudan uç üzerinden. Bu yüzden önce
`drop function public.onam_ver(text, text)`, sonra yenisi ve yetkisi.

Migration bunu kendi içinde de denetliyor ve `onam_testleri.sql` 10a
grubu `pg_proc`a sorarak ölçüyor — çağırıp hata almak yeterli kanıt
değildi: fonksiyon var ama başka sebeple reddediyor olabilirdi.

### Belge kendi kendini anlatıyor

Bir isim listesi tek başına kayıt değildir. Kâğıtta sınıf, **dökümü alan
kişi**, alınma zamanı, metnin **sürümü** ve en sonda metnin **tamamı**
var: "kim, ne zaman, neye onay verdi" üçü de aynı belgede. Metin yeni
sayfadan başlıyor (`break-before: page`), tablo satırları sayfa ortasından
bölünmüyor.

**Dürüst sınır kâğıda yazılı:** velinin adı kendi beyanıdır, kimlik
doğrulaması yapılmaz. Bunu belgeden gizlemek, belgeyi olduğundan güçlü
göstermek olurdu.

### Sürüm neden yükseldi (2026-09-6 → 2026-09-7)

Metin değişmese de **velinin yaptığı şey** değişti: artık adını yazıyor.
Sürüm sabit kalsaydı adsız verilmiş eski onaylar yeni akışta adlıymış
gibi görünür, döküm boş isimlerle çıkardı. Yükselince herkes bir kez daha
onaylıyor ve döküm baştan eksiksiz oluyor. Eski satırlar **silinmiyor**;
`veli_adi` NULL olabiliyor ve dökümde "ad kaydedilmemiş" diye görünüyor.

### Yedek kendiliğinden taşıdı

`disa_aktar` tabloyu `to_jsonb(v)` ile alıyor, `geri-yukle.sql` sütunları
**şemadan** okuyor. Yeni sütun için ikisi de değiştirilmedi — ve felaket
provası bunu ölçtü: geri yüklenen veritabanında adlar yerinde
(`Ayşe'nin Velisi`, `Öğünç'ün Velisi`). Sütun listesi elle yazılmış
olsaydı bu tur onu da bozacaktı.

### "Tek dosya yeter" iddiası ölçüldü

Öğretmene "0035/0036/0037'yi çalıştırmış olun ya da olmayın, yalnız
0038'i çalıştırın" deniyor. Varsayılmadı — dört ayrı veritabanı kurulup
her birinde yalnız 0038 çalıştırıldı:

| Zincirin durduğu yer | 0038 sonrası |
|---|---|
| 0034 (`2026-09-2`) | `2026-09-7` ✓ |
| 0035 (`2026-09-4`) | `2026-09-7` ✓ |
| 0036 (`2026-09-5`) | `2026-09-7` ✓ |
| 0037 (`2026-09-6`) | `2026-09-7` ✓ |

### Yazdırma kipi de ölçülüyor

`onam-denetimi.mjs` Playwright'ın `emulateMedia({media:'print'})` kipine
geçip **kâğıda ne çıktığına** bakıyor: kabuk yok, "Yazdır" düğmesi yok,
belge duruyor. Bu ölçüm olmadan "yazdırılabilir" iddiası ekranda yeşil
görünüp kâğıtta yan menüyle çıkabilirdi — kod fişlerinde tam olarak bu
yaşanmıştı.

## Okul yönetimi bilgilendirmesi (0039)

`docs/kvkk-notlari.md`'nin dikkat listesindeki **ilk madde** buydu —
"okul yönetimine sistemin varlığını ve barındırma bölgesini bildirin" —
ve metni hiç yazılmamıştı. Öğretmen bu turda istedi.

### Belgede hiç sayı yok, ve bu ölçülüyor

Böyle bir kâğıdın en olası bozulma biçimi, yazıldığı gün doğru olup altı
ay sonra yanlış olmasıdır. Bu depoda **iki kez** yaşandı:

1. `docs/kvkk-notlari.md` bir ay boyunca "çözüm fotoğrafları korumasız"
   dedi; oysa o açık kapanmıştı.
2. Onam metni "matematik zümresindeki öğretmenler — dört kişi" dedi;
   yanlıştı ve öğretmen yakaladı.

Okula verilen bir belgede aynı şey olursa daha kötü. Kural bu yüzden
sert: **metinde hiçbir sayı geçmiyor.** Kaç öğretmen, kaç sınıf, kaç
öğrenci, kaç veli onam vermiş — hepsi `okul_bilgilendirme` ucundan canlı
gelip ayrı bir "Bugünkü durum" bölümüne basılıyor.

`okul-bilgilendirme.test.ts` bunu iki yönden tutuyor: metinde **rakam**
yok, ve "dört öğretmen" gibi **yazıyla sayı** da yok. Sayı yazmak isteyen
testi kırmak zorunda kalıyor — yani bilinçli bir karar veriyor.

**"bir" bilerek dışarıda:** Türkçede sayı değil belgeç ("başka bir
sınıfın öğretmeni"). Ve testte `\b` kullanılmıyor: JavaScript'te `ı`,
`ö`, `ğ`, `ş` kelime karakteri sayılmadığı için `sınıf\b` "sınıfın"
içinde de eşleşiyor — ilk yazımda tam olarak bu oldu ve test yanlış yere
kırmızı yandı.

### Yalnız sahip

Uç `_yonetici` kapısının arkasında: bu belge bütün okulun sayılarını
veriyor ve bir öğretmene açık olsaydı 0033'ün kapsam kuralı sessizce
delinirdi — kendi sınıfını göremediği öğrencilerin sayısını öğrenirdi.

Migration bunu kendi içinde denetliyor (`pg_get_functiondef` ile gövdede
`_yonetici` arıyor) ve `ogretmen_kapsami_testleri.sql` 4f/4g grupları
ölçüyor. **Geri alma kanıtı alındı:** kapı `_ogretmen`e çevrilince test
*"4f: A, okul bilgilendirmesini alabildi"* diye kırmızı yanıyor.

Ayrıca 4h: belgeye **tek bir öğrenci adı bile** sızmadığı ölçülüyor —
kâğıt okul yönetimine gidiyor, öğrenci listesi değil.

### İmza bölümü

Belgenin asıl değeri burada: sonunda okul yönetiminin dolduracağı boş bir
bölüm var (ad, unvan, tarih, imza). Elde, okulun bilgilendirildiğine dair
imzalı bir kâğıt kalıyor.

## Haftalık, aylık ve dönemlik sınıf analizi (0040)

Öğretmenin isteği: *"Her öğretmenin verdiği ödevinden haftalık analiz
oluşsun… o hafta ödevlerinden haftalık analiz, ödevlerin ortalaması,
haftalık olarak iyi olan konular, çalışılması gereken konular gibi
haftalık ve aylık analizler otomatik olarak gelsin. Ve dönem sonunda da o
dönemin analizi yapılsın."*

Bu **sıfırdan bir hesap değil**. Konu analizi 0020/0023'ten beri var
(`_konu_analizi`, `konu_karnesi`); eksik olan tek şey **zaman
kırılımıydı**. `sinif_analizi` hafta, ay ve aralık özetini tek uçta
döndürüyor — üç ayrı uç olsaydı ekran üç istek atar ve üçü arasında
zamanlama farkı oluşabilirdi.

### Ölçüt ürünün geri kalanıyla aynı

Analize giren ödev: **yayında + son teslim tarihi geçmiş.** `konu_karnesi`,
`kendi_karnem` ve `veli_paneli` hep bu pencereyi kullanıyor. Başka bir
ölçüt seçseydik aynı ödev iki ekranda iki farklı sonuç verir, öğretmen
hangisine inanacağını bilemezdi.

Ödev **son teslim tarihine göre** haftaya sayılıyor (öğretmenin kararı).
Oluşturma tarihine göre saysaydık, cuma verilip iki hafta sonrasına süre
tanınan bir ödev kimse teslim etmeden "o haftanın analizinde" görünür ve
hafta boş çıkardı.

Dönem = **seçilen tarih aralığı** (öğretmenin kararı). MEB takvimi her yıl
değişiyor ve ara tatiller kayıyor; "Eylül–Ocak" diye sabitlemek belgeyi
bir yıl sonra yanlış yapardı. Varsayılan son 12 hafta, çünkü "otomatik
gelsin" denmişti: ekran açılır açılmaz bir şey göstermeli.

### Çizgi bir kez yazılıyor — ve bu ölçülüyor

İlk yazımda eşikler **iki yerdeydi**: `_konu_durumu` içinde (0.70/0.50/5)
ve yanıtın `esikler` alanında ayrı bir sabit olarak (`70, 50, 5`). İkisi
de doğruydu, o yüzden hiçbir test kırmızı yanmıyordu. Ama biri değişip
öteki kalsaydı ekran *"iyi: %70 ve üstü"* yazarken sunucu %65'ten
damgalardı — **öğretmen ekranda yazana bakıp yanlış olduğunu
anlayamazdı.**

Artık tek kaynak var: `_konu_esikleri()`. Hem damga hem yanıttaki
`esikler` alanı ondan okuyor. Migration'ın kendi doğrulaması bunu
**sınır değerlerini eşiklerden türeterek** sınıyor — sınırları doğrulamaya
elle yazsaydık ölçüm de aynı sabiti tekrarlar ve ayrışmayı göremezdi:

```
if public._konu_durumu(100, e_iyi) <> 'iyi' then …
if public._konu_durumu(100, e_iyi - 1) =  'iyi' then …
```

**Geri alma kanıtı alındı:** yardımcı %65 derken damgaya eski sabit (%70)
bırakılınca doğrulama *"0040 EKSİK KALDI: %65 doğru 'iyi' sayılmıyor"*
diye düştü.

Ayrıca damga, **ekranda yazan yüzdeyle aynı sayıdan** çıkıyor. Ekran oranı
yuvarlıyor; damga yuvarlanmamış orandan çıksaydı 69,6'lık bir konu tabloda
"%70" yazıp yanında "Orta" damgası taşırdı — hemen üstünde "iyi: %70 ve
üstü" yazarken. Öğretmen ekranda kendi kendini yalanlayan bir satır
görürdü.

### Az veri gizlenmiyor, damgalanıyor

Beş sorunun altındaki konu listede **duruyor** ama `az_veri` etiketiyle;
iyi/çalışılmalı listelerine girmiyor. İki soruluk bir konuya "çalışılması
gerekiyor" demek, öğretmene olmayan bir bilgi vermek olurdu. Gizlemek de
olmazdı — dil kuralı: *gerçeği gizleme.*

### Konu damgası, öğrenci damgası değil

Bu ekranda **tek bir öğrenci adı geçmiyor**: sınıfın konu durumu var.
Öğrenci düzeyi zaten konu karnesinde, ve orada gelişim gösteriliyor.
Kapsam `_ogretmenin_sinifi` ile kapalı — her öğretmen yalnız kendi
sınıfının analizini alıyor.

### Tarayıcı denetimi neden İKİ VERİ KÜMESİYLE ölçüyor

`analiz-denetimi.mjs` ilk yazıldığında tek kümeyle 29 ölçümün hepsi geçti.
Bakınca üçü **asla kalamazdı**:

- `metin.includes('—')` — başlıktaki *"9A — ödev analizi"* tireyi zaten
  sağlıyordu. Boş haftanın "0" yazması bu ölçümü bozmazdı.
- `/\b5\b/` ödev sayısı diye ölçülüyordu; sayfadaki *"5 sorudan az"*
  ifadesi bunu her hâlükârda geçiriyordu.
- `!/Çalışılmalı\s*Köklü/` — konu listeye virgülle girseydi kalıp yine
  tutmaz, kusur geçip giderdi.

**Geçen bir ölçüm, kalabildiğini göstermedikçe bir şey kanıtlamaz.** Bu,
sürüm 5'te yanlış bir cümleyi kilitleyen testle aynı kusur ailesi.

Ekran artık **iki farklı yanıtla** iki kez ölçülüyor ve her sayı sunulan
gövdeden okunup birebir karşılaştırılıyor; sabit yazılmış ya da arayüzde
hesaplanmış bir değer ikisini birden tutturamaz. B kümesi bilerek A'nın uç
durumlarını taşıyor: ortalaması olmayan dönem, boş "iyi" listesi, hiç
aylık kırılım yok, konusuz hafta, %0 oran ve **A'dan farklı eşikler**.

Bunun kıymeti ölçüldü: ekrana `%50` sabiti gömülünce **A kümesi bunu
göremedi** (A'nın eşiği zaten 50), yalnız B yakaladı. Üç kusur
yerleştirildi, üçü de yakalandı (10 ölçüm kırmızı yandı).

Bir ara kusurlu derleme **düşünce** (`TS6133`) denetim eski paketi ölçtü ve
başka bir şey rapor etti — `✓ built` görülmeden tarayıcı denetimine
güvenilmeyecek kuralı bu turda bir kez daha işledi.

### Ondalık ayracı

Ortalama ilk yazımda `String(71.4)` ile basılıyordu: ekranda **71.4**.
Uygulamanın geri kalanı (`Gelisim.tsx`) `Intl.NumberFormat('tr-TR')`
kullanıyor: **71,4**. Aynı sayıyı iki ekranda iki türlü görmek öğretmene
iki ayrı sayı gibi gelir; analiz ekranı da tr-TR'ye çevrildi.

### Panel dosyası gerçekten aynı veritabanını kuruyor mu

`0040_donem_analizi_kisa.sql` ayrı bir veritabanına (0001–0039 + panel
dosyası) uygulandı; `analiz_testleri.sql` 9 grubu orada da geçti ve üç
fonksiyonun `pg_get_functiondef` özetleri iki veritabanında **birebir
aynı** çıktı.

## Sürüm defteri — hangi kurulum dosyası çalıştı (0041)

Öğretmenin isteği: *"Hangi SQL dosyasının canlıda çalıştığını tutan bir
kayıt yok; her seferinde benim hatırlamama kalıyor."*

**Bu belirsizlik zaten bir turluk fazladan iş olarak faturalandı.** Onam
metni sürüm 5 turunda 0035'in çalışıp çalışmadığı bilinmiyordu; emin
olunamadığı için "çalışmış da olsa çalışmamış da olsa doğru sonucu
versin" diye **fazladan** bir dosya (0036) yazıldı.

### Önce yanlış çözüm seçildi, ölçüm düzeltti

İlk seçenek "uçları dışarıdan yoklayıp rapor veren bir betik"ti — panelde
hiçbir şey çalıştırmadan sonuç verdiği için cazipti. Yazmadan önce
kapsamı ölçüldü:

```
YENİ FONKSİYON GETİREN (yoklanabilir)  : 29/40
YALNIZ GÖVDE/VERİ DEĞİŞTİREN (görünmez): 11/40
```

Görünmeyen 11'in içinde **0035, 0036, 0037** vardı: yani tam da soruyu
doğuran dosyalar. Onlar yeni bir uç eklemiyor, var olan bir fonksiyonun
gövdesini değiştiriyor; dışarıdan bakınca hiçbir iz bırakmıyorlar.

**Bir ölçüm, asıl sorulan soruyu cevaplayamıyorsa çözüm değildir.** Bu
öğretmene anlatıldı ve tablo seçildi. Tasarımı yazmadan önce yapılan bu
sayım, boşa bir tur harcamayı önledi.

### Geçmiş uydurulmuyor: çıpalar

0001–0040 çalıştı ama kimse yazmadı. Deftere körlemesine "hepsi uygulandı"
yazmak, defteri ilk gününde yalancı yapardı: **eksik kurulmuş bir
veritabanında da aynı şeyi yazardı** ve öğretmen ekrana bakıp her şeyin
yerinde olduğunu sanırdı.

Onun yerine `_defter_doldur()` çıpa nesneleri arıyor — her çıpa bir dosya
aralığını temsil ediyor, yalnız çıpası **tutan** aralık yazılıyor. Ölçüldü:
0039 ve 0040 kaldırılmış bir veritabanında defter 38 satır yazıyor ve
eksikleri adıyla bildiriyor, ekran da "çalıştırılmamış" diyor. **Eksik
kurulum kendini ihbar ediyor.**

`kaynak` alanı bir satırın NASIL bilindiğini söylüyor: `migration` →
dosyanın kendi yazdığı kesin kayıt; `geriye_donuk` → çıkarım. Ekranda da
ayrı duruyorlar. İkisini karıştırıp hepsine "uygulandı" demek, bilmediğimiz
bir şeyi biliyormuş gibi göstermek olurdu.

### Doldurma neden fonksiyon, `do $$` bloğu değil

Test, doldurmayı **çağırabilmeli**. Anonim blok olsaydı test aynı mantığın
bir KOPYASINI çalıştırmak zorunda kalır, yani asıl çalışan kodu değil
taşrasını ölçerdi. `defter_testleri.sql` 4. grubu bunu kilitliyor.

### Defter yedeğe girmiyor

`disa_aktar` değişmedi ve bu bilinçli: yedek boş bir projeye
yüklenebiliyor, orada şema yedekten değil kurulum dosyalarından gelir.
Defter yedekle taşınsaydı, migration'ları hiç çalıştırmamış bir proje
"hepsi uygulandı" derdi — ve bu, **yedeğin işe yarayacağı gün** ortaya
çıkardı. Hem migration'ın kendi doğrulaması hem testin 5. grubu bunu
sınıyor (pozitif kontrolüyle: yedek gerçekten dolu mu).

### Defterin kendisi de kayabilir — sözleşme testi

Yeni bir migration kendini deftere yazmayı unutursa defter sessizce eksik
kalır ve ekran "veritabanınız güncel" der. `migration-listesi.test.ts`
bunu engelliyor: 0041 ve sonrasındaki **her** dosya kendi adını yazan
satırı taşımalı; taşımıyorsa test, eklenecek satırı yazarak kırmızı yanıyor.

Bu test **dizinden** okuyor, üretilmiş listeden değil. İlk yazımda
üretilmiş listeden okuyordu ve ölçüldü: sahte bir `0042` eklendiğinde
**sessiz kalıyordu** — yani kuralın en çok gerektiği an, yeni dosyanın
yazıldığı an, kapsam dışındaydı.

### Tarayıcı denetimi yine iki veri kümesiyle

En tehlikeli kusur çökmek değil, **"güncel" derken yanılmak**. Ekrana
"her zaman güncel" kusuru yerleştirildi: **A kümesi (defter tam) tamamen
yeşil kaldı**, yalnız B (defter eksik) yakaladı — 5 ölçüm kırmızı yandı.
0040'ta öğrenilen ders burada da işledi.

---

## anon izolasyon testi artık sayıyor

Bu tur okunurken bulundu: `anon_izolasyon.sql` dahili fonksiyonları **elle
yazılmış** bir diziden sınıyordu ve dizi geride kalmıştı — depodaki 29
dahili fonksiyonun **14'ü** hiç süpürülmüyordu (`_denetim`, `_oturum`,
`_konu_analizi`, `_soru_dokumu`, `_aktor`, 0040'ta eklenen
`_konu_esikleri`/`_konu_durumu`, …).

Hiçbiri açık değildi — ayrıca ölçüldü, canlıda da doğrulandı (401/42501).
**Kusur açık olmaları değil, yeniden açılsalar hiçbir testin
yakalamayacak olmasıydı.** Nöbetçi kapının yarısını hiç görmüyordu.

Defter turuyla aynı hastalık: elle tutulan kayıt kayar. Liste kaldırıldı,
yerine katalogdan sayım kondu (`has_function_privilege` /
`has_table_privilege` — yetkinin kendisini soruyor, çağırmayı denemiyor;
çağırarak sınamak her fonksiyonun argüman tipini bilmeyi gerektirirdi ve
listenin en baştaki sebebi buydu). Kapsam **15 → 31 fonksiyon**, tablolar
**17 → 18**.

`like '_%'` KULLANILMADI: LIKE'da `_` tek karakter jokeri, yani her
fonksiyonu eşler ve süpürme sessizce genişlerdi. `left(proname,1) = '_'`
hem doğru hem tartışmasız.

Alt sınır kontrolü var (`sayi < 29` → hata): sayım bir gün bozulursa test
sessizce "hepsi kapalı" demesin.

Çağrılı sınama **temsilciler üzerinde duruyor**: katalog "kapalı" diyor,
gerçekten de çağrılamıyor mu — iki yol ayrışırsa görülsün.

**Geri alma kanıtı:** eski elle listenin hiç görmediği `_soru_dokumu`
anon'a açıldığında test *"KRİTİK: anon şu dahili fonksiyonları
çağırabiliyor: _soru_dokumu(...)"* diye kırmızı yandı. Eski testte bu
sessizce geçerdi.

## e-Okul sınıf listesi PDF'i (0042 — yalnız arayüz)

Öğretmen sınıflarını eklemek isterken bildirdi: *"Kız erkek cinsiyet
belirten kısımları da ayrı birer öğrenciymiş gibi alıyor."*

**Haklıydı, ama sorun bildirdiğinden büyüktü.** Gerçek bir 9. sınıf listesi
ayrıştırıcıya verildi ve sayıldı:

```
27 gerçek öğrenci → 44 "öğrenci"
```

Listeye girecek olanlar arasında şunlar vardı:

- `Sınıf Öğretmeni: <ad>` ve `Sınıf Müdür Yrd: <ad>` — **iki meslektaşın
  adı öğrenci olarak kaydedilecekti.** Cinsiyetten çok daha ciddi olan
  buydu ve kimse fark etmemişti.
- `T.C.`, `İSTANBUL VALİLİĞİ`, okulun adı, `Pansiyon Durum`, tablo
  başlığı, `… Öğrenci Sayısı : 27` altbilgisi, belge kodu.
- Ve gerçek öğrencilerin **adı da bozuktu**: ad alanı
  `601 Ali Yılmaz Erkek` diye gidiyordu — okul numarası ve cinsiyet adın
  içinde.

### Üç ayrı kusur çıktı

**1. Okuyucu boşlukları uyduruyordu.** `parcalariSatirlaraBol` parçaları
koşulsuz `' '` ile birleştiriyordu. O PDF'te `ş`, `ğ`, `İ` AYRI parça
olarak geliyor; sonuç:

```
"K ı z"                     ← "Kız"
"Beş ikta ş / Arnavutköy"   ← "Beşiktaş / Arnavutköy"
```

Yani öğrenci adları ortadan bölünüyordu. Artık boşluk, parçanın nerede
BİTTİĞİNE bakılarak konuyor (`x + width`), eşik de yazı boyunun oranı —
sabit bir punto eşiği küçük listede boşluk kaçırır, büyük başlıkta olmayan
boşluk uydururdu. `width` yoksa eski davranış sürüyor: bilgi olmadan
tahmin etmektense boşluk koymak güvenli, çünkü iki kelimeyi yapıştırmak
fazladan boşluktan kötüdür.

**Bu değişiklik ödev PDF yolunu da etkiliyor** — `kunye-denetimi` (33
ölçüm) ve `pdf-uyumluluk-denetimi` ile doğrulandı, gerileme yok.

**2. Ayrıştırıcı e-Okul listesini tanımıyordu.** Artık satır kalıbı
tanınıyor (`sıra no · okul no · ad soyad · cinsiyet`), mobilya satırları
sebebiyle eleniyor ve **adlarda rakam olamayacağı** kuralı tarih, sayfa
numarası ve belge kodunu süpürüyor.

**Elenen hiçbir satır sessizce yok olmuyor:** hepsi sebebiyle önizlemede
duruyor, kararı öğretmen veriyor.

**3. `/i` bayrağı Türkçe'yi bilmiyor.** İlk düzeltmeden sonra sayım 28'e
düştü — 27 olması gerekiyordu. Kalan tek hata `İSTANBUL VALİLİĞİ` idi:
`/Valiliği/i` bu satırla **eşleşmiyor**, çünkü JavaScript'in
ölçüt-duyarsız eşlemesi İ/ı çiftini tanımıyor. Kalıplar Türkçe küçük harfe
çevrilip karşılaştırılınca sayım **27 = 27** oldu.

### PDF artık doğrudan yükleniyor

`ogrenci-listesi.ts`'in başındaki not yıllardır şunu söylüyordu: *"PDF yolu
da buraya bağlanacak… ikinci bir ayrıştırıcı yazılmayacak."* Aynen öyle
yapıldı: PDF okunur, satırlar `\n` ile birleşir ve **yapıştırmayla aynı
yoldan** geçer.

Kopyala-yapıştır yolu duruyor ama artık tavsiye edilen yol değil: hangi
harfin nereye düşeceği okuyucudan okuyucuya değişiyor. Dosyayı biz
okuyunca o belirsizlik kalkıyor. PDF hiçbir yere gönderilmiyor — okuma
tamamen tarayıcıda.

### Denetimdeki sahte PDF neden Türkçe harf taşıyor

`toplu-ogrenci-denetimi` 8. grubu kendi e-Okul PDF'ini üretiyor —
**uydurma adlarla**, çünkü depo herkese açık ve buraya gerçek öğrenci adı
yazılmaz.

İlk yazımda satırlar ASCII'ye düşürülmüştü (`VALILIGI`) ve denetim yanlış
kırmızı yandı: kalıplar haklı olarak tutmadı, ama kusur üründe değil
ÖLÇÜMDEYDİ. **Türkçesiz bir liste, e-Okul listesi değildir.** Fonta
`/Differences` ile `gbreve`, `scedilla`, `dotlessi`, `Idotaccent`
tanıtıldı; artık fixture gerçeğe sadık.

Bir ölçüm hatası daha yapıldı ve kaydı burada duruyor: ilk sürüm sayfadaki
**bütün** listeleri tarıyordu ve "T.C. öğrenci sayılmamış" ölçümü kırmızı
yandı. Oysa elenen satırlar ekranda **bilerek** gösteriliyor. Ölçülmesi
gereken şey ekranda ne yazdığı değil, **sunucuya ne gideceği** — ölçüm
önizlemedeki ad satırlarına daraltıldı.

**Geri alma kanıtı alındı:** mobilya elemesi kapatılınca 8. grup 6 ölçümle
kırmızı yanıyor (3 yerine 8 "öğrenci"); okuyucu eski hâline döndürülünce
`pdf-metin.test.ts`'te 3 test düşüyor.

## Öğrenci numarası (0042)

Öğretmen, PDF'ten sınıf aktarırken sordu: *"PDF'den öğrencilerin
numaralarını almıyor… Onu ekletebilir miyiz?"*

Bir önceki tur numarayı **bilerek atıyordu** — şemada duracağı alan yoktu
ve adın içinde kalması kusurdu (`601 Ali Yılmaz Erkek`). Artık kendi alanı
var.

**Öğretmenin iki kararı:** numara yalnız öğrenci listelerinde görünsün;
aynı numara tekrar ederse uyarılsın ama **engellenmesin**.

### Neden null olabilir, neden metin, neden unique değil

**Null olabilir**, çünkü özel ders öğrencisinin okul numarası yoktur;
zorunlu yapmak onları kayıt dışı bırakırdı. Ekranda numarası olmayanda
"—" bile yazılmıyor: numarasızlık bir eksiklik değil, olağan durum.

**Metin, sayı değil**: okul numaraları başında sıfır taşıyabiliyor
("0601") ve sayıya çevirmek onu sessizce "601" yapardı. Numara bir
kimlik, bir miktar değil — üzerinde aritmetik yapmıyoruz.

**İndeks var, UNIQUE yok**: öğretmenin kararı gereği. Unique olsaydı,
PDF'ten yanlış okunan tek bir numara 30 kişilik sınıfın tamamının
reddedilmesine yol açardı ve hangi satır yüzünden olduğu ekrandan
anlaşılmazdı.

### 0007 tuzağı: birinde kaçınıldı, ötekinde göze alındı

`ogrenciler_toplu_ekle`'de **imza hiç değişmedi.** `p_adlar` zaten `jsonb`
olduğu için hem eski biçimi (dizgi dizisi) hem yeni biçimi (`{ad, no}`)
kabul ediyor; ayrım `_toplu_ad`/`_toplu_no` yardımcılarında **tek yerde**
yapılıyor (denetleme ve yazma geçişleri ayrışmasın diye). Ortada
düşürülecek bir imza kalmadı, eski çağrı biçimi de çalışmayı sürdürüyor —
ve bu test ediliyor.

`ogrenci_ekle`'de tuzak **gerçek**: varsayılanlı bir parametre eklemek yeni
bir fonksiyon yaratıyor, eskisi ortada kalıyor ve PostgREST çağrıyı ona
yönlendirebiliyor — o da numarayı hiç yazmıyor, yani sessiz veri kaybı.
Eski 4 parametreli imza açıkça düşürüldü; hem migration'ın kendi
doğrulaması hem 12. test grubu `ogrenci_ekle`'nin **tek imza** olduğunu
sınıyor.

### Gövdeyi hatırdan yazmak kural değiştirir

`ogrenci_ekle`'nin gövdesi ilk yazımda baştan yazılmıştı ve **üç davranış
sessizce kayboluyordu**: sahiplik kapısı `_yonetici`den `_ogretmen`e
düşmüştü (yani her öğretmen öğrenci ekleyebilecekti), özel ders
öğrencisinin sınıfını kendiliğinden seçen blok gitmişti, dönüş alanları
değişmişti. Gerçek tanımla karşılaştırılınca görüldü; gövde kopyalandı,
eklenen tek şey numara oldu.

Aynı sebeple `sinif_ogrencileri` ve `ogrenciler_listesi` gövdeleri **elle
değil betikle** kopyalandı ve içlerine tek satır eklendi.

### Defterin ilk sınavı

0041'de konan kural bu turda işledi: `migration-listesi.test.ts`, 0042
kendini deftere yazmadan geçmiyor. Kanıtlandı — kayıt satırı silinince
test *"0042_ogrenci_numarasi.sql deftere kendini kaydetmiyor — sonuna
`select public._migration_kaydet('0042');` ekleyin"* diye kırmızı yandı.

Defter testinin kendisi de bu turda düzeldi: *"41 satır"* diye
sabitlenmişti ve 0042 eklenir eklenmez kırmızı yandı — oysa defter doğru
çalışıyordu, **kırılgan olan ölçümdü**. Her yeni migration'da elle
düzeltilmesi gereken bir test gürültü üretir ve bir gün gerçek bir kusuru
da gürültü sanarsınız. Artık sayı türetiliyor: geriye dönük kısım hep
0001–0040, ondan sonrası tek tek kesin.

### Bu turda üç ölçüm hatası yapıldı

Hepsi kayıtlı, çünkü hepsi aynı aileden — **ölçüm, ölçtüğü şey değişince
kendisi de değişmek zorunda**:

1. SQL testleri yanlış `do` bloğuna eklendi (`v is not a known variable`);
   kendi bloğuna alındı.
2. Tarayıcı denetiminde ad `<p>`'si artık numara rozetini de içeriyordu,
   bu yüzden "adda rakam yok" ölçümü kırmızı yandı. Rozet çıkarılarak
   okunuyor — ölçülmek istenen şey **kaydedilecek ad**.
3. Sunucuya giden gövde `p.route` ile yakalanmaya çalışıldı, oysa bu
   denetim `fetch`i sayfanın içinde taklit ediyor ve istek ağa hiç
   çıkmıyor; kayıt sayfanın kendisinden okunuyor. Ayrıca sınıf seçimi
   atlanmıştı ve `ekle()` erken dönüyordu.

Sahte sunucunun kendisi de düzeltildi: `ad` alanını aynen yansıtıyordu ve
nesne gelince sonuç tablosu boş çıkıyordu. **Taklit gerçeğe sadık
olmalı** — gerçek sunucu da tam bu ayrımı yapıyor.

### Yedek

`disa_aktar` `to_jsonb(o)` kullandığı için yeni sütun kendiliğinden
taşınıyor. Kendiliğinden olması güvence değil: felaket provasının tohumuna
numara eklendi (önceden numarasız kuruluyordu, yani prova numara düşse de
yeşil kalırdı) ve yedek JSON'unda numaranın gerçekten durduğu ayrıca
görüldü.

### Bilerek kapsam dışı

**Kaydedilmiş bir öğrencinin numarası — ya da adı — sonradan
düzeltilemiyor.** Depoda düzenleme ucu hiç yok (`ogrenci_ekle`,
`ogrenci_pasiflestir` var; `ogrenci_guncelle` yok). İçe aktarmada bu
kapanıyor: öğretmen onaylamadan önce metin kutusunu elle düzenleyebiliyor.
Kaydettikten sonrası için ayrı bir tur gerekiyor; öğretmene söylendi.

## Çok şubeli e-Okul dosyası (0042 turunun devamı — yalnız arayüz)

Öğretmen numaraların gelip gelmediğini sorunca ölçüm yapıldı ve **başka
bir şey ortaya çıktı**: gönderdiği tek PDF, üç şube taşıyordu.

```
sayfa 1: 27 öğrenci · 9. Sınıf / A Şubesi
sayfa 2: 30 öğrenci · 9. Sınıf / B Şubesi
sayfa 3: 30 öğrenci · 9. Sınıf / C Şubesi
```

Şubeler okunmasaydı **87 öğrencinin hepsi seçilen tek sınıfa** eklenirdi.
Ekranda 87 satır görüleceği için fark edilebilirdi, ama fark edilmeden
onaylanırsa üç sınıf tek sınıfta toplanırdı.

**İlk ölçüm yanıltıcıydı ve bu da bir ders.** Önceki turda PDF'in yalnız
BİRİNCİ sayfası okunmuştu; "27 öğrenci, hepsi doğru" sonucu tek sayfa için
doğru, dosya için eksikti. Bir ölçümün kapsamı, ölçtüğü şeyin tamamını
kapsamıyorsa yanlış güven verir.

### Tekrar denetimi artık şube başına

Şubeler arasında numaralar çakışıyor (9A'da da 9B'de de 617 var). Genel
bir küme kullanılsaydı üç şubelik dosya baştan aşağı yanlış "numara
tekrarı" uyarısı verir ve **gerçek çakışmalar o gürültünün içinde
kaybolurdu**. Anahtarın başına şube kondu; gerçek PDF'te yanlış uyarı
sayısı **sıfır**.

"Sınıfta zaten kayıtlı" denetimi de şube başına: her şubenin kendi öğrenci
listesi ayrı çekiliyor. Seçili tek sınıfın listesine bakmak, 9B'de kayıtlı
bir numarayı 9A satırı için "kayıtlı" saymak olurdu.

### Eksik sınıf: uyar, oluşturmayı teklif et, ama YAZMA

Dosyadaki bir şube depoda yoksa ekleme **hiç yapılmıyor** — yarım bir
aktarım (9A yazıldı, 9C yazılmadı) öğretmeni en kötü yerde bırakırdı.
Eksik şube adıyla söyleniyor ve yanında "9C oluştur" düğmesi var
(`sinif_ekle` idempotent ve sınıfı sahibe atıyor).

### Üç çağrı atomik değil ve bu söyleniyor

Sunucu tek çağrıda tek sınıfa yazıyor; üç şube üç çağrı demek. İkincisi
düşerse birincisi yazılmış kalır. Hata mesajı **hangi şubelerin
yazıldığını adıyla** söylüyor — "bir şeyler oldu" demek, öğretmeni
veritabanını elle kurcalamaya iter.

Bunu tek çağrıda atomik yapmak yeni bir migration gerektirirdi; öğretmenin
elinde zaten çalıştırılmayı bekleyen bir SQL varken ikincisini eklemek
yerine, sınırı açıkça söylemek seçildi.

### Denetimdeki sahte PDF neden iki şubeli

Tek şubelik bir fixture bu kusurların hiçbirini göremezdi. Sahte dosya
artık 9A ve **depoda olmayan** 9C taşıyor; 601 numarası iki şubede birden
geçiyor. Ölçülenler: şube sayısı bildiriliyor, eksik şube uyarılıyor ve
oluşturulabiliyor, **eksik şube varken hiç yazma yapılmıyor**, oluşturma
sonrası her şube KENDİ sınıfına ayrı çağrıyla gidiyor.

**Geri alma kanıtı:** tekrar kapsamından şube çıkarılınca denetim
*"numara tekrarı uyarısı yalnız aynı şubede (2)"* diye kırmızı yanıyor.

Bir ölçüm hatası daha kayda geçti: önizlemedeki ad `<p>`'si artık şube
rozetini de taşıyor ve o rozet rakam içeriyor; yalnız `sk-sayi` rozetleri
çıkarıldığında "adda rakam yok" ölçümü haksız yere kırmızı yandı. Tüm
rozetler çıkarılıyor — ölçülmek istenen şey **kaydedilecek ad**.

## Toplu eklemede eşleştirme (0043)

Öğretmen sınıfları önce **numarasız** eklemişti. 0042 yayına girince aynı
e-Okul listelerini numaralarla yeniden yükledi ve **her sınıf iki katına
çıktı**: aynı çocuk hem numarasız hem numaralı kayıtla duruyor.

**Bunu ürün yaptı, öğretmen değil.** Önizleme "Sınıfta kayıtlı" diye
uyarıyordu, ama uyarı kaydetmeyi engellemiyordu ve *"bu zaten var,
numarasını yaz"* diyen bir yol **hiç yoktu**. Eksik olan tasarımdı; uyarı
vermek, yol göstermenin yerine geçmez.

### Sunucu: üç sonuçlu eşleştirme

`ogrenciler_toplu_ekle` beşinci bir parametre aldı:
`p_mevcutlari_guncelle boolean default false`. Açıkken, gelen her
`{ad, no}` için o sınıfta aktif ve aynı adlı öğrenci aranıyor:

| durum | yapılan | dönen `durum` |
| --- | --- | --- |
| hiç yok | yeni kayıt + iki yeni kod | `eklendi` |
| tam bir tane, numara farklı | numara yazılır, **yeni kayıt yok, yeni kod yok** | `guncellendi` |
| tam bir tane, numara aynı ya da yok | hiçbir şey | `degismedi` |
| birden fazla | **hata**, adı söyleyerek; hiçbir şey yazılmaz | — |

Son satır bilerek katı: belirsizken tahmin etmek, **yanlış çocuğun**
kaydını değiştirmek demek. Hata mesajı adı taşıyor ki öğretmen hangi
satıra bakacağını bilsin.

**Kod yenilenmiyor.** Eşleşen öğrencinin kodu zaten var ve büyük
olasılıkla dağıtıldı; yenilemek elindeki kâğıdı sessizce geçersiz kılardı
ve bu, ancak biri giriş yapmayı deneyince anlaşılırdı. Dönen satırda
**mevcut** kodlar var, öğretmen tek listeden okuyabilsin diye.

**Aynı çağrıda dokunulan kayıtlar eşleştirmenin dışında.** Yoksa listede
aynı ad iki kez geçtiğinde ikinci satır, az önce eklenen birinciyi
"mevcut öğrenci" sanıp onun numarasını ezerdi: iki adaştan biri kayıt dışı
kalırdı. Gerçek adaşlar bir sınıfta olur.

**Bayrak varsayılan olarak kapalı**, ve bu ölçülüyor: geride kalmış bir
arayüz sürümü sessizce kayıt güncellemeye başlamasın.

### Ad anahtarı — `_ad_anahtari(text)`

e-Okul adları BÜYÜK HARFLE veriyor, aradaki boşluk bir ya da iki olabiliyor.
`translate(btrim(ad), 'İIĞÜŞÖÇ', 'iığüşöç')` → `lower()` → boşluk
sadeleştirme. Türkçe harfler **elle** çevriliyor: `lower()` veritabanının
diline bağlı ve "İ"yi bozabiliyor; `lower(x, 'tr')` diye bir şey de yok.

Temizlik panel dosyaları (`panel-icin/kopya-ogrenci-*.sql`) bu yardımcıyı
çağırmıyor, aynı ifadeyi kendi içlerinde taşıyor — bilerek: o dosyalar bu
migration çalışmadan önce de çalışabilmeli. İki kopya da ayrı ayrı
ölçülüyor.

### 0007 tuzağı — bu sefer gerçek

Varsayılanlı parametre yeni bir fonksiyon yaratıyor; eski dört parametreli
imza kalsaydı PostgREST bayraksız çağrıyı ona yönlendirebilir ve
**eşleştirme hiç çalışmazdı**: öğretmen seçeneği işaretler, kopyalar yine
üretilirdi. Eski imza açıkça düşürülüyor.

**Bu turda ölü bir ölçüm bulundu.** 0042'nin kendi doğrulaması eski imzayı
`pg_get_function_identity_arguments(p.oid) = 'text, text, uuid'` diye
arıyordu; oysa o fonksiyon **parametre adlarını da** döndürüyor
(`p_token text, …`), yani karşılaştırma hiçbir zaman tutmuyordu —
**asla kalamayan bir ölçüm**. Orada gerçek koruma yanındaki "tek imza
değil" satırıydı ve o ısırıyor, dolayısıyla canlıdaki güvence bozulmadı.
0042 çalıştırılmış bir migration olduğu için dosyasına dokunulmadı; 0043
tür listesini `oidvectortypes(p.proargtypes)` ile okuyor ve **iki kontrol
de** geri alınarak ısırdıkları gösterildi.

İkinci bir ders aynı bloktan çıktı: "bayrak varsayılanı" kontrolü tek satır
döndüren bir alt sorguydu ve eski imza ayakta kaldığında iki satır dönüp
`more than one row returned by a subquery` hatası veriyordu — kapı
kırılıyordu ama **yanlış cümleyle**, asıl kusuru söyleyen satıra hiç sıra
gelmeden. Bir kapı, tam da işe yarayacağı anda anlaşılmaz konuşmamalı;
`exists` ile yeniden yazıldı.

### Arayüz: karar kaydetmeden önce

Önizlemede artık bir karar kartı var: *"N öğrenci sınıfta zaten kayıtlı,
M tanesi yeni"* ve iki seçenek — **numarasını güncelle** (eşleşen varsa
varsayılan) ya da **yeni öğrenci olarak ekle**. Satır etiketi de sonucu
yazıyor: "Numarası güncellenecek" / "İkinci kayıt açılacak". Gönder
düğmesi bile kararı taşıyor: `5 ekle, 1 güncelle`.

Varsayılanın "güncelle" olmasının sebebi basit: **kopya üretmek, numara
yazmaktan çok daha pahalı bir hata** — geri alması elle silmek demek.

**Önizleme sayısı `mukerrer` alanından okunamaz.** O alan tek bir değer
taşıyor: aynı ad hem yapıştırmanın içinde tekrar ediyorsa hem de sınıfta
kayıtlıysa `'liste'` yazıyor ve kayıtlı olduğu bilgisi kayboluyor. Bu
yüzden `AdSatiri`ye ondan bağımsız bir `kayitli: boolean` eklendi; ölçüm
geri alındığında önizleme "1 eşleşti" derken sunucu iki satırı da
eşleştiriyordu.

### Panel sürümü artık üretiliyor

`panel-icin/NNNN_*_kisa.sql` dosyaları elle kısaltılıyordu. Öğretmenin
veritabanında çalışan şey o dosya; depoda sınanan şey `migrations/`
altındaki. Ayrışırlarsa bütün SQL testleri **çalışmayan** bir kodu ölçer.
0043'ten itibaren panel sürümü migration'ın gövdesini birebir taşıyor ve
bunu `migration-listesi.test.ts` kilitliyor (0042 ve öncesi kapsam dışı:
çalıştırılmış migration'a dokunulmuyor).

## Kendi alan adı — `sekizkyal.com` (yeni SQL yok)

Öğretmen 17 Eylül gecesi alan adını aldı (Spaceship, **18 Eyl 2027**'de
bitiyor), DNS'i kurdu ve GitHub Pages'te özel alan adını ayarladı. Bu
tur yeni bir yetenek eklemiyor; **çalışan şeyi kırılmaz hâle getiriyor.**

### Ne nerede duruyor

| Katman | Değer |
| --- | --- |
| `sekizkyal.com` A kayıtları | `185.199.108–111.153` (GitHub Pages) |
| `www` CNAME | `buketmathlab.github.io` |
| Depodaki `CNAME` dosyası | tek satır: `sekizkyal.com` |
| Uygulama | değişmedi — hâlâ `/yeni/` altında |

Uygulama **köke taşınmadı** ve bu bilerek: kökteki yönlendirme sayfası
`sekizkyal.com` yazan herkesi zaten `/yeni/`'ye düşürüyor, yani `/yeni/`
kimsenin elle yazdığı bir şey değil. Taşımak derleme tabanını, bütün
varlık yollarını ve PWA künyesini değiştirmek olurdu — dönem ortasında,
720 öğrencinin sitesinde, karşılığı olmayan bir risk.

`manifest.webmanifest` de bu yüzden hiç değişmedi: yolları köke göreli
(`/yeni/…`), yani alan adından bağımsız. Değiştirilmemesi bir ihmal
değil, ölçülmüş bir karar.

### `CNAME` — bu turun asıl sebebi

GitHub, özel alan adı ayarlanırken `CNAME` dosyasını **`main` dalına
kendi eliyle yazdı** (`ebe19de`). Geliştirme dalında yoktu. Yani bir
sonraki yayında dal `main`'e itilirken dosya sessizce düşebilirdi ve
**alan adı aynı anda çalışmayı bırakırdı** — site 404, kimse giremez,
hiçbir ekran testi kırmızı yanmaz. Kusur ancak "giremiyoruz" diye haber
gelince anlaşılırdı.

`kok-denetimi.mjs` artık iki şeyi birden ölçüyor: dosya **duruyor mu**
ve **içi doğru mu**. İkincisi olmadan ilki yetmez — dosya yerinde ama
içinde başka bir ad yazıyorsa alan adı yine ölür. GitHub tek satır
bekliyor; ikinci satır da aynı sonucu verir. Üç kusur yerleştirildi,
üçü de yakalandı: dosya silindi · ad değiştirildi · ikinci satır eklendi.

### Eski adres ölmedi — ölçüldü

`buketmathlab.github.io/yeni/` artık **301 ile** `sekizkyal.com/yeni/`'ye
gidiyor ve yolu koruyor (`/yeni/tanitim/`, `/assets/…js` dâhil). Yani
dağıtılmış fişlerdeki eski adres çalışmaya devam ediyor; kâğıtları
toplamak gerekmedi. Bu varsayılmadı, 18 Eylül'de istek atılarak ölçüldü.

Bu yüzden `kok-denetimi.mjs`'deki "kendi adresimiz muaf" listesi **iki
ad** taşıyor. Eski adı çıkarmak, hâlâ meşru olan bir adresi üçüncü taraf
saymak olurdu.

### Fişteki adres: `sekizkyal.com`

`kod-fisi.ts`'deki `ADRES` artık `/yeni/` kuyruğunu taşımıyor. Sebep
kâğıdın kendisinde: o satırı bir çocuk telefonda **elle** yazıyor. Altı
karakter fazla yazdırmanın ve eğik çizgiyi yanlış koyan çocuğu
kaybetmenin karşılığı yok; yönlendirme zaten üç katmanlı ve JavaScript
kapalıyken bile ölçülü.

### Yenileme — ürünün en ucuz tek arıza noktası

Alan adı **18 Eylül 2027**'de bitiyor. Yenilenmezse adres ölür ve bir
süre sonra **başkası alabilir**; o gün bütün fişler ve bağlantılar
yabancı bir siteye gider.

**Tarih düzeltmesi:** önce "17 Eylül" yazılmıştı. Kayıt kuruluşunda saat
`17 Eyl 21:00 UTC`, Türkiye saatiyle bu **18 Eylül 00:00** ediyor.
İkisi de doğru ama öğretmenin Spaceship panelinde gördüğü ve nöbetçinin
e-postasında yazacak tarih **18 Eylül** — iki ayrı yerde iki ayrı gün
görünmesi, "hangisi doğru" diye bakmayı gerektirirdi.

## Fişte telefona kurulum yönergesi (yeni SQL yok)

Öğretmen istedi: *"öğrencilerin ve velilerin telefonlarına uygulama
olarak 8'i nasıl indirebilecekleri bilgisi de yazmalı kod fişlerinde.
Hem veli kod fişinde hem öğrenci kod fişinde."*

### Önce vaadin gerçek olduğu ölçüldü

Kâğıda basılan her cümle bir söz ve 720 aileye gidiyor. "Uygulama gibi
ekleyin" demeden önce dördü de yerinde mi diye bakıldı:
`apple-touch-icon` (iOS manifest simgelerini kullanmaz, ayrı etiket
ister), `apple-mobile-web-app-capable`, `apple-mobile-web-app-title` ve
manifest'te `display: standalone`. Hepsi vardı — yani ana ekrana eklenen
SEKİZ gerçekten kendi simgesiyle, tarayıcı çubuğu olmadan açılıyor.
Olmasaydı bu tur kurulum yönergesiyle değil, o eksiklerle başlardı.

### İki satır, çünkü iki ayrı yol

`iPhone: Safari'de aç → Paylaş → Ana Ekrana Ekle` ·
`Android: Chrome'da aç → menü → Ana ekrana ekle`. Tek bir "menüden
ekleyin" cümlesi, telefonunda o menüyü bulamayan veliyi yolda bırakırdı
— iPhone'da yol "Paylaş"ın içinden geçiyor ve orayı bilmeyen kimse
bulamaz.

### Tarayıcının adı yazıyor — ve bunu bir SAHA BULGUSU ekletti

Yönerge ilk yazıldığında yalnız `Paylaş → Ana Ekrana Ekle` diyordu ve
teknik olarak doğruydu. **Öğretmen kendi iPhone'unda deneyip yapamadı.**

Sebep üründe değildi: yayındaki `manifest.webmanifest` 200 dönüyor,
doğru MIME tipiyle sunuluyor, üç simge de yerinde ve `display`
`standalone`. Hepsi ölçüldü. Sebep şuydu — bağlantı bir uygulamanın
içinden açılmıştı ve **iOS'ta uygulama içi tarayıcıda "Ana Ekrana Ekle"
seçeneği HİÇ YOKTUR.** Safari'de açınca hemen oldu.

Buradan çıkan ders, yönergenin kendisinden büyük: **ürünü en iyi bilen
kişi takıldıysa veli hiç yapamaz.** Kâğıt basılmadan önce bir gerçek
telefonda denenmesi, on ölçümün göremediğini gösterdi.

Satır artık işin nerede yapılacağını söylüyor. Anlatılan şey tarayıcının
markası değil: *bunu bir uygulamanın içindeki pencerede değil,
tarayıcının kendisinde yapacaksınız.* `kod-fisi.test.ts` tarayıcı
adlarının geçtiğini ölçüyor — biri bir gün "fiş kalabalık olmuş" deyip
atarsa test yanıyor (kusur yerleştirilip gösterildi).

Menü simgesi (⋮) yazılmadı: yazı tipine göre kutu çıkabiliyor ve Samsung
Internet'te menü altta duruyor. Kelime her yerde doğru.

Muhatap kurulum satırında da ayrı: öğrenciye *"Telefonuna … ekle"*,
veliye *"Telefonunuza … ekleyin"*. Tek ortak cümle yazmak kolaydı ama
veliye "sen" demek olurdu.

### Kâğıt ölçümü — asıl bulgu

Fiş 50 mm ve A4'e 2 sütun × 5 satır giriyor. Yönerge eklenince ızgara
**267,2 mm** oldu; yazılabilir alan **277 mm**. Yani pay **9,8 mm**,
satır başına yaklaşık 2 mm.

Buradaki asıl ders şu: denetimdeki **"sayfa başına 10 fiş"** ölçümü
JavaScript sayfalamasını (`SAYFA_BASINA`) sayıyordu, kâğıdı değil.
Fişler büyüyüp beşinci satır A4'ten taşsa DOM'da yine 10 fiş olurdu ve
ölçüm yeşil kalırdı — öğretmen bunu ancak 72 sayfa bastıktan sonra
görürdü. Kanıt deneysel: kurulum cümlesi uzatıldığında ızgara 282 mm'ye
çıktı, **yeni ölçüm kırmızı yandı, eski "10 fiş" ölçümü yeşil kaldı.**

`kod-fisi-denetimi.mjs` artık iki ayrı kusur biçimini ölçüyor:

| Ölçüm | Hangi kusuru yakalıyor | Isırdığı gösterildi |
| --- | --- | --- |
| Izgara ≤ 277 mm | metin büyüyüp sayfa taşıyor | cümle uzatıldı → 282 mm |
| Hiçbir fiş kutusundan taşmıyor | kutu içeriğinden küçük, yazı kırpılıyor | `height: 40mm` → 12 fiş taştı |

İkisi farklı şeyler: birincisinde kutu büyüyor, ikincisinde yazı
kesiliyor. Biri ötekini yakalamıyor.

## Alan adı nöbetçisi (yeni SQL yok)

Öğretmen panelden iki şeyi doğruladı ve ikisi de yerinde: Spaceship'te
**otomatik yenileme açık**, ve kayıtlı kartın geçerliliği **yenilemeden
sonra** bitiyor. Yani bugün bir arıza yok.

Nöbetçinin sebebi bu değil — **bu korumaların ikisi de sessizce
bozulabilir.** Kart son kullanma tarihinden ÖNCE de değişir (kayıp, banka
yenilemesi); yenileme e-postası spam'e düşer; DNS kaydı değişir; `CNAME`
bir yayında düşer. Hiçbirinde uyarı gelmez; kusur "giremiyoruz" diye
haber gelince öğrenilir.

`.github/workflows/alan-adi-nobetci.yml` haftada bir çalışıyor, mantık
`.github/scripts/alan-adi-denetimi.sh` içinde. **İkisi de geçmeli:**

| Ölçüm | Kusur sayılan hâl |
| --- | --- |
| Bitişe kalan gün (RDAP) | 45 günden az |
| `sekizkyal.com/yeni/` | 200 değil, ya da sayfada `manifest.webmanifest` yok |
| `buketmathlab.github.io/yeni/` | 301 vermiyor (kâğıda basılı eski adres ölmüş) |

### Neden mantık `yml`'nin içinde değil

GitHub Actions yerelde çalıştırılamaz. Mantık iş akışına gömülseydi
ısırdığı **hiç gösterilemezdi** — bu depoda kanıtsız ölçüm kabul
edilmiyor. Betik hâlinde altı senaryo yerelde sınandı ve altısı da
ısırdı: süre eşiğin altında · süre öğrenilemiyor · adres yanlış · 200
dönüyor ama SEKİZ değil · `CNAME` boş · `CNAME` yok. Çıkış kodları ayrıca
doğrulandı; iş akışının gördüğü tek şey o.

### Üç karar ve gerekçeleri

**Alan adı `CNAME`'den okunuyor, betiğe yazılmıyor.** `uyanik-tut.yml`'nin
kuralının aynısı: *"İkinci bir kopya tutulsaydı biri değişince öbürü
sessizce eskirdi."* GitHub Pages özel alan adını zaten yalnız o dosyadan
okuyor; nöbetçinin ayrı bir kopyaya bakması, gerçekte izlenmeyen bir
adresi izliyormuş gibi görünmesi demekti.

**İmza olarak `<title>` kullanılmadı.** Başlık `app/index.html`'de
duruyor; depoda değişip site henüz yayınlanmamışken nöbetçi yanlış alarm
verirdi. `uyanik-tut.yml`'nin en pahalı dersi tam buydu — *"üç günde bir
yanlış alarm, ve öğretmen alarma güvenmeyi bırakırdı."*
`manifest.webmanifest` hem sabit hem ASCII.

**"Bakamadım" da bir kusurdur.** Süre iki kaynaktan soruluyor (registry
RDAP, sonra `rdap.org`); ikisi de yanıt vermezse iş **başarısız oluyor**
ve mesaj *"süre öğrenilemedi, elle bakın"* diyor. Sessizce başarılı
saymak, bir gün nöbet tutmayı bırakmış ama hâlâ yeşil yanan bir nöbetçi
demekti.

Ağ titremesi alarm olmasın diye her HTTP denetimi üç kez, artan
beklemeyle deneniyor.

### Neden `uyanik-tut.yml`'ye eklenmedi

İki alarm birbirini maskelememeli. Aynı işe konsalardı alan adı uyarısı
yanarken Supabase nöbetçisinin ne dediği görünmezdi — oysa ikisi bambaşka
arızalar ve ikisi de kendi başına acil. Temposu da farklı: Supabase 7
günde duraklıyor, alan adı yılda bir bitiyor.

### Dürüst sınırlar

- GitHub, **60 gün hareketsiz** depolarda zamanlanmış işleri durduruyor.
  Yaz tatilinde depo sessizleşirse nöbetçi de susar. Takvim
  hatırlatmasının yerine geçmez, yanına gelir.
- Otomatik yenilemenin açık olup olmadığını **göremez**; Spaceship bunu
  dışarıya açmıyor. Ölçtüğü şey sonuç: süre azalıyor mu.
- Kartın geçerliliğini de göremez. Kart ölürse bu ancak süre eşiğin
  altına inince anlaşılır — eşik o yüzden cömert (45 gün).

## Fiş metninin editoryal turu — ve sayfaya 8 fiş

Öğretmen fişleri cümle cümle eleştirdi: açıklamalar fazla basit, kurulum
tarifi "nereye dokunacağını" söylemiyor, imza yer kaplıyor. Kâğıt 720
aileye gidiyor ve bir kez basılıyor.

### Kâğıt kararı bir ölçümle alındı, tartışmayla değil

Tarifi ayrıntılandırmak istenince önce **ne kadar yerim olduğu** ölçüldü:

| Ölçüm | Değer |
| --- | --- |
| 9 px yazıda bir satıra sığan harf (86 mm iç genişlik) | 71 |
| Bir satırın maliyeti | 2,62 mm |
| O günkü sayfa payı | 9,8 mm → fiş başına 2,0 mm |
| **Eklenebilecek satır** | **0** |

İmzayı kaldırmak da yetmiyordu. Yani "biraz sıkıştırırız" diye
başlanamazdı; istenen şey kâğıt düzenini değiştirmeden **imkânsızdı**.
Öğretmene seçenekler bedelleriyle sunuldu ve **sayfaya 8 fiş** (2 × 4)
seçildi: bir takım fiş 72 yerine 90 sayfa.

Yeni ölçüm: ızgara **273,8 mm / 277 mm**, pay **3,2 mm**. Dar, ve tam bu
yüzden `kod-fisi-denetimi.mjs`'deki A4 ölçümü artık turun en değerli
güvencesi.

### Metinler sayılarak yazıldı

Cümleler kabuklardaki gerçek sekmelerden çıktı: öğrencide Pano ·
**Ödevler** · **Konularım** · **Mesajlar**, velide Pano · **Ödevler** ·
**Konular** · **Mesajlar**; teslim fotoğrafla.

**`Ödemeler` fişte hiç geçmiyor.** O sekme yalnız özel ders velisinde
var; yazsaydık yüzlerce okul velisine olmayan bir şey vaat ederdik.
Negatif bir test bunu kilitliyor.

### Düğmenin yeri yazıyor

Öğretmenin ikinci eksiği: *"Safari'de açtıktan sonra paylaş butonunu
nereden bulacak?"* Haklıydı — iPhone'da o düğme **ekranın alt ortasında**
ve simgesi tarif edilmeden bulunmuyor; Android'de menü **sağ üstte**.
Tarif artık ikisini de söylüyor. Android satırında iki menü etiketi de
var ("Ana ekrana ekle" / "Uygulamayı yükle"), çünkü Chrome koşullara
göre ikisinden birini gösteriyor.

### Vekil ölçüm, gerçek ölçüme yenildi

`fiş metni kısa kalıyor` testi satırları 60 harfle sınırlıyordu. O sayı
"kâğıda sığsın"ın **vekiliydi** — sığmayı doğrudan ölçen bir şey yokken
mantıklıydı. Artık A4 ölçümü var ve öğretmenin isteğiyle vekil, asıl
gereksinimle çelişti. Vekili zorlamak yerine sınır gevşetildi ve
gerekçesi teste yazıldı; kâğıdı koruyan şey artık harf sayısı değil,
milimetre.

### Yanlış çıkan bir sezgi — kayda geçiyor

"Dört adlı bir öğrencide ad satırı taşar, kâğıt patlar" diye düşünüp
denetime uzun bir ad koydum. **Ölçüm beni yanlışladı:** 54 harflik ad
bile alt satıra taşmıyor, ve ad yazısı 16 px'e çıkarılarak taklit edilen
gelecekteki bir değişiklikte kısa adlı eski fixture da **aynı** kusuru
veriyordu. Yani uzun ad hiçbir şey yakalamıyor. Fixture gerçekçi veri
olarak kaldı ama bir güvence olduğu iddiası **silindi** — süs olan ölçüm,
olmayan ölçümden daha tehlikelidir.

### İkinci editoryal tur — ad yazıyla, cümleler kısa

Öğretmen fişi tekrar okudu ve dört şey söyledi:

1. **Ürünün adı yazıyla da geçsin.** "8 işareti tek başına uygulamanın
   adını söylemiyor" — haklıydı. Üstte artık `8 SEKİZ`, altında
   `Matematik`. Kendi adı yok; onu bir önceki turda kaldırttı ve kararı
   değişmedi.
2. `gir` → **`giriş yap`**.
3. `Ödevlerini görür` → **`takip eder`**, ve cümleler kısalsın.
4. **Mesajlaşma hiç anılmasın:** *"o kısma hiç girme."*

Dördüncüsü bir ürün kararı: özellik duruyor, fişte anlatılmıyor. Fiş bir
tanıtım broşürü değil, giriş kâğıdı — her yeteneği saymak yerine ilk gün
ne yapılacağını söylüyor. Negatif bir test (`yazış`/`mesaj` geçmiyor)
kararı kilitliyor.

Marka bloğu **uydurulmadı**: depoda zaten `SekizWordmark` vardı. İki
küçük ekleme yapıldı — `bicim="ders"` (ad + yalnız branş; `'tam'`
öğretmenin adını da yazıyor, o istenmiyordu) ve kâğıt için `boyut="xs"`.
İşaret yeniden çizilmedi.

### A4 ölçümü bu turda gerçekten işe yaradı

Marka bloğu iki satır getirince denetim **-8,2 mm taşma** bildirdi. Yani
kusur kâğıda gitmeden, ekranda yakalandı. Yer üç adımda geri kazanıldı
ve hiçbirinde punto düşürülmedi:

| Değişiklik | Kazanç |
| --- | --- |
| Izgara boşluğu 4 → 3 mm | 3 mm |
| Fiş dikey iç boşluğu 3 → 2,5 mm | 4 mm |
| Kurulum ayırıcısı 1,5 → 1 mm | ~4 mm |

Son durum: ızgara **274,2 mm / 277 mm**, pay **2,8 mm**. Fişte en çok
okunması gereken şeyler — kod ve tarif — aynı büyüklükte kaldı; küçülen
şey boşluklar oldu.

### Üçüncü düzeltme: iPhone'da düğme üç nokta

Öğretmen tarifi bir kez daha okudu: *"ekranın alt ortasındaki paylaş
simgesi diyor — orada üç noktalı bir simge yok mu, ona dokununca Paylaş
çıkmıyor mu?"*

**Haklıydı; eskimiş bilgiyle yazmışım.** Apple'ın kendi belgesindeki
adım bugün şu: *"Tap the share button (three dots), then tap Share."*
Öğretmen kendi telefonunda **üç nokta → Paylaş → Ana Ekrana Ekle**
yolunu doğruladı. Fiş artık bunu yazıyor.

Bu, aynı dersin üçüncü tekrarı ve artık kurala dönüştü: **telefondaki
adımlar hafızadan yazılmaz.** Cihaz öğretmende; doğrulanacak yer orası.
İlk turda "Safari" eksikti, ikincide düğmenin yeri, üçüncüde düğmenin
kendisi yanlıştı — üçünü de ölçüm değil, gerçek bir telefon buldu.

**Bilinen sınır, gizlenmiyor:** Apple aynı sayfada *"sekme düzeni Altta
ya da Üstte ise paylaş simgesine dokunun"* diyor. Yani bazı ayarlarda
orada üç nokta yerine paylaş simgesi çıkıyor. Öğretmenin telefonundaki
yol esas alındı; öteki ayardaki veli aynı listeye bir adım eksik düşüyor
ve aradığını yine buluyor.

Menü simgesi **çizilmiyor, kelimesi yazılıyor**: `⋮` ve `⋯` gibi
karakterler yazı tipine göre boş kutu çıkıyor ve kâğıtta bunu düzeltmenin
yolu yok. Bir test bu kararın geri sızmasını engelliyor.

Ölçümde bir tuzak daha kapatıldı: "üç nokta" kelimesini tek başına aramak
yetmezdi — iki satırdan biri silinse öteki satırdaki eşleşme testi yeşil
tutardı. Ölçüm artık `Alttaki üç nokta` ve `Sağ üstteki üç nokta` diye
**iki yeri ayrı ayrı** arıyor; kusur yerleştirilerek gösterildi.

### Android satırı — doğrulanmadı ve bu yazılı duruyor

Öğretmen sordu: *"Android için tarifin doğru mu, güncel mi?"* İyi soru
çıktı — **değildi.** Google'ın bugünkü belgesi şunu diyor:

> "On the right of the address bar, tap **More** → **Install and create
> shortcut** → **Install**"

Yani menü öğesi artık "Ana ekrana ekle" değil, son düğme de "Ekle"
değil "Yükle". Fişte eski Chrome'un tarifi yazıyordu.

Satır iki etiketi birden veriyor (`"Ana ekrana ekle" ya da "Yükle"`),
çünkü Chrome sürümüne göre ikisinden biri çıkıyor. **Son düğmenin adı
bilerek yazılmıyor:** sürümden sürüme değişiyor ve cihazda doğrulanmadan
söylemek, dördüncü kez yanlış yazmak olurdu.

**Dürüst sınır:** iPhone satırını öğretmen kendi telefonunda denedi,
Android satırını kimse denemedi — elimizde Android cihaz yok. Öğretmen
"şimdilik belgeye göre güncelle" dedi ve bu not o kararın karşılığı.
Kâğıt basılmadan önce bir Android telefonda denenmeli; öğrencilerin çoğu
muhtemelen Android kullanıyor, yani bu satır iPhone'dan daha çok kişiyi
ilgilendiriyor.

**Açık soru, gizlenmiyor:** depoda service worker YOK (bilinçli karar,
`pwa-denetimi.mjs` her koşuda ölçüyor). Chrome'un tam "uygulama olarak
yükleme" akışı tarihsel olarak service worker istiyordu; onsuz Android
yalnız bir KISAYOL koyabilir — simge ana ekrana gelir ama tarayıcı
içinde açılır, iPhone'daki gibi tam uygulama hissi vermez. Chrome bu
şartı gevşetti ama hangi sürümden itibaren olduğu bizde ölçülmedi. Fiş
bu yüzden "uygulama olarak ekle" diyor ve **nasıl açılacağına dair bir
söz vermiyor**.

## Kodu yenile (0045)

Öğretmen sordu: *"Veliler, öğrenciler giriş kodlarını sonra kendileri
değiştirebiliyorlar mı?"* Cevap hayırdı — ve daha kötüsü, **öğretmen de
değiştiremiyordu.** `giris_kodlari` kişi başına tek satır tutuyor ve kod
yalnız öğrenci eklenirken bir kez üretiliyordu; sonrasında değiştiren
hiçbir yol yoktu.

Sorun tahmin değil **sızma**: kod 31 harflik alfabeden 8 karakter ve
0028'in kilidi kaba kuvveti zaten imkânsız kılıyor. Ama fişler öğrenci
eliyle dağıtılacak; bir öğrenci velisinin fişini açarsa o ailenin veli
kanalı (0025'in ayırdığı öğretmen↔veli yazışması, özel derste ödemeler)
**kalıcı olarak** açık kalıyordu.

### Neden "kendileri değiştirsin" değil

Öğretmene önce bu seçenek soruldu ve çekince kayda geçti: e-posta ya da
telefon yok, yani kurtarma yolu yok — kodunu değiştirip unutan veli
tamamen kilitlenir. Dahası, velinin kodunu ele geçiren öğrenci onu
değiştirip aileyi kilitleyebilirdi; **sızıntının zararını azaltmaz,
artırırdı.** Eksik olan şey "değiştirme" değil **iptal ve yeniden
verme**, ve o sorumlu yetişkinde olmalı.

Öğretmen yine de ikisini birden istedi: **önce bu tur (öğretmende
yenileme), sonra ayrı bir turda öğrenci/veli tarafı.** Sıra zorunlu —
kilitlenen veliyi ancak öğretmen kurtarabilir.

### Üç kritik karar

**Açık oturum da ölüyor.** Yalnız kodu değiştirmek, kapıyı kilitleyip
hırsızı içeride unutmaktır. `ogrenci_pasiflestir`'in (0033) zaten
kullandığı iptal yolu.

**Ama yalnız o rolün oturumu.** `oturumlar.rol` süzgeci şart: veli
kodunu yenilemek öğrenciyi sistemden atmamalı. Süzgeç unutulursa hiçbir
hata çıkmaz, ürün sessizce yanlış davranır.

**İz kaydına kod yazılmıyor.** `denetim_izi` yalnız rolü taşıyor. Kodu
yazmak, ölmüş şifrelerin kalıcı bir arşivini kurardı.

### Kapı neden `ogrenci_kodlari` ile aynı

`_ogretmen` + `_ogrenci_sahibi`. Kodu **görebilen** öğretmen onu zaten
sızdırabilir; yenilemeyi daha dar bir kapıya koymak güvenlik katmaz,
yalnız meslektaşı kendi öğrencisinde çaresiz bırakırdı.

### Dürüst sınırlar

- Yenileme **geçmişi geri almaz**: sızdıran kişi daha önce okuduğunu
  okumuş olur. Koruma ileriye dönüktür.
- Döngü, aile **yeni fişi eline alana kadar kapanmaz**. Ürün öğretmene
  yalnız düğmeyi verir; ekran bunu açıkça yazıyor.
- **Toplu yenileme yok** (dönem sonunda bütün sınıf gibi). Bilerek
  kapsam dışı.

## Fişte "telefonun kendi tarayıcısı" (yeni SQL yok)

Öğretmen Samsung telefonunda fişteki Android tarifini denedi ve **o menüde
öyle bir seçenek yoktu.** Kendi telefonunun "Browser" adlı tarayıcısında
ise vardı ve çalıştı. Sözü:

> "Samsung'da Google'dan ya da Chrome'dan değil, kendi internet
> tarayıcısından girmek gerekiyor. Mesela Apple'da Safari'den. Bu çok
> önemli bir detay."

### Kök sebep — dört yanlış tarifin ortak kökü

Fişteki kurulum yönergesi bu turdan önce **dört kez** düzeltildi
(Safari eksikti, düğmenin yeri eksikti, düğme yanlıştı, Android tamamen
yanlıştı). Dördünün de altında tek bir şey çıktı:

> **"Uygulama olarak ekle" seçeneği tarayıcıya özgüdür.**

- iOS'ta **uygulama içi tarayıcıda** (bir mesajdaki bağlantıya dokununca
  açılan pencere) seçenek hiç yok — Safari'de var.
- Android'de **Chrome'da** öğretmenin aradığı seçenek çıkmadı; telefonun
  **kendi tarayıcısında** çıktı.

Yani düzeltilmesi gereken şey menü adımları değil, **hangi uygulamayla
açılacağıydı.** Fişin ilk satırı artık bunu bir kural olarak yazıyor ve
Chrome ile Google uygulamasını **açıkça eliyor.**

### Neden marka marka tarayıcı adı yazılmıyor

Huawei, Xiaomi, Oppo… her birinde tarayıcının adı başka ve elimizde o
cihazlar yok. Kural yazılıyor, iki örnek veriliyor (iPhone'da Safari,
Samsung'da "Browser"), son satır da başka markalarda seçeneğin **nerede**
olduğunu söylüyor — ne olduğunu değil. Olmayan bilgiyi kâğıda basmak,
dört yanlış tariften sonra yapılacak en son şey olurdu.

### Cihazda doğrulanan ilk Android yolu

Öğretmenin ekran görüntüleri: üst çubuktaki **içinde aşağı ok olan kare**
simgesi → **"uygulama olarak ekle"** → çıkan pencere *"Bu web sayfası
Uygulamalar ekranına eklensin mi?"* → **Ekle**.

Önceki Android satırları Google'ın belgesinden ya da hafızadan yazılmıştı;
bu ilk kez **görüldü.** Son düğmenin adı bu yüzden artık yazılıyor —
önceki turlarda bilerek yazılmamıştı, çünkü değiştiğini biliyorduk ama
hangisi olduğunu bilmiyorduk. **Görülmeyen yazılmıyor, görülen yazılıyor.**

### İki blok, iç içe değil

Yönergenin ilk yazımı iki telefon arasında gidip geliyordu: ortak bir
kural, sonra iki markanın tarayıcı adları aynı satırda, sonra iPhone,
sonra Samsung. Öğretmen okuyunca reddetti:

> "Anlatırken bir iOS'a bir Android'e geçme. iOS için tarifi bir bütün
> şeklinde anlat, sonra Android için."

Haklıydı, ve sebebi fişin kullanıldığı yerde: bunu okuyan kişi elinde
**tek** bir telefon tutuyor; kendini ilgilendirmeyen satırları atlaya
atlaya okumak zorunda kalıyordu. Artık iki blok var — önce iPhone'un
tamamı, sonra Android'in tamamı — ve her biri kendi başlığıyla açılıyor
(`iPhone:`, `Android:`).

Chrome/Google yasağı bu yüzden tek bir ortak satır **değil**: her iki
blokta ayrı ayrı yazıyor. Tekrar gibi görünüyor ama değil — bloğunu okuyan
kişi öteki bloğu hiç okumuyor, ve yasak turun çekirdeği.

**Başka markaların yeri adım satırına taşındı.** Ayrı bir satır olarak
yazıldığında kâğıt payı 14,8 mm'den **2,8 mm'ye** düşüyordu (ölçüldü):
sığıyordu ama bundan sonraki en küçük değişiklik taşırırdı. Bilgi
kaybedilmeden satır birleştirildi — "üstteki aşağı oklu kare **ya da
menü**". Pay 14,8 mm'de kaldı.

### Yönerge kısaldı — 6 satır yerine 5

Kâğıt payı **9,8 mm'den 14,8 mm'ye** çıktı (tarayıcıda ölçüldü). Sayfa
başına 8 fiş değişmedi.

### Tarifin son hâli — dört düzeltme daha

Öğretmen fişi okuyup dört şey söyledi, dördü de uygulandı:

1. **iOS'ta "Paylaş"tan sonra pencere yukarı kaydırılıyor.** Kendi
   telefonunda gördü: "Ana Ekrana Ekle" ilk bakışta görünmüyor. Tarif
   bunu söylemediği sürece veli pencereyi açıp aradığını bulamadan
   kapatıyor — uygulama içi tarayıcı dersinin aynısı, kusur üründe değil
   yönergede.
2. **Chrome/Google yasağı parantez içinde.** Cümlenin ana fiili "aç";
   yasak ona takılan bir uyarı. Parantez ikisini görsel olarak ayırıyor.
3. **"iPhone" değil "iOS".** iPad'i olan veli de aynı yolu izliyor; marka
   adı onu dışarıda bırakıyordu.
4. **"ya da menü" çıktı.** Android adım satırı yalnız Samsung'da görülen
   simgeyi söylüyor. Başka markadaki veli için fişte artık ayrı bir işaret
   yok — bilerek, çünkü o cihazlar elimizde yok ve yanlış tarif yazmak
   dört kez denendi.

#### Tarifin son hâli CİHAZDA doğrulandı (22.09.2026)

Öğretmen iOS tarifini son hâliyle gerçek bir cihazda denedi ve
**doğru olduğunu bildirdi.** Doğrulanan yol, fişte yazdığı gibi:

> Safari'de `sekizkyal.com` yaz → alttaki üç nokta → "Paylaş" → açılan
> pencereyi **yukarı kaydır** → "Ana Ekrana Ekle" → "Ekle"

Bu not ayrıca duruyor, çünkü yukarıdaki 1. madde yalnız **gözlemi**
kaydediyordu ("Ana Ekrana Ekle ilk bakışta görünmüyor"). Gözlem ile
"yazdığımız tarif uçtan uca çalışıyor" ayrı iki şey; ikincisi bugüne
kadar kayıtlı değildi.

Samsung yolu zaten cihazda doğrulanmıştı (bkz. *Cihazda doğrulanan ilk
Android yolu*). Yani fişteki iki blok da artık denenmiş.

**AÇIK SINIR AYNEN DURUYOR — 720 fiş basılmadan önce bilinmesi gereken
tek şey bu:** Samsung DIŞINDAKİ Android markaları hâlâ denenmedi,
elimizde o cihazlar yok. Fiş o markalar için simge adı vermiyor
(4. madde); veli "uygulama olarak ekle" benzeri bir seçeneği kendi
menüsünde aramak zorunda. Bu, çözülmüş değil, **bilerek açık
bırakılmış** bir eksik.

**NEDEN BUNUN TESTİ YOK.** "Bir insan telefonunda denedi" bir ölçüm
değil, bir tanıklık. Koda bağlamak, ölçmediğimiz bir şeyi ölçüyormuş
gibi göstermek olurdu. Kayıt burada duruyor ve kaynağı belli.

### Ve beşincisi: her blok kendi içinde tam

Yönerge "Sayfayı Safari ile aç" diyordu. Öğretmenin sorusu: **hangi
sayfa?** Haklıydı — o cümle, fişin üstündeki "Adrese git" satırını okumuş
ve adresi zaten açmış birine yazılmıştı. Kurulum bölümüne sonradan bakan
kişi boş bir tarayıcıyla baş başa kalıyordu.

Artık iki blok da tarayıcıyı **ve** adresi birlikte söylüyor
("Safari'i aç, sekizkyal.com yaz"). Adres fişte üç kez geçiyor ve bu
bilinçli bir tekrar: kâğıt bir akış değil, bakılan bir yer.

**Ölçüm blok başına yapılıyor, bütün metinde değil** — metnin herhangi
bir yerinde adres zaten var (giriş satırı), yani bütün metinde arayan bir
ölçüm hiçbir zaman kırılmazdı: düzeltmek için yazıldığı kusuru yeşil
bırakırdı.

### Bir ölçümün adı ölçtüğünden büyüktü

"Bloklardaki adres ADRES sabitinden geliyor" diye adlandırmıştım. Kusur
provası yanlışladı: `${ADRES}` yerine aynı harfleri elle yazmak testi
kırmıyor, çünkü sonuç birebir aynı metin. Kırıldığı yer, elle yazılan
adresin **yanlış** olması. Test yeniden adlandırıldı — ölçtüğü şey
"fişin üç yerindeki adres birbirini tutuyor mu".

### Kâğıt payı 2,8 mm — söylenmesi gereken sınır

Yönerge 5 satırdan 6'ya çıktı ve pay 14,8 mm'den **2,8 mm'ye** indi.
Tarayıcıda ölçüldü: **sığıyor**, hiçbir satır sarmıyor, hiçbir fiş
kutusundan taşmıyor. Ama bu, bundan sonraki her eklemenin kâğıdı
taşıracağı anlamına geliyor. Yeni bir cümle gerekirse seçenek üç:
bir satır kısaltmak, yazıyı 9 px'in altına indirmek (okunurluk bedeli),
ya da sayfa başına fiş sayısını 8'den 6'ya indirmek (kâğıt bedeli —
öğretmenin kararı).

### İki yeni ölçüm, ikisi de kusur yerleştirilerek ısırtıldı

**1. Chrome yalnız elenerek anılabilir.** `toContain('Chrome')` demek bu
turun tam tersini de geçirirdi: *"Android: Sayfayı Chrome ile aç"* cümlesi
de Chrome içeriyor. Ölçüm artık Chrome'un ya da Google'ın geçtiği **her
satırda** "değil" arıyor.

**2. İki blok iç içe geçmiyor.** Gözle bakıp "düzgün duruyor" denecek bir
şey değil: biri bir satır ekler ve fiş sessizce eski hâline döner. Ölçüm
yapıyı arıyor — `iPhone:` bloğu `Android:`ten önce başlıyor, Android
bloğunda iPhone/Safari geçmiyor, iPhone bloğunda Android/Samsung geçmiyor.
Dört kusur provası: Samsung satırı iPhone bloğuna sızdırıldı, Safari
satırı Android bloğuna sızdırıldı, blok başlığı silindi, iki blok yer
değiştirildi — dördü de kırmızı yandı.

**3. Kurulum satırları kâğıdın enine sığıyor.** Sarılan bir satır ne taşma
üretiyor (kutu büyüyor) ne de A4 ölçümünü kırmızı yakıyor (pay 14,8 mm,
bir sarma 2,5 mm) — yani cümleyi uzatan kişi **hiçbir uyarı almıyordu.**
Denetim artık her fişte `<br>` sayısından beklenen satır sayısını çıkarıp
çizilen satır sayısıyla karşılaştırıyor. Kusur provası: bir satır uzatıldı,
A4 ölçümü **yeşil kaldı**, yeni ölçüm kırmızı yandı (6 yerine 7 satır).

### Ölü bir ölçüm yakalandı ve onarıldı

Samsung satırının son düğmesi ilk yazımda bütün metinde aranıyordu:
`toContain('“Ekle”')`. Kusur provası bunun **ölü** olduğunu gösterdi —
Samsung satırının son düğmesini silsem iPhone satırındaki `→ "Ekle"`
testi yeşil tutuyordu. Ölçüm artık Samsung satırını kendi başına süzüp
içinde iki etiketi birlikte arıyor.

### Bu tur yalnız fişte

Öğretmenin isteği fiş içindi. Giriş ekranına da açılır bir tarif koyan
önceki tur (`0e292ad`) beğenilmedi ve geri alındı; oraya bir daha
dokunulmadı.

## Kendi kodumu yenile (0046)

`0045` öğretmenin sorusunun birinci yarısıydı. Bu ikincisi: kişinin kendi
giriş kodunu, öğretmene ulaşmayı beklemeden yenileyebilmesi.

### Çözdüğü ihtiyaç sızıntı, hatırlanabilirlik değil

Oturum cihazda saklanıyor (`sekiz_oturum`), yani kod bir kez yazılıyor ve
uygulama açık kalıyor; üstelik kod fişte de yazıyor. Asıl senaryo şu:
*kardeşim kodumu gördü*, *fişimi kaybettim*. O anda öğretmene ulaşamayan
kişi 0045'ten sonra bile çaresizdi.

### Öğretmenin iki kararı ve gerekçeleri

**Kodu sistem üretiyor, kişi seçmiyor.** Kendi yazabilseydi `0028`'in
güvenlik hesabı çökerdi: 31 harflik alfabeden 8 karakter ≈ 8,5×10¹¹,
ilk isabet "milyon yıl mertebesinde". Üstelik `kod` sütunu
`giris_kodlari`'nın **birincil anahtarı** — kodlar bütün aileler arasında
tekil. "ANNE2024" gibi bir kod, belirli bir **yabancının** kapısını açan
zayıf bir koddur.

**Kişi kendi mevcut kodunu göremiyor.** Böyle bir uç yok ve bilerek yok:
açık bırakılmış telefonu eline alan kişi bugün yalnız o oturumu
görebiliyor; kodu okuyabilseydi kendi telefonundan **kalıcı** giriş
sağlardı. Geçici erişimi kalıcıya çevirmek, özelliğin çözdüğü sorunu
üretirdi.

### Öğretmenin üç sorusu — cevaplar koddan okundu

| Soru | Cevap |
| --- | --- |
| Kodu görebilecek miyim? | **Evet, her zaman.** `ogrenci_kodlari` (0033:904) kodu saklamıyor, her açılışta `giris_kodlari`'ndan okuyor. |
| Unutursa? | **Kayıp yok**; öğretmen okuyup söyler, yeniden üretmesi bile gerekmez. |
| Yeniden üretebilir miyim, kayıpsız? | **Evet.** `references public.giris_kodlari` → sıfır sonuç: hiçbir tablo koda bağlı değil. |

### Kendi oturumu kalıyor, ötekiler düşüyor

Tek bir `id <> v_oturum_id` süzgeci iki işi birden yapıyor ve **ikisi
birbirinin tersi**: süzgeci kaldıran kusur kullanıcıyı yeni kodu okumadan
dışarı atar, süzgeci hiç yazmayan kusur sızan kişiyi içeride bırakır.
Testte 3. ve 4. grup ayrı ayrı ölçüyor; ikisi de kusur yerleştirilerek
ısırtıldı.

### Mevcut iki denetim yeni ucu yakaladı — ve ikisi de doğru davrandı

**`guvenlik_denetimi.sql`:** anon'a açık her uç, beyaz listede değilse
öğrenci/veli jetonunu reddetmek zorunda. Varsayılan "reddetmeli"; listeyi
genişletmek bilinçli bir karar. `kendi_kodumu_yenile` meşru olarak
öğrenci/veli ucu olduğu için gerekçesiyle eklendi — ve muafiyetin "kapı
açıldı" demek olmadığını göstermek için testte **öğretmen jetonunun
reddedildiği** ayrıca ölçülüyor.

**`onam_testleri.sql` 9. grup:** "onamsız veli 1 uca girebildi". Burada
muafiyet **istenmedi**. Kapının değişmezi şu: onam verilmeden hiçbir veli
ucu çalışmaz. Tek bir istisna, kuralı "bir istisnası olan kural"a çevirir.
Kazanılacak şey küçüktü — onam vermemiş velinin ulaşabildiği veri zaten
yok — ve yol kapanmıyor: önce onam, sonra yenileme.

### Vekâlet için fazladan koruma EKLENMEDİ

`oturumlar.vekil_id` yalnız öğretmen oturumunda dolu (vekâlet
öğretmen→öğretmen). Rol süzgeci öğretmeni zaten eliyor. `vekil_id is null`
kontrolü eklemek, hiçbir zaman kırılamayacak bir ölçüm olurdu.

### Arayüz: kart, sekme değil

Öğrenci kabuğunda 4, veli kabuğunda 5 sekme var; altıncısı başparmak
hedeflerini daraltırdı. Yılda bir, belki hiç kullanılmayacak bir iş —
panonun **en altında** bir kart: aranınca bulunacak kadar görünür, kazara
basılmayacak kadar aşağıda.

Metin `lib/kod-yenileme-metni.ts`'de (fiş deseninin aynısı): öğretmen bir
cümleyi beğenmezse tek yerden değişir.

### Tarayıcı denetiminde İKİ ölü ölçüm yakalandı

Her ikisi de "yeni kod hatırlatmayla birlikte görünüyor" iddiasındaydı:

1. **Sayfanın tamamına bakıyordu.** `Dialog` yerel `<dialog>` kullanıyor
   ve kapalı pencere DOM'da kalıyor; sonuç penceresindeki hatırlatmaları
   tamamen silsem bile **onay penceresinde** duran cümle ölçümü yeşil
   tutuyordu. Ölçüm `dialog[open]`'a daraltıldı.
2. **`/not et/` parçasını arıyordu.** Daraltıldıktan sonra da ısırmadı:
   kapatma düğmesinin etiketi "Tamam, not **ettim**". Artık hatırlatmanın
   kendi cümlesi aranıyor.

İkisi de ancak kusur provasıyla göründü. Yeşil bir ölçüm, ölçtüğünü
kanıtlamaz.

### Bütün ölçümler yeşilken ekran görüntüsünün gösterdiği iki kusur

Denetim de testler de yeşildi; kusurlar **resme bakınca** göründü:

1. **"Yeni kodun" iki kez yazıyordu** — bir kez pencere başlığı olarak,
   bir kez `KodKutusu`'nun etiketi olarak. Hiçbir ölçüm bunu yakalayamazdı,
   çünkü her ölçüm "cümle ekranda mı" diye soruyor; iki kez olması da
   yeşildir. Kutunun etiketi artık ne olduğunu değil **ne işe yaradığını**
   söylüyor: "Dokun, kopyalansın".
2. **Sonuç penceresinde "Vazgeç" düğmesi vardı.** O pencere bir soru
   değil, bir sonuç: eski kod çoktan ölmüş. "Vazgeç" kullanıcıya geri
   alabileceğini düşündürürdü. `Dialog`'a isteğe bağlı `kapatEtiketi`
   eklendi (varsayılan yine "Vazgeç"); bu pencere "Tamam, not ettim"
   diyor ve tek düğmesi var.

Ders: tarayıcı denetimi metnin **varlığını** ölçüyor, **anlamını**
ölçmüyor. Ekran görüntüsü hâlâ turun bir parçası.

## Ürün dili: övgü yok, gerekçe yok (yeni SQL yok)

Öğretmen iki cümleyi reddetti ve arkalarından bir kural koydu:

> *"Kodunuzu başkası öğrendiyse yenileyebilirsiniz şeklinde yazmadı.
> Yani burada olumsuz bir cümleyle yazma. Bir gerekçeye ihtiyacınız yok
> e, kodu yenilemek için. Bir de bekleyen ödevin yok, eline sağlık
> cümlesinde eline sağlık cümlesine gerek yok. Daha pedagojik, daha
> profesyonel bir şey yazabilirsiniz. **Genel olarak tüm cümleler öyle
> olmalı.**"*

İki şikâyet, iki ayrı kusur:

- **Gerekçe dayatmak.** Kart, kişiden kendi kodunu yenilemek için bir
  *mazeret* olması gerektiğini ima ediyordu. Oysa uç kimseye "neden"
  diye sormuyor — 0046 bunu bilerek sormuyor. Ekran da sormamalı.
- **Hak edilmemiş övgü.** Ürün, ölçülmüş bir sonuç olmadan çocuk
  hakkında iyi bir şey söylüyordu.

### "Eline sağlık" göründüğünden kötüydü: tek koşul iki durumu anlatıyordu

Pano `bekleyenler.length === 0` diye TEK bir soru soruyordu ve o soru
iki bambaşka durumu aynı kutuya koyuyordu: *öğretmen henüz hiç ödev
yayınlamadı* ve *öğrenci bütün ödevlerini gönderdi*. Yani hiç ödev
verilmemiş bir öğrenci, hiçbir şey yapmadan tebrik ediliyordu —
üstelik yanında kolunu havaya kaldırmış kutlayan bir Ewalu'yla.

Dosyanın kendi yorumu doğru kuralı yazmıştı (*"Bir İDDİA taşımıyor: ne
'harikasın' ne 'geri kaldın'"*), cümle o kuralı tutmuyordu. **Yorum bir
ölçüm değildir.**

Öğretmenin kararı: durum ikiye ayrıldı.

| Durum | Cümle | Ewalu |
| --- | --- | --- |
| Hiç ödev yayınlanmamış | Henüz ödev yayınlanmadı. | `kesif` |
| Hepsi gönderilmiş | Bütün ödevlerini gönderdin. | `kutlama` |
| Bekleyen var | *N* ödevin seni bekliyor. | `calisma` |

`kesif` uydurulmadı: `components/brand/ewalu.ts` o pozun yerini zaten
*"Boş durumlar — henüz ödev yok"* diye tanımlıyordu. **Katalog doğru
pozu söylüyordu, ekran onu kullanmıyordu.** `kutlama` ise artık bir
işin karşılığı — Kural 9 kapsamında öğretmenin kararı.

### Cümle ve poz TEK çağrıdan geliyor

Kusur tam olarak ayrışmadan doğmuştu: cümle bir koşulda, poz bir satır
yukarıda **ayrı** bir koşulda duruyordu. `lib/ogrenci-ozet-metni.ts`
ikisini birlikte döndürüyor; birim testi de tarayıcı denetimi de
ikisini birlikte ölçüyor. Ayrışabilen şey ayrıştı; artık ayrışamıyor.

Aynı cümle `OgrenciPano.tsx` ve `Odevlerim.tsx` içinde **ayrı ayrı**
yazılıydı — bu turun kendisi, dağılmış metnin neden tehlikeli olduğunun
kanıtı. İkisi de artık tek kaynaktan.

**Ödevlerim'de hiç ödev yoksa üst satır hiç çizilmiyor:** o ekranın boş
durumu zaten *"Henüz ödev yok"* diyor. Aynı şeyi üst üste iki kez
söylemenin kimseye faydası yok.

### `lib/urun-dili.ts` — kuralı ölçüye bağlamak

*"Genel olarak tüm cümleler öyle olmalı"* yazılı bir kural olmadan bir
sonraki turda yeniden bozulur. `urun-dili.test.ts` bütün kaynağı
tarıyor; yasak kalıplardan biri geri gelirse **kırmızı** yanıyor.

**Nöbetçi yazıldığı anda ısırdı — ve tasarımını düzeltti.** İlk tarama
dört bulgu verdi ve dördü de **yorumdu**: dosya başlıkları, bir kalıbın
neden yasak olduğunu anlatmak için onu tırnak içinde anmak zorunda.
Kuralın gerekçesini silmek, kuralı korumanın bedeli olamaz. Kural
kullanıcının **okuduğu** metin hakkında, yorumu kullanıcı okumuyor —
bu yüzden `yorumlariAt()` yazıldı. Dize içindeki `//` korunuyor
(`'https://…'` bir yorum değildir) ve atıcının kendisi ayrıca
ölçülüyor: taramayı gevşeten bir değişiklik, nöbetçiyi sessizce
hiçbir şey görmeyen bir şeye çevirebilirdi.

#### `Harika!` yasak değil, `Harikasın` yasak

`ewalu-puan.ts`'te 100 puan alan öğrenciye *"Harika! Konuyu gerçekten
iyi kavramışsın."* deniyor. O cümle **öğretmenindir** (Kural 9) ve
**ölçülmüş** bir sonucun karşılığı — hak edilmiş. Yasaklanan
`Harikasın`: biri **işi**, öbürü **çocuğu** niteliyor. Ayrım
uydurulmadı; deponun kendi yazılı kuralı (`karne-sozu.ts`: *"ÇOCUĞU
DEĞİL İŞİ İŞARET EDİYOR"*) burada yeniden kullanıldı.

#### İkinci bir liste DEĞİL

`karne-sozu.ts`'teki `YASAKLI_KELIMELER` yeniden kullanılmadı ve bu
bilinçli. O liste (`ortalama`, `sıralama`, `sınıfın`) konu karnesi
cümlesine özel; bütün kaynağa uygulansaydı **öğretmenin kendi** sınıf
ortalaması ekranını kırardı. *"İkinci liste yazma"* uyarısı **aynı
kapsam** için geçerli; bunlar farklı kapsamlar. Bir ölçüm ayrıca iki
listenin birbirine sızmadığını sınıyor.

#### Nöbetçinin DÜRÜST SINIRI

Ölçtüğü şey **gerileme**, üslup değil: daha önce hakkında karar
verdiğimiz bir kalıbın geri gelmesini yakalar. Hiç görmediği yeni bir
övgü cümlesini yakalayamaz — bir düzenli ifadenin üslup yargısı yoktur.
"Eline sağlık"ı yakalar, "Ne güzel yapmışsın"ı yakalamaz.

### Yan bulgu: panoda ölü bir `bosBaslik`

`OgrenciPano`, `useVeri`'yi `bosMu` geri çağrısı olmadan çağırıyor;
`durum` hiçbir zaman `'bos'` olmuyor ve `bosBaslik="Henüz bir şey yok"`
**hiç çizilmiyor**. Panoda "sıfır sayı boş değil" kararı bilinçli
(`useVeri.ts`); ölü olan yalnız o başlık metni. Bu turda dokunulmadı,
kayda geçti.

## Ödev kıyası — sınıf ve seviye ortalaması (0047)

Öğretmen ve okul müdürü birlikte karar verdi: bir ödev puanlandıktan
sonra öğrenci kendi sınıfının ve — aynı ödev başka şubelere de
verildiyse — seviyenin ortalamasını görebilsin. Veli de aynısını görsün.

### Depoda yazılı bir kararla çelişiyor ve bu gizlenmiyor

`kendi_karnem` (0026) yazılırken bilerek kaydedilmişti: *"sınıf mevcudu,
ortalaması GİTMİYOR — bir çocuğa 'sınıfın neresindesin' demek bu ekranın
işi değil."*

**O nöbetçi bu turu engellemedi ve bunu abartmamak gerek:**
`kendi_karnem_testleri.sql` 3c *Konularım* karnesini koruyor, bu tur ise
**ödev sonuç ekranına** dokunuyor — ayrı bir yüzey. Hiçbir test
kırılmadı. "Kod buna izin vermiyordu" demek yanlış olurdu.

Değişen gerçek şu: ürün artık iki yöne bakıyor. `veli_paneli`'de
"sınıf ortalaması buraya da eklenmiyor" diyen yorum artık doğru
değildi; **silinmedi, düzeltildi** — eski hâli ve neden değiştiği
dosyada duruyor.

### Alt sınır YOK — ölçüldü, bildirildi, gerekmediğine karar verildi

Öğretmene şu risk somut sayılarla bildirildi:

> 9A'da ödevi iki kişi teslim etti, süre doldu, ortalama 70 görünüyor.
> Kendi puanının 80 olduğunu bilen öğrenci, arkadaşının notunun **tam
> 60** olduğunu hesaplar.

Cevabı: *"Alt sınıra gerek yok."* Karar onun ve uygulandı.

Sessiz kalınmadı: hem migration başlığında hem burada, "düşünülmedi"
değil **karar verildi** diye duruyor. Geri dönülecek yer belli —
`v_sinif_adet` zaten hesaplanıyor, tek bir `if` yeter. Ayrıca
`odev_kiyasi_testleri.sql` **3. grup** bunun sessizce geri alınmasını
engelliyor: biri "güvenli olsun" diye eşik eklerse test kırmızı yanar
ve karar yeniden öğretmene sorulur.

### "Veriliş tarihi" diye bir alan yok

Öğretmen `son_tarih` yerine **veriliş tarihini** seçti. Ölçüldü:
`odevler.yayinda` yalnız bir bayrak, yayına alma **zamanı** hiçbir yerde
tutulmuyor. Elimizdeki tek tarih `created_at` — ödevin *oluşturulduğu*
an. Sonuçları:

- Tek seferde 9A+9B+9C seçilirse üç kopya aynı anda oluşur → eşleşir.
- 9A pazartesi, 9B salı oluşturulduysa **eşleşmezler**; seviye satırı
  hiç çizilmez.
- Taslak pazartesi açılıp perşembe yayınlandıysa tarih **pazartesi**.

`grup_id` (0030) kullanılmadı: öğretmenin kuralı birlikte oluşturulan
kopyaları zaten kapsıyor. **Bilinen sınır:** bir kopyanın başlığı
sonradan düzenlenirse gruptan düşer.

### Hesap tek yerde, çünkü ayrışma burada SESSİZ olurdu

İki yüzey aynı sayıyı gösteriyor ama **farklı yollardan**: öğrenci
`odev_kiyasi` ucundan, veli `veli_paneli` satırının içinden (veliye ödev
kimliği gitmiyor, `VeliOdevi`'de `id` yok — kimlikle ayrı çağrı
yapamıyor).

Hesap `_odev_kiyasi`'de tek yerde. 0030'un dersinin aynısı, ama buradaki
ayrışma daha sinsi olurdu: kimse çökmez, yalnız **veliye ve öğrenciye
farklı iki sayı** gider. 14. grup ikisinin eşit olduğunu ölçüyor ve
kusur provasında ısırdı.

`veli_paneli` gövdesi 0034'ten **birebir kopyalandı**, ezberden
yazılmadı (0016 ve 0029'un dersi); diff ölçüldü: tek alan eklendi, bir
yorum düzeltildi, başka satır değişmedi.

### Sayılar hüküm kurmuyor

Ekran üç sayıyı yan yana koyuyor: `Puanın 80 · 9A ortalaması 65 ·
9. sınıflar 61,4`. **"Üstündesin" yazmıyor.**

Öğretmenin isteği "üstünde mi altında mı görebilsin" idi; ekran bunu
karşılaştırılabilir sayılarla veriyor. Cümle kurulunca ölçüm bir hükme
dönüşür ve bir tur önce üründen temizlediğimiz yargı dili geri gelirdi.
`odev-kiyasi-metni.test.ts` hem `urun-dili` nöbetçisini hem "üstünde /
altında / geride" kelimelerini tarıyor.

### Tarayıcı denetiminde bir ölü ölçüm daha yakalandı

"Süre dolmadan kart çizilmiyor" ölçümü `'Bu ödevde durum'` arıyordu ama
başlık CSS'te `uppercase`: `innerText` **BÜYÜK HARF** döndürüyor, aranan
dize metinde hiçbir zaman o hâliyle yoktu. Kart çizilse bile yeşil
kalırdı. Türkçe küçük harfe indirilerek onarıldı.

Aynı grupta ikinci bir eksik de kusur provasıyla çıktı: `durum` kapısını
silmek denetimi **kırmıyordu**, çünkü taklit yanıtta `sinif` alanı hiç
yoktu ve kart "sayı yok" diye zaten çizilmiyordu. Sayıları **dolu** olan
bir `sure_dolmadi` yanıtı eklendi; artık kapı ölçülüyor. Bugün sunucu
böyle bir yanıt üretmiyor ama ölçüm sözleşmeyi kilitliyor.

### Prova ısırmayınca önce HARNESS'e bakıldı

İki UI provası ilk çalıştırmada ısırmadı. "Ölçüm ölü" demeden önce
kusurun gerçekten yerleştiği ve **yapının başarılı olduğu** ölçüldü —
ve biri yapının patlamasından kaynaklanıyordu: `npm run build`
başarısızken denetim **eski paketi** ölçüyor ve her zaman yeşil çıkıyor.
O prova aslında bir nöbetçi buldu: kusuru **tip sistemi** yakalıyor,
yayına çıkamıyor.

### Teslim sayısı kaldırıldı — ekrandan VE yanıttan

İlk sürümde her satırın yanında "(24 teslimden)" yazıyordu. Öğretmenin
kararı: *"Teslim sayısı veliye ya da öğrenciye gösterilmesin."*

**Ekrandan gizlemek yetmedi, sayı sunucu yanıtından da çıktı.** Bu
deponun kuralı (Part XXI): göstermediğini göndermezsin. Yanıtta dursa
tarayıcının geliştirici araçlarını açan herkes okurdu; "ekranda yok"
ile "kimse göremez" aynı şey değil. Ödeme bilgisinde ve cevap
anahtarında verilen kararın aynısı.

`v_sinif_adet` ve `v_seviye_adet` **hesaplanmaya devam ediyor**, yalnız
dışarı çıkmıyor: alt sınır kararı bir gün değişirse dönülecek yer belli
kalsın diye.

İki ayrı nöbetçi kuruldu ve ikisi de kusur provasında ısırdı:
`odev_kiyasi_testleri.sql` **15. grup** alanın yanıtta bulunmadığını
(`?` ile, değerine değil **varlığına** bakarak) ölçüyor; tarayıcı
denetimi hem öğrenci hem veli ekranında "teslim" geçmediğini arıyor.

Bu sırada **ölü bir alan** da çıktı: `ortalamaYok: 'Teslim yok'` hiçbir
yerde kullanılmıyordu (kart ortalama yoksa zaten çizilmiyor). Metnin
tamamını tarayan yeni test onu yakaladı ve alan silindi.

## Mesajlar sekmesi — Kodlar Ayarlar'a taşındı (0048)

Öğretmenin isteği tek cümleydi: *"Kodlar sekmesi ayarlar sekmesinin
içinde olsun. Kodlar sekmesi yerine mesajlar gelsin ve en son
mesajlaşılan öğrenciler en üstte çıksın ve sınıflarına göre kategorize
olsun."*

### Dört karar

| Soru | Karar |
| --- | --- |
| Hangi kanal | **İkisi de, ayrı bölümde** — üstte `[Öğrenciler\|Veliler]` düğmeleri |
| Sıralama | **Sınıflar da tazeliğe göre** — en son yazışılan sınıf en üstte |
| Kimler listede | **Yalnız yazışması olanlar**; yenisi arama kutusundan başlıyor |
| Eski kapılar | **Kalksın, tek kapı Mesajlar** |

### "Ayarlar sekme değil" sınırı bu turda kendiliğinden çözüldü

Öğretmen "ayarlar sekmesi" dedi ama **Ayarlar sekme değil**, yan menünün
altındaki bir bağlantı. Sebebi kodda yazılı ve ölçülmüştü: *"yedincisi
360 px'de alt çubuğa sığmıyor."* İstediği düzen o sınırı zaten
çözüyordu — Kodlar sekmeden çıkıp Ayarlar sayfasına girdi, yerine
Mesajlar geldi. **Sekme sayısı altı kaldı** ve `mesajlar-denetimi` 1.
grubu bunu her koşuda sayıyor.

Kodlar **silinmedi, taşındı**: rota (`/ogretmen/kodlar`) ve ekranın
kendisi aynı; Ayarlar'a yalnız bir kart ve "Kodları aç" düğmesi eklendi.
Kod dağıtmak yılda bir yapılan bir iş, mesajlaşma her gün.

### Veliler sekmesi boşalmadı — ölçüldü, varsayılmadı

"Tek kapı" kararı Veliler sekmesini boşaltacak gibi duruyordu: dosyanın
başlığında yazan iki işi de mesajlaşmaydı. Ama `sinif_velileri` ucu
**`onam_var`** ve **`veli_kodu_var`** da döndürüyor ve onam belgesi
ekranı orada. Sekme *veli yönetimi* olarak duruyor; yalnız yazışma
girişi çıktı. Dosya başlığındaki artık doğru olmayan yorum **silinmedi,
düzeltildi** — eski hâli ve neden değiştiği dosyada duruyor (0047'de
`veli_paneli`'de yapılanın aynısı).

### 0025'in kararı bu turda ÖĞRETMEN TARAFINDAN değişti

0025'te yazışmalar öğretmenin kendi isteğiyle Öğrenciler sekmesine
konmuştu: *"Öğretmen girişinde öğrenci ile mesajlaşma bölümünü
öğrenciler kısmına ekle."* Bu turda o karar değişti. Kod bunu
gizlemiyor: kaldırılan bölümün yerinde eski kararı, kimin değiştirdiğini
ve neyin taşındığını anlatan bir yorum bloğu duruyor. Bir yıl sonra
"burada neden mesajlaşma yok" diye bakan biri, hiç olmadığını değil,
**taşındığını** görsün.

`okunmamis_mesaj` rozeti de Öğrenciler'den kalktı ve yalnız Mesajlar'da
kaldı: basan öğretmeni mesaj bulamayacağı bir ekrana yollayan bir sayı
rozet değil, tuzak olurdu.

### Uç sıfırdan yazılmadı — `ogrenci_yazismalari` genelleştirildi

`yazisma_listesi` (0048) yeni bir hesap değil. `ogrenci_yazismalari`
(0025) `son_mesaj` ve `okunmamis`'ı tam olarak gereken biçimde
hesaplıyordu; alt sorgular oradan birebir alındı. Değişen üç şey: `kanal`
artık parametre, süzgeç "cevapsız" yerine "en az bir mesaj var", çıktı
sınıfa göre gruplu.

İkinci bir hesap yazmak 0030'un dersini tekrarlardı: iki yol bir gün
ayrışır ve öğretmen aynı öğrenci için iki farklı "okunmamış" sayısı
görür. İkisinin aynı sayıyı verdiği `yazisma_listesi_testleri.sql` 11.
grupta ayrıca ölçülüyor.

Sıra **sunucudan geliyor ve arayüzde yeniden sıralanmıyor.** İkinci bir
`sort` yazmak iki yerin bir gün ayrışması demekti — ve ekranda görünen
sıra sessizce yanlış olurdu. `mesajlar-denetimi` 3. grubu sırayı
**DOM'dan** okuyor, sunucudan gelen yanıttan değil; taklit veri zaten
sıralı gönderiliyor ki yanlış bir sıra çıkarsa suçlu tek olsun: arayüz.

### Bu turda çıkan iki tuzak — ikisi de ölçerek bulundu

**1. `now()` bir işlem boyunca DONUK.** 6c grubu (meslektaşın yazışması
okunmamış sayılmamalı) kusur provasında ısırmadı. Nedeni düşünerek değil
**satırlara bakarak** bulundu: `okundu.zaman` ile mesajın `created_at`'i
**birebir aynıydı**, çünkü tek bir `do` bloğundaki bütün `now()`
çağrıları aynı damgayı veriyor. Testin "sonra yazılmış mesaj"a ihtiyacı
olduğu yerde `clock_timestamp()` kullanıldı.

Aynı grupta **yanıltıcı bir pozitif kontrol** de kayda geçti: meslektaşın
hiç okuma işareti yok, yani karşılaştırma `-infinity` ile yapılıyor ve
o satır her hâlükârda sayılıyordu — "çalışıyor" görüntüsü veren ama
hiçbir şey kanıtlamayan bir ölçüm.

**2. Yorumun içindeki `$$` dolar-tırnaklı bloğu kapatıyor.** Yukarıdaki
tuzağı anlatmak için yazdığım yorumda `do $$` geçiyordu ve blok tam
orada bitti; hata mesajı bambaşka bir yeri gösteriyordu. Yorum dolar
işareti kullanmadan yeniden yazıldı.

### Nöbetçiler

- `yazisma_listesi_testleri.sql` — 11 grup; sıra, kanal ayrımı,
  meslektaş süzgeci, arşiv, kapsam, geçersiz kanal (22023), öğrenci/veli
  jetonu (42501) ve `ogrenci_yazismalari` ile eşitlik. Beş kusur provası
  da ısırdı.
- `mesajlar-denetimi.mjs` (23. tarayıcı denetimi) — sekme çubuğu,
  Ayarlar'dan Kodlar, ekrandaki sıra, kanal düğmesi, kapanan eski
  kapılar, arama. İki arayüz kusur provası ısırdı: *Kodlar sekmesi
  çubukta bırakılır* → 1. grup; *Öğrenciler'deki yazışma girişi geri
  konur* → 5. grup.
- `mesaj-listesi-metni.test.ts` — 10 test; göreli zaman **takvim günüyle**
  hesaplanıyor (24 saatle değil) ve "3 dakika önce" gibi ekran
  yenilenmeden eskiyip yalan söylemeye başlayan ifade üretilmiyor.

Denetimin kendi ölçümü de bu turda onarıldı: sekme etiketlerini sayarken
yan menü ile alt çubuk **ikisi birden DOM'da** olduğu için 12 sekme
sayılıyordu, ayrıca rozetin rakamı etikete yapışıyordu (`Mesajlar3`).
Ölçüm tek bir `nav`'a daraltıldı ve rakamlar etiketten ayıklandı.

### Bir cümlenin sessizce kaybolmasını başka bir denetim engelledi

Tur bitmek üzereyken `kabuk-denetimi.mjs` kırmızı yandı ve **haklıydı.**

Veliler ekranının açıklaması şuydu: *"Mesajlar uygulama içinde gider;
veli kendi koduyla girer, kendi panelinde okur. Öğrenci bu yazışmayı
görmez."* Bu cümle daha önceki bir turda öğretmenin sorusuyla
düzeltilmişti — ekran uzun süre "veli kendi **çocuğunun** panelinde
görür" diyordu, ki bu iki kanalın ayrı olduğu güvencesinin tersini ima
ediyordu; doğru olsaydı gizlilik ihlali olurdu. Düzeltildikten sonra
sessizce geri gelmesin diye **bir denetime bağlanmıştı.**

0048'de yazışma girişi o ekrandan kalkınca ben cümleyi de sildim. Nöbetçi
tam bunun için vardı.

Cümle **silinmedi, taşındı**: mesajlaşmayı anlatan bir satırın yeri
mesajlaşmanın yapıldığı ekran. Şimdi Mesajlar sekmesinde, seçili kanala
göre yazıyor (`KANAL_NOTU`, `mesaj-listesi-metni.ts`) ve öğrenci kanalına
da simetriği kondu — 0025'in bütün kararı iki yazışmanın birbirini
görmemesiydi, öğretmen kime yazdığını ekranda okuyabilmeli.

Ölçüm de taşındı ve **zayıflatılmadı**: iki iddia da duruyor (doğru cümle
var, eski yanlış cümle yok) ve taşındıktan sonra kusur provasıyla
ısırdığı doğrulandı. Ayrıca metnin kendisi React'siz iki testle
kilitlendi.

Kaydı düşülen ders: **bir turun kaldırdığı şey, başka bir turun
kilitlediği şey olabilir.** Ekran kaldırmak yalnız kodu değil, o koda
bağlı güvenceleri de gözden geçirmeyi gerektiriyor.

## Tanıtım metninde üç cümle (yeni SQL yok)

Öğretmen tanıtım sayfasında üç cümleyi güncelletti. Üçü de daha önce
**birebir kilitlenmiş** cümlelerdi; yani metni değiştirmek tek başına
yetmiyordu, nöbetçileri de birlikte taşımak gerekti.

### Değişenler

| Nerede | Eski | Yeni |
| --- | --- | --- |
| 1. paragrafın sonu | "…karşılaştığı **doğrudan** ihtiyaçlara yanıt vermek üzere **sıfırdan** tasarlandı." | "…karşılaştığı ihtiyaçlara yanıt vermek üzere tasarlandı." |
| 3. paragraf | "sabit bir **ürün** olarak tasarlanmadı" | "sabit bir **yazılım** olarak tasarlanmadı" |
| Slogan | "**8'in** kesintisiz akışı, öğrenmenin bitmeyen doğası…" | "**SEKİZ'in** kesintisiz akışı, öğrenmenin bitmeyen doğası…" |

### Daha önceki bir kaydın artık doğru olmayan yanı

Slogan sayfaya girerken şu kaydedilmişti: *"Öğretmen brief'in iki
cümlesini aynen istedi… kurulu ve ölçülen hâli korunuyor."* O kayıt
kendi turunda doğruydu; **bu turda öğretmen cümlenin başını değiştirdi.**
Kayıt silinmedi, üstüne yazıldı — hem kaynak dosyada hem burada. Bir yıl
sonra bakan biri rakamın hiç olmadığını değil, **kaldırıldığını**
görsün.

Buna bağlı ikinci bir kayıt da eskidi: ölçüm listesinden
`8 → sonsuzluk bağı 8 RAKAMI üzerinden kuruluyor` kaldırılırken gerekçe
*"vurgu cümlesindeki '8'in kesintisiz akışı' zaten ayrı bir ölçümle
kilitli"* diye yazılmıştı. O cümlede artık rakam yok. Ölçüm zaten
kaldırılmıştı, yani kırılan bir şey yok; ama gerekçe artık geçerli
değil ve öyle duruyor diye sanılmasın.

Şekil yasakları (`8 şeklinden`, `yan yat`, `sonsuzluk işareti`)
**olduğu gibi yürürlükte** — bu tur hiçbirini gevşetmedi.

### Üç kilit de iki yönlü yapıldı

Cümleleri değiştirirken yalnız yenisini aramak yetmezdi: eski hâl bir
gün sessizce geri gelebilir. Bu yüzden her biri çift ölçüldü.

- 1. paragraf: yeni cümle **var** ve "doğrudan" ile "sıfırdan" **geri
  gelmemiş**
- Slogan: yeni hâli sayfada **tam bir kez** ve eski başı **hiç yok**

İkincisi önemliydi: biri eski satırı yenisinin *yanına* koyarsa sayaç
yine 1 der ve sayfada iki slogan birden durur. Tek yönlü kilit tam
burada sessiz kalırdı.

Geri alma kanıtına üç yeni yama eklendi ve üçü de ısırdı; betik bu turdan
sonra **41 yamanın 41'ini** yakalıyor. Tanıtım denetimi 143 ölçümle
kusursuz.

## Canlı hata: "Bu bölüm yüklenemedi" (0049)

Öğretmen bildirdi: **Veliler → 9A** dediğinde ekran
`more than one row returned by a subquery used as an expression` (21000)
verdi.

### Sebep — tahmin edilmedi, yerelde birebir üretildi

`okundu` tablosunun anahtarı `(ogrenci_id, rol, kanal, ogretmen_id)`.
Yani bir öğrenci için aynı rolde birden çok okuma işareti olabilir. Oysa
`sinif_velileri` işareti yalnız `rol = 'ogretmen'` ile arıyordu — tek
değer bekleyen bir alt sorgu, iki satır.

Kanal ayrımı **0025**'te gelmişti ve o turda okuyan uçların hepsi
güncellenmişti; **bu biri atlanmıştı.** Hata bir yıl uyudu çünkü ikinci
satırın oluşması için öğretmenin aynı öğrencinin öğrenci kanalını da
açması gerekiyordu ve o yazışma başka bir sekmenin içindeydi.

**0048 iki kanalı yan yana iki düğme yaptı.** Öğretmen ikisine de bastı,
ikinci satır oluştu, uyuyan hata uyandı. Kaydı açıkça duruyor: **0048 bu
hatayı yaratmadı ama erişilir kıldı.**

### Ararken ikinci bir tuzak çıktı — ve o daha kötüydü

"Başka nerede var" diye kataloğu tarayınca üç uç daha işaretlendi:
`ogrenci_odevleri`, `ogrenci_mesajlari`, `veli_paneli`. İlk bakışta yanlış
alarm gibiydi — hepsi `kanal` süzüyordu. Ama `okundu_isaretle` satırı
öğrencinin **o anki** öğretmeniyle yazıyor. Sınıf başka bir öğretmene
devredilirse ikinci satır doğuyor.

Ölçüldü: sınıf devredildikten sonra **öğrencinin kendi panosu ve kendi
mesajları da 21000 ile patlıyordu.** Henüz yaşanmamıştı; yola çıkmıştı.

### Onarım — iki taraf, iki farklı doğru cevap

| Taraf | Sorun | Cevap |
| --- | --- | --- |
| Öğretmen | işaret gerçekten öğretmene ve kanala ait | süzgeci tamamla (dört sütun) |
| Öğrenci/veli | `ogretmen_id` oradaki işarette anlamsız | **kısmi tekil dizin** — çok satır imkânsız |

İkinci satır için üç sorguyu tek tek düzeltmek de mümkündü. **Yapılmadı**,
çünkü o yine unutulabilir bir çözümdü: bu hatanın bir yıl saklanabilmesinin
sebebi tam olarak sorgulara güvenilmesiydi. `okundu_kisi_tek` kısmi tekil
dizini, hangi sorgunun nasıl yazıldığından bağımsız olarak çift satırı
veritabanı düzeyinde imkânsız kılıyor. **Metin süzgeci bir alışkanlıktır,
kısıt bir kanıttır.**

Kısıt bilerek DAR: yalnız `rol <> 'ogretmen'`. Öğretmen rolünde satırın
öğretmen başına ayrı olması doğru — meslektaşımın okuması benim okumam
değil. Testin 10. grubu kısıtın fazla genişlemediğini ayrıca ölçüyor.

### Bir sayı da düzeldi — çökmeyen yalan

Aynı ekranda `mesaj_sayisi` ve `son_mesaj` hiçbir kanal ya da öğretmen
süzgeci taşımıyordu. Liste "4 mesaj" derken tıklayınca açılan yazışmada
2 mesaj görünebiliyordu: öğrenci kanalındaki ve meslektaşın yazdığı
mesajlar sayıya karışıyordu. `mesajlar_ogretmen`'in süzgeçleriyle
birebir eşitlendi.

Bu, istenmemiş bir davranış değişikliği değil — ekranın söylediğiyle
yaptığı arasındaki farkın kapatılması. Testin 2. grubu artık iki ucu
karşılaştırarak ölçüyor; sabit bir rakam değil, **eşitlik** iddia ediyor.

### Kusur provaları — üçü de ısırdı, kanıtıyla

| Prova | Kırılan |
| --- | --- |
| Öğretmen süzgeci geri alınır | `more than one row returned by a subquery` — canlı hatanın kendisi |
| `okundu_kisi_tek` düşürülür | `9a: okundu_kisi_tek dizini yok` |
| Mesaj süzgeçleri kaybolur | `2: listedeki sayı 4 ile yazışmadaki 2 tutmuyor` |

### Provanın kendisi de bir kez ölü çıktı

İlk koşum takımı üç provanın üçüne de "ısırmadı" dedi. Ölçüm ölüydü:
zincir çıktısında `^ERROR|GRUP GEÇTİ` arayıp `head -2` alıyordum ve ilk
iki eşleşme 0049'dan çok önceki dosyaların "GEÇTİ" satırlarıydı.

Kural bir kez daha işledi: **prova ısırmadığında önce provaya bak.**
Takım, kusuru kurulu veritabanına uygulayıp yalnız 0049 testini koşacak
şekilde yeniden yazıldı; artık kırılan grubun kendi satırını gösteriyor.

### Açık kalan, bilerek

`sinif_velileri` artık yalnız bu öğretmenin veli yazışmasını sayıyor.
`veliler_listesi` (sınıf listesi ekranı) hâlâ `ogretmen_id` süzmüyor;
bugün tek öğretmen olduğu için ikisi aynı sayıyı veriyor. Ayrı bir tur
işi ve buraya yazıldı ki unutulmasın.

## Canlı hata: öğretmene atanan sınıflar ekranda görünmüyordu (0050)

Öğretmen bildirdi: *"Sistemdeki öğretmenlerin sınıfları sekmesine
tıkladığımda o öğretmenlere tanımladığım sınıflar gözükmüyor."*

### Hata üç parçaydı ve üçüncüsü bildirilenden ağırdı

1. `ogretmenler_listesi` yalnız **`sinif_sayisi`** döndürüyordu — bir
   sayı. Ekranın kutucukları işaretleyecek **kimlik verisi hiç yoktu.**
2. Arayüz pencereyi açarken seçimi doldurmuyordu (dolduracak veri
   olmadığı için dolduramıyordu da).
3. `ogretmen_sinif_ata` listeyi **değiştiriyor** (`delete` + `insert`).

Üçü birleşince ekran yalnız "göstermiyor" değildi: pencereyi açıp hiçbir
şey işaretlemeden **"Kaydet" demek o öğretmenin bütün sınıflarını
siliyordu.** Pencerenin kendi cümlesi bunu zaten söylüyordu —
*"İşaretlenmeyen sınıflar listesinden düşer"* — ama hepsi işaretsiz
açıldığı için o cümle bir uyarı değil, bir tuzaktı.

Öğretmene önce bu söylendi ve "o pencerede Kaydet'e basmayın" denildi;
veri kaybı olup olmadığını satırdaki **"N sınıf"** sayısından kontrol
edebileceği anlatıldı — o sayı veritabanından geliyor, penceredeki
kutucuklardan değil.

### Onarım

- **Sunucu:** uç artık `sinif_idler` de döndürüyor. `sinif_sayisi`
  kaldırılmadı ama **aynı kaynaktan** türetiliyor; iki ayrı `count`
  bırakmak 0030'un dersini tekrarlardı (liste "3 sınıf" derken pencerede
  iki işaret).
- **Arayüz:** pencere mevcut atamayla açılıyor; hiçbir şey işaretli
  değilken kaydetmek **ayrı bir onay** istiyor. Onay yalnız kaybedilecek
  bir şey varken çıkıyor — sınıfı olmayan öğretmende soru sormak gürültü
  olurdu.

Boş listeyle kaydetmek hâlâ **mümkün**: meşru bir işlem. Değişen şey
kazara yapılamaması. SQL testinin 5. grubu bu davranışı kayda geçiriyor,
yani onay bir gün kaldırılırsa neyin korunduğu yazılı kalıyor.

### Neden bir yıl sessiz kaldı — ve asıl ders

**Bu ekranın hiçbir tarayıcı denetimi yoktu.** Sunucu doğru veriyi
tutuyordu, SQL testleri yeşildi; yalnız ekran onu göstermiyordu. Hiçbir
ölçüm "ekranda ne görünüyor" diye sormuyordu.

`ogretmen-siniflari-denetimi.mjs` (24. denetim) bu yüzden yazıldı. En
önemli ölçümü ekranda görünen bir şey değil: **sunucuya giden istek.**
"Onay verilmeden `ogretmen_sinif_ata` çağrılmadı" iddiası, ekranda bir
şeyin olup olmadığına değil, **ne gönderildiğine** bakıyor.

### Denetimin kendisi iki kez ölü çıktı

1. `getByRole('button', {name:'Vazgeç'})` "strict mode violation" verdi:
   bu depoda `Dialog` native `<dialog>` üzerine kurulu ve **kapalı
   diyaloglar DOM'da kalıyor**. Seçiciler `dialog[open]`'a daraltıldı.
2. Satır bulucu `find` kullanıyordu; `find` belgedeki **ilk** eşleşmeyi
   döndürüyor, o da bütün listeyi saran en dış kapsayıcı. Üç grup birden
   kırmızı yandı ve suçlu koddaymış gibi göründü. Doğrusu: adı içeren
   elemanlardan **en az torunu olanı**.

Ayrıca bir iddia **ölçülemez** olduğu için değiştirildi: "sahip satırında
düğme yok" ölçümü, satır bulunamadığında bir üst kapsayıcıyı buluyordu.
Sayılabilir bir şeye çevrildi: sayfadaki "Sınıfları" düğmesi sayısı
**tam iki** (üç öğretmenin biri sahip).

### Ölçemediğim bir satırı sildim

Arayüzde pencereyi kapatırken seçimi sıfırlayan bir satır yazmıştım.
Kusur provasında **ısırmadı**: pencere her açılışta zaten yeniden
dolduruluyor, yani o satırın değiştirdiği hiçbir davranış yoktu.
Bırakmak yerine sildim — hiçbir ölçümün kıramadığı bir satır güvence
değil, süstür.

## Öğrenciler sekmesi: sınıf kutusu, ortalama ve en eksik konu (0051)

Öğretmenin isteği: *"Öğrenciler sekmesini tıkladığım zaman sınıflar
kategorize olmuş bir şekilde çıksın… sınıflara tıkladığım zaman
öğrencilerin listesi çıksın. Sınıf listesine göre listesi çıksın. Ve
bireysel olarak ödev ortalamaları öğrenci isimlerinin karşısında yazsın.
Aynı zamanda en çok eksik olduğu konunun adı da yazsın."*

### Ölçüldü: isteğin yarısı zaten vardı

`siniflar_listesi` sınıfları öğrenci sayısıyla zaten döndürüyordu ve
sınıf seçilince liste zaten okul numarasına göre sıralanıyordu (0044).
**Yeni uç yalnız iki sütun için yazıldı:** ortalama ve en eksik konu.
Sınıf kutusu için sunucuya hiç dokunulmadı.

### Öğretmenin dört kararı

| Soru | Karar |
| --- | --- |
| Ortalama | **Süresi geçeni 0 say**; süresi devam eden ödev hesaba girmez |
| En eksik konu | **Yanlış + boş sayısı en yüksek** konu |
| Alt sınır | **En az 5 soru** çözülmüş konular aday |
| Eski düzen | **Arama kalsın**, sınıf kutusu üstte |

### Beşinci karar bana aitti ve gerekçesi onun dil kuralı

**Hiç yanlışı olmayan öğrenciye konu yazılmıyor.** Bütün soruları doğru
yapmış bir çocuğun karşısına *"en eksik konu: Türev"* yazmak, olmayan bir
eksiği isimlendirmek olurdu — **ÖĞRENCİYİ ETİKETLEME**. Kodda
`(toplam - dogru) > 0` koşulu bunu engelliyor, testin 6. grubu ölçüyor.

### Konu ölçütü tek kaynaktan — ama iki ekran aynı cümleyi kurmuyor

`_konu_analizi` yardımcısı ve süzgeçler `konu_karnesi` (0023) ile birebir
aynı. **İkinci bir ölçüt yazılmadı** (0030'un dersi).

Ama ikisi aynı şeyi söylemiyor ve bu bilinçli: `konu_karnesi` **alt
sınırsız** — orada "Integral: 3 soruda 3 yanlış" satırını görmek işe
yarıyor. Özet ekranı tek bir ad yazıyor ve öğretmenin kararıyla 5 soru
alt sınırı var.

**Test bunu yakaladı.** İlk yazımda iddia "iki ucun ilk konusu aynı"
idi ve haklı olarak kırıldı: karne "Integral" diyordu, özet "Turev".
İddia düzeltildi — özetin konusu, karnenin **alt sınırı geçen** ilk
konusu olmalı. Böylece iki uç aynı veriyi ve aynı sıralamayı kullanmaya
devam ediyor, yalnız özet listeyi daha erken kesiyor.

### Boş konu sütununda cümle yok, tire var

Sütunun boş kalmasının **iki ayrı sebebi** var ve ekran ikisini ayırt
edemiyor: (a) 5 soruluk birikimi olan konusu yok, (b) yanlışı yok.
"Yeterli veri yok" demek (b) için yanlış, "eksik yok" demek (a) için
yanlış olurdu. Tire hiçbir şey iddia etmiyor ve listenin altındaki
açıklama iki sebebi birden söylüyor.

### Üç görünüm birbirini dışlıyor — ve bunun teknik bir sebebi var

`useVeri` çağrıyı **atlayamıyor**: hook mount edildiği anda isteği
gönderiyor. Hook'lar ebeveynde kalsaydı, sınıf kutusuna bakarken bile
iki uç birden çağrılırdı. Bu yüzden arama sonuçları ve sınıf özeti ayrı
bileşenlere alındı — `Mesajlar.tsx`'in (0048) kullandığı desenin aynısı.

Denetim bunu ayrıca ölçüyor: *"sınıf kutusundayken öğrenci listesi
çağrılmıyor (0)"*.

### Sıralama güvencesi taşındı, kaybolmadı

`ogrenci-sirasi-denetimi` 2. ve 3. grubu eski akışı ölçüyordu (açılır
sınıf süzgeci). Öğretmenin bildirdiği eski kusur oradaydı: *9A seçiliyken
liste ada göre geliyordu.*

Güvence aynen duruyor, yeri değişti: sıralama artık `sinif_ogrenci_ozeti`
işi (sunucuda, okul numarasına göre) ve denetim ekranın onu
**bozmadığını** ölçüyor. Arama tarafındaki "ada göre" güvencesi de
silinmedi, arama akışına taşındı.

### Üç ölçüm bu turda da ölü çıktı

1. **Test iki kez koşamıyordu.** `calistir.sh` her koşuda sıfır bir
   veritabanı kurduğu için hiç fark edilmemişti. Kusur provalarında
   ortaya çıktı: test arka arkaya koşunca sınıfta ödev ve öğrenci
   birikiyor, Zeynep'in ortalaması 25,00 yerine 12,50 çıkıyor ve **üç
   prova birden** "başka grup kırıldı" diyordu. Test artık dünyasını
   önce temizliyor; iki kez üst üste koşulduğu ayrıca doğrulandı.
2. **Tarayıcı denetimi arama kutusunu temizlemiyordu.** `goto` aynı
   adrese gidince HashRouter bileşeni yeniden kurmuyor; önceki gruptan
   kalan arama duruyor ve arama varken sınıf kutusu hiç çizilmiyor.
   Grup "düğme bulunamadı" diye kırmızı yandı — kusur üründe değil
   ölçümdeydi.
3. **XSS denetiminin POZİTİF KONTROLÜ sessizce ölmüştü.**
   `guvenlik-denetimi` "Öğretmen · öğrenci listesi (addaki yük)"
   ekranında `/ogretmen/ogrenciler`e gidip yükün METİN olarak
   göründüğünü sayıyor. Sekme artık sınıf kutusuyla açıldığı için
   öğrenci satırı hiç çizilmiyordu: ölçüm `0/1` verdi. Asıl tehlike
   kırmızı yanması değil — yük hiç çizilmeseydi yanındaki üç negatif
   iddia (`alert() çalışmadı`, `__xss set edilmedi`, `düğüm oluşmadı`)
   da **hiçbir şey kanıtlamadan yeşil kalırdı.** Denetime ölçümden önce
   çalışan bir hazırlık adımı eklendi; artık sınıfa girip satırı
   çizdiriyor ve `sinif_ogrenci_ozeti` de sahte sunucuda yükü taşıyor.

### Kusur provaları — beşi de ısırdı

| Prova | Kırılan |
| --- | --- |
| Gönderilmeyen ödev hesaba girmiyor | `1a: ortalama 50.00, 25.00 olmalı` |
| Süre kapısı kalkıyor | `1a: ortalama 16.67, 25.00 olmalı` |
| Alt sınır kalkıyor | `4a: en eksik konu Integral, Turev olmalı` |
| Sıralama ada göre | `7: sıra {Ali, Berk, Zeynep}` |
| Yanlışı olmayana da konu | `6a: hiç yanlışı olmayan öğrenciye konu yazıldı` |

---

## Kodlar Öğrenciler sekmesinden kalktı, yenileme Kodlar ekranına taşındı

Öğretmenin isteği: *"Öğrenciler sekmesinin içinde kodlara gerek yok."*

Öğrenciler sekmesindeki her satırın sağında bir **Kodlar** düğmesi
duruyordu. Kodların kendi ekranı 0048'de Ayarlar'a taşınmıştı
(**Ayarlar → Giriş kodları → "Kodları aç"**), yani bu düğme aynı şeye
giden ikinci bir yoldu. Kalktı.

### Silinen düğme yalnız düğme değildi

Düğmeyi silmeden önce ölçtük: **`kod_yenile` (0045) ucunu çağıran tek
ekran orasıydı.** Kodlar ekranı kodu gösteriyordu ama yenilemiyordu. Yani
düğmeyi çıkarıp başka bir şey yapmasaydık, *"kod sızdı, iptal et"*
yeteneği öğretmenin elinden tamamen çıkacaktı — sessizce, hiçbir
ölçüm kırılmadan görünmeyecek şekilde değil: 24 denetimden biri
(`kod-yenile-denetimi`) tam o düğmeden giriyordu ve ölçülemez hâle
gelecekti.

Yenileme **silinmedi, taşındı**: artık Kodlar ekranında, açık olan
öğrencinin kod kutularının yanında. Yerin burası olmasının sebebi şu:
yenileme kodu okumadan yapılamaz. Hangi kodun iptal edildiğini görmeden
basılan bir düğme, öğretmenin elindeki fişin ölü olup olmadığını
bilmemesi demekti. 0018'in "aynı anda tek öğrenci" kuralı bozulmuyor —
yenileme zaten açık olan öğrencinin kutusunu tazeliyor.

Öğrencinin/velinin kendi kodunu yenilemesi ayrı bir uç
(`kendi_kodumu_yenile`, 0046) ve ona dokunulmadı.

### Ekleme sonrası kod diyaloğu istisna ve kalıyor

Öğrenci eklendiğinde kodların açıldığı pencere duruyor. O bir kod
listesi değil, `ogrenci_ekle`nin **döndürdüğü sonuç**: sunucu kodu bir kez
üretip veriyor, orada göstermeseydik öğretmenin onu alabileceği başka bir
an olmazdı. Pencere artık öğrenci kimliği de tutmuyor; içindeki
"Yenile" düğmeleri bu yüzden kendiliğinden düştü. Yerine kodun sonradan
nereden bulunacağını söyleyen tek satır kondu.

### Ölçüm yeni yerine nişanlandı, üstüne bir grup eklendi

`kod-yenile-denetimi.mjs` artık `/ogretmen/kodlar/s9a` üzerinden koşuyor;
dört vaat aynı (onaysız istek yok · yeni kod ekranda, eskisi DOM'da yok ·
öteki rol etkilenmiyor · fiş hatırlatması) ve 360 px ölçümü duruyor.
**6. grup yeni:** Öğrenciler sekmesinde `Kodlar` düğmesi yok, satırlar
gerçekten çizildi (`Çıkar` sayılıyor — pozitif kontrol) ve o sekmede
`ogrenci_kodlari` hiç çağrılmıyor.

### Bu turda bir ölçüm yanlış yere basıyormuş

Denetim taşındıktan sonra 1. grup kırmızı yandı ve suçlu ürün değildi:
`getByRole('button', { name: 'Yenile' })` **adı alt dize olarak**
eşliyor, deneğin adı ise "Yenileme Deneği". Tıklama öğrencinin satır
düğmesine gidiyor, kodlar kapanıyordu. `exact: true` ile bağlandı.

Eski ekranda bu çarpışma görünmüyordu çünkü orada öğrencinin adı bir
düğme değil bir bağlantıydı. Ölçüm taşınınca zeminin de değiştiğinin
kaydı olsun.

### Kusur provaları — üçü de ısırdı

| Prova | Kırılan |
| --- | --- |
| `Kodlar` düğmesi Öğrenciler'e geri konur | `6: "Kodlar" düğmesi yok (1)` |
| Onay kapısı kalkar (doğrudan `kod_yenile`) | `1: onay öncesi kod_yenile isteği YOK` |
| Yenilemeden sonra kutu tazelenmez | `2: yeni öğrenci kodu ekranda` |

Her prova kusurun kaynağa **indiğini** ve derlemenin **geçtiğini** ayrıca
doğrulayan takımla koştu; bu üçü olmadan "ısırmadı" sonucu güvenilmez
(0047 dersi).

### "En eksik konu" açıklaması pedagojik yazıldı

Öğretmenin düzeltmesi: *"'En eksik konular' cümlesini bu şekilde değil de
daha pedagojik yaz."*

İlk sürüm yalnız tirenin ne anlama geldiğini anlatan teknik bir dipnottu
ve satırdaki konunun **ne işe yaradığını** hiç söylemiyordu. Yeni cümle
konuyu bir eksik etiketi değil, bir **başlangıç noktası** olarak koyuyor;
gerçeği de gizlemiyor — yanlışın ve boşun nerede biriktiğini açıkça
söylüyor, çünkü öğretmenin kuralı *"yanlış kelimesini her durumda daha
yumuşak bir ifadeyle değiştirmeye çalışma"* diyor. Emir kipi yok:
"başlanabilir" (Part XXVIII — çıkarım bir öneridir).

**Bir ölçüm ölü doğdu ve düzeltildi.** Yumuşatmaya karşı yazdığım ilk
iddia `toContain('yanlışı')` idi ve provada **ısırmadı**: cümlenin
sonundaki "yanlışı yoktur" onu zaten karşılıyordu, yani ilk yarıyı
"eksikleri" diye yumuşatmak ölçümü hiç kırmıyordu. İddia
`/yanlışı ve boşu/` olarak daraltıldı; prova artık ısırıyor.

| Prova | Kırılan |
| --- | --- |
| Eski teknik cümle geri konur | `açıklama bir sonraki adımı gösteriyor` |
| Cümle emir kipine çevrilir | `açıklama emir kipinde değil` |
| Yanlış kelimesi yumuşatılır | `yanlışın nerede biriktiği söyleniyor` |

---

## Öğrenci çıkarma Ayarlar'ın altına taşındı

Öğretmenin isteği: *"Öğrenci çıkarmak ayarlar içerisinde bir sekmede
olsun."*

`Çıkar` düğmesi Öğrenciler sekmesinde her satırın sağındaydı: geri
alınamaz bir iş, öğretmenin en sık açtığı listenin kenarında duruyordu.
Yeni yeri **Ayarlar → Öğrenci çıkarma** (`/ogretmen/ogrenciler/cikar`).
Kodlar da aynı gerekçeyle 0048'de oraya taşınmıştı: nadir ve kasıtlı
işlerin yeri Ayarlar. Öğrenciler sekmesinin satırlarında artık hiç düğme
yok — ad, ortalama ve konu.

### Neden sınıf sınıf değil, tek aramalı liste

Kodlar ekranı önce sınıf soruyor çünkü kod dağıtmak sınıf sınıf yapılan
bir iş. Çıkarma öyle değil ve daha önemlisi **ölçüldü:** sınıf sınıf
gidilseydi **özel ders öğrencilerine hiç ulaşılamazdı.** Onların
`sinif_id`'si yok, `siniflar_listesi`'nde karşılıkları çıkmıyor ve
`ogrenciler_listesi` sınıf süzgeciyle çağrıldığında listeye girmiyorlar.
Bugün onlara Öğrenciler sekmesindeki arama üzerinden ulaşılıyordu; o
düğme kalkarken yerine konan şey aynı kapsamı taşımak zorundaydı.

Denetimin 5. grubu tam bunu sayıyor: özel ders öğrencisi listede **ve**
ekran hiç `p_sinif_id` göndermiyor. İkincisi olmadan birincisi, sahte
sunucunun cömertliğiyle de yeşil kalabilirdi.

### Ekran söylemesi gerekeni söylüyor

Sunucu **silmiyor**: `ogrenci_pasiflestir` yalnız `aktif = false` yapıyor,
giriş kodlarını siliyor, açık oturumları kapatıyor. Ödevler, gönderimler
ve puanlar duruyor. Ekran bunu hem girişte hem onay penceresinde
söylüyor — ve `ogrenci-cikarma-metni.test.ts` söylediğini ölçüyor.

**Geri alma yolu olmadığı da yazıyor.** Uygulamada bir öğrenciyi yeniden
aktif edecek uç yok (ölçüldü: `set aktif` yalnız `false` yapan iki yerde
geçiyor) ve toplu ekleme yalnız *aktif* öğrencileri eşleştirdiği için
yeniden ekleme yeni bir kayıt açar. Bunu gizlemek, öğretmene geri
alabileceğini düşündürürdü; hata onun değil ürünün olurdu.

### Bir ölçüm yanlış yeri okuyordu

"Çıkarılan öğrenci listeden düştü" ilk yazıldığında
`document.body.innerText`e bakıyordu ve **kırmızı yandı** — ama kusur
üründe değildi: çıkarma bildirimi ("… listeden çıkarıldı.") öğrencinin
adını taşıyor ve ekranda birkaç saniye duruyor. Ölçüm satırı iddia
ediyorsa satırı saymalı; listeye daraltıldı.

### Kusur provaları — dördü de ısırdı

| Prova | Kırılan |
| --- | --- |
| `Çıkar` düğmesi Öğrenciler'e geri konur | `1: sınıf özetinde "Çıkar" yok (2)` |
| Ayarlar kartı yanlış yere götürür | `2: çıkarma ekranına gidildi (…/ogrenciler)` |
| Onay kapısı kalkar | `3: onay öncesi ogrenci_pasiflestir isteği YOK` |
| Sınıf süzgeci konur | `5: özel ders öğrencisi listede` |

İkinci prova ilk hâlinde kartı tümden siliyordu ve **derlemeyi kırdı**
(kullanılmayan sabit kaldı). Derleyicinin yakaladığı bir kusur denetimin
ısırdığını kanıtlamaz; kusur derlenebilir hâle getirildi.

### Açık kalan

- **Geri alma ekranı yok.** Kayıt veritabanında duruyor, yani
  kurtarılabilir bir durum — ama öğretmenin kendi başına yapabileceği bir
  iş değil. Ayrı bir tur.
- `ogrenci_pasiflestir` sunucuda `_yonetici` istiyor; sahip olmayan bir
  öğretmen kartı görüyor ama işlem **42501** ile reddediliyor. Düğme eskiden
  de herkese görünüyordu, davranış değişmedi — ama kartı yalnız sahibe
  göstermek daha dürüst olurdu.

### Pozitif kontrol yanlış çıpaya bağlanmıştı

Bir tur önce `kod-yenile-denetimi`'nin 6. grubuna yazdığım pozitif
kontrol *"satırlar çizildi — 'Çıkar' duruyor"* diyordu. Bu turda o düğme
Ayarlar'a taşınınca grup **kırmızı yandı** ve kusur üründe değildi.

Ders: bir pozitif kontrol, ölçtüğü ekranın **en kalıcı** parçasına
bağlanmalı. "Ekran yüklendi mi" sorusunun cevabı bir düğme olamaz —
düğmeler taşınır. Çıpa artık öğrencinin adı.

---

## 0052 — kaç ödev yapıldı, kaç tanesi yapılmadı · sınıf kutusu aynı ölçüye geldi

Öğretmenin isteği iki parçalı: *"Öğrenciler sekmesinin içindeki sınıflar
kutularının büyüklüğü, sınıflar sekmesindeki sınıflar kutularının
büyüklüğü gibi olsun. … sınıflara tıkladığım zaman öğrencilerin verilen
kaç tane ödevi yaptıklarını, kaç tanesini yapmadıkları, tüm ödev
sayısından aldıkları ortalamayı göstersin."*

### Sınıf kutusu: iki sekme aynı sınıfları iki ayrı boyda gösteriyordu

0051'de Öğrenciler sekmesine küçük etiket düğmeleri koymuştum; Sınıflar
sekmesinde aynı sınıflar `Card` içinde, adı `font-display text-[20px]`
ile duruyor. Izgara ve kart biçimi `Siniflar.tsx`'ten **birebir** alındı
(`grid gap-2 sm:grid-cols-2 lg:grid-cols-3`).

**Ölçüm iki ekranı karşılaştırıyor, sabit bir piksel değerine
bakmıyor.** "44 px" yazsaydık Sınıflar sekmesi bir gün değiştiğinde ölçüm
yeşil kalır ve iki sekme yine ayrışırdı. İddia *aynı* olmalı, *şu kadar*
değil.

### Yapılan / yapılmayan — sunucuda, ekranda çıkarma yok

`sinif_ogrenci_ozeti` iki alan daha döndürüyor: `yapilan` ve
`yapilmayan`. Ekranda `odev_sayisi - yapilan` yazmak bir satırlık işti;
yazılmadı. "Yapılmamış ödev" bir **ürün kavramı** ve tanımı tek yerde
durmalı — süre kapısı bir gün değişirse çıkarma işlemi sessizce yanlış
cevap vermeye devam ederdi (0030'un dersi).

**Sayılan küme ortalamanınkiyle aynı:** yayındaki ve teslim süresi
**dolmuş** ödevler. Süresi devam eden bir ödev "yapılmadı" sayılsaydı,
teslim tarihi gelmemiş bir ödev yüzünden çocuk bugünden eksik görünürdü —
öğretmenin 0051'deki kararının ve dil kuralının (ÖĞRENCİYİ ETİKETLEME)
aynı yöne bakan sonucu. Bunun okunabilirlik faydası da var:

```
yapilan + yapilmayan = odev_sayisi        (ve ortalama o sayı üzerinden)
```

Bu eşitlik testin 9c grubunda her satır için ayrı ayrı ölçülüyor.
Ekran ayrıca kapsamı yazıyla söylüyor — öğretmen "bu hafta verdiğim ödev
neden görünmüyor" diye sormadan cevabı görsün.

**Sıfır alan öğrenci ödevi YAPMIŞ sayılıyor**: sayım puana bakmıyor.
Yaptı, sonucu sıfır çıktı; ikisi ayrı şey.

### Bir ölçüm ölü doğdu, prova söyledi

"Sayım puana baksın" kusuru **ısırmadı**: test dünyasındaki iki
gönderimin ikisi de sıfırdan büyük puan almıştı (90 ve 100), yani
"sıfır alan da yapmıştır" vaadi hiç ölçülmüyordu. Dünyaya sıfır puanlı
bir gönderim eklendi; prova artık ısırıyor.

### Ölçümün kendi yolu da ürünün yolu kadar gerçek olmalı

Sınıf kutusu ölçümü iki kez yanlış yere bastı:

1. Öğrenciler sekmesine `goto` etmek bileşeni yeniden kurmuyor; önceki
   gruptan kalan sınıf seçimi duruyordu ve ölçüm **"9A karnesi — kim ne
   yaptı" düğmesini** yakaladı (ikisi de "9A" ile başlıyor). Çıpaya
   *"ve içinde 'öğrenci' geçiyor"* koşulu eklendi.
2. Yeniden kurulsun diye araya "pano'ya uğra" koydum; pano sahte
   sunucuda boş yanıt alınca ekran tamamen boş kaldı ve ölçüm **hiçbir
   düğme** bulamadı. Sıra değiştirildi: önce Sınıflar, sonra Öğrenciler —
   her geçiş zaten farklı bir rota.

### Kusur provaları — sekizi de ısırdı

| Prova | Kırılan |
| --- | --- |
| `yapilan` gönderime bakmıyor | `9a: Zeynep 2 yaptı / 1 yapmadı` |
| `yapilmayan` gönderime bakmıyor | `9a: Zeynep 1 yaptı / 2 yapmadı` |
| Süre kapısı yalnız `yapilmayan`da kalkıyor | `9a: Zeynep 1 yaptı / 2 yapmadı` |
| Sayım puana bakıyor | `9b: sıfır puan alan Ali 0 yaptı / 1 yapmadı` |
| Sınıf kutusu küçük etikete dönüyor | `3b: puntosu aynı (15px / 20px)` |
| Yapılmayan ekranda çıkarmayla hesaplanıyor | `3: yapılan ve yapılmayan ekranda` |
| Sıfır olan taraf gizleniyor | `3: sıfır olan taraf da yazılıyor` |
| Kapsam cümlesi süre kapısını söylemiyor | `3: kapsadığı yazılı` |

---

## 0053 — sınıf çıktısı: sınıf listesi ve veli fişleri

Öğretmenin isteği: *"Öğrenciler sekmesinde sınıflara tıkladığımda çıkan
öğrenci listesi yazdırılabilir olsun istediğim zaman. Okulun adı
Arnavutköy Korkmaz Yiğit Anadolu Lisesi olarak ve yazdırdığım tarih olsun
çıktıda. Veli toplantı zamanlarında bu çıktıyı aldığında öğrencinin
yaptığı yapmadığı ödevler ortaya nasıl gözüksün?"*

Son cümle bir soruydu ve cevabı ona sordum. İki karar verdi:
**ikisi de olsun** (sınıf listesi + veli fişi) ve fişte
*"kaç ödev verildi, kaçını yaptı, kaçını yapmadı, toplam ödevin
ortalaması, eksik olduğu konu başlıkları"* yazsın.

### Neden iki ayrı çıktı

Sınıf listesi HER öğrencinin ortalamasını taşıyor. Veli toplantısında o
kâğıdı bir veliye uzatmak, öbür çocukların bilgisini de göstermek demek.
Bu yüzden ikinci bir çıktı var: her öğrenci için kesilip verilebilen,
**yalnız kendi çocuğunun** satırını taşıyan bir fiş. Deponun 0018'deki
"aynı anda tek öğrenci" kuralının kâğıt hâli.

Denetimin 4. grubu bunu doğrudan sayıyor: hiçbir fişin içinde başka bir
öğrencinin adı geçmiyor. Provada fişe bütün sınıfın adları konuldu ve
grup kırıldı.

### "Konu başlıkları" çoğul — `en_eksik_konu` → `eksik_konular`

Alan tekten listeye döndü (en fazla 3, en eksikten başlayarak). İki alan
birden bırakılmadı: aynı hesabın iki yazımı bir gün ayrışır ve ekran bir
konu, kâğıt başka bir konu söylerdi (0030'un dersi). Ekran listenin
ilkini gösteriyor — bugünkü davranışın aynısı, test bunu ayrıca ölçüyor.

Ölçüt ve 5 soru alt sınırı değişmedi. Üç sayısının gerekçesi kâğıdın
kendisi: bir veliyle konuşma birkaç dakika, sekiz başlık okunmaz; tek
başlık ise "başlıkları" isteğini karşılamıyor.

### Kâğıdın kendi sorumluluğu

Çıktı elden ele geçiyor, saklanıyor ve söylediği şey sonradan
düzeltilemiyor. Bu yüzden:

- **Künye yalnız kâğıtta**: okul adı, sınıf, tarih **ve saat**. Saat de
  var çünkü sayılar gün içinde değişiyor; iki çıktıdan hangisinin yeni
  olduğu kâğıttan okunabilmeli.
- **Fiş kesildikten sonra da nereden geldiğini söylüyor**: okul, sınıf ve
  tarih fişin kendi içinde de var.
- **Ortalaması olmayana sıfır basılmıyor.** Ekranda da öyle ama kâğıtta
  daha önemli: geri alınamıyor.
- **Başlık çocuğu nitelemiyor**: "Üzerinde çalışılacak konular".
- **Kapsam kâğıtta yazılı**: sayılar teslim süresi dolmuş ödevleri
  kapsar. Yazılmasaydı toplantıda "bu hafta ödev vermedin mi?" diye
  okunurdu.

`OnamDokumu` ve `KodFisleri` deseni sürüyor: PDF kütüphanesi yok,
tarayıcının yazdırma penceresi "PDF olarak kaydet" ile zaten üretiyor.

### Denetim gerçekten yazdırma kipinde bakıyor

Bu ekranın vaatlerinin çoğu yalnız kâğıtta geçerli. `emulateMedia({
media: 'print' })` olmadan hiçbiri ölçülemezdi — 0038'de "Çıkış düğmesi
kâğıda çıkıyor" kusuru tam böyle bulunmuştu.

### Bu turda ürün bir, ölçüm üç kez yanlıştı

1. **360 px'de tablo taşıyordu** (111 px) — gerçek kusur, denetim buldu.
   Yedi sütun telefona sığmıyor; ekranda yatay kaydırma, kâğıtta normal.
2. **"Okul adı ekranda geçmesin" iddiası** kırmızı yandı ama kusur üründe
   değildi: okul adı veli fişinin alt notunda da var ve orada OLMASI
   gerekiyor. İddia künyenin kendisine daraltıldı.
3. **Türkçe büyük İ.** `Veli bilgi fişi` kâğıtta CSS ile büyük harfe
   çevriliyor ve `innerText` çizilen hâli veriyor. Önce harfe duyarlı
   arandı (tutmadı), sonra `/…/i` yazıldı — **o da tutmadı**: noktalı
   büyük İ (U+0130) regex'in `i` bayrağındaki Unicode basit katlamada
   küçük "i"ye katlanmıyor. Karşılaştırma `toLocaleLowerCase('tr')` ile
   yapılıyor.
4. **Künye ölçümü ölüydü** — prova söyledi. Künye tümden kaldırıldı,
   hiçbir şey kırılmadı; çünkü okul adı ve tarih fişlerin alt notundan
   da geliyordu. Artık künye öğesinin kendisi ölçülüyor.
5. **Konu sıralaması ölçülmüyordu.** Test dünyasındaki konu adları
   (Carpanlar/Denklem/Esitsizlik) alfabetik sırada da eksik sırasında da
   aynı diziliyordu; "ada göre sırala" kusuru ısırmadı. Adlar bilerek
   ters sıraya çevrildi (Yamuk Alani / Oran Oranti / Bolunebilme) —
   7. gruptaki numara/alfabe ayrımının aynı gerekçesi.
6. **Provanın kendisi de yanlış yere basmıştı:** iç `order by` SEÇİMİ,
   dış `jsonb_agg(… order by …)` GÖSTERİM sırasını belirliyor. Yalnız
   içtekini bozan kusur ısırmadı.

### Kusur provaları — altısı da ısırdı

| Prova | Kırılan |
| --- | --- |
| Fiş bütün sınıfın adlarını taşıyor | `4: hiçbir fişte başka öğrencinin adı yok (3)` |
| Künye kâğıttan kalkıyor | `2: çıktının künyesi kâğıtta çiziliyor (false)` |
| Seçilmeyen bölüm de kâğıda çıkıyor | `5: sınıf listesi tablosu kâğıttan düştü` |
| Ortalaması olmayana sıfır basılıyor | `4: fişinde sıfır değil, cümle` |
| Konu tavanı (3) kalkıyor | `10a: 5 konu döndü, 3 olmalı` |
| Konular ada göre sıralanıyor | `10a: {Bolunebilme, Oran, Yamuk}` |

### Açık kalan

Okulun adı iki ayrı dize olarak duruyor: çıktıdaki
`OKUL_ADI` ("Arnavutköy Korkmaz Yiğit Anadolu Lisesi", öğretmenin
yazdığı hâl, giriş ekranıyla aynı) ve armanın erişilebilirlik metni
`SchoolCrest.TAM_AD` ("Beşiktaş" ile başlıyor). İkisi BİLEREK ayrı —
armaya dokunulmuyor (Kural 8) — ama bu bir gün karışabilir.

### Düzeltme turu: ekranda da başlıklar, kâğıtta mühür ve ortalı ad

Öğretmenin düzeltmesi: *"Ekranda da en çok eksik olduğu konu başlıkları
yazılsın. Okul adını sayfaya ortala, logoyu kullan, kâğıtta uygun bir
yere okul logosunu kullan… Daha şık profesyonel bir sayfa olmalı. Okul
resmiyetini yansıtmalı."*

- **Ekran da kâğıtla aynı şeyi söylüyor**: satırda artık başlıkların
  hepsi, orta noktayla ayrılmış. (Virgül seçilmedi — "Oran, Orantı" tek
  bir konu adı olabilir.)
- **Sayfa künyesi ortalı**: mühür ortada, altında okul adı, belgenin ne
  olduğu, tarih ve ince bir çizgi. Bir okul yazısının üstü ortalanır;
  sol hizalı başlık kurumsal bir belgeden çok ekran çıktısına benzer.
- **Mühür kâğıtta** — `SchoolCrest`, **Kural 8**: çizime dokunulmadı.
  Bileşen 96 pikselin altını tip olarak kabul etmiyor ve bu kısıt
  yerinde kaldı; fişlerde yalnız **baskı ölçüsü** CSS ile 14 mm'ye
  ayarlandı. Gerekçesi ortam farkı: 300 dpi baskıda 14 mm, ekrandaki 96
  pikselden daha fazla detay taşıyor.
- **Her fişin kendi anteti var**: mühür + okul adı + "Veli bilgi fişi".
  Fiş kesilip veliye gidiyor; sayfa künyesi onunla birlikte gitmiyor.
- Okul adı fişin alt notundan **çıkarıldı**: antet zaten söylüyordu, aynı
  ad küçük bir kâğıtta iki kez geçiyordu. Denetim artık **bir kez**
  geçtiğini sayıyor.

#### Ölçüm bir kez YANLIŞ YEŞİL verdi

Okul adını fişin alt notundan kaldırdıktan sonra denetimi **yeniden
derlemeden** koştum. Tarayıcı eski paketi açtı, o pakette ad hâlâ küçük
harfle alt notta duruyordu ve üç iddia da geçti. Oysa yeni kâğıtta adın
tek geçtiği yerler **büyük harfe çevrilmiş** anteti ve künyesi;
`includes` onları bulamazdı.

Kusuru provalar ortaya çıkardı: prova her seferinde yeniden derliyor ve
birbiriyle ilgisiz dört prova birden "okul adı kâğıtta" satırını kırdı.
Ders iki katlı — **derlemeden koşulan bir tarayıcı denetimi, ölçtüğünü
sandığın şeyi ölçmez** ve Türkçe büyük İ tuzağı bu turda ikinci kez
karşıya çıktı. Karşılaştırmalar tek bir `icerir()` yardımcısında
toplandı (`toLocaleLowerCase('tr')`).

#### İki prova da bozuktu

- *"Fiş bütün sınıfın adlarını taşıyor"* provasının çıpası, fişe antet
  eklenince eskimişti — "kusur inmedi" diyordu.
- *"Ekranda yalnız ilk konu"* provası hiç çalışmıyordu: `python3 -`
  betiği stdin'den okur ve o satırda **heredoc yoktu**; boş program
  sessizce başarıyla bitiyor, hiçbir kusur inmiyor ve prova "ısırmadı"
  diye rapor veriyordu. Ortak `yama` işlevine bağlandı.

#### Kusur provaları — onu da ısırdı

| Prova | Kırılan |
| --- | --- |
| Okul mührü kâğıttan kalkıyor | `2: okul mührü kâğıtta ve yüklendi` |
| Okul adı sola yaslanıyor | `2: merkez farkı 380px` |
| Fişin anteti kalkıyor | `4: fiş kesildikten sonra da okul adını taşıyor` |
| Ekranda yalnız ilk konu yazılıyor | `konuların hepsi ekranda` |

(Önceki altı prova da yeniden koşuldu ve ısırdı.)

## 0054 — ödev başına sayfa sınırı (varsayılan 1)

> **0078'den beri:** yeni ödevlerde sınır değil, ödevin sayfa sayısı var ve
> her sayfa zorunlu; üst sınır 40. Aşağıdaki "en fazla N" kuralı yalnız
> 0078 öncesi ödevlerde (`tum_sayfalar = false`) sürüyor. Bkz. 0078.

İstek *"öğrenciler 8 görsel yükleyebilsin"* olarak geldi. Öğretmen,
depolama maliyeti konuşulunca daralttı: öğrenciler sayfalarını zaten
birleştirip tek görsel gönderiyor; **varsayılan 1 kalsın, sınırı ben
seçeyim**. Kardeş ödevlere yayılsın; yarım kalan gönderim yeniden
denenebilsin.

**Temel ilke: sınır 1'de hiçbir şey değişmiyor.** Yol, kayıt, ekran ve
ağa giden çağrı 0054 öncesiyle birebir. Yeni kod yalnız öğretmen sınırı
bilerek yükselttiğinde çalışıyor.

### Karar: tam liste değil, EK SAYFA dizisi

`gonderimler.ek_sayfa_yollari text[]` yalnız 2. ve sonraki sayfaları
tutuyor; 1. sayfa `foto_yolu` olarak kaldı. Aynı bilgi iki yerde durmadığı
için sapamaz; `foto_yolu`'nu okuyan her yer (`foto_var`, veli erişimi,
eski arayüz) dokunulmadan çalışıyor; eski kayıtlarda ve yedeklerde NULL
zaten "ek sayfa yok" demek. Boş dizi tabloda yasak — "yok"un tek yazımı var.

Yol hâlâ hesaplanıyor (0009'un güvencesi): `cozum/<odev>/<ogrenci>.jpg`,
ek sayfalar `-2 … -8`. Sınır **yükleme anında** da aranıyor
(`_cozum_yolu_gecerli`): sınırı 2 olan ödevde 3. sayfanın adresi bile
alınamıyor. `odev_gonder` ek sayfaları **boşluksuz ve sıralı** istiyor;
1. sayfanın eksiz olduğu artık `like` ile değil kalıpla denetleniyor —
yoksa `-2` yolu 1. sayfa diye yazılabilirdi.

Öğrencinin sınırı ayrı uçtan (`odev_sayfa_siniri`) geliyor; 300 satırlık
`ogrenci_odevleri` kopyalanmadı (0032/0047 ile aynı gerekçe). Uç
okunamazsa ekran 1 sayıyor — en kötü sonuç bugünkü davranış.

### Karar: üzerine yazma AÇILMADI

Tasarımda "yeniden deneme" için `cozum/` yollarında üzerine yazmayı açıp
gönderimden sonra yükleme iznini kapatmak önerilmiş ve onaylanmıştı.
Uygulamada reddedildi: **imzalı yükleme adresi saatlerce geçerli.**
Öğrenci gönderimden önce bir adres alıp saklar, gönderir, sonra o adresle
gönderilmiş fotoğrafın üzerine yazardı. "Gönderim değiştirilemez" kuralı
depoda bugün yalnız üzerine yazmanın kapalı olmasına dayanıyor.

Yerine: depo "zaten var" derse (Edge Function 409 `{mevcut:true}`, ya da
PUT'ta 409 / 400+`Duplicate`) bu **başarı** sayılıyor ve mevcut dosya
kullanılıyor — yol öğrencinin kendi kimliğini taşıdığı için başkasına ait
olamaz. Öğrenciye söyleniyor: *"2. sayfa önceki denemende yüklenmişti; o
hâliyle gönderildi."* Tanıma **dar**: başka bir hatayı "zaten var" sanmak,
dosyası hiç yüklenmemiş gönderimi kabul ettirirdi. Bu, tek sayfada da
bugüne kadar kalan bir kilidi açıyor: fotoğraf yüklenip `odev_gonder` ağ
hatasıyla düşerse öğrenci o ödevi bir daha gönderemiyordu.

**Canlıda bir kez doğrulanmalı:** Storage'ın "zaten var" yanıtının gerçek
biçimi. İki bilinen biçim de tanınıyor, ama yerel ortamda Storage yok.

### Bulgu: 0054 öncesi yedekler geri yüklenemeyecekti

`geri-yukle.sql` `jsonb_populate_recordset` kullanıyor; eksik anahtar
NULL oluyor, DEFAULT uygulanmıyor. `sayfa_limiti` `not null` olduğu için
0054 çalıştırıldığı gün öğretmenin elindeki **bütün** yedekler felaket günü
reddedilecekti. Felaket provasına 4c eklendi, düzeltmeden **önce** koşuldu
ve kırmızı yandı (`null value in column "sayfa_limiti"`); 0033 yamasıyla
aynı kalıpta düzeltildi, yeşil. Tohum artık 3 sayfalık bir gönderim
taşıyor — ek sayfa dizisinin yedekten gidip geldiği de ölçülüyor.

### Gövdeler mekanik olarak üretildi

Dokuz fonksiyon yeniden tanımlandı (~700 satır). Her gövde en son
tanımlandığı migration'dan alınıp **25 listelenmiş değişimle** üretildi;
her değişim gövdede tam bir kez eşleşmek zorunda. Aynı liste
`sayfa-siniri-denetimi.mjs` A bölümünde duruyor: gövdeleri yeniden üretip
depodakiyle birebir karşılaştırıyor. 0054'te puanlamaya ya da yetkiye elle
dokunulursa denetim düşer.

### Kusur provaları — ısırdı

SQL (`sayfa_siniri_testleri.sql`, 19 grup), her koruma tek tek bozuldu:

| Bozulan | Yakalayan |
| --- | --- |
| Sınır yüklemede aranmıyor | 2. grup (sınır 1'de `-2` açık) — beklenenden erken |
| Ek sayfa sırası denetlenmiyor | 8. grup |
| 1. sayfa yine `like` ile | 8. grup |
| Sayfa sayısı denetlenmiyor | 9. grup — yol denetimi yine durdurdu ama öğrenci "Geçersiz dosya yolu" görürdü |
| Veli ek sayfayı göremiyor | 11. grup |
| Güncelleme NULL'da sınırı eziyor | 16. grup |
| Kardeş yayma sınırı taşımıyor | 17. grup |
| Öğrenci ucu başka sınıfa açık | 14. grup |
| Arayüz varsayılan 1'i hep gönderiyor | denetim B6 |

Güvenlik denetimi yeni öğrenci ucunu (`odev_sayfa_siniri`) kendiliğinden
yakaladı; muafiyet gerekçesiyle eklendi, tersi 14. grupta ölçülüyor.

### Kapsam dışı — görüldü

`dosya_erisim_izni` öğretmene **her yol için** `true` döndürüyor; 0033'ün
öğretmen kapsamı burada uygulanmamış. Yollar UUID taşıdığı için tahmini
zor, ama ayrı bir iş olarak ele alınmalı.

## 0055 — yöneticinin verdiği ödev sınıf öğretmeninde · pano · puan düzeltme

Öğretmenin (platform sahibi) üç isteği:

1. *"Diğer öğretmen arkadaşlarımın sınıflarına ben ödev gönderdim. Onlar
   kendi hesaplarıyla girdiklerinde göremiyorlar. Kendileri göndermiş gibi
   görsünler — ödevi de, öğrencilerin sonuçlarını da."*
2. Panodaki son gönderimlerde adın yanında **sınıf**; ada tıklayınca **çözüm**.
3. Yalnız sahibe özel **elle puan düzeltme**.

### Kök neden

Ödev uçları sahipliği `odevler.ogretmen_id = oturumdaki öğretmen` ile
süzüyordu. Yöneticinin verdiği ödevin sahibi yönetici; sınıfın öğretmeni
hiçbir listede görmüyordu. Sınıf analizi ve sınıf özeti ise **zaten sınıfa
göre** çalışıyordu — tutarsızlık buradan.

### Karar: kural tek yerde — `_odeve_erisir`

*Ödevi veren sensin **ya da** ödevi yönetici verdi ve sen o sınıfa
atanmışsın.* `_odev_sahibi` bu yardımcıyı kullanıyor; detay, gönderimler,
güncelle, sil, yayınla, dosya yolu kendiliğinden açıldı. Listeleme, pano,
sınıf öğrencileri, bildirim sayısı, çözüm yolu ve açık uçlu puanlama aynı
kurala bağlandı.

Öğretmenin seçimleri:

- **Tam yetki** — görür, puanlar, düzenler, yayınlar, siler.
- **Yalnız yöneticinin ödevleri.** "Sınıfa atanan herkes sınıfın bütün
  ödevlerini görür" daha basit bir kuraldı ve önerilmişti; öğretmen
  reddetti. İki sıradan öğretmen aynı sınıfta olsa da birbirinin ödevini
  görmüyor; sahip de öğretmenlerin kendi ödevlerini vekâletle görüyor.

Bilerek istisnalar:

- **Özel ders asla** (0033: "özel ders tamamen sahipte"). `ogretmen_sinif_ata`
  özel grubu başkasına atamıyor; yardımcıdaki şart onun **yedeği** —
  tabloya elle bir satır yazılsa da açılmıyor (test 9. grup bunu elle yazarak ölçüyor).
- **Kardeşlere yayma yalnız ödevi verene.** Yöneticinin birden çok sınıfa
  verdiği ödevin kardeşleri başka öğretmenlerin sınıflarında; yayabilseydi
  onların öğrencilerinin notunu değiştirirdi. Kardeş bilgisi de yalnız ona.
- **`odev_guncelle` ödevi yalnız kendi sınıfına taşıyor** — önceden hiç
  denetlenmiyordu; sınıf öğretmeni yöneticinin ödevini düzenleyebildiği için artık gerekli.

### Bulgu: "yapmadı" eksiye düşüyordu

`sinif_ogrencileri`'nde "yaptı" sınıfın **bütün** ödevlerinden, "verilen
ödev" yalnız öğretmenin **kendi** ödevlerinden sayılıyordu. Yönetici bir
sınıfa ödev verince o sınıfın öğretmeninin ekranında *yapmadı = −3* gibi
değerler ve bozuk ortalamalar çıkıyordu. İkisi aynı kümeye bağlandı; test
10. grup ve mutasyon ("eski hata") bunu ölçüyor.

### Puan düzeltme — `puan_duzelt`

Yalnız sahip; vekâletteyken de (gerçek kişi = vekil). Sebep zorunlu (3–500).
Puan `ogretmen_puan`'a yazılıyor: ortalama, karne, veli ve kıyas uçlarının
**hepsi** `coalesce(ogretmen_puan, puan)` kullanıyor (ölçüldü; çıplak toplam
yok) — düzeltme her yere kendiliğinden yansıyor. Öğretmende "Yönetici
düzeltti" + sebep; öğrenci ve veli yalnız yeni puanı görüyor.

- **Sonradan puan değiştirme yalnız sahipte** (öğretmenin sonradan eklediği
  kural). `acik_puanla` artık yalnız İLK puanı veriyor: açık uçlu ve
  `incelemede` gönderim. Test (`puanlandi`) ya da puanlanmış (`onaylandi`)
  gönderim 42501 ile reddediliyor — sahipte bile; sonradan her değişiklik
  `puan_duzelt`ten, sebebiyle. Önceden bir öğretmen API'yle testin sistem
  puanını ezebiliyor, verdiği notu değiştirebiliyordu (arayüz göstermiyordu,
  sunucu engellemiyordu). Yönetici düzeltmesinin üstüne de artık kimse
  `acik_puanla` ile yazamıyor. Test anahtarıyla gelen otomatik yeniden
  hesaplama (`_puanla`) bu kuralın dışında: sistem puanı, elle yazılan değil.
  Eski testlerde test puanını `acik_puanla` ile değiştiren kurulumlar
  (`genel_ortalama`, `ogrenci_istatistik`, `gonderim_takibi` 6. grup)
  `puan_duzelt`e taşındı.
- Test anahtarı sonradan düzeltilirse otomatik puan yeniden hesaplanıyor ama
  **düzeltme üstün kalıyor** (test 15. grup).

### Kusur provaları — ısırdı

`ortak_odev_testleri.sql` (16 grup), her koruma tek tek bozuldu; 13'ün
13'ü beklenen grupta yakalandı:

| Bozulan | Yakalayan |
| --- | --- |
| Kural herkese açık (yönetici şartı yok) | 7 |
| Özel ders istisnası yok | 9 |
| `_odev_sahibi` / liste eski hâlinde | 1 |
| Kardeş yayma şartı yok / kardeş bilgisi herkese | 8 |
| Sınıf taşıma denetimi yok | 5 |
| `puan_duzelt` yetki / sebep şartı yok | 11 |
| `acik_puanla` verilmiş puanı değiştirebiliyor | 14 |
| Sınıf özeti eski hata | 10 |
| Panoda sınıf yok | 3 |
| Arayüz: düzeltme düğmesi herkese (`ortak-odev-denetimi`) | B3 |

Gövdeler 0054'teki gibi mekanik üretildi (11 gövde, 18 değişim);
`ortak-odev-denetimi.mjs` A bölümü yeniden üretip karşılaştırıyor.
`sayfa-siniri-denetimi.mjs` A1 artık yalnız 0054 öncesine bakıyor — 0055'in
aynı gövdeleri yeniden tanımlaması beklenen bir şey.

## Düzenlemede yalnız değişen · işaretli şıktan cevap anahtarı (istemci)

Öğretmenin isteği: "Bir sınıfta yalnız teslim süresini uzatmak istiyorum;
neyi düzenlemek istiyorsam yalnız onu değiştirebilmeliyim." ve "Eklediğim
cevap anahtarında doğru şıkları sistem göremiyor, 51 soruyu tek tek
işaretliyorum."

Sunucu değişmedi, migration yok.

### Düzenleme

Ölçüldü: Düzenle ekranı bütün alanları kayıttan dolu açıyordu; yalnız
tarihi değiştirip kaydetmek diğer her şeyi aynen gönderiyordu. İki kusur:

- **Boş dosya alanları.** İki `<input type=file>` "Dosya seçilmedi"
  diyordu; öğretmen soruları ve anahtarı yeniden yüklemesi gerektiğini
  sandı (kendisi söyledi). Artık `YukluDosya`: "Yüklü · Aç · Değiştir";
  dosya alanı ancak "Değiştir"le çıkıyor, "Vazgeç" geri alıyor.
- **Anahtar PDF'i cevapları siliyordu.** `setAnahtar(sonuc.anahtar)`:
  okunamayan bir PDF kayıtlı 51 cevabın hepsini sildi. Artık okunan
  cevaplar mevcutların ÜSTÜNE yazılıyor (`anahtarlariBirlestir`), değişen
  her cevap listeleniyor (`anahtarFarki`), "Vazgeç" eski cevapları geri
  getiriyor. Oluşturma ekranında da aynı birleştirme.

### Cevap anahtarı okuma (`services/anahtar-oku.ts`)

Önce metin (`lib/cevap-anahtari.ts`); bütün sorular bulunamadıysa
işaretli şıklar (`services/pdf-isaret.ts` → `lib/isaretli-sik.ts`,
tembel yükleniyor). Metin daha kesin: işaretler yalnız boşlukları
dolduruyor, ikisi farklı derse soru çelişkili. PDF cihazdan çıkmıyor,
yapay zekâ yok.

- **Metin çıkarımında iki ölçülmüş kusur** (öğretmenin eski biçimi
  "Çözüm.pdf"): şekil etiketi satırı `D 4 E 4 C A` 4. soruya E yazıyordu
  (doğrusu C, özet satırında `4 -C`); şık satırı `A) 25 B) 30 C) 35`
  %60 eşiğini geçip 25+ sorulu testte "25 → B" üretirdi. Düzeltme:
  ≥3 "X)" etiketli satır anahtar değil; ayraçlı çift (`4 -C`) ayraçsızı
  (`4 E`) ezer, çelişki sayılmaz.
- **İşaretli şık** (yeni biçim: sorular görsel, doğru şık pembe kutuda,
  metinde cevap yok): sayfa ≈3 ölçekte çiziliyor → pembe bağlı bileşenler
  (7×6 – 260×60 pt, doluluk > 0.2) → kutudaki en soldaki harf 20×24
  ızgaraya → A–E şablonlarıyla kosinüs (`sik-sablonlari.ts`, `npm run
  sik-sablonlari` üretir; 8 yazı tipi, düz/kalın; çalışma anında çizilmez
  ki her cihazda aynı olsun). Benzerlik < 0.55 ya da fark < 0.05 → soru
  BOŞ. Kutu, okuma sırasında (sayfa → sütun → y) kendinden önce gelen soru
  numarasına ait; numaralar metin katmanında aynı yazı tipi/boydaki en
  kalabalık sayı grubundan.
- Ölçüm, öğretmenin gerçek PDF'i (51 soru, 9 sayfa, ~5 sn): **49 doğru,
  0 yanlış**; 14 işaretsiz, 42'de harfin üstüne el yazısı binmiş
  (benzerlik 0.42) → ikisi boş, öğretmen işaretliyor. Doğruların en
  düşük benzerliği 0.88, en düşük farkı 0.083. Eski biçim 9/9.

### Doğrulama

`lib/isaretli-sik.test.ts` (gerçek PDF'ten 14 kutu kesiti; soru metni
yok), `cevap-anahtari.test.ts` (eski biçimin cevap satırları),
`app/scripts/anahtar-okuma-denetimi.mjs` (`npm run anahtar-denetim`;
gerçek PDF'ler depoda yok, `ANAHTAR_PDF_ISARETLI` / `ANAHTAR_PDF_METIN`
ile verilirse uçtan uca okunuyor). Kusur provaları: birleştirme yerine
`setAnahtar(sonuc.anahtar)` → A3/A4 kırmızı; eşikler 0 → 42. soru "B"
dolar, denetim ve birim testi kırmızı; ayraç kuralı yok → eski biçim
4. soru kırmızı.

## 0056 — gönderimi yeniden açma · boş cevap uyarısı · alt çubuk kusuru

Olay: bir öğrenci (9C) cevaplarını işaretledi, gönderim BOŞ kaydedildi
(51 sorudan 51'i boş, 0 puan). "Gönderim değiştirilemez" kuralı yüzünden
öğrencinin elinde yol yoktu. Öğretmen iki şey istedi: gönderirken boş
cevap uyarısı ve kendisine özel "Gönderimi yeniden aç".

### Muhtemel kök neden — ölçüldü ve düzeltildi

Öğrenci ve veli kabuğunda `<main>` hem `sk-alt-guvenli` (padding-bottom:
env(safe-area-inset-bottom)) hem `pb-28` taşıyordu. `sk-alt-guvenli`
utilities katmanında sonra geldiği için `pb-28`'i EZİYORDU: alt boşluk
0 px (hesaplanan stil ölçüldü). Sayfanın son 57 px'i sabit alt çubuğun
altında kalıyordu; ödev sayfasında orada **"Ödevi gönder"** var. 390 px
genişlikte düğmenin ortasındaki öğe alt çubuğun bağlantısıydı: düğmeye
basan öğrenci "Ödevler/Konularım"a gidip sayfadan çıkıyor, işaretlediği
cevaplar (yalnız bileşen durumunda) kayboluyor, döndüğünde boş ızgarayla
fotoğrafı yükleyip gönderiyordu. Artık `pb-[calc(7rem+env(...))]`, tek
hesap; öğretmen kabuğu zaten doğruydu. `yeniden-acma-denetimi` B0 düğmenin
üç noktasında `elementFromPoint` ile ölçüyor.

### Boş cevap uyarısı (istemci)

Test ödevinde boş soru varken "Ödevi gönder": "51 sorudan 51'i boş. Yine
de gönderilsin mi?" (`lib/bos-cevap-uyarisi.ts`, Türkçe iyelik eki
dahil). Hepsi boşsa metin "sayfa yenilenmiş olabilir" diyor ve onay düğmesi
kırmızı. Onaysız hiçbir yükleme ve `odev_gonder` yok.

### `gonderimi_yeniden_ac(token, gönderim, sebep)` (0056)

- Yalnız platform sahibi (kendi oturumu ya da vekâlet) — `puan_duzelt`
  kuralı. Sebep 3–500 karakter.
- Önce `_denetim('gonderim_yeniden_acildi', …, eski = to_jsonb(satır))`,
  sonra satır siliniyor; aynı işlemde. Eski gönderimin tamamı izde.
- `odev_gonder` (gövde 0054, tek değişim): geç teslim kapalı ve süre
  dolmuşsa bile, gönderimi yeniden açılmış öğrenci gönderebilir
  (`_gonderim_yeniden_acildi`). Başka öğrenciye istisna yok (test 5).
- Fotoğraf: depodaki eski dosya SQL'den silinemiyor; öğrenci yeniden
  gönderirken istemci aynı yoldaki ESKİ fotoğrafı kullanıyor ve bunu
  söylüyor (0054 davranışı). Fotoğrafı da değiştirilebilir yapmak Edge
  Function değişikliği ister — yapılmadı.
- Yedek denetim izini taşımıyor: geri yüklenen sistemde istisna taşınmaz.

Kusur provaları: sahip şartı yok → test 1 kırmızı; `odev_gonder` istisnası
yok → test 5 kırmızı; kabuk eski hâlinde → B0 kırmızı; uyarı kapalı → B1
kırmızı.

## Tek öğrenci eklerken okul numarası (istemci)

Öğretmenin isteği: "Manuel öğrenci eklerken öğrenci numarasını da
ekleyebilmeliyim." Sunucu `ogrenci_ekle(p_ogrenci_no)`'yu 0042'den beri
kabul ediyordu (toplu ekleme testi 12); eksik olan formdaki alandı.

- "Öğrenci numarası" alanı yalnız okul öğrencisinde (özel dersin okul
  numarası yok), isteğe bağlı, en fazla 20 karakter, METİN ("0601").
- Numarasız eklemede parametre hiç gönderilmiyor: çağrı eskisiyle aynı.
- 0042 kararı "uyar, engelleme": sınıfta aynı numara varsa
  (`ogrenciler_listesi`) diyalog "Bu sınıfta 601 numarası zaten var: …"
  diyor, düğme "Yine de ekle"ye dönüyor. Liste okunamazsa uyarısız devam.
- `lib/ogrenci-numarasi.ts` (+test), `ogrenci-numarasi-denetimi.mjs`.

## Öğrenci çözümü olarak PDF (istemci)

> **0078'den beri:** tek görsele birleştirme kalktı (`tekGorselDuzeni`,
> `pdfiTekGorsele` silindi). PDF'in her sayfası her zaman ayrı bir sayfa
> sayılıyor. Aşağıdaki "sınır 1" maddesi tarihçedir.

Öğretmenin isteği: "PDF de gönderebilsinler." Öğrenciler çözümü PDF
olarak seçiyor, çözüm alanı yalnız görsel kabul ettiği için "Fotoğraf
işlenemedi" görüyorlardı.

PDF ÖĞRENCİNİN CİHAZINDA GÖRSELE ÇEVRİLİYOR; depoya JPEG gidiyor. Sunucu
(`odev_gonder` yol kuralı `.jpg/.png/.webp`), depo, Edge Function,
öğretmen ve veli görüntüleyicileri değişmedi; SQL adımı yok.

- Sayfa sınırı 1: bütün sayfalar 1400 px genişlikte ALT ALTA TEK görsel,
  aralarında gri çizgi (öğrencilerin elle yaptığı birleştirmenin aynısı).
  En fazla 8 sayfa; toplam alan 16 M pikseli aşarsa genişlik küçülüyor
  (iOS Safari daha büyük tuvali boş çiziyor). `lib/pdf-cozum.ts`.
- Sınır > 1: her PDF sayfası ayrı sayfa; sınıra sığmayanlar çizilmiyor,
  taşma uyarısı mevcut metinle.
- JPEG 0.72 (fotoğrafla aynı); 10 MB'ı aşarsa 0.6 / 0.5.
- `services/pdf-gorsel.ts` tembel: PDF seçmeyen öğrenci indirmiyor.
- Ölçüm: öğretmenin 2 sayfalık gerçek PDF'i 1400×3966, 541 KB, ~4 sn.
  `pdf-cozum-denetimi.mjs`: tek görsel (her sayfa bandında içerik),
  3+taşma, 9 sayfa hatası, bozuk PDF, fotoğraf değişmedi. Kusur provası:
  sayfa çizimi atlanınca "içerik yok" ile kırmızı.

## "Konular" sayfasında süresi dolmamış gönderilmiş ödev (istemci)

Olay: bir veli çocuğunun eksik konularının görünmediğini yazdı. Ölçülen:
ödev gönderildiği anda ödev BAŞINA konu dökümü `veli_paneli` /
`ogrenci_odevleri` ile geliyor (Veli → Ödevler kartı, öğrencinin ödev
sonucu). Ama Konular / Konularım sayfaları `kendi_karnem` ile yalnız
süresi dolmuş ödevleri sayıyor ve o arada "Henüz değerlendirilmiş ödev
yok" diyordu — çocuk ödevi göndermişken yanıltıcı.

- `lib/bekleyen-degerlendirme.ts`: gönderilmiş + `sureDurumu().gecti ===
  false` (sunucunun `son_tarih < bugün` sınırıyla aynı; bugün son günse
  bekliyor) sayısı ve metin.
- `VeliKarne` `veli_paneli`, `OgrenciKarnem` `ogrenci_odevleri` okuyor
  (hata yutuluyor: ek bilgi). Değerlendirilmiş ödev yoksa özet cümle
  yerine açıklama + "Ödevlere git"; varsa özetin altında ek kart.
- Öğretmenin kararı: kalıcı; SQL yok. `konular-bekleyen-denetimi.mjs`
  K1–K5; kusur provası: sayaç 0 → kırmızı.

## 0057 — Veli adı Veliler ve Mesajlar listelerinde

Öğretmenin isteği: Veliler → sınıf listesinde ve Mesajlar'da öğrencinin
yanında velinin adı; ad, velinin onam verirken kendi yazdığı ad.

- Veri 0038'den beri vardı (`veli_onaylari.veli_adi`); yalnız onam dökümü
  okuyordu. Tablo ve yedek biçimi değişmedi.
- `_veli_adi(ogrenci)` (dahili, istemciye kapalı): adın yazıldığı EN SON
  onay satırı, sürüm şartı yok — metin yükselip veli henüz yeniden
  onaylamadıysa eski ad görünür, "Onam bekliyor" etiketi ayrıca durur.
- `sinif_velileri` (0049), `yazisma_listesi` (0048, yalnız veli kanalı),
  `mesajlar_ogretmen` (0033, `ogrenci.veli_adi`, yalnız veli kanalı)
  gövdeleri mekanik kopya + `veli_adi`. Kapsam kuralları aynen.
- İstemci: `lib/veli-adi.ts`. Listelerde öğrenci adının altında
  "Veli: …"; yazışma alt başlığı "velisi … ile yazışma", balonda ad. Ad
  yoksa (onam yok ya da 0057 çalışmamış) hiçbir şey uydurulmuyor.
- Kapsam dışı: Mesajlar arama kutusu veli adıyla aramıyor.
- `veli_adi_testleri.sql` (7 grup; kusur provası: yardımcı null →
  kırmızı), `veli-adi-denetimi.mjs` V1–V4 (kusur provası: satır
  çizilmeyince kırmızı).

## 0058 — Veli ve öğrenci mesajında öğretmen seçimi

Canlı olay: başka öğretmenin sınıfındaki veli mesaj gönderemedi ("Birden
çok öğretmeniniz var…"). Sebep: platform sahibi her sınıfa bağlı (0033 +
`sinif_ekle`); sınıf bir meslektaşa atanınca öğrencinin iki öğretmeni
oluyor ve `_ogrencinin_ogretmeni` bilerek hata veriyordu. Aynı hata
öğrencinin mesajını ve okundu işaretini de engelliyordu (ekran hatayı
yuttuğu için rozet düşmüyordu).

- `_ogrencinin_ogretmenleri` (dahili): aktif öğretmenler, sınıf öğretmeni
  önce, sahip sonra; kural `_ogretmenin_ogrencisi` (özel ders yalnız
  sahipte).
- `mesaj_gonder(..., p_ogretmen_id)`: veli/öğrenci seçiyor; listede
  olmayan öğretmen 42501; seçimsiz + tek öğretmen = eski davranış;
  seçimsiz + çok öğretmen = "Mesajın hangi öğretmene gideceğini seçin."
  Öğretmen rolünde yok sayılıyor. Eski 4 parametreli imza düştü
  (varsayılanlı iki imza PostgREST'te belirsizlik doğururdu).
- `veli_paneli`, `ogrenci_mesajlari`: mesajda `ogretmen_id` + `ogretmen`,
  ayrıca `ogretmenler`. `okundu_isaretle` artık hata vermiyor.
- İstemci `OgretmenliYazisma` + `lib/mesaj-ogretmenleri.ts`: öğretmen
  düğmeleri, yazışma öğretmen öğretmen AYRI (öğretmen tarafı zaten
  yalnız kendi mesajını görüyor), "Kime: …", öğretmen değişince taslak
  siliniyor. Liste gelmezse (0058 öncesi) bugünkü ekran ve yükte
  `p_ogretmen_id` yok.
- Testler: `mesaj_ogretmen_secimi_testleri.sql` 12 grup (kusur provası:
  alıcı seçimi yok sayılınca kırmızı); `mesaj-ogretmen-secimi-denetimi.mjs`
  S1–S7 (kusur provası: yükte kimlik yokken kırmızı).

## Puan görünürlüğü (istemci)

Veli şikâyeti: Samsung telefonda puan ancak sağa kaydırınca görünüyordu.
Ölçülen: Pano'daki "Son puanı" kartında başlık `truncate` ile tek satıra
zorlanıyor, kart bir grid'de duruyordu; grid öğesi içeriğinden dar
olamadığı için uzun ödev adı sayfayı 419 px'e açıyordu (412 px telefonda
bile). Öğrenci panosunda aynısı vardı.

- `components/SonPuanKarti.tsx`: puan kartın en büyük yazısı (40 px),
  kendi satırında; başlık altında ve sarıyor. Panoların listelerine
  `[&>li]:min-w-0`.
- Veli Ödevler kartında puan küçük etiketten başlığın altına, büyük
  satıra taşındı.
- `puan-gorunurluk-denetimi.mjs`: 280/320/360/412 px × yazı 1/1,3 —
  taşma yok ve puan ekranda (kusur provası: eski kodla 509 px taşma).

## 0059 — Soru kağıdı ve cevap anahtarı için 20 MB

Öğretmenin isteği: taranmış çok sayfalı PDF'ler 10 MB'ı aşıyordu.

- Tek bucket (`odev-dosyalari`) var; sınırı 10 → 20 MB (0059). 0002
  yeniden çalıştırılırsa 10 MB'a döner — zincir sırayla koştuğu için 0059
  her zaman sonra gelir.
- İstemcide iki sınır: `ODEV_PDF_EN_BUYUK` (20 MB, öğretmenin soru/anahtar
  PDF'leri) ve `EN_BUYUK_BOYUT` (10 MB, öğrencinin çözüm görselleri —
  cihazda zaten sıkıştırılıyor, mobil veri). `dosyayiDenetle` ve
  `dosyaYukle` sınırı parametre olarak alıyor; varsayılan öğrenci sınırı.
- Soru PDF'i artık SEÇERKEN denetleniyor (önceden ancak Kaydet'te
  reddediliyordu).
- `dosya.test.ts`, `odev-pdf-boyut-denetimi.mjs` B1–B3 (kusur provası:
  sınır 10 MB'a çekilince kırmızı).

## Cevap anahtarında kalemle çizilmiş daire (istemci)

Öğretmenin "9. Sınıf Sayılar 117 Soru Çözümlü Cevap Anahtarı" PDF'i
"PDF'ten cevap çıkarılamadı" diyordu: sorular görsel, doğru şık pembe kutu
yerine elle çizilmiş bir DAİREYLE işaretli — bazı sayfalarda mavi,
bazılarında kırmızı kalem; çözümler de aynı mavi kalemle yazılmış.

- `lib/isaretli-sik.ts`: `maviMi`, `kirmiziMi`, `kalemDaireleri` (her renk
  AYRI; küçük, yuvarlağa yakın, içi boş halka), `kalemHarfiTani`.
- Harf yalnız RENKSİZ (siyah baskı) piksellerden aranıyor (`renkliMi`
  dışlanıyor): lacivert mürekkebin koyu yerleri mavi eşiğinin altında
  kalıp el yazısındaki "[" "B" okunuyordu.
- Arama alanı dairenin yarısı kadar genişletiliyor, ama harfin MERKEZİ
  dairenin içinde olmalı (pay denendi: daire şık metnine taşınca metindeki
  "A" seçildi — kaldırıldı). ")" gibi ince işaretler harf sayılmıyor.
- Eşik pembe kutudan sıkı: benzerlik ≥ 0.75 ve fark ≥ 0.05, ya da fark
  ≥ 0.3 (A). Ölçülen: 114 işaretli sorunun 88'i doğru, 0 yanlış, 26
  okunamadı (boş, öğretmen işaretliyor). İlk sürüm 3 yanlış veriyordu
  (kalem C'nin üstünden geçince D; el yazısı halka) — eşik ve renksiz
  harf kuralı ikisini de kapattı.
- Eski iki gerçek PDF aynen: pembe kutu 49/51, metin 9/9, yanlış yok.
- Testler: `__fixtures__/isaretli-sik/kalem/` gerçek kesitler (8 harf, 3
  "okunmamalı"); `anahtar-okuma-denetimi.mjs` `ANAHTAR_PDF_DAIRE` (en az
  88 doğru, 0 yanlış). Kusur provası: renksiz kuralı kaldırılınca el
  yazısı kesiti kırmızı.

## Dosya açma: açılır pencere engeline karşı (istemci)

Olay: bazı öğrenciler "Soruları aç (PDF)"a basınca hiçbir şey olmadığını
söyledi (üç cihazda). Sunucu tarafı incelendi ve tutarlı bulundu
(`dosya_erisim_izni`, `ogrenci_odevleri`, `odev_guncelle`'yi tek çağıran
yol, `odev_kardeslere_yay` aynı `odev_url`'i taşıyor).

İstemcide dört yerde `window.open(await dosyaAdresi(yol), '_blank',
'noopener')` vardı: sekme, imzalı adres GELDİKTEN sonra açılıyordu.
iPhone Safari, uygulama içi tarayıcılar ve yavaş sunucuda (Edge Function
soğuk başlangıcı) Chrome bunu açılır pencere sayıp sessizce engelliyor;
`noopener` yüzünden engel algılanamıyordu.

- `services/dosya-ac.ts`: sekme dokunuş anında BOŞ açılıyor ("Dosya
  açılıyor…"), adres gelince `location.replace`. Açılamazsa adres döner;
  hata/dosya yoksa boş sekme kapanır.
- `components/DosyaAcici.tsx` (`useDosyaAc`): adres gelince altta kart —
  "Açılmadıysa: Dosyayı aç" (engellendiyse "Dosya hazır. Açmak için
  dokunun"). Kart iki durumda da 55 sn duruyor (imzalı adres 60 sn).
- Öğrenci ödev ekranı, öğretmen Ödevler/Düzenle ve çözüm düğmesi geçti.
- Testler: `dosya-ac.test.ts` (6), `dosya-acma-denetimi.mjs` D1–D5 (gerçek
  Chromium sekmesi); kusur provası: eski kalıpla kırmızı. Üç denetimin
  `window.open` taklidi yönlendirmeyi kaydedecek şekilde güncellendi.

## 0060 — Müdür hesabı (salt izleme)

İstek: "Müdür için hesap açmak istiyorum." Öğretmenin seçtiği kapsam:
salt izleme; sınıf özetleri, öğretmen etkinliği, veli onam durumu.
Öğrenci puanları YOK.

- Müdür `ogretmenler` tablosunda `mudur = true` satırı (PIN'le aynı
  girişten girer), ama oturumu ayrı rolle açılıyor: `rol = 'mudur'`.
  Değiştiren her uç `_ogretmen` üzerinden yalnız `'ogretmen'` rolünü kabul
  ettiği için müdür YAPISI GEREĞİ hiçbir şeyi değiştiremiyor — tek tek
  izin listesi tutulmuyor.
- Açık uçlar: `mudur_paneli` (sınıf özetleri + öğretmen etkinliği),
  `sinif_analizi` ve `onam_dokumu` (erişim `_sinif_okuyucusu`: öğretmen
  kendi sınıfı, müdür özel ders dışındaki her sınıf), `cikis`.
- Kapananlar: müdüre sınıf atanamaz (tetikleyici), vekâlet yok
  (`_oturum_ac` reddediyor), mesaj listesinde görünmez, özel ders grupları
  ona kapalı, `mudur and yonetici` aynı anda olamaz.
- Ekleme: yalnız sahip, Öğretmenler → "Müdür ekle" (`mudur_ekle`, denetim
  izi `mudur_eklendi`). PIN'i sahip sıfırlar; çıkarma/geri alma öğretmenle
  aynı. Müdür satırında "Sınıfları" ve "Bu öğretmen olarak gir" yok.
- Arayüz: `features/mudur/` — Sınıflar (kart: öğrenci, yayındaki ödev,
  süresi dolan ödevlerde gönderim oranı ve ortalama) ve Öğretmenler
  (sınıflar, yayınlanan ödev, son 30 gün). Sınıf analizi ve onam dökümü
  öğretmen ekranlarının aynısı, `geriYol="/mudur"` ile.
- Testler: `mudur_testleri.sql` (8 grup; 5. grup p_token alan her anon
  ucunu müdür jetonuyla çağırıp 42501 bekliyor), `mudur-denetimi.mjs`
  M1–M5. Kusur provası: müdür satırında vekâlet düğmesi açılınca M5
  kırmızı.

## 0061 — Müdür: PIN, soru sayıları, analizler, gelişim, bireysel notlar

İstek: "Kendi kodunu değiştirebilsin. Ödevlerdeki soru sayısını
görebilsin. Bugüne kadar verilen toplam soru sayısı şube sınıf bazlı
gösterilsin. Daha detaylı analizler, gelişim grafikleri olsun. Öğrencilerin
bireysel notlarını da görsün."

**Onam kararı (öğretmenin):** müdür bütün öğrencilerin notlarını görüyor.
Onam metni değişmedi, çünkü velilere duyuru yapıldı. Cevaplar, öğretmen
yorumları, mesajlar ve özel ders yine kapalı.

**Sunucu:**
- `mudur_pin_degistir`: müdürün tek yazma ucu.
  - `_mudur` kapısından geçiyor; `pin_degistir`'in `_ogretmen` kapısı
    genişletilmedi.
  - Başka hesabın PIN'i reddediliyor; diğer oturumlar düşüyor.
- `mudur_paneli` yeni alanlar:
  - `okul`, `seviyeler`, şube ve öğretmen bazında `soru_toplami`;
  - `soru_sayisiz` (soru sayısı girilmemiş ödev adedi);
  - `aylar` (eğitim yılı 1 Eylül'den, ödevin son tarihinin ayı);
  - `eksik_konular` (ilk 5, `_konu_durumu` ölçütüyle).
  - Ortalama ve oran artık yalnız aktif ve o sınıfın öğrencilerinden
    hesaplanıyor; bu `sinif_analizi` ile aynı küme. 0060 ortalamaya pasif
    öğrencileri de katıyordu.
- `sinif_not_cizelgesi`: öğrenci × ödev çizelgesi.
  - Erişim `_sinif_okuyucusu` ile.
  - Ortalama, yapılan/yapılmayan ve sıra `sinif_ogrenci_ozeti` ile birebir
    (SQL testi 11. grup bunu karşılaştırıyor).
  - Cevap, yorum ve dosya yolu dönmüyor.

**İstemci:**
- `components/grafik/CizgiGrafik.tsx`: SVG, kütüphane yok.
  - 0–100 tek eksen; boş ay çizgiyi kesiyor.
  - Lejant, uç değer etiketi, ipucu (fare ve ok tuşları) ve tablo görünümü
    var.
  - Renkler dataviz doğrulayıcısından geçti.
- `components/grafik/CubukListesi.tsx`: yatay çubuklar.
- `lib/grafik.ts`: hesaplar, vitest testleriyle.
- Müdür sekmeleri: Genel, Sınıflar (`/mudur/siniflar/:id`), Öğretmenler,
  PIN.
  - Pano kabukta bir kez çekiliyor ve `Outlet` bağlamıyla sekmelere
    paylaşılıyor.
- `components/PinDegistirKarti.tsx`: öğretmen Ayarlar'ından çıkarıldı;
  öğretmen ve müdür aynı formu kullanıyor. `Ayarlar.test.tsx` artık kartı
  okuyor.

**Testler:**
- `mudur_testleri.sql` 9–11.
  - Kusur provası: gönderilmeyen ödev 0 sayılmayınca 11. grup kırmızıya
    döndü.
- `mudur-denetimi.mjs` M1–M9.
  - Kusur provası: ödev satırında soru sayısı gizlenince M7 kırmızıya
    döndü.

## 0062 — Müdür ekranı önizlemesi (platform sahibi)

Öğretmenin sorusu: "Diğer öğretmenlere onların hesapları gibi
girebiliyordum. Müdürün kinde de öyle mi olacak?" Cevap: müdür hesabına
vekâletle girilmiyor (0060). Bunun yerine sahip, Öğretmenler ekranında
"Müdür ekranını gör" ile müdürün gördüğü ekranın aynısını **kendi
oturumuyla** açıyor (`/ogretmen/mudur-onizleme`).

**Neden vekâlet değil:** müdür hiçbir şeyi değiştiremediği için hesabına
girmenin tek amacı "ne görüyor" sorusunu cevaplamak. Önizlemenin üç
faydası var:
- müdürün son girişi değişmiyor;
- onam dökümünde "alan" sahibin adı oluyor;
- müdür adına PIN değiştirme kapısı açılmıyor.

**Sunucu:**
- `mudur_paneli` müdüre ya da `_yonetici`'ye açık; yanıtta `onizleme`
  alanı var.
- `_sinif_okuyucusu`: sahip, vekâlette değilken, özel ders dışındaki her
  sınıfı okuyabiliyor. Bu üç okuma ucunu etkiliyor: `sinif_analizi`,
  `onam_dokumu`, `sinif_not_cizelgesi`.
- Diğer öğretmenlerin kuralı değişmedi.

**İstemci:**
- `MudurKabuk onizleme`: önizleme şeridi; PIN sekmesi ve Çıkış düğmesi yok;
  "← Öğretmenler" sahibin ekranına döndürüyor.
- Bağlantı kökü `Outlet` bağlamından geliyor (`mudur-baglam.ts`:
  `MUDUR_KOKU`, `ONIZLEME_KOKU`).

**Testler:**
- `mudur_testleri.sql` 12. grup.
  - Kusur provası: sahip kuralı kaldırılınca kırmızıya döndü.
- `mudur-denetimi.mjs` M10.
  - Kusur provası: sınıf sayfasındaki bağlantı sabit `/mudur`'a
    çevrilince kırmızıya döndü.

## 0063 — Ortak Sınıflar sayfası, seviyelere göre konular, konu_karnesi erişimi

Öğretmenin istekleri:
- müdürün Genel sayfasında zorlanılan konular sınıf seviyelerine göre
  gösterilsin;
- öğretmen ve müdür Sınıflar sayfaları "aynı düzende, aynı özelliklerde"
  olsun. Seçimi: ikisinin birleşimi.

**Sunucu:**
- `_sinif_kart_ozetleri(p_idler, p_ogretmen)`: kart sayılarının tek kaynağı.
  - `sinif_kartlari` (öğretmen) ve `mudur_paneli.siniflar` buradan okuyor.
  - Öğretmende `_odeve_erisir` uygulanıyor; müdürde sınıfın bütün
    ödevleri sayılıyor.
- `mudur_paneli.seviyeler[].eksik_konular`: her seviyenin ilk 5 konusu.
  Okul geneli liste kalktı.
- `sinif_not_cizelgesi(p_token, p_sinif_id, p_onizleme)`.
  - Ödev kapsamı:
    - müdür → bütün ödevler;
    - sahip ve `p_onizleme` → bütün ödevler;
    - öğretmen → `_odeve_erisir`.
  - Öğrenciye `sinif_ogrencileri` ile birebir alanlar: `yapti`, `yapmadi`,
    `ortalama_yapan`, `ortalama_tum`.
  - Sıra 0044 kuralıyla; arşivdeki sınıf da açılıyor.
- `konu_karnesi`: **açık kapandı.**
  - 0033'ten beri yalnız rol bakılıyordu; bir öğretmen başka öğretmenin
    sınıfının ya da öğrencisinin karnesini okuyabiliyordu.
  - Artık sınıf yolu `_sinif_okuyucusu`, öğrenci yolu `_ogrenci_sahibi`
    ile korunuyor.

**İstemci:**
- `features/siniflar/SinifKartlari.tsx` ve `SinifSayfasi.tsx`: öğretmen ve
  müdür aynı bileşenleri kullanıyor.
  - Öğretmende bunlara ek olarak Sınıf ekle, Arşivle, öğrenci adı
    bağlantısı ve ortak sınıfta kapsam notu var.
- Sınıf sayfasının bölümleri:
  - öğrenci kartları (yaptı/yapmadı, "Yaptıkları" ve "Genel", aç/kapa
    puan grafiği);
  - aylık gelişim;
  - ödevler ve soru sayıları;
  - konu karnesi.
- `SinifDetay` ve `MudurSinif` artık ince sarmalayıcı.

**Müdür ödevleri ve cevap anahtarlarını görüyor** (öğretmenin isteği):
- `sinif_not_cizelgesi.odevler[]` yeni alanlar: `odev_yolu`,
  `anahtar_yolu`, `cevap_anahtari`.
- `dosya_erisim_izni`: müdür, özel ders dışındaki yayındaki ödevlerin soru
  ve anahtar PDF'lerini açabiliyor; öğrenci çözüm kâğıtları kapalı.
- Dosya depoda var olmalı. Edge Function aynı izinle yükleme adresi de
  üretiyor ve yükleme üzerine yazmıyor; bu yüzden müdür hiçbir dosya
  oluşturamıyor.
- Ekranda ödev satırında iki düğme var: "Soruları aç (PDF)" ve "Cevap
  anahtarı" (harfler ve anahtar PDF'i).

**Testler:**
- `mudur_testleri.sql` 13. grup.
  - Kusur provası: `konu_karnesi` kontrolü kaldırılınca 13e kırmızıya
    döndü.
  - Kusur provası: müdüre çözüm kâğıdı açılınca 13f kırmızıya döndü.
  - Kusur provası: öğretmen kapsamı kaldırılınca 13b kırmızıya döndü.
- `mudur-denetimi.mjs`: M6 seviye blokları, M7 ortak sınıf sayfası, M11
  öğretmen tarafı.

## 0064 — Sınıf listesi esas (gelen/giden öğrenci); Ödevler etiketleri

İstek: "Verdiğim sınıf listesinde kim varsa sınıfa da sadece o öğrenciler
alınmalı ve hemen geçmişe dönük ortalamalar ödev verileri güncellenmeli."

**Öğretmenin seçimleri:**
- listede olmayan öğrenci çıkarılır, verisi kalır (pasif);
- şube değiştirenin aynı kaydı taşınır;
- sonradan gelene, gelmeden önceki ödevler sayılmaz.

**Sunucu:**
- `ogrenciler.sinif_giris`: öğrencinin sınıfa geliş günü.
  - Mevcut kayıtlarda boş; bu, hesaplarının değişmediği anlamına geliyor.
  - Varsayılan değer sütun eklendikten sonra verildi.
- `_odev_ogrenciye_dusar(giris, son_tarih, verilis)`: tek kural. Ödev
  öğrenciye sayılmaz, eğer gelmeden önce verildiyse ve son tarihi de gelmeden
  önce dolduysa.
- `siniflari_esitle(p_token, p_siniflar, p_uygula)`.
  - Önizleme ve uygulama aynı planı döndürüyor; bütün şubeler tek işlemde.
  - Eşleşme sırası: aynı sınıfta aynı ad (kalır); başka şubede tek adaş
    (taşınır; numaralar çelişiyorsa taşınmaz; birden çok aday varsa ve numara
    ayırt etmiyorsa reddedilir); kalanlar yeni.
  - Listede olmayanlar `ogrenci_pasiflestir` ile aynı biçimde çıkarılıyor.
  - Boş liste ve özel ders grubu reddediliyor.
- **Sınıf listesi esas:** ödev istatistikleri yalnız bugün sınıfta olan
  öğrencilerden hesaplanıyor. Değişen işlemler:
  - sınıf kartı ve müdür panosu;
  - not çizelgesi, `sinif_ogrencileri`, `sinif_ogrenci_ozeti`;
  - `odevler_listesi`, `odev_gonderimleri` (konu karnesi testindeki
    "bilinen ayrışma" kapandı);
  - panolar;
  - öğrenci ve veli ödev listeleri, kendi karnem, ödev kıyası.
- `pano_detay`: öğretmenin kendi sınıf ve ödevleriyle sınırlandı. Önceden
  kalma bir açıktı: liste bütün okulu gösteriyordu.

**İstemci:**
- Toplu öğrenci ekranında kip seçimi var: "Sınıfı bu listeyle eşitle"
  (varsayılan) ya da "Yalnız ekle".
  - Plan kartı: kim kalır, kim yeni, kim başka şubeden gelir, kim çıkar.
  - Çıkarılacak öğrenci varsa onay kutusu işaretlenmeden kayıt yapılamıyor.
- Ödevler sekmesi:
  - süresi dolan ödevde "Süresi doldu" etiketi var (artık "Yayında"
    yazmıyor) ve "Süresi dolan" filtresi eklendi;
  - ortalama iki satırda gösteriliyor: "Sınıfın tamamı (göndermeyenler
    dahil)" ve "Yalnız gönderenler".

**Testler:**
- `sinif_listesi_testleri.sql` 7 grup.
  - Kusur provaları: öğrenci kuralı ve sınıf listesi kuralı kaldırılınca
    testler kırmızıya döndü.
- `sinif-esitleme-denetimi.mjs` E1–E7 ve `odev-durum-denetimi.mjs` Ö1–Ö3.
  - Kusur provaları: onaysız kayıt ve "Yayında" etiketi geri getirilince
    denetimler kırmızıya döndü.
- `toplu-ogrenci-denetimi.mjs` "yalnız ekle" kipine geçirildi.

## Çözüm el yazısıyla: kural kartı ve onay (istemci)

Bir öğrenci bilgisayarda yazılmış, büyük olasılıkla yapay zekâya
yaptırılmış bir çözüm yükledi. Öğretmenin kuralı: çözüm el yazısıyla
olacak. Geçerli iki yol var: kâğıtta çözüp fotoğrafını yüklemek ya da
tablette ödev PDF'ini açıp soruların üzerine kalemle çözmek. İkincisi de
el yazısı sayılıyor.

- `lib/el-yazisi-metni.ts`: başlık, neden (öğrenmeye odaklı, suçlamadan),
  iki yol, kabul edilmeyenler, onay ve uyarı metni. Metinler React'siz;
  vitest iki yolun, "yapay zekâ"nın ve "kâğıtta ya da tablette"nin metinde
  olduğunu, suçlayıcı sözcük olmadığını denetliyor (sözcük sınırıyla:
  "kopyalanmış" içindeki "yalan" yanlış alarm vermesin).
- `OdevTeslim.tsx`: kural kartı yükleme alanının ÜSTÜNDE (tek alan ve çok
  sayfalı yolda); "Ödevi gönder"in üstünde onay kutusu. Onaysız basınca
  `gonder()` yüklemeye ve `odev_gonder`'e gitmiyor; `role="alert"` uyarısı
  çıkıyor, düğme kapatılmıyor. Gönderilmiş ödevde kart ve onay yok.
- Onay SAKLANMIYOR; sunucu ve şema değişmedi. Bu, öğrencinin verdiği söz.
  Asıl denetim öğretmenin elinde: "Gönderimi yeniden aç" (0056).
- Sonuç açıkça yazılı (öğretmenin isteği): kartta "…bir çözüm gönderirsen
  ödevin kabul edilmez." (koyu, soluk değil); onay metni "Aksi durumda
  ödevimin kabul edilmeyeceğini biliyorum." ile bitiyor.
- Metinler sadeleştirildi (öğretmenin isteği: daha açık, kısa, profesyonel).
  Yollar artık "Kâğıt üzerinde" ve "iPad veya tablet üzerinde"; ikincisi
  "Bu da el yazısı sayılır." diye bitiyor. Kabul edilmeyen, cihaza göre
  ("bilgisayarda yazılmış") değil yazım biçimine göre tarif ediliyor:
  "Klavyeyle yazılmış…". Böylece iPad'de kalemle yazan öğrenci kuralı
  kendine karşı okumuyor. vitest metinde "bilgisayar" geçmediğini
  denetliyor.
- `el-yazisi-denetimi.mjs`: kart ve iki yol, onaysız gönderimde çağrı ve
  yükleme yok, uyarı görünüyor, onaylıyken gönderim gidiyor, çok sayfalı yol,
  gönderilmiş ödev, 360 px. Kusur provası: onay şartı kaldırılınca 5 sapma.
  `pdf-cozum`, `sayfa-siniri` ve `yeniden-acma` denetimleri artık göndermeden
  önce onayı işaretliyor.

## Karanlık fotoğraf gönderilmiyor (istemci)

Gerçek olay: 10C'den bir öğrencinin çözümü tamamen siyah geldi. Görsel
1400×1050 boyutundaydı, yani sistemin sıkıştırmasından geçmişti. Parlaklığı
0–13 arasında, ortalaması 4'tü ve renkli kamera gürültüsü taşıyordu. Bu,
karanlıkta ya da objektif kapalıyken çekilmiş gerçek bir fotoğraftı; sistem
hatası değildi (çizim başarısız olsaydı gürültüsüz, tam 0 çıkardı).

- `lib/karanlik-fotograf.ts`: `karanlikMi(rgba)` en parlak %2'lik dilime
  bakıyor; o dilim de 40'ın altındaysa fotoğrafta okunacak bir şey yok.
  Kâğıt, loş odada bile bu eşiğin çok üstünde kalıyor. Kâğıdın küçük bir
  köşesi görünen fotoğraf da reddedilmiyor.
- `gorseliSikistir`: çizimden sonra bu denetimi yapıyor ve
  `KaranlikFotografHatasi` fırlatıyor. Öğrenci şu uyarıyı görüyor:
  "Fotoğraf çok karanlık; çözümün okunmuyor. Aydınlık bir ortamda
  yeniden çekip yükle." Fotoğraf seçilmemiş sayılıyor; gönderim ve yükleme yapılmıyor.
  Çok sayfalı yolda dosyanın adıyla birlikte aynı uyarı çıkıyor.
- Denetim: vitest (eşik ve sıkıştırıcı) ve `el-yazisi-denetimi.mjs` E7.
  E7'de 0–13 gürültülü 1400×1050 JPEG uyarı veriyor ve gitmiyor; aydınlık
  fotoğraf gidiyor.

## 0065 — Öğretmenin Genel sayfası; öğretmenden şubeye tek yönlü duyuru

Öğretmenin isteği: "Müdürün genel sekmesinde olan bilgiler öğretmenlerin
pano sayfasında olsun. Öğretmenlerin Pano sayfasının adı 'genel' olarak
değiştirilsin. Acil durumlarda sadece öğretmenlerin tek taraflı bildirimde
bulunabileceği bir duyuru panosu oluştur. Sadece hangi sınıfa duyuru
yapılacaksa o sınıfın öğrencilerine o duyuru gitsin."

Öğretmenin kararları:

- Genel bilgiler okulun tamamı için hesaplanıyor.
- "Bugün" kartları üstte kalıyor, ama dar satırlarla.
- Duyuruyu yalnız öğrenciler görüyor.
- Bir duyuru birden çok şubeye gidebiliyor.

### Genel sayfası

- **`okul_geneli(p_token)`:** Her öğretmen çağırabiliyor (`_ogretmen`).
  Hesap, `mudur_paneli` (0064) hesabının aynısı; yalnız okul, seviyeler,
  aylar ve şubeler dönüyor.
  - Öğretmen başına etkinlik listesi ve şube kartlarındaki öğretmen adları
    yalnız müdürde.
  - `mudur_paneli` değişmedi. `duyuru_testleri.sql` 1. grup, iki ucun
    okul, seviyeler ve aylar alanlarının birebir eşit olduğunu ölçüyor;
    hesaplar ayrışırsa test kırmızı.
- **İstemci:**
  - `features/genel/GenelOzet.tsx`: müdürün Genel sekmesinin gövdesi,
    ortak bileşen. `MudurGenel` ve öğretmenin `Pano.tsx`'i onu kullanıyor.
  - Öğretmen sekmesinin adı "Genel"; yol aynı (`/ogretmen`). Öğrenci ve
    velide "Pano" kaldı.
  - Bugün bölümü dört dar satır (44–64 px, satırın tamamı düğme). Son
    gönderimler de tek kutuda dar satırlarla.
  - Özet ayrı bir uçtan geliyor. Uç yoksa bölüm hiç çizilmiyor; beklenmeyen
    bir yanıt sayfayı düşürmüyor.
  - Bugün bölümü yeniden KUTU (öğretmenin isteği: "kutu içinde daha
    güzeldi … daha küçük minimal kutular"): telefonda ikişerli, 44–72 px.
    Son gönderimler tek satır (ad, sınıf, kısaltılmış ödev adı, etiket).
  - "Verinizin yedeği" kartı Genel'den **Ayarlar**'a taşındı (öğretmenin
    isteği), yine yalnız sahipte. `docs/yedekleme.md` güncellendi;
    `genel-denetimi` G8 bunu ölçüyor.

### Duyurular

- **Tablolar:** `duyurular` (yumuşak kaldırma: `kaldirildi`),
  `duyuru_siniflari` ve `duyuru_okundu` (öğrencinin duyuruları en son
  gördüğü an). Üçünde de RLS zorunlu ve doğrudan erişim yok.
- **Tek kural, `_ogrencinin_duyurusu`:** Duyuru öğrenciye şu koşulların
  hepsi sağlanınca düşer: öğrencinin şubesine yapılmış, kaldırılmamış, son
  30 günde yapılmış, öğrenci sınıfa geldikten sonra yapılmış (0064'teki
  `sinif_giris` mantığı).
- **Yazma (`duyuru_yayinla`):**
  - Şube yalnız öğretmenin kendi şubesi olabilir; arşivdeki şube
    reddediliyor.
  - Özel ders grubuna yalnız yönetici yazabiliyor.
  - Metin 1–1000 karakter.
  - Vekâletle yazılamıyor (`mesaj_gonder` kuralı).
  - Her gönderim denetim izine yazılıyor.
- **Kaldırma (`duyuru_kaldir`):** yalnız duyuruyu yazan öğretmen.
- **Okuma:**
  - `ogretmen_duyurulari`: öğretmenin kendi duyuruları ve şube başına
    "gören / mevcut" sayısı.
  - `ogrenci_duyurulari` ve `duyurulari_okudum`: yalnız öğrenci; velinin
    jetonu 42501 alıyor.
  - `ogrenci_odevleri` artık `okunmamis_duyuru` da döndürüyor; öğrencinin
    Pano sekmesindeki rozet bu sayı.
- **Öğretmen arayüzü:**
  - Sekme çubuğu dolu, yedinci sekme sığmıyor. Duyurulara Genel sayfasının
    başındaki ve Mesajlar başlığındaki "Duyuru yap" bağlantısıyla
    gidiliyor.
  - Gönderimden önce onay penceresi çıkıyor: "9A, 9B — 56 öğrenci.
    Öğrenciler bu duyuruya yanıt veremez. Gönderilsin mi?"
- **Öğrenci arayüzü:**
  - Pano'nun en başında Duyurular kartı; yanıt alanı yok.
  - Pano açılınca duyurular okunmuş sayılıyor ve rozet hemen düşüyor
    (`OZET_YENILE` olayı).
  - `useKendiOzet` artık uygulama öne gelince ve 10 dakikada bir de
    yenileniyor.
- **Sınır:** Telefona bildirim (push) yok; servis çalışanı bilerek yazılmadı
  (yukarıda). Öğrenci duyuruyu uygulamayı açınca görüyor.
- **Denetim:**
  - `duyuru_testleri.sql`: 6 grup; kusur provası için şube yetkisi, şube
    filtresi, vekâlet, `okul_geneli` kapısı ve kaldırma kuralı tek tek
    kaldırıldı, her biri testi kırmızıya çevirdi.
  - `genel-denetimi.mjs` ve `duyuru-denetimi.mjs` (Chromium).
  - `erisilebilirlik-denetimi` taklitlerine `okul_geneli` eklendi.

## 0066 — Kontrol edilen soru

Öğretmenin isteği: "Gönderilen toplam soru ile kontrol edilen toplam soru
ayrımı olsun." Seçimi: yalnız gönderenler sayılıyor. 30 kişilik şubede 28
kişi 50 soruluk ödevi gönderdiyse sayı 1400.

- **Sunucu:** `okul_geneli` ve `mudur_paneli` aynı alanı döndürüyor:
  `okul.kontrol_edilen_soru`. Bu, yayındaki ödevlere bugün sınıfta olan
  aktif öğrencilerin gönderdiği çözümlerdeki soru sayısının toplamı.
  Süresi dolmamış ödevler de sayılıyor. Soru sayısı girilmemiş ödev
  sayılmıyor.
- **İstemci:** `GenelOzet`'te "Toplam soru" etiketi "Gönderilen soru" oldu;
  seviye kartlarında da aynı. Yanında "Kontrol edilen soru" kutucuğu var.
  Alan gelmezse (0066 öncesi) bu kutucuk çizilmiyor.
- **Test:**
  - `duyuru_testleri` 1. grup: 5 soruluk ödev, iki öğrenciden biri
    gönderdi; sayı +5 artıyor. İki uç hâlâ birebir eşit.
  - Kusur provası: "ödev verilen herkes" sayılınca sayı +10 artıyor ve test
    kırmızıya dönüyor.
  - Ekran denetimleri: `genel-denetimi` G3 ve `mudur-denetimi` (alan
    yokken kutucuk yok).

## Özel ders yalnız sahipte — yazı da (istemci)

Öğretmenin isteği: "Benim dışımdaki diğer öğretmenlerin (müdür dahil)
hesaplarının hiçbir yerinde özel derse ait bir yazı ya da detaya yer
verilmemeli."

Veri tarafı zaten kapalıydı. Özel ders öğrencileri ve grubu yalnız sahibe
dönüyor: `_ogretmenin_ogrencisi`, `_sinif_okuyucusu` ve `mudur_paneli`
özel grubu dışarıda bırakıyor. Öğrenci eklemek de yalnız sahibe açık
(`ogrenci_ekle` → `_yonetici`). Kalan dört SABİT yazı kaldırıldı:

- `GENEL_ACIKLAMA` (öğretmen ve müdür Genel sayfası): "Özel ders grupları
  dahil değil." cümlesi çıkarıldı.
- `Ogrenciler.tsx`: "Öğrenci ekle" penceresindeki "Öğrenci türü / Özel ders
  öğrencisi" seçimi yalnız sahipte görünüyor.
- `SikSayisiSecimi`: ipucu "Okul sınıflarında genellikle 5 şık; 4 şıklı test
  için değiştirebilirsiniz." oldu.
- `Mesajlar.tsx`: sınıfı olmayan öğrencide "Özel ders" yedek yazısı yerine
  satır boş.

`ozel-ders-gizlilik-denetimi.mjs`: sahip olmayan öğretmenin Genel,
Öğrenciler (ekleme penceresiyle), Yeni ödev (4 şık açık) ve Duyurular
sayfalarında, müdürün Genel bakış sayfasında "özel ders" yazısı yok;
sahipte seçenek duruyor. Kusur provası: eski yazılarla 5 sapma.

## 0067 — Ödevler ve cevap anahtarları: sınıf kartında düğme, Genel'de şube şube liste

Öğretmenin istekleri:

- Sınıflar sekmesindeki şube kutusunda düğme sırası "Sınıfı aç → Konu
  analizi → Ödevler ve cevap anahtarları → Onam dökümü" olsun.
- Genel'de "Yayınlanan ödev"e dokununca şube şube ödevler ve cevap
  anahtarları görünsün.

Seçimi: müdür bütün okulu görür, her öğretmen yalnız derse girdiği
şubeleri.

- **Sunucu, `okul_odevleri(p_token, p_onizleme)`:** Yeni hesap yok; her
  şube için `sinif_not_cizelgesi(...)->'odevler'` kullanılıyor. Satır
  kuralları ve kapı (`_sinif_okuyucusu`) oradan geliyor.
  - Kapsam: müdürde bütün şubeler; sahip önizlemesinde (`_yonetici`) de
    bütün şubeler; öğretmende `_ogretmenin_sinifi` olanlar. Arşiv, özel ders
    ve ödevsiz şube listeye girmiyor.
  - Öğretmenin `p_onizleme` ile kapsamını genişletme girişimini iki kapı
    durduruyor: `_yonetici` ve içerideki `_sinif_okuyucusu`. Kusur
    provasında birincisi kaldırıldığında ikincisi tuttu.
- **İstemci:**
  - `siniflar/OdevSatiri.tsx` (sınıf sayfasından taşındı, değişmedi).
  - `siniflar/SinifOdevleri.tsx`: bir şubenin ödevleri ve cevap
    anahtarları; adresi `.../siniflar/:id/odevler`.
  - `genel/OkulOdevleri.tsx`: şube şube açılır kapanır liste; adresler
    `/mudur/odevler` ve `/ogretmen/okul-odevleri`.
  - `GenelOzet`'te "Yayınlanan ödev" kutucuğu gerilmiş bağlantı
    ("Şubelere göre gör ›"). Kart ve sınıf sayfası başlığı yeni sırada.
- **Test:**
  - `okul_odevleri_testleri.sql`: 5 grup. Kusur provası: şube süzgeci
    kaldırılınca ve özel grup dahil edilince test kırmızıya dönüyor.
  - `mudur_testleri` izin listesine `okul_odevleri` eklendi.
  - Ekran denetimleri: `mudur-denetimi` M12, `genel-denetimi` G9,
    `ozel-ders-gizlilik` ve `erisilebilirlik`.

## 0068 — Boş sınıfı silme

Öğretmenin sorusu: "Platform sahibi olarak sınıfı silemiyor muyum?"
Kararı: yalnız **boş sınıf** silinebilir. Yukarıdaki "Arşiv" kuralı
değişmedi: geçmişi olan sınıf silinmez, arşivlenir.

- **`sinif_sil(p_token, p_id)`:**
  - Yalnız sahip, kendi hesabındayken (`_yonetici`; vekâlette yasak).
  - Özel ders grubu silinmiyor (42501).
  - Öğrenci kaydı (aktif ya da pasif) ya da ödev (taslak dahil) varsa
    22023 dönüyor; mesaj sayıyı ve "arşivleyebilirsiniz"i söylüyor.
  - `ogretmen_siniflari` ve `duyuru_siniflari` cascade ile siliniyor.
    Öğrenci ve ödev bağları `restrict`: kontrol atlansa bile veritabanı
    reddediyor (kusur provasında görüldü).
  - Denetim izi: `sinif_silindi`.
- **İstemci:** `Siniflar.tsx`'te "Sil" düğmesi yalnız sahipte ve kartta
  öğrenci ve ödev sıfırken çıkıyor; tıklanınca onay penceresi açılıyor.
- **Test:**
  - `sinif_silme_testleri.sql`: 7 grup. Kusur provası: öğrenci, ödev ve
    özel grup kontrolleri tek tek kaldırıldı; her biri testi kırmızıya
    çevirdi.
  - `sinif-silme-denetimi.mjs`: kusur provasında "boş" şartı kaldırılınca
    2 sapma çıkıyor.

## 0069 — "En çok zorlanılan konular" boşsa nedeni

Öğretmenin sorusu: "10. sınıfların en çok zorlandığı konular neden
gösterilmiyor? Neden yeteri kadar veri yok yazıyor?" Seçimi: ekran nedeni
söylesin.

- **Sunucu:** `okul_geneli` ve `mudur_paneli` (0066'dan kopya)
  `seviyeler[].konu_verisi` alanını döndürüyor: `test_odev`, `dolan_test`,
  `konulu_dolan_test`, `yeterli_konu`, `en_az_cevap`. Hesap kuralı
  değişmedi.
- **İstemci, `lib/konu-nedeni.ts`:** neden şu sırayla seçiliyor: test ödevi
  yok → süresi dolmadı → sorulara konu girilmemiş → konu başına yeterli cevap
  yok → yanlış ya da boş bırakılan konu yok. Metin müdüre de gösterildiği
  için talimat içermiyor, yalnız durumu söylüyor. Alan gelmezse (0069
  öncesi) eski cümle.
- **Test:** vitest; `duyuru_testleri` 1. grup (süre dolunca ve konu
  girilince sayılar değişiyor, iki uç hâlâ eşit); `mudur-denetimi`.

## 0070 — Konu nedeni ayrıntısı: konusu girilmiş testlerin süresi dolmadıysa

Öğretmenin bildirimi: "Sorulara konu girdiğim halde konu girilmediği için en
çok zorlanılan konu gösterilmiyor yazıyor."

Konu analizi yalnız süresi dolmuş testlerden yapılıyor; bu kural
değişmedi. 0069'un "süresi dolan testlerde sorulara konu girilmemiş" yazısı,
konular süresi henüz dolmamış testlere girildiğinde de çıkıyordu. Yazı
doğruydu ama yanıltıcıydı.

- **Sunucu:** `konu_verisi.konulu_test` eklendi: süresine bakılmadan,
  konusu girilmiş yayındaki test sayısı. Gövdeler 0069'dan kopya.
- **İstemci:** Süresi dolan testlerde konu yok ama konulu test varsa yazı
  "konusu girilmiş testlerin süresi henüz dolmadı. Son tarih geçince konular
  burada görünür." Alan gelmezse 0069'daki davranış sürüyor.
- **Test:** vitest; `duyuru_testleri` 1. grup (`1m`: süresi dolmamış
  konulu test `konulu_test`'i artırıyor, `konulu_dolan_test`'i değil);
  `mudur-denetimi`.

## Simsiyah çözüm yine kabul edildi (istemci, SQL yok)

Gerçek olay: 4 Ekim 20:15'te bir öğrencinin çözümü yine simsiyah geldi.
Karanlık fotoğraf denetimi o sırada 6 saattir yayındaydı. Görsel 1400×876
boyutundaydı ve bütün pikseller tam 0'dı. Bu bir kamera fotoğrafı değildi:
kamerada gürültü olurdu. Bugünkü fotoğraf yolu tamamen 0 olan görseli
reddediyor. Geriye üç açık kalıyordu; üçü de kapatıldı.

- **Saydam zemin:** `gorseliSikistir` görseli tuvale zeminsiz çiziyordu.
  Tabletten saydam zeminli dışa aktarılan çözüm JPEG'de siyah zemine
  dönüyordu. Açık renkli mürekkep denetimden geçerdi; koyu mürekkep ise
  "karanlık" sayılıp haksız yere reddedilirdi. Şimdi önce beyaz zemin
  çiziliyor, sonra görsel; PDF yolu bunu zaten yapıyordu.
- **PDF yolu:** PDF'ten üretilen görselde karanlık denetimi yoktu. Şimdi
  `jpeg()` başında `karanlikDenetle` çalışıyor. Hata
  `KaranlikFotografHatasi` olarak yeniden atılıyor ve "PDF açılamadı"
  hatasına dönüşmüyor.
- **Eski sekme:** Yeni sürüm yalnız kapatılabilir bir şerit
  gösteriyordu. Öğrencinin saatlerce açık kalan sekmesinde yeni denetim
  hiç çalışmıyordu. Şimdi öğrenci ve velide (`lib/oto-yenileme.ts`) eski
  sürüm kendini yeniliyor. Yalnız izin verilen ekranlarda yeniliyor: Pano,
  Ödevler, Konular, Ödemeler. Teslim ve mesaj ekranında yenilemiyor, çünkü
  seçilen fotoğraf ya da yazılan mesaj kaybolurdu. Orada şerit görünüyor;
  öğrenci ekrandan çıkınca sekme yenileniyor. Aynı sürüm için yalnız bir
  kez yenileniyor (`sessionStorage`), böylece döngü oluşmuyor. Öğretmen
  ve müdürde şerit aynen sürüyor.
- **Denetim:**
  - vitest: beyaz zemin çizimden önce çiziliyor; ekran listesi; döngü
    koruması.
  - `el-yazisi-denetimi` E8: saydam zeminli, koyu mürekkepli PNG gidiyor;
    yüklenen JPEG'in ortalama parlaklığı 251.
  - E9: simsiyah PDF reddediliyor.
  - E10: eski sekmede Pano bir kez yenileniyor; teslim ve mesaj ekranında
    yenilenmiyor; teslimden çıkınca yenileniyor.
  - Üç mutasyon kanıtı var: beyaz zemin yokken E8 düşüyor, PDF denetimi
    yokken E9 düşüyor, oto-yenileme yokken E10 düşüyor.

## 0071 — Veli ödev kartından soru PDF'i ve çocuğun çözümü

Öğretmen veli hesabında ödev kartına dokundu, hiçbir şey açılmadı. Kart
yalnız puanı, yanlış ve boş soru numaralarını ve eksik konuları
gösteriyordu. Öğretmenin kararı "Çözüm + soru PDF'i" oldu: veli ikisini de
açabilsin, cevap anahtarını asla (Kural 6).

- **`dosya_erisim_izni` (kopya: 0063):** veli dalına soru PDF'i eklendi.
  Şartlar:
  - ödev çocuğun sınıfında ve yayında;
  - `_odev_ogrenciye_dusar` sağlanıyor (veli listesiyle aynı kapsam);
  - dosya depoda var.

  Depo şartının gerekçesi müdür dalındakiyle aynı. Edge Function aynı
  izinle yükleme adresi de üretebiliyor; upsert olmadığı için var olan
  dosyaya yükleme reddediliyor. Bu yüzden veli bu kapıdan dosya
  oluşturamıyor. `anahtar_url` veli dalında hiç geçmiyor. Çözüm
  sayfalarına izin zaten vardı.
- **`veli_paneli` (kopya: 0064):** her satıra `odev_yolu` ve
  `cozum_yollari` eklendi. `cozum_yollari`, `foto_yolu` ile
  `ek_sayfa_yollari`'nın sırasını koruyor. Yalnız yol gidiyor; imzalı adres
  her dokunuşta `dosya-url`'den alınıyor.
- **İstemci (`veli/VeliOdevDosyalari.tsx`):** kartta "Soruları aç (PDF)"
  ve "Çözümü aç" düğmeleri var. Tek sayfa doğrudan açılıyor; çok sayfada
  "1. sayfa …" düğmeleri çıkıyor. Alanlar gelmezse (0071 öncesi) düğme
  çizilmiyor.
  Düğmenin adı "Çocuğunuzun çözümünü aç". Öğretmen, velinin çıplak
  "Çözümü aç" düğmesini cevap anahtarı sanmasını istemedi.
- **Testler:**
  - `odev_pdf_testleri` 6–7. bölümler. "Veli soru PDF'ini açamıyor"
    beklentisi öğretmenin kararıyla tersine döndü. Ölçülenler: depoda
    olmayan dosya, taslak, başka sınıf, onamsız veli ve anahtar
    (teslimden önce ve sonra) kapalı. `veli_paneli` satırında anahtar izi
    yok.
  - `sayfa_siniri_testleri` 11. bölüm: üç sayfa sırayla geliyor.
  - `veli-odev-dosyalari-denetimi` V1–V6.
  - Mutasyon kanıtları: depo şartı kaldırılınca, veliye anahtar izni
    eklenince ve düğmeler kaldırılınca ilgili test düşüyor.

## Cevap optiği: numaralar yukarıdan aşağı (istemci, SQL yok)

Öğretmenin bildirimi: "Öğrenci cevap optiklerinde numaralandırma yukarıdan
aşağıya olsun. Yatay olunca öğrenciler yanlış işaretliyorlar." Tablet ve
bilgisayarda ızgara satır satır ilerliyordu (1 2 / 3 4 …). Öğrenci 1'in
altındaki satırı 2 sanıyordu.

- **`SikListesi` (`components/ui/SikSatiri.tsx`):** CSS çok sütunu
  kullanıyor (`sm:columns-2`, öğretmende ayrıca `lg:columns-3`), sıra
  kâğıt optik gibi: 1. sütun 1–10, 2. sütun 11–20. Sütunları tarayıcı
  dengeliyor (21 soru → 11 / 10).
  - Satır arası boşluk `[&>li]:mb-2`; `space-y` olsaydı ikinci sütunun ilk
    satırı 8 px aşağı kayardı.
  - `break-inside-avoid` bir satırın iki sütuna bölünmesini engelliyor.
  - DOM sırası 1…n olduğu için klavye ve ekran okuyucu sırası görsel
    sırayla aynı.
- Öğretmenin kararıyla öğrenci ekranı (`OdevTeslim`) ve öğretmenin anahtar
  ızgarası (`AnahtarIzgarasi`) aynı bileşeni kullanıyor. Telefonda tek
  sütun, değişiklik yok.
- **Denetim:** `optik-sira-denetimi` O1–O5, satırların ekrandaki konumunu
  ölçüyor. Mutasyon kanıtı: eski `grid-cols` geri konunca sütunlar
  "1 3 5… | 2 4 6…" çıkıyor ve O1, O2 ve O4 düşüyor.

## 0072 — Soru iptali: değerlendirme dışı

Gerçek olay: 10. sınıflara verilen 65 soruluk testte 8. ve 35. soruların
şıkları baskıda çıkmadı ve öğrenciler bu soruları boş bırakmak zorunda
kaldı. Öğretmenin kararları:

- iptal edilen soru **değerlendirme dışı**: puan doğru ÷ 63 × 100, kimse
  kazanmıyor, kimse kaybetmiyor;
- kapsam **aynı ödevin bütün şubeleri**.

Bugüne kadar anahtardan soruyu silmek adil değildi: `_puanla` anahtarsız
soruyu "boş" sayıp paydada tutuyordu.

- **İşaret anahtarın içinde:** `"8": "IPTAL:B"`. Asıl harf saklanıyor, iptal
  geri alınabiliyor. Ayrı sütun yerine bu yol seçildi, çünkü anahtarı
  taşıyan her şey (odev_guncelle'nin yeniden puanlaması, kardeşlere yayma,
  geç teslimde odev_gonder) işareti olduğu gibi taşıyor.
- Soru bazlı bütün hesap üç yardımcıdan geçiyor; değişen yalnız onlar:
  - `_puanla`: iptal sayaçlara girmiyor, paydadan düşüyor.
  - `_konu_analizi`: iptal konu toplamına girmiyor.
  - `_soru_dokumu`: iptal yanlış/boş listesinde yok; ayrı `iptal`
    listesinde. Veli de "Boş: 8, 35" görmüyor.
- **`sorulari_iptal_et` / `soru_iptalini_geri_al`:**
  - Yalnız ödevi veren öğretmen çağırabiliyor (kardeş yaymadaki kural).
  - Ödevi ve arşivde olmayan bütün kardeşlerini işliyor; arşivdeki şube
    atlanıp raporlanıyor.
  - Not değişikliğinin izi: ödev başına `soru_iptal_edildi` (sebep dahil),
    gönderim başına `yeniden_puanlandi`.
  - Elle düzeltilmiş puan (`ogretmen_puan`) korunuyor ve raporda
    listeleniyor.
  - Bütün soruların iptali reddediliyor, çünkü payda 0 olurdu.
- **İstemci:**
  - `SoruIptali` kartı (ödev düzenleme): numaralar, sebep, onay penceresi
    ve şube şube rapor. Rapor üst bileşende tutuluyor; iptalden sonra
    sayfa yenilenince kart yeniden kuruluyor ve rapor kayboluyordu
    (denetimde yakalandı).
  - Izgarada iptal edilen satırda şık düğmesi yok: bir harfe dokunmak
    iptali sessizce bozardı.
  - Öğrenci sonuç ekranında "8 ve 35. sorular iptal edildi; puanın 63 soru
    üzerinden hesaplandı." yazıyor.
  - `OdevSatiri` iptal edilen soruyu "iptal" olarak çiziyor.
- **Bilerek dışarıda kalan:** teslim etmemiş öğrencinin optiğinde iptal
  görünmüyor, çünkü anahtar teslimden önce gitmiyor. O soruyu boş bıraksa
  da cezalandırılmıyor.
- **Testler:**
  - `soru_iptali_testleri.sql`.
  - `soru-iptali-denetimi` İ1–İ5.
  - Mutasyon kanıtları: paydadan düşme kaldırılınca öz-denetim düşüyor;
    kardeş döngüsü kaldırılınca 1d düşüyor; ızgara kilidi kaldırılınca İ3
    düşüyor.

## Dürüst çalışma ilkemiz — öğrenci panosunda sabit kart (istemci, SQL yok)

Başlık sonradan öğretmenin seçimiyle **"Yapay değil, kendi zekâm"** oldu.
Amaç liselilerin ilgisini çekmek; "yapay zekâ"ya doğrudan cevap veriyor.
Başlığın solunda sekizgen içinde 128 px, boydan Ewalu var (yeni `okul` pozu, öğretmenin
seçimi). Kaynak, tanıtım görseli `ewalu-tanitim-kare.jpg`. Kırpma görselin tam
yüksekliğinde; Ewalu baştan ayakkabıya görünüyor, Türk bayrağı ve Atatürk büstü
bütün olarak kadrajda; büst yarım kesilmiyor. Sol kenar 190: bayrak sekizgenin
köşesine değil içine düşüyor (öğretmen: "bayrak da gözükmeli").

Öğretmenin cümlesi: "Bizim açımızdan en kritik konu öğrencilerin ödevleri
eksik ya da yanlış yapmaları değil, yapay zekâ gibi kısa yollara
başvurmadan hazır, emeksiz cevaplar göndermemeleri." İstediği yazı hem ödev
yapımına hem dürüstlük ve şahsiyet kazanmaya katkı sağlamalı; "çok
profesyonel ve pedagojik" olmalı.

- **Metin (`lib/durustluk-metni.ts`):**
  - başlık, üç paragraf (puan yol gösterir; kısa yol eksikleri gizler;
    dürüstlüğün tanımı) ve birinci tekil şahısla üç ilke. Üçüncü ilke
    öğretmenin kendi cümlesi: önce çözümlü cevap anahtarı (ödev
    gönderildikten sonra açılıyor), sonra öğretmen. Kapanış cümlesi
    öğretmenin isteğiyle kaldırıldı;
  - dil kuralları vitest'le ölçülüyor: tehdit ve suçlama yok, yanlış ve
    boş "öğrenmenin parçası", kart kısa;
  - yaptırım cümlesi ödev gönderme ekranında kalıyor
    (`el-yazisi-metni.ts`).
- **Kart (`DurustlukKarti`):**
  - kapatma düğmesi yok, yani sabit;
  - yeri günlük işlerden (yaklaşan ödev, son puan) sonra; ilk satırı
    kaplasaydı öğrenci her gün kaydırıp görmez olurdu;
  - yalnız öğrenci panosunda.
- **Denetim:** `durustluk-denetimi` D1–D6. Mutasyon kanıtı: kart
  kaldırılınca 13 ölçüm düşüyor.

## 0073 — Deneme öğrenci ve deneme veli hesabı

Öğretmenin isteği: "Bir tane deneme yapmak için gerçek olmayan bir öğrenci
için öğrenci hesabı ve aynı şekilde veli hesabı olsun. Gerçek öğrenci ve
velilerin tüm özellikleri birebir olsun. Gerekirse ödev de gönderebileyim."

- **Birebir:** "Deneme Öğrenci" gerçek bir okul sınıfında, gerçek öğrenci
  gibi duruyor: öğrenci kodu, veli kodu, ödev, gönderim, puan, mesaj ve
  onam. Öğrenci ve veli ekranlarında hiçbir değişiklik yok.
- **Hiçbir sayıya girmiyor (`ogrenciler.deneme`):** 21 fonksiyon 0073'e
  kopyalandı; her birinde tek değişiklik deneme filtresi. Öğrenci sayan
  yerde `(x.aktif and not x.deneme)`; öğrenciye bağlanmadan gönderim
  sayan yerde `and not _deneme_mi(g.ogrenci_id)`.
  - Kapsadığı sayılar: sınıf kartları, Genel, müdür paneli, sınıf
    analizi, not çizelgesi, sınıf özeti, konu karnesi, kıyas, öğretmen
    panosu, ödev listesi ve detayı, onam dökümü, okul bilgilendirmesi,
    duyuru mevcudu.
  - E-okul eşitlemesi deneme öğrenciyi "listede yok" diye
    pasifleştirmiyor.
- **Listeler:** öğrenciler, veliler ve ödev gönderimleri satırlarında
  deneme yalnız sahipte görünüyor (`_deneme_gorur`). Öğrenciler
  listesinde "Deneme" etiketi var.
- **Uçlar (yalnız sahip):** `deneme_hesabi`, `deneme_hesabi_olustur`,
  `deneme_sinifi_degistir`, `deneme_sifirla`, `deneme_hesabi_sil`. Hepsi
  denetim izine yazıyor.
- **Sıfırlama:** hesabı silip aynı kodlarla yeniden kuruyor. Gönderim
  satırını silmek yetmiyordu: depodaki eski fotoğraf SQL'den silinmiyor ve
  aynı yola yeniden gönderimde istemci eskisini kullanıyor (0056 notu).
- **Bilinçli:** yedek (`disa_aktar`) deneme satırını da taşıyor; yedek
  eksiksiz kalmalı.
- **Testler:**
  - `deneme_hesabi_testleri.sql`: 18 uç deneme öncesi ve sonrası birebir
    aynı. Ayrıca yetki, birebir giriş ve gönderim, listeler, eşitleme,
    sıfırlama ve silme ölçülüyor.
  - Mutasyon kanıtları: Genel'den filtre kaldırılınca 3a düşüyor;
    gönderim satırı herkese açılınca 4c düşüyor.
  - `deneme-hesabi-denetimi` H1–H6.
- **Yakalanan hata:** üretici, 0018'de kaldırılmış `sinif_kodlari`
  fonksiyonunu yeniden canlandırıyordu; mevcut test bunu yakaladı ve
  fonksiyon listeden çıkarıldı.

### Deneme hesabına tek tıkla geçiş (SQL yok)

Öğretmenin isteği: "Öğretmen ve müdür hesaplarının olduğu yerden deneme
hesabı açabileyim ve oradan tıklayınca anında deneme hesaplarına giriş
yapabileyim."

- **Yer:** Deneme hesabı kartı Ayarlar'dan Öğretmenler sayfasına,
  hesap listesinin altına taşındı. Yalnız sahipte; vekâletteyken gizli.
- **"Öğrenci olarak gir" / "Veli olarak gir":** gerçek girişin aynısı.
  `giris` deneme koduyla çağrılıyor ve sunucu sıradan bir öğrenci ya da
  veli oturumu açıyor. Sunucuda yeni bir kapı yok.
- **Dönüş:** sahibin jetonu vekâletteki gibi `sessionStorage`'da
  (`lib/deneme-oturumu.ts`), yanında deneme öğrencinin kimliği.
  - Öğrenci ve veli kabuğunda kapatılamayan `DenemeSeridi` var. Yalnız o
    kimlikteki oturumda çıkıyor, gerçek öğrenci görmüyor.
  - "Öğretmen hesabına dön" deneme oturumunu sunucuda kapatıyor (`cikis`),
    sahibin oturumunu yazıp Öğretmenler sayfasını yeniden yüklüyor.
- **Neden tam yenileme:** rotalar role göre ayrı ağaçlar. Rol değişince
  öğrenci ağacının `*` yönlendirmesi `git`i eziyordu ve sahip Pano'ya
  düşüyordu; H7 yakaladı.
- **Denetim:** `deneme-hesabi-denetimi` H7–H9.
  - H7: tek tıkla giriş, şerit, yenileme, dönüş.
  - H8: gerçek öğrencide şerit yok.
  - H9: Ayarlar'da kart yok.

## 0074 — Her düzeye ayrı deneme hesabı; geçmiş ödevlerin hepsi açık

Öğretmenin isteği: "Deneme hesabını 9. sınıf olarak seçtiğimde ve deneme
hesabına girdiğimde 9. sınıflara en başından beri verdiğim tüm ödevler
gözüksün. Diğer sınıf düzeyleri için de aynı şey olsun… Ödevlere de
cevap, ödev gönderebilecek şekilde açılsın."

Kararları: görünen ödevler seçilen şubenin bütün ödevleri, çünkü ödevi
düzeyin bütün şubelerine birlikte veriyor. Hesaplar düzey başına ayrı.

- **Kök neden:** `sinif_giris` varsayılanı bugün (0064). 0073'te oluşturma
  ve sıfırlama bu alanı boşaltmıyordu; `_odev_ogrenciye_dusar` de
  oluşturulmadan önce dolan ödevleri gizliyordu. Artık deneme satırında
  `sinif_giris` hep NULL, mevcut satır da bir kez güncellendi. Veli paneli
  ve dosya izni aynı kuralı okuduğu için onlar da açıldı.
- **Süresi geçmiş ödev:**
  - `odev_gonder` (0056 kopyası) deneme hesabında süre kontrolünü
    atlıyor.
  - `ogrenci_odevleri` (0065 kopyası) deneme hesabında `gec_teslim` true
    dönüyor; arayüzdeki üç "teslim kapandı" kapısı bu alanı okuyor.
  - Gerçek öğrenci için ikisi de birebir aynı.
  - Kayıt dürüst: süresi geçmiş ödevdeki deneme gönderimi `gecikmeli`
    görünüyor.
- **Düzey başına bir hesap:**
  - Tek-deneme indeksi kaldırıldı. Kural `_deneme_duzeyi_bos` içinde ve
    eşzamanlı tıklamaya karşı advisory lock alıyor.
  - Eski tek-hesap uçları kaldırıldı. Yeni uçlar: `deneme_hesaplari`,
    `deneme_sinifi_degistir(p_id, p_sinif)`, `deneme_sifirla(p_id)`,
    `deneme_hesabi_sil(p_id)`. Hepsinde koşul `where id = p_id and deneme`.
- **Kart (Öğretmenler):**
  - Her hesap için bir satır: kendi kodları, "Öğrenci olarak gir" ve
    "Veli olarak gir", sınıf değiştirme, sıfırlama, silme.
  - "Her düzeye oluştur" ya da "Kalan düzeylere oluştur" düğmesi, eksik
    her düzeyin ilk şubesinde hesap açıyor.
  - Deneme şeridi hangi sınıfta olunduğunu yazıyor.
- **Testler:**
  - `deneme_hesabi_testleri.sql` 7. grup:
    - aynı düzeyde ikinci hesap açılmıyor;
    - yetki;
    - gerçek öğrencinin kimliğiyle silme, sıfırlama ve taşıma hiçbir şey
      yapmıyor;
    - 10 gün önce verilip dün dolan ödev deneme öğrencide ve velide
      görünüyor, bugün gelen gerçek öğrencide görünmüyor;
    - geç teslimi kapalı, süresi dolmuş ödeve deneme gönderip puan alıyor,
      gerçek öğrenci reddediliyor;
    - sıfırlama yalnız o hesabı etkiliyor.
  - Mutasyon kanıtları:
    - `odev_gonder` istisnası kaldırılınca test "süresi doldu" hatasıyla
      düşüyor;
    - oluşturmada `sinif_giris` bugüne çekilince 7b düşüyor.
  - `deneme-hesabi-denetimi` H1–H9 çoklu hesaba göre güncellendi.

## 0075 — Proje raporu (Okul Gelişim Projesi izleme-değerlendirme)

Öğretmenin isteği: proje ProIz'e işlendi ve izleme-değerlendirme
komisyonu dayanak belgesi istiyor. Talep edilen sayılar: kaç ödev
hazırlandığı, kontrol edilen soru, başarı ve veli onamı.

- **Uç:** `proje_raporu(p_token)`, yalnız sahip (`_yonetici`) ve müdür
  (`_mudur`).
  - Kapsam Genel sayfasıyla aynı: okul sınıfları, aktif öğrenciler,
    deneme hesapları hariç.
  - Yalnız toplu sayılar döner, öğrenci adı yok.
  - Projeye özgü alanlar:
    - kayıt, giriş yapan öğrenci ve veli (alt sınır), veli onamı;
    - hazırlanan ödev (`grup_id` başına bir) ve şubelere ulaşan ödev;
    - çözümlü cevap anahtarı, soru dosyası, konu etiketi;
    - kontrol edilen soru (`okul_geneli` ile aynı tanım) ve otomatik
      puanlanan soru;
    - doğru, yanlış, boş; çözüme ulaşan gönderim;
    - aylara, düzeylere ve öğretmenlere göre kırılımlar.
- **Sayfa:**
  - Müdür kabuğunda "Rapor" sekmesi. Sahip, Öğretmenler sayfasındaki
    "Proje raporu" düğmesiyle sayfayı müdür önizlemesinde açıyor.
  - Altta okulun genel özeti (`GenelOzet`, kabuğun çektiği `mudur_paneli`).
  - "Yazdır / PDF" ile A4 çıktı; kâğıtta okul ve proje başlığı var.
- **Yakalanan hata:** Rapor başlığı `header` etiketiyle yazılmıştı.
  Yazdırma kuralı kabuğun `header`'ını gizlediği için başlık da kâğıttan
  düşüyordu; denetim R3 yakaladı ve başlık `div` yapıldı.
- **Testler:**
  - `proje_raporu_testleri.sql`: önce ve sonra farkı fikstürle ölçülüyor.
    20 alan birebir tutuyor, deneme hesabı hiçbir alana girmiyor.
  - Aynı testte yetki, aylık ve düzey satırları, Genel ile tutarlılık
    ölçülüyor.
  - `mudur_testleri` izin listesine `proje_raporu` eklendi.
  - Mutasyon kanıtları: deneme filtresi kaldırılınca ve grup tekilleştirmesi
    kaldırılınca test düşüyor.
  - Tarayıcı denetimi `proje-raporu-denetimi` R1–R6.

## 0076 — İsimsiz paydaş anketi ve KVKK aydınlatma metni

Denetim öncesi inceleme iki eksik buldu:
- en güçlü eksik kanıt paydaş görüşüydü;
- onam metninde veri sorumlusu, haklar, başvuru yolu ve saklama süresi
  yoktu.

Öğretmenin kararları: anket uygulamanın içinde olacak; onam sürümü
değişmeyecek, eksikler ayrı bir aydınlatma metninde tamamlanacak.

- **Anonimlik sunucuda kuruluyor:**
  - `anket_katilimlari` yalnız tekrarı engelliyor ve kimlik yerine
    tuzlanmış sha256 özeti tutuyor.
  - `anket_yanitlari`'nda kimlik ve saat yok, yalnız haftanın başı var.
  - Yanıt denetim izine bilerek yazılmıyor; iz saati, son görülme saatiyle
    birlikte yanıtı bir kişiye bağlayabilirdi.
  - Sonuçlar grup başına en az 5 yanıt olmadan dönmüyor.
- **Kim yanıtlar:**
  - öğrenci, veli (yalnız onam vermişse) ve öğretmen;
  - müdür ve vekâlet oturumu reddediliyor;
  - deneme hesabının yanıtı kaydedilmiyor.
- **Arayüz:**
  - panolarda davet kartı ("Şimdi değil" kartı bu cihazda gizliyor);
  - erişilebilir anket sayfası: `fieldset` + `legend`, radyo düğmeleri;
  - sahip Ayarlar'dan açıp kapatıyor;
  - sonuçlar Proje raporunda "Paydaş görüşleri" bölümünde.
- **Aydınlatma metni:**
  - Herkese açık, oturumsuz sayfa: `/yeni/aydinlatma/`. Üçüncü giriş
    noktası; sunucuya istek atmıyor.
  - Giriş ekranından, onam ekranından ve sahibin Ayarlar'ından
    bağlantılı.
  - Yazdırılınca imza bloğu çıkıyor.
  - Okulun karar vereceği saklama süresi sabit (`SAKLAMA_SURESI`); boş
    olduğu sürece metin "belirlenecek" diyor.
  - Onam metni ve sürümü (2026-09-7) değişmedi.
- **Testler:**
  - `anket_testleri.sql`: kapalı anket, doğrulama, tek seferlik,
    anonimlik, onamsız veli ve müdür reddi, deneme, n<5 eşiği ve
    dağılım.
  - Mutasyon kanıtları: eşik ve onam kapısı kaldırılınca test düşüyor.
  - `guvenlik_denetimi`: iki yanıtlama ucu gerekçeli beyaz listede.
    Sonuç ve aç/kapat uçları listede değil, öğrenci ve veliyi
    reddetmeye devam ediyor.
  - Chromium denetimleri: `anket-denetimi` A1–A7, `aydinlatma-denetimi`
    K1–K5.
  - Vitest: soru sayıları ve aydınlatma metninin içeriği.

## 0077 — Anket sonuçlarında alt sınır yok

Öğretmenin kararı: "Biz toplamda 4 öğretmeniz… alt sınır olmasın. Bir
kişi bile yorum yazsa gösterilsin. Öğrenci ve velilerde de aynı şey
olsun." 0076'nın 5 yanıt eşiğiyle öğretmen anketi hiç görünmezdi.

- Değişen tek fonksiyon `anket_sonuclari` (0076 kopyası, eşik 1). Tek yanıt
  da dağılımıyla ve görüşüyle gösteriliyor; yanıtsız grupta "Henüz yanıt
  yok" yazıyor.
- Yanıt tarafındaki anonimlik aynen duruyor: yanıtta kimlik ve saat yok,
  katılım tablosunda tuzlanmış özet var.
- Bilinen sonuç öğretmene söylendi: küçük grupta yanıtlayan kişi tahmin
  edilebilir.
- Testler:
  - `anket_testleri.sql` 5. grup: tek yanıtta dağılım ve görüş var,
    yanıtsız grup boş.
  - Mutasyon kanıtı: eşik 5'e geri alınınca test düşüyor.
  - `anket-denetimi` A5: tek öğretmen yanıtı görünüyor, alt sınır
    yazısı yok.

## 0078 — Ödevin her sayfası zorunlu

Öğretmenin isteği: "Verdiğim ödev kaç sayfalık ödevse otomatik olarak o
kadar sayfa gönderim hakkına sahip olsun öğrenciler… görsel birleştirme,
tek PDF gönderme detaylarını kaldır… yapılan ödevlerin her sayfasını
göndermek zorundalar." Depolama farkı yok: PDF de cihazda aynı ayarla
JPEG'e çevriliyor (1400 px, 0.72); belirleyici olan sayfa sayısı.

Öğretmenin üç kararı:
- Kural yalnız **yeni ödevlerde**. Eski ödevler, eski gönderimler ve
  puanlar değişmiyor.
- Sayfa sayısı soru PDF'inden **otomatik** geliyor (`pdfSayfaSayisi`);
  öğretmen düzeltebiliyor (kapak, açıklama sayfası).
- Soru PDF'i yoksa öğretmen sayıyı **yazıyor**; alan zorunlu, boşken
  kayıt yok.

Sunucu (`0078_tum_sayfalar_zorunlu.sql`):
- `odevler.tum_sayfalar boolean default false`. Eski satırlar false →
  eski kural (en az 1, en fazla N). `odev_olustur` yeni ödevi true yazıyor.
- Üst sınır 8 → 40: iki kısıt, `_cozum_yolu_gecerli` yol düzeni `-2..-40`.
- `odev_gonder` (0074 kopyası): `tum_sayfalar` ise `1 + ek < sayfa_limiti`
  reddediliyor ("Bu ödev N sayfa; her sayfanın çözümünü eklemelisin (k
  sayfa eksik)."). Fazla sayfa eski mesajla reddediliyor.
- `odev_guncelle`: yeni düzendeki ödeve gönderim yapıldıysa sayfa sayısı
  değiştirilemiyor — öğrenciler arasında farklı kural olmasın.
  **0079'dan beri bu kilit yok** (aşağıya bakın).
- `odev_kardeslere_yay`: bayrak taşınıyor; gönderim yapılmış kardeşte
  eski sayı ve bayrak korunuyor.
- `odev_detay` bayrağı döndürüyor. Yeni uç `odev_sayfa_kurali` → `{sayfa,
  tum_sayfalar}`, yalnız ödevin öğrencisine (`odev_sayfa_siniri` ile aynı
  yetki; eski uç duruyor, istemci uç yoksa ona düşüyor).
- Gövdeler mekanik kopya; `sayfa-zorunlu-denetimi.mjs` A1–A2 farkı ölçüyor.

İstemci:
- Öğretmen: `SayfaSayisi.tsx` (oluşturma ve düzenleme). Gönderim varsa
  salt okunur ve nedeni yazıyor. Eski ödevde "önceki düzende verildi"
  notu.
- Öğrenci: tek yol `SayfaSahnesi`. Sayaç "5 / 8 sayfa eklendi · 3 sayfa
  eksik"; ilk açılışta gerekçe ("Öğretmenin çözüm yolunun tamamını
  görebilsin diye…"); her sayfada yerinde "Değiştir". Eksik sayfayla
  gönder dokunulunca çağrı yapılmıyor, eksik sayısı yazıyor.
- Birleştirme kodu ve metinleri silindi; tanıtım cümlesi "eksik sayfayla
  teslim tamamlanmaz".

Testler: `sayfa_zorunlu_testleri.sql` (7 grup; eksik/fazla/tam, eski
ödev, 40 sınırı, güncelleme kilidi, kardeş koruması, yetki, deneme;
mutasyon kanıtı: eksik sayfa denetimi ve kilit kaldırılınca düşüyor),
`sayfa_siniri_testleri.sql` 1–40'a uyarlandı, `guvenlik_denetimi`
beyaz listesinde `odev_sayfa_kurali`. Chromium: `sayfa-zorunlu`
(Z1–Z4), `pdf-cozum` (P1–P8, gerçek 20 sayfalık PDF), `sayfa-siniri`.

## 0079 — Sayfa sayısı düzenlemede her zaman değiştirilebilir

Öğretmenin isteği: "Öğrencilerin gönderebileceği çözüm sayfa sayısı
süresi dolmayan ödevler için de geçerli olsun. Ya da düzenleme yaparken
sayfa sayılarını da düzenleyebilelim… ödevi gönderdikten sonra."

Öğretmenin iki kararı:
- **Eski ödev düzenlenince geçer.** Sayfa sayısı yazılıp kaydedilen ödev
  "her sayfa zorunlu" olur. Hiçbir ödev kendiliğinden değişmez; 0079 veri
  güncellemiyor.
- **Gönderenler olduğu gibi kalır.** Gönderilmiş çözümler ve puanlar
  değişmez. Yeni sayı henüz göndermeyenler için geçerli. Gerekirse
  "Gönderimi yeniden aç" (0056) kullanılır.

Sunucu (`0079_sayfa_sayisi_duzenleme.sql`, 0078'den mekanik kopya):
- `odev_guncelle`:
  - 0078'deki kilit kalktı.
  - `p_sayfa_limiti` geldiyse `tum_sayfalar = true` yazılıyor.
- `odev_kardeslere_yay`: gönderimli kardeşte eski kuralı geri yazan blok
  kalktı. Sayı ve bayrak bütün kardeşlere taşınıyor.
- Görüntüleyiciler sayfaları gönderimin kendi `ek_sayfa_yollari`ndan
  okuyor. Sayı küçülse de gönderilmiş sayfalar görünüyor.

İstemci:
- `SayfaSayisi` her ödevin düzenleme ekranında görünüyor ve kilitlenmiyor.
  Gönderim varsa "gönderilmiş çözümler ve puanlar değişmez" uyarısı
  çıkıyor.
- Eski ödevde not "Kaydettiğinizde … her birini göndermek zorunda olur"
  diyor. Eski ödevde sayı her kayıtta gönderiliyor (geçiş için); yeni
  ödevde yalnız değiştiyse.
- Yeni soru PDF'i seçilince sayı, gönderim olsa da kutuya öneriliyor.

Testler ve denetimler:
- `sayfa_duzenleme_testleri.sql`, 5 grup:
  - gönderimli ödevde sayı değişiyor, önceki gönderim aynı kalıyor;
  - yeni sayı göndermeyene uygulanıyor, sayı büyüyünce de küçülünce de;
  - eski ödev sayıyla kaydedilince geçiyor, sayısız kaydedilince geçmiyor;
  - kardeşe taşınıyor;
  - yeniden açılan gönderim yeni sayıya uyuyor.
- Mutasyon kanıtları: kilit, bayrak ve kardeş koruması geri konunca test
  düşüyor.
- `sayfa_zorunlu_testleri.sql` 5. grup yeni kurala çevrildi.
- Chromium:
  - `sayfa-duzenleme` A1–A2 (gövde farkı) ve D1–D2 (360 px, eski ödev,
    gönderim uyarısı);
  - `sayfa-siniri` B7 yeni kurala çevrildi.
- `kardes-yayma` 4. bölümdeki önceden kalma yanlış alarm düzeltildi. Sayfa
  metninde "uygula" aranıyordu; geç teslim seçimindeki "Kural sunucuda
  uygulanır" cümlesi bu aramayı yanıltıyordu. Artık düğmeye bakılıyor.

## Yan menü: Öğretmenler, Ayarlar, Çıkış sekmelerin altında (istemci)

Öğretmen: "Öğretmenler, ayarlar, çıkış çok altlarda kalıyor."

**Neden aşağıdaydı?** Geniş ekranda (`lg`) bu grup `mt-auto` ile yan
menünün dibine itiliyordu. Yan menü içerikle aynı boya uzuyor. Uzun bir
sayfada üç bağlantı sayfanın en altına düşüyordu; ölçümde 3600 px'lik
sayfada 3500 px'in altındaydı.

**Ne değişti?**
- Grup artık sekmelerin hemen altında, ince bir ayraçla.
- Ayarlar bağlantısı da 44 px oldu; önceden 36 px civarındaydı.
- Dar ekranda bir şey değişmedi: Çıkış üst çubukta, Ayarlar ve
  Öğretmenler Genel sayfasında.

**Denetim:** `kabuk-denetimi` 7. grup. İçerik 3000 px uzatılıyor, ölçüm
1280×800'de yapılıyor. Ölçülenler:
- üç bağlantı kaydırmadan görünüyor;
- son sekmeden en fazla 200 px aşağıda;
- 44 px+.

Kusur provası: `mt-auto` geri konunca 6 ölçüm kırmızı.

**Ayrıca:** onam ekranındaki "KVKK aydınlatma metnini" bağlantısı 44 px
yapıldı. Bağlantı 40 px kalıyordu ve `onam-denetimi` 9. grup ana dalda da
kırmızıydı.

### İkinci tur: grup ekranın altında, kaydırmadan görünür

Öğretmen, grup sekmelerin altına alınınca şöyle dedi: "Çok yukarda olmuş.
Aşağıda ekranın altında ama ekranı kaydırmayacak şekilde yerleştirilsin."

**Ne değişti?**
- Yan menü ekran boyunda ve yapışkan
  (`lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto`).
- Grup yeniden `mt-auto` ile menünün dibinde. Menü ekran boyunda olduğu
  için menünün dibi artık ekranın dibi.
- Sayfa ne kadar uzun olursa olsun, üç bağlantı ekranın altında görünüyor.
  Sayfa kaydırıldığında da yerinde kalıyor.
- Kısa ekranda menü kendi içinde kayıyor.

**Denetim:** `kabuk-denetimi` 7. grup yeniden yazıldı. İçerik 3000 px
uzatılıyor, ölçüm 1280×800'de yapılıyor. Ölçülenler:
- sayfanın başında da sonunda da üç bağlantı ekranda;
- Çıkış ekranın dibine 40 px'ten yakın;
- üçü de ekranın alt yarısında;
- her biri 44 px+.

Kusur provaları:
- yapışkan menü kalkınca 4 ölçüm kırmızı (eski "en dipte" hâli);
- `mt-auto` kalkınca 2 ölçüm kırmızı (bir önceki "çok yukarıda" hâli).

## 0080 — İki ortalama: yaptığı ödevler · tüm ödevler

Öğretmen: "Yaptığı ödevden aldığı ortalaması ve yapılan yapılmayan tüm
ödevlerden aldığı ortalaması ayrı ayrı yazılsın… amacım ödevini yaparsa
ortalamasının ne kadar yükseleceğini görmesi."

**Kararlar (öğretmenden):**
- İki ortalamayı öğretmen, öğrenci ve veli birlikte görür.
- Puanlanmamış gönderim, puan verilene kadar iki ortalamaya da girmez.
  Yalnız hiç gönderilmemiş ödev 0 sayılır. 0051'den beri öğretmen listesi
  puanlanmamış gönderimi 0 sayıyordu; bu düzeltildi.

**Sunucu (`0080_iki_ortalama.sql`):**
- Yeni dahili yardımcı `_ogrenci_ortalamalari(öğrenci, sınıf, sınıfa
  geliş)`. İki ortalama ve sayılar tek yerde hesaplanır. Ödev kümesi:
  sınıfın yayındaki, süresi dolmuş ve öğrenciye düşen ödevleri. Dışarıya
  kapalı (`revoke all`).
  - `yapilan_ortalama` = puanlı gönderimlerin ortalaması;
  - `tum_ortalama` = puanlı gönderimler + gönderilmemişler (0);
  - `odev_sayisi`, `yapilan`, `yapilmayan`, `puan_bekleyen`.
- `sinif_ogrenci_ozeti` (0073'ten mekanik kopya): `ortalama` artık
  yardımcının tüm ödevler ortalaması; yeni alanlar `yapilan_ortalama`,
  `puan_bekleyen`.
- `kendi_karnem` (0064'ten mekanik kopya): `genel_ortalama` yardımcıdan
  (anlam aynı: yaptığı ve puanlanmış ödevler). Yeni alanlar `tum_ortalama`,
  `yapilmayan`, `puan_bekleyen`. Ödev kümesi öğretmen listesiyle birleşti:
  sınıfa gelmeden önce kapanmış ödev buraya da girmiyor. Sınıf ortalaması
  ya da sıralama yine yok.

**İstemci:**
- Öğrenciler → sınıf: her satırda "Yaptığı ödevler" ve "Tüm ödevler"
  etiketli iki sayı, altında sayılar ve "N ödev puan bekliyor". Puanlı
  gönderimi olmayan öğrencide "Yaptığı ödevler" tire (sıfır değil).
- Sınıf çıktısı: tabloda iki sütun, veli fişinde iki ortalama.
- Öğrenci ve veli karnesi: `IkiOrtalamaKarti` ve
  `lib/ortalama-farki-metni.ts`. Fark cümlesi aritmetik olarak her zaman
  doğru olanı söyler: "Yapmadığın 2 ödev 0 sayıldığı için tüm ödevlerin
  ortalaması 15,6 puan daha düşük. Bundan sonraki ödevlerini yaptıkça sıfır
  sayılan ödevlerin ortalamadaki ağırlığı azalır." "Ortalaman X olur" ya
  da "fark kapanır" denmiyor: yeni ödevin puanı bilinmiyor.
- Eski sunucuda (alanlar gelmezse) ekranlar eski tek ortalamayla kalır.

**Testler:**
- `iki_ortalama_testleri.sql` (6 grup): 80 · 60 · gönderilmemiş ·
  puanlanmamış → 70 / 46,67; karne aynı (1 hane); puan verilince
  güncelleniyor; başka sınıf 42501; yardımcı kapalı; deneme hesabı yok.
- Mutasyon kanıtları: puanlanmamışı 0 sayan formül 1b'de, eski iki gövde
  1a ve 3a'da düşüyor.
- `kendi_karnem_testleri.sql` 3c: izinli ikinci anahtar `tum_ortalama`.
- Chromium: `iki-ortalama` A1–A2 (gövde farkı), D1–D5 (360 px, üç rol,
  çıktı, eski sunucu).

## Soru kâğıdına çözüm — çıktı alıp soruların üzerine yazmak (16 Ekim)

Öğretmenin isteği: *"çözümünü kendi el yazınla teslim et kısmı var öğrenci
ödevini gönderirken. Orada kâğıt üzerinde yazıyor. Kâğıt üzerinde de boş
kâğıt üzerinde olmasın. Çıktı alarak mümkünse eğer. Çıktı alınan kâğıdın
üzerinde, yani soruların üzerinde ve soruların altındaki boşlukta
çözümlerini yaparlarsa daha iyi olur."*

Gerekçe somut: boş kâğıtta soru ile çözüm ayrı düşüyor ve öğretmen hangi
çözümün hangi soruya ait olduğunu ayrı bir zihinsel işle kuruyor.
Soruların üzerine yazılmış bir kâğıtta o iş kendiliğinden bitmiş oluyor.

### Öğretmenin dört kararı

| Soru | Karar |
| --- | --- |
| Kim yazdıracak | **Öğrenci ya da veli** — öğretmen tarafına toplu çıktı bu turda yok |
| Kâğıt düzeni | **"Hazırladığım sayfa nasılsa öyle çıktı alınsın. Herhangi bir değişiklik olmasın."** |
| Yazıcısı olmayan | Boş kâğıt yolu **duruyor, ikinci sırada** + **her çözümün başına soru numarası** |
| Düğme adı | **"Soruları yazdır" + cihaza göre adım** |

### PDF'e DOKUNULMADI — ve bu bilinçli

En beklenen tasarım, soru sayfasını A4'ün üst yarısına küçültüp altını
çözüm için boş bırakmaktı; boşluk o zaman **garanti** olurdu. Öğretmenin
kararı bunu kapattı: *"Hazırladığım sayfa nasılsa öyle."* Sayfa
küçültülmüyor, üstüne künye konmuyor, araya boş çözüm kâğıdı eklenmiyor.

Teknik taraf da bu kararı destekliyor: `odev-kunye.ts`'in başındaki nota
göre öğretmenin gerçek PDF'lerinde **sorular görsel olarak gömülü**, metin
katmanında yok — sayfayı yeniden akıtmak zaten mümkün değildi. Yapılabilecek
tek şey rasterleştirip yeniden yerleştirmekti ve o da "değişiklik olmasın"a
aykırı.

### DÜRÜST SINIR: SEKİZ yazdırmıyor, tarayıcı yazdırıyor

Soru PDF'i imzalı bir adreste (60 sn) duruyor ve öğrencinin tarayıcısında
açılıyor; yazdırma komutu tarayıcının kendisinde. Gizli bir `<iframe>`e
PDF yükleyip `print()` çağırmak **masaüstünde çalışır, telefonda
çalışmaz** — ve bu ekranın öğrencileri telefonda.

Üstelik bu düğmenin geçmişinde tam o kapıdan gelmiş **gerçek bir arıza**
var: `services/dosya-ac.ts`'in başındaki nota göre öğrenciler "Soruları aç
(PDF)"a basınca hiçbir şey olmadığını, üç cihazda denediklerini bildirdi;
sekme imzalı adres geldikten sonra açıldığı için iPhone Safari ve uygulama
içi tarayıcılar onu açılır pencere sayıp sessizce engelliyordu. Çözüm,
sekmeyi **dokunuş anında** açıp adres gelince yönlendirmek oldu.

Bu tur o kanıtlanmış yolun dışına çıkmıyor: **"Soruları yazdır" dosyayı
açıyor**, yazdırmayı öğrenci yapıyor, ve cihazın adımı düğmenin hemen
altında yazılı duruyor — `lib/yazdirma-yonergesi.ts`:

| Cihaz | Cümle |
| --- | --- |
| iPhone / iPad | Açılan sayfada Paylaş ⬆ → Yazdır |
| Android | Açılan sayfada ⋮ menüsü → Yazdır |
| Mac | Açılan sayfada ⌘ + P |
| Windows / Linux | Açılan sayfada Ctrl + P |
| Tanınmayan | Açılan sayfada tarayıcının yazdırma seçeneğini kullan |

**Tanınmayan cihaz boş dönmüyor** ve bu ölçülüyor: boş dönseydi bilinmeyen
bir tarayıcıda öğrenci hiçbir şey okumazdı.

**iPadOS 13'ten beri iPad kendini Mac gibi tanıtıyor** — aynı tarayıcı
dizesi, iki farklı cevap; ayrım `maxTouchPoints`'te. Bu ölçüm olmasaydı
iPad'li öğrenci "⌘ + P" okurdu, o tuşlar onda yok.

### Adım neden kartta değil, düğmenin altında

`DosyaAcici` kartına koymak düşünüldü ve bırakıldı: o kart dosya
**açıldıktan sonra** beliriyor, o anda öğrenci zaten öteki sekmede — adımı
okumak için geri dönmesi gerekirdi. Düğmenin altında, dokunmadan önce
okunuyor. Denetim "ekranda bir yerde var" demiyor, **görünür** olduğunu ve
düğmenin **altında** durduğunu sayıyor.

### Boş kâğıt yolu kaldırılmadı

Türkiye'de her evde yazıcı yok. Boş kâğıdı kaldırmak, yazıcısı olmayan
öğrencinin ödev gönderememesi demekti — teslim oranı düşerdi. Yol ikinci
sırada duruyor ve **soru numarası** kuralıyla geliyor: numara yazılırsa
çıktısı olmayan öğrencinin kâğıdı da okunabilir kalıyor.

**Numara kuralı ölçülemez bir kuraldır** ve bu dürüstçe yazılı: yazılım
kısıtı değil, el yazısı kuralının kendisi gibi yazılı bir kural. Denetim
onun **yazdığını** ölçebiliyor, **uygulandığını** ölçemez; asıl denetim
öğretmenin "yeniden aç" yolu (0056).

### Sıra: çıktı → tablet → boş kâğıt

Öğretmenin ikinci düzeltmesi boş kâğıt ile tableti yer değiştirdi. Gerekçe
sırayı okunur kılıyor: **ilk iki yolun ortak yanı, çözümün SORULARIN
ÜZERİNE yazılması** — kâğıtta ya da ekranda. Boş kâğıt bu bakımdan
ikisinden de ayrı ve en sonda duruyor: yürüyen bir yol, ama tercih edilen
değil.

**Çıktı ve tablet İKİSİ BİRDEN "Önerilen"** (öğretmenin üçüncü
düzeltmesi), çünkü ikisi de aynı şeyi yapıyor: çözüm soruların üzerine
yazılıyor. Yalnız çıktıyı önermek, iPad'iyle doğru olanı yapan öğrenciye
ikinci sınıf bir yol seçmiş hissi verirdi. **Önerilmeyen tek yol boş
kâğıt** — ve denetim bu ayrımın kaybolmadığını ayrıca sayıyor: üçü birden
işaretlenseydi işaret hiçbir şey ayırt etmezdi. İki kusur provası
(işaretin üçe yayılması, tabletten kalkması) ikisini de kırıyor.

İşaret **başlığın altında, kendi satırında** (öğretmenin isteği). Başlığın
yanında "· Önerilen" olarak duruyordu ve dar sütunda satır kırılınca nokta
sallantıda kalıyordu; kendi satırına inince hem o sorun kalktı hem üç kutu
aynı hizada okunuyor.

### Sıra öğretmenin kararı — ve ekrandan ölçülüyor

Üç yol `YOLLAR` dizisinde duruyor, ekran diziyi olduğu gibi çiziyor ve
denetim **sırayı ekrandan okuyor**, veriden değil. Diziye bakan bir ölçüm,
ekran listeyi ters çevirse de yeşil kalırdı — kusur provası tam bunu
yapıyor ve ölçüm kırmızı yanıyor.

"Önerilen" işareti **yazıyla** da duruyor: yalnız renkli bir şerit, renk
körü birine ve ekran okuyucuya hiçbir şey söylemez.

### Sunucu değişmedi

`odev_yolu` hem öğrenciye hem veliye zaten geliyordu. **Migration yok,
panel adımı yok, yeni uç yok** — yayın yalnız siteden.

### Kusur provaları — yedisi de ısırdı

| Prova | Kırılan |
| --- | --- |
| Yollar ters çevriliyor | `çıktı yolu BİRİNCİ sırada` |
| Boş kâğıttan numara kuralı siliniyor | `kartta boş kâğıtta soru numarası kuralı` |
| "Önerilen" yazısı gizleniyor | `önerilen yol yazıyla işaretli` |
| Cihaz adımı gizleniyor | `adım dokunmadan görünür` |
| Dosyasız ödevde de düğme çiziliyor | `soru dosyası yokken "Soruları…" düğmesi yok` |
| Veli düğmesi başka dosyayı istiyor | `"Soruları yazdır" → odev/baska/x.pdf` |
| `yazdirmaAdimi` tanınmayanda boş döner | birim testi (iki iddia) |

### Bu turda EKRAN GÖRÜNTÜSÜ iki kusur buldu

Birim testler ve tarayıcı denetimi yeşilken ekran görüntüsüne bakmak iki
ayrı kusur gösterdi. İkisi de aynı aileden: **bir metni değiştirmek, onun
ekrana ulaştığını kanıtlamaz.**

**1. Ölü sabit.** Soru numarası kuralı önce `el-yazisi-metni.ts`'teki
`YUKLEME_IPUCU` sabitine yazılmıştı. O sabit **hiçbir ekran tarafından
çizilmiyordu** — yalnız kendi testi okuyordu; öğrencinin gördüğü ipucu
`cozum-sayfalari.ts`'teki `sayfaIpucuMetni`'nden geliyor. Birim testi
yeşildi ve hiçbir şey ölçmüyordu. Ölü sabit silindi, kural gerçekten
çizilen metne taşındı ve denetim artık **ekranı** okuyor ("numara kuralı
hem kuralda hem ipucunda"). Kusur provası bunu kırıyor.

**2. Olmayan düğmenin tarifi.** Öğretmen bazı ödevlere soru dosyası
eklemiyor (`odev_yolu` null). O ödevde ekranda ne "Soruları yazdır" var ne
"Soruları aç (PDF)" — ama kart üç yolu birden çiziyor ve ikisi o iki
düğmeyi adıyla tarif ediyordu. `yollariSec(soruDosyasiVar)` eklendi: soru
dosyası yoksa yalnız boş kâğıt yolu kalıyor. Ayıklama yapıyor, **yeniden
sıralamıyor** — sıra öğretmenin kararı.

### Bu turda bulunan, bu turla ilgisi olmayan arıza

`coklu-sinif-denetimi.mjs` 3. grubu **dört iddiada kırmızı** yanıyor
(`odev_olustur` yedek davranışı: 0030 çalıştırılmamışsa tek sınıfta eski
uca düşme ve Türkçe açıklama). Bu turun değişiklikleriyle ilgisi yok ve
ölçüldü: **değişiklikler saklanıp (`git stash`) yayındaki paketle
koşulduğunda da aynı dört hata çıkıyor.** Öğretmen ekranının ödev oluşturma
yolunda, ayrı bir turda ele alınacak.

## 0081 — Gönderimi iptal ederken yeni son tarih ve öğrenciye haber (18 Ekim)

Gerçek olay, öğretmenin anlatımıyla: *"Bir öğrenci çözüm yaptığı sayfaları
kaybettiği için gönderemediğini söylüyor. 'Çözümleri yaptığım sayfaları
kaybettiğimden yükleyemedim. Özür dilerim, bir daha olmayacak' demiş ve boş
sayfa göndermiş diğer sayfaları. Bu ödevi ben kabul etmek istemiyorum.
Böyle durumlarda ödev gönderimini iptal etmek istiyorum."*

**Aradığının büyük kısmı 0056'dan beri yayındaydı:** "Gönderimi yeniden aç"
sebep istiyor, gönderimin tamamını denetim izine yazıp satırı siliyor,
öğrenci süre dolmuş olsa bile yeniden gönderebiliyor. Eksik olan iki şey
vardı; üçüncüsü bilinçli olarak eksik bırakıldı.

### Öğretmenin üç kararı

| Karar | 0056 | 0081 |
| --- | --- | --- |
| Yeni son tarih | yok — süre **sınırsız** açılıyordu | tarih veriliyor, sonra kapı yine kapanıyor |
| Öğrenciye haber | hiç gitmiyor; gönderim **sessizce** kayboluyor | yazılan sebep öğrenciye **mesaj** olarak gidiyor |
| "Gecikmeli" damgası | kalıyor | **kalıyor** + yanında "ek süre verildi · \<tarih\>" |

### NEDEN `gecikmeli` DEĞİŞMEDİ — ölçüldü

`_gecikmeli(gonderim_zamani, son_tarih)` üründe **43 ayrı yerde** anlık
hesaplanıyor: pano sayıları, ödev listeleri, öğrenci ve veli ekranları.
Kişisel tarihin gecikme hesabına girmesi 43 çağrı noktasının hepsinin bu
tabloyu bilmesi demekti; biri atlanırsa bir ekranda gecikmeli, öbüründe
değil görünürdü.

Öğretmene soruldu, kararı: **gecikmeli kalsın, yanında ek süre verildiği
yazılsın.** Kayıt böylece dürüst kalıyor — öğrenci sınıfın son tarihini
gerçekten kaçırdı — ve sebebi de görünüyor.

### Neden ayrı tablo (`odev_ek_sure`)

0056 istisnayı **denetim izinden türetiyordu**: `_gonderim_yeniden_acildi`
bir boolean dönüyordu ("süreye hiç bakılmasın") ve bu yeterliydi. Bir
**kapıyı yöneten tarih** ise her gönderim denemesinde okunuyor ve
öğrencinin ekranında yazıyor; jsonb içinden ayıklanan bir tarih hem
kırılgan hem sorgulanamaz olurdu. Tablo RLS ile tamamen kapalı
(`using (false)`), yalnız `SECURITY DEFINER` uçlar okuyor.

### İki kapı bilerek yan yana

`odev_gonder` içindeki istisna artık iki şeye bakıyor:

```sql
and not exists (select 1 from public.odev_ek_sure e
                 where e.odev_id = p_odev and e.ogrenci_id = o.ogrenci_id
                   and (now() at time zone 'Europe/Istanbul')::date <= e.son_tarih)
and not public._tarihsiz_yeniden_acildi(p_odev, o.ogrenci_id)
```

İkincisi **yalnız 0081'den önce** açılmış ve henüz göndermemiş öğrenciler
için duruyor: onların tarihi hiçbir yerde yazmıyor ve uydurmak veri
uydurmak olurdu. Migration kaç kişinin bu durumda olduğunu `raise notice`
ile bildiriyor; sayı zamanla sıfıra iner.

**İlk yazımda buradan bir kusur çıktı ve test yakaladı.** Eski yardımcı
(`_gonderim_yeniden_acildi`) *her* yeniden açmada doğru dönüyordu — yani
0081'in verdiği kişisel tarihi anlamsız kılıyor, süre yine sınırsız
kalıyordu. Yardımcı `_tarihsiz_yeniden_acildi` olarak yeniden yazıldı:
yalnız `yeni` alanında `son_tarih` **bulunmayan** denetim izi satırlarına
bakıyor. Eskisi `drop function` ile düşürüldü ve kapının ona bir daha
başvurmadığı öz-denetimde sayılıyor.

### 0007 tuzağı yine kapatıldı

İmza değişti (`p_son_tarih date` eklendi), bu yüzden **eski üç argümanlı
sürüm açıkça düşürülüyor**:

```sql
drop function if exists public.gonderimi_yeniden_ac(text, uuid, text);
```

Bırakılsaydı PostgREST ekranın çağrısını ona çözer, ekran tarihi
gönderdiğini sanırken hiçbir şey kaydedilmezdi. Kusur provası bunu
doğruluyor: eski uç elle geri konduğunda test `is not unique` ile düşüyor.

### Sebep öğrenciye gidiyor — ve öğretmen bunu önceden biliyor

Mesaj `kanal = 'ogrenci'` ile, gönderimin silinmesiyle **aynı işlemde**
yazılıyor: mesaj yazılamazsa iptal de olmuyor. Öğrencinin kendi
yazışmasına düşüyor, **veli görmüyor** (0025'in ayrımı).

Diyalogda *"Yazdığınız sebep öğrenciye mesaj olarak gönderilir"* yazıyor ve
altında **mesajın önizlemesi** duruyor. Bu uyarı olmasaydı öğretmen oraya
kendine not yazar ve notu öğrenci okurdu. Cümleyi sunucu kuruyor;
`lib/iptal-metni.ts`'teki kopya yalnız önizleme ve `iptal-metni.test.ts`
**migration dosyasının gerçek metnini okuyarak** ikisinin ayrışmasını
engelliyor.

### Ekrana düşen alanlar

`ogrenci_odevleri` ve `odev_gonderimleri` **imzaları değişmeden** yanıtlarına
`ek_sure` ekliyor.

- **Öğretmen** — gönderim listesinde "ek süre verildi · 25 Ekim 2026".
  En çok gerektiği yer **"Göndermeyenler"**: iptalde satır silindiği için
  öğrenci oraya düşüyor ve öğretmen verdiği tarihi başka hiçbir yerde
  göremezdi.
- **Öğrenci** — "Sana verilen süre: 25 Ekim 2026". Ekranın kapısı da bu
  tarihi okuyor: sınıfın tarihi geçmiş olsa bile **"Teslim kapandı" yazmıyor
  ve yükleme açık kalıyor**; `lib/iptal-metni.ts`'teki `ekSureAcik`,
  sunucudaki `bugün <= son_tarih` kapısının ekrandaki karşılığı. Ödev
  listede de "yapılacaklar" arasında kalıyor — sınıf tarihi geçti diye
  dibe inseydi öğrenci onu görmezdi.

0081 çalışmamış bir sunucuda alan hiç gelmiyor ve ekranlar bugünkü gibi
davranıyor. Diyalogdaki "uç bulunamadı" mesajı artık **0081**'i işaret
ediyor: imza değiştiği için 0056 kurulu olsa bile çağrı bulunmaz.

### Ön koşul kapısı genişletildi

`odev_gonder` gövdesi 0078'den mekanik kopya. plpgsql gövdesi kurulurken
sütunlar denetlenmediği için, 0078 çalışmamış bir veritabanında 0081 sessizce
kurulur ve **gönderim çalışma anında patlardı**. Migration artık 0078'in
işaretini arıyor; prova bunu doğruluyor (`0081: önce 0078 çalıştırılmalı`).

### Ölçüm

- `gonderim_iptali_testleri.sql` — 11 grup; **8 SQL kusur provasının hepsi
  ısırıyor**: tarih kaydedilmiyor · kapı tarihe bakmıyor · geçmiş tarih
  kabul ediliyor · mesaj veli kanalına gidiyor · mesaj hiç gitmiyor · eski
  uç düşürülmüyor · eski dal siliniyor · eski dal tarihli kayıtları da
  sayıyor.
- `yeniden_acma_testleri.sql` (0056) yeni imzayla koşuyor; yetki iddiası
  yeni yardımcının adını taşıyor.
### Bu turda da EKRAN GÖRÜNTÜSÜ bir kusur buldu

Denetim yeşilken alınan görüntü şunu gösterdi: süre geçmişken çıkan turuncu
kutu *"Süresi geçti ama öğretmenin geç teslime izin veriyor"* diyordu —
oysa `gec_teslim` **kapalı**. İzin sınıfa değil, yalnız o öğrenciye
verilmişti; cümle sınıfın ayarını anlatıyor ve yanlış söylüyordu. Metin
ikiye ayrıldı: ek süre varken *"Sınıfın süresi geçti ama öğretmenin sana
24 Ekim 2026 tarihine kadar ek süre verdi"*. Denetimin C5d iddiası artık
eski cümlenin geri gelmesini engelliyor.

- `yeniden-acma-denetimi.mjs` — C1–C6: tarih alanı ve `min=bugün`, elle
  yazılan geçmiş tarih ağa gitmiyor, sebep uyarısı dokunmadan görünüyor,
  önizleme doğru, `p_son_tarih` yükte, "ek süre verildi" çiziliyor (ve
  tarih yokken çizilmiyor), öğrenci kişisel tarihi iki ekranda da görüyor
  ve gönderebiliyor, ek süre dolunca kapı yine kapanıyor, 360 px'de taşma
  yok. **7 arayüz kusur provasının hepsi ısırıyor.**

## 0082 — Yeniden açılan ödevde fotoğrafı yeniden yükleyebilme (18 Ekim)

0081 yayına girdikten hemen sonra öğretmenin sorduğu şey: *"Daha önceki
fotoğraf yerine tekrar yükleyebilsin."* Haklıydı — olayın özü buydu ve
0081 onu çözmüyordu: öğrenci yeniden gönderdiğinde öğretmene **yine o boş
sayfalar** gidiyordu.

### Neden olmuyordu — ölçüldü

Çözüm sayfasının deposundaki yol sabit ve hesaplanabilir (0009):
`cozum/<odev>/<ogrenci>.jpg`, ek sayfalar `-<n>`. Üzerine yazmak **bilerek
kapalı**: `dosya-url` Edge Function imzalı adresi `upsert` vermeden
üretiyor. Depo 409 dönüyor ve `services/dosya.ts`'teki `cozumSayfasiYukle`
bunu **hata saymıyor** — mevcut dosyayı kullanıyor (`oncedenVardi: true`).

Bu davranışın kendi gerekçesi var ve doğru: yarıda kalan bir gönderimin
yeniden denenmesi çalışsın diye. Ama yeniden **açılmış** bir gönderimde
sonucu tersine çeviriyordu: öğrenci yeni fotoğrafı seçiyor, ekran sessizce
eskisini gönderiyordu.

### Neden "üzerine yazdıralım" değil — iki ayrı gerekçe

1. Yasak, gönderdikten **sonra** fotoğrafın değiştirilmesini engellemek
   için var. Kaldırmak puanlanmış bir gönderimin fotoğrafını
   değiştirilebilir yapardı.
2. 0056 iptalde eski gönderimin **tamamını** (`foto_yolu`,
   `ek_sayfa_yollari` dâhil) denetim izine yazıyor. Üzerine yazmak o kaydı
   **sessizce yalancı** yapardı: "gönderilen buydu" dediği dosyanın içeriği
   değişmiş olurdu. Bir kaydın en tehlikeli hâli yok olması değil, yanlış
   olmasıdır.

### Denemeye göre yol

```
1. deneme:  cozum/<odev>/<ogrenci>.jpg       …/<ogrenci>-<n>.jpg
k. deneme:  cozum/<odev>/<ogrenci>-d<k>.jpg  …/<ogrenci>-d<k>-<n>.jpg
```

`d` öneki iki kalıbı ayırıyor: `-2` birinci denemenin 2. sayfası, `-d2`
ikinci denemenin 1. sayfası. **Eski yollar hiç değişmiyor** — yayındaki
her gönderim, veli ekranı ve denetim izi dokunulmadan çalışıyor; testin
1. grubu bunu her çalıştırmada doğruluyor.

**Deneme numarasını sunucu türetiyor**, istemci seçmiyor: denetim izinde o
(ödev, öğrenci) için kaç `gonderim_yeniden_acildi` satırı varsa deneme
`1 + o sayı` (`_cozum_deneme`). Yeni sütun gerekmiyor ve 0081 **öncesi**
açılmış gönderimler de kendiliğinden kapsama giriyor — onların
`odev_ek_sure` satırı yok ama denetim izi satırı var.

Yoldaki numara o anki denemeden **büyük olamıyor**; küçük olabiliyor ve bu
bilinçli (aşağıya bakın).

### Öğretmenin kararı: öğrenci seçsin

Varsayılan yeni fotoğraf yüklemek; ikinci yol "önceki sayfalarımı kullan".
Gerekçe, 0056'nın kendi olayı: cevapları yanlışlıkla boş giden öğrencinin
**fotoğrafı iyiydi**, onu yeniden çekmek zorunda kalmamalı. Bu yüzden eski
denemenin yolları hâlâ geçerli ve `odev_gonder` onları kabul ediyor.

Yine de **bütün sayfalar tek bir denemeden** gelmek zorunda: 1. denemenin
sayfa 1'i ile 2. denemenin sayfa 2'si karışsaydı öğretmen karma bir çözüm
görürdü. Kural tek satırda duruyor — ek sayfa yolları 1. sayfadan türetilen
`v_on` önekini paylaşmak zorunda.

### İKİ AYRI YERDE KALIP VAR — ikincisi gözden kaçabilirdi

`_cozum_yolu_gecerli`'yi genişletmek **yetmiyor**: `odev_gonder` 1. sayfayı
ayrıca kendi regex'iyle eksiz yola zorluyordu (0054'ten beri, `foto_yolu`
her zaman 1. sayfa olsun diye). O satır olduğu gibi kalsaydı yeni yol
**sessizce reddedilirdi**. Kusur provası tam bunu kuruyor ("0081'in sıkı
satırı korunuyor") ve 3. grup ısırıyor.

### Edge Function değişmedi

`dosya-url` yolu kendisi denetlemiyor, `dosya_erisim_izni`'ye soruyor; o da
`_cozum_yolu_gecerli`'ye. Öğretmenin fonksiyonu yeniden yüklemesi
gerekmiyor. Öğrencinin önceki sayfalarını **görebilmesi** de aynı kapıdan
geliyor — yeni bir okuma izni açılmadı.

### Kusur provası bir ölçümü ölü buldu

6. grup ("başka öğrencinin yolu reddediliyor") sahiplik satırı silindiğinde
**yeşil kalıyordu**: `-d2` yolunu komşu öğrenci için zaten *deneme*
denetimi reddediyordu (onun denemesi 1). İki denetim üst üste bindiği için
sahiplik hiç sınanmıyordu. Grup, eksiz (1. deneme) yolla ayrıca ölçüyor;
artık prova ısırıyor.

### Ölçüm

- `yeniden_yukleme_testleri.sql` — 9 grup; **8 SQL kusur provasının hepsi
  ısırıyor**: 0081'in sıkı satırı korunuyor · kalıpta `-d<k>` yok ·
  gelecekteki deneme serbest · tek-deneme kuralı yok · sahiplik denetimi
  kalkıyor · sayfa sınırı kalkıyor · `onceki_sayfalar` dolmuyor ·
  `deneme_no` hep 1.
- `yeniden-acma-denetimi.mjs` — D1–D5: seçim yalnız iptalden sonra
  çiziliyor, varsayılan yeni yükleme, yükleme `-d2` yoluna gidiyor,
  "öncekini kullan" hiç yükleme yapmadan eski yolları gönderiyor, 360
  px'de taşma yok. **3 arayüz kusur provasının hepsi ısırıyor.**

## 0083 — Var olan ödevi sonradan başka sınıflara da verme (20 Ekim)

Öğretmenin isteği: *"Bir sınıfa gönderdiğim ödevin aynısını diğer sınıfa da
gönderebileyim. Mesela 10C'ye ödev gönderdim. Bu ödevin aynısını daha sonra
istediğim diğer sınıflara da gönderebileyim."*

### Bu ailede zaten ne vardı

- **0030** `odevler_coklu_olustur` — aynı ödev **oluşturma anında** birden
  çok sınıfa verilebiliyordu. Her sınıf kendi `odevler` satırını alıyor;
  aralarındaki tek bağ `grup_id`.
- **0031** `odev_kardeslere_yay` — bir kardeşteki içerik düzeltmesi
  ötekilere yayılıyor.

Eksik olan tam bu istekti: **sonradan sınıf eklemek**. Bugüne kadar
10C'nin ödevini 10D'ye vermek, formu baştan doldurup iki PDF'i yeniden
yüklemek demekti.

### Kopya, ortak ödev değil — 0030'un kararı sürüyor

`odevler.sinif_id` `not null` ve neredeyse her uç ona göre süzüyor. "Tek
ödev · çok sınıf" şeması o uçların tamamını elden geçirmek olurdu. Her
sınıf kendi ödevini alıyor; kopyalar `grup_id` ile **kardeş** oluyor,
böylece 0031'in yayma düğmesi onlara da ulaşıyor.

Gövde de kopyalanmıyor: `odev_siniflara_kopyala` ön denetimden sonra
döngüde mevcut `odev_olustur`'u **çağırıyor**. İkinci bir insert yazsaydık
iki yol bir gün ayrışırdı. Öz-denetim bunu ayrıca sayıyor — fonksiyonun
gövdesinde `insert into public.odevler` bulunursa migration kurulmuyor.

### PDF'ler yeniden yüklenmiyor — ölçüldü

Kopya kaynakla **aynı depo yolunu** gösteriyor. Öğrencinin soru PDF'ine
erişimi `dosya_erisim_izni` içinde

```sql
d.odev_url = p_yol and d.yayinda and d.sinif_id = ogr.sinif_id
```

kuralından geliyor; kopya yeni sınıfın satırı olduğu için o sınıfın
öğrencisi dosyayı yayından sonra açabiliyor, başka sınıfın öğrencisi
açamıyor. **Yeni izin açılmadı.** Testin 4. grubu üç durumu da ölçüyor:
taslakken kapalı · yayında kendi sınıfına açık · yabancıya kapalı.

### `tum_sayfalar` tuzağı

0078'den beri `odev_olustur` **yeni** ödevi her zaman `tum_sayfalar = true`
yapıyor. Kopya bu alanı kaynaktan almazsa, 0078 öncesi bir ödevin kopyası
kaynaktan **daha katı** olurdu — öğrenci her sayfayı göndermek zorunda
kalırdı. Oluşturmadan sonra kaynaktan yazılıyor; kusur provası bunu
kırdığında 3. grup ısırıyor.

### `verilebilir_siniflar` sunucuda hesaplanıyor

Diyalogun hangi sınıfları göstereceğini `odev_detay` söylüyor: öğretmenin
arşivde olmayan sınıflarından, kaynağın sınıfı ve gruptakiler çıkarılmış
hâli. Ekranda ikinci bir süzgeç yazmak, aynı listeyi iki yerde iki türlü
hesaplamak olurdu; süzgeç kayarsa sunucu reddederken öğretmen sebebini
anlamazdı. Liste boşsa **kart hiç çizilmiyor** — ve 0083 çalışmamış
sunucuda alan gelmediği için aynı yol işliyor.

### 9. GRUBUN NEYİ ÖLÇMEDİĞİ YAZILI

Atomiklik iddiası için kusur provası denendi ve **ısırmadı**. Sebebi
öğretici: atomikliği bu dosyadaki kod değil, **işlemin geri alması**
sağlıyor (0030'un notu). Ön denetim döngüsü de yaratma döngüsünün yarıda
kalmasını engelliyor, yani tek bir kusurla kırılamıyor. Sahte bir prova
tutmak yerine iddianın neyi yakalayıp neyi yakalamadığı testin içine
yazıldı — yeşili yanlış okunmasın diye.

### ÖLÜ BİR ÖLÇÜM DİRİLDİ — ve sanılan sebep yanlıştı

`coklu-sinif-denetimi.mjs`'in 3. grubu ("0030 çalıştırılmamışsa ekran
bozulmuyor") uzun süredir **dört iddiada kırmızı** yanıyordu ve her turda
"bu turla ilgisiz, `odev_olustur` ailesi" diye not düşülüyordu.

Gerçek sebep başkaymış: **0078'den beri ekran "Ödevin sayfa sayısı"
istiyor** ve denetim o alanı doldurmuyordu. "Taslağı kaydet" doğrulamada
takılıyor, RPC **hiç gitmiyordu** — yani ölçüm, ölçmek istediği yola hiç
ulaşamıyordu. Yedek davranışın kendisi çalışıyormuş.

Yardımcıya `sayfaSayisiDoldur` eklendi; grup yeşile döndü ve artık gerçek
bir şey ölçüyor.

**Ve aynı kök sebep ikinci bir denetimde de çıktı.** Süpürmede kalan son
kırmızı `kunye-denetimi`'ydi — o da turlardır "ödev oluşturma ailesi,
ilgisiz" diye taşınıyordu. Üç iddiasının tamamı *"ödev oluşturma ucu
çağrıldı"* demekti ve çağrılmıyordu: aynı sayfa sayısı alanı. Aynı
yardımcı oraya da kondu; 33 iddia geçiyor, kalan sıfır.

Ders: **kırmızı bir ölçümün sebebini okumadan "ilgisiz" diye
etiketlemek, o ölçümü sessizce ölü bırakıyor** — ve aynı etiket iki ayrı
dosyada aynı kusuru aylarca gizleyebiliyor. Süpürme artık **sıfır
kırmızı**.

### Ölçüm

- `siniflara_verme_testleri.sql` — 10 grup; **8 SQL kusur provasının hepsi
  ısırıyor**: `grup_id` yazılmıyor · `tum_sayfalar` kaynaktan alınmıyor ·
  PDF yolları kopyalanmıyor · gruptaki sınıf denetimi kalkıyor · arşiv
  denetimi kalkıyor · geçmiş tarih kabul ediliyor · yetki denetimi
  kalkıyor · `verilebilir_siniflar` süzmüyor.
- `coklu-sinif-denetimi.mjs` — 4. grup: kart yalnız verilecek sınıf varken
  çiziliyor, kaynağın sınıfı listede değil, tarih dolu ve `min` bugün,
  taslak olduğu yazılı, sınıf seçilmeden ağa gitmiyor, yük doğru,
  **hiçbir dosya yeniden yüklenmiyor**, 360 px'de taşma yok.
  **4 arayüz kusur provasının hepsi ısırıyor.**
- Denetim bir kusuru kendi yakaladı: `Card` ek öznitelik almıyor, dışarıya
  yazılan `data-test` DOM'a hiç ulaşmıyordu.

## 0084 — Göndermeyen öğrenciye sonradan ek süre verme (29 Ekim)

Öğretmenin isteği: *"Ödevin son teslim tarihi içerisinde ödevini
göndermeyen öğrenciye daha sonradan sadece o öğrenci bazında gönderme
hakkı verebilen bir seçeneğim olsun."*

### Altyapı 0081'de kurulmuştu; eksik olan ikinci kapıydı

0081 şunları getirmişti ve hepsi yayında: `odev_ek_sure` tablosu,
`odev_gonder`'in o tarihi okuyan kapısı, öğrencinin "Sana verilen süre"
satırı, öğretmenin listesindeki "ek süre verildi · \<tarih\>" etiketi — ve
o etiket tam da **"Göndermeyenler"** bölümünde çiziliyordu.

Ama `odev_ek_sure` satırını oluşturmanın **tek yolu**
`gonderimi_yeniden_ac`'tı ve o **var olan bir gönderim** istiyor
(`gonderimler` satırı yoksa P0002). Hiç göndermemiş öğrencinin ortada
gönderimi olmadığı için ona ek süre verecek bir yol yoktu.

Yani bu tur yeni bir yetenek eklemiyor; var olan yeteneğe **ikinci bir
kapı** açıyor. `odev_gonder`'e hiç dokunulmadı — imzasına el sürmek 0007
tuzağını davet ederdi.

### Yetki 0081'den bilerek farklı

0081'in yeniden açması bir gönderimi **siliyor**; o yüzden yalnız
platformun sahibine açık. Burada hiçbir şey silinmiyor, yalnız süre
ekleniyor — sıradan bir öğretmenlik işi. Kural 0083'ünkiyle aynı: ödevi
**veren** öğretmen. Vekâlet 0081'deki gibi: `v_gercek` mesajın ve denetim
izinin aktörü.

### Öğretmenin iki kararı

- **Öğrenci haberdar olsun:** yazılan sebep öğrenciye mesaj olarak
  gidiyor (`kanal='ogrenci'`, veli görmüyor). Hakkının verildiğini
  bilmeyen öğrenci onu kullanmaz. Diyalog bunu önceden söylüyor ve
  mesajın önizlemesini gösteriyor; cümle sunucudakiyle **migration'ın
  gerçek metnini okuyan bir sözleşme testiyle** sabitlendi (0081'in
  deseni).
- **Çoklu seçim:** "Göndermeyenler" listesinde birkaç öğrenci
  işaretlenip hepsine aynı tarih veriliyor.

### İki küçük ama kritik kural

1. **Zaten göndermiş öğrenci reddediliyor.** Gönderen ikinci kez
   gönderemiyor (0056); ona süre vermek işe yaramayan bir hak vermek
   olurdu. Hata mesajı doğru yolu söylüyor: "Gönderimi yeniden aç".
2. **İkinci kez verilirse tarih güncelleniyor** (`do update`).
   `do nothing` olsaydı ekranda yeni tarih yazar, kapı eski tarihte
   kapanırdı — testin 6. grubu bunu ölçüyor.

### Ölçüm

- `ek_sure_verme_testleri.sql` — 12 grup. **Asıl ölçüm 2. grupta:** ek
  süre verilen öğrenci süre dolmuş ve geç teslim kapalı ödeve
  **gerçekten gönderiyor**, verilmeyen sınıf arkadaşı gönderemiyor.
  Satırın yazılması tek başına hiçbir şey kanıtlamaz.
  **9 SQL kusur provasının hepsi ısırıyor.**
- `yeniden-acma-denetimi.mjs` — E1–E6: kutu yalnız göndermeyenlerde,
  seçim yokken düğme kapalı, diyalog adları yazıyor, tarih dolu ve `min`
  bugün, sebepsiz onay ağa gitmiyor, yük doğru, 360 px'de dokunma hedefi
  44 px. **5 arayüz kusur provasının hepsi ısırıyor.**
- Bir prova yine ölçümün kendi kusurunu buldu: E4 eksik elemanda
  `innerText()` ile **çöküyor** ve kırmızı üretmeden düşüyordu. Önce
  `count()` sayılıyor artık — 0081'de aynı desende yapılmış bir hatanın
  tekrarı.

## 0085 — Ödevin veriliş tarihi, son teslim tarihi ve uzatma (29 Ekim)

Öğretmenin isteği: *"Ödevleri verdiğim tarih de ödevin üzerinde yazsın
geriye dönüp baktığımda. Yani veriliş tarihi ve son teslim tarihi yazsın.
Eğer teslim tarihinde uzatma yaptıysam o ekstra belirtilsin."*
Kararları: tarihleri **öğrenci ve veli de görsün**, hem **ödev
sayfasında** hem **listede** yazsın.

### Şema değişmedi — iki tarih de 0004'ten beri duruyordu

Her ödev **taslak** doğuyor (`odev_olustur` `yayinda` alanına her zaman
`false` yazıyor) ve o alanı `true` yapan tek yer `odev_yayinla`.
**Yayından kaldırma diye bir işlem yok.** `odev_yayinla` ise 0004'ten beri
`odev_yayinlandi` denetim izi satırını yazıyor — yani ödevin öğrenciye
verildiği an kayıtlı, hem de geçmiş ödevlerin hepsinde.

**0047'nin yorumu bu konuda yanlıştı** ve düzeltildi. Orada şöyle
yazıyor: *"VERİLİŞ TARİHİ DİYE AYRI BİR ALAN YOK. Ölçüldü: … yayına alma
ZAMANI hiçbir yerde tutulmuyor."* Alan yok, doğru; ama **zaman
tutuluyor** — o tur denetim izine bakmamış. 0047'nin kendi hesabı (ödev
kıyası gruplarını `created_at` ile eşlemesi) **bu turda değiştirilmedi**:
ortalama gruplarını oynatmak öğretmenin sormadığı bir davranış
değişikliği olurdu.

Uzatma da izde: `odev_guncelle`, `odev_guncellendi` satırına eski ve yeni
satırın tamamını yazıyor (`to_jsonb(d)` / `to_jsonb(o)`).

### Üç tuzak — hesap bu yüzden tek yerde (`_odev_tarihleri`)

1. **`odev_guncellendi` satırı tarih değişmese de yazılıyor.** Gerçek
   veride `2026-11-03 -> 2026-11-03` satırı var: öğretmen başlığı
   düzeltmiş. Süzmeden sayılsa **her düzenleme "uzatma" görünürdü.**
2. **Tarih öne de alınabilir.** Yalnız uzatmayı yazıp öne alınmış tarihte
   susmak, öğrencinin elindeki sürenin sessizce kısaldığı tek durum
   olurdu. İki yön de dönüyor: `uzatildi` / `one_alindi`.
3. **Taslaktayken yapılan tarih değişikliği uzatma değil.** Ödev henüz
   kimsede görünmüyordu; onu uzatma diye yazmak öğretmene hiç yapmadığı
   bir işi hatırlatırdı. Sayılan değişiklikler yalnız `zaman >= verilis`
   olanlar.

**Bilinen sınır:** tarih değiştirilip ilk hâline geri getirilirse
`degisiklik` 2 olur ama `yon` null kalır — ekranda yazan şey ödevin
**bugünkü** hâli. Ara tarih denetim izinde duruyor.

### Dört uç, tek hesap

`odev_detay`, `odevler_listesi`, `ogrenci_odevleri` ve `veli_paneli`
dördü de `'tarihler', public._odev_tarihleri(d.id, d.son_tarih)` satırını
taşıyor. Öğretmenin gördüğü tarihle öğrencinin ve velinin gördüğü tarih
**ayrışamıyor** — testin 9. grubu dördünün aynı nesneyi döndürdüğünü
ölçüyor.

Dört uç **en son tanımlarından** kopyalandı. Kopyalama elle değil
**programla** yapıldı ve kopyaların kaynakla birebir olduğu — yalnız
eklenen üç satırın fark olduğu — bir **vitest sözleşmesiyle** sabitlendi:
`odev-tarihleri.test.ts` migration dosyalarının gerçek metnini okuyup
karşılaştırıyor. Elle kopyalamada önceki turların alanları sessizce
düşebilirdi (0007 ailesinin klasik tuzağı).

### Ölçüm

- `odev_tarihleri_testleri.sql` — 12 grup. Taslakta veriliş null; veriliş
  `odev_yayinlandi` satırının zamanı (`created_at` değil); ikinci
  yayınlama tarihi kaydırmıyor; tarih değişmeyen düzenleme uzatma
  sayılmıyor; uzatma ve öne alma; iki değişiklikte **ilk** tarih; taslak
  dönemi dışarıda; geri dönen tarihte yön yok; dört uç aynı; kişisel
  `ek_sure` karışmıyor; hesap anon'a kapalı.
  **8 SQL kusur provasının hepsi ısırdı.**
- Testlerin zaman çizgisi **elle kuruluyor**: `now()` bir işlem boyunca
  donuk olduğu için tek işlemde yayınla+güncelle yapılınca iki iz
  satırının zamanı birebir aynı çıkıyor. `odev_yayinlandi` satırı geriye
  alınarak "yayından önce / sonra" ayrımı gerçek hayattaki gibi
  ölçülüyor.
- Denemediğim bir prova ve sebebi dosyada yazılı: `>=` yerine `>`
  **ısıramaz**, çünkü iki ayrı RPC çağrısının `now()`'ı aynı olamaz.
  Isırmayacak bir provayı yapmış gibi yazmak ölçümü yalanlamak olurdu.
- `odev-tarihleri-denetimi.mjs` — T1–T6: öğretmen listesi, ödev sayfası,
  taslak hâli, öğrenci, veli ve **0085 çalışmamış sunucu** (alan hiç
  gelmiyor → yalnız son teslim yazıyor, ekran bozulmuyor).
  **5 arayüz kusur provasının hepsi ısırdı.**
- Koşum takımına baştan `oku()` yardımcısı kondu: eksik düğümde
  `innerText()` çağırmak script'i düşürüyor ve prova tek bir ✗ bile
  yazmadan bitiyor — 0081 C2 ve 0084 E4'te tam bu olmuştu.
- `odev-durum-denetimi.mjs`'in seçicisi `'Son tarih'` metnine
  bağlıydı; satır "Verildi: … · Son teslim: …" olduğu için seçici
  güncellendi. O kartların `tarihler` alanı yok — yani o denetim artık
  aynı zamanda **0085 çalışmamış sunucunun** ölçümü.

## 0086 — Çalışma kağıdı: puansız üçüncü ödev türü (31 Ekim)

Öğretmenin isteği: *"Çalışma kağıdı şeklinde de ödev verilebilsin. Puan
hesaplaması yapılmadan ödevi gönderip göndermediği şeklinde tamamlansın.
Puan hesaplaması yapmasına gerek yok. Ödevi gönderdim mi, göndermedim mi?
Ama bu ayrı bir kategoride olsun."*

Kararları: **öğrenci yine çözümünü yüklesin** (kanıt öğretmende kalsın),
**karnede ve sınıf listesinde ayrı satır olarak sayılsın**, **veli de
görsün**.

### Bu tur etiket meselesi değil, sayım meselesiydi

En son tanımların taranması gösterdi ki yedi uç süresi dolmuş her
yayındaki ödevi **tür süzgeci olmadan** sayıyor. Çalışma kağıdı öylece
eklenseydi:

- `_ogrenci_ortalamalari` — kağıdı **göndermeyen** öğrencinin
  ortalamasına **0 girerdi** (`avg(case when gonderdi then puan else 0 end)`),
  gönderen de sonsuza dek "puan bekliyor" görünürdü;
- `sinif_not_cizelgesi` ve `sinif_ogrencileri` —
  `sum(coalesce(puan,0))/count(*)` paydayı büyütüp ortalamayı aşağı çekerdi;
- `kendi_karnem`, `sinif_ogrenci_ozeti` — "kaç ödev üzerinden
  konuşuyoruz" sayısı şişerdi;
- `odevler_listesi` — kartta anlamsız bir "ortalama 0";
- `_odev_kiyasi` — kıyas kartı sıfırlarla çizilirdi;
- `puan_duzelt` — **tür denetlemiyordu**; arka kapıdan puan girilebilirdi.

Yani "puan hesaplanmasın" kuralını ekrana yazmak yetmiyor; sayımların
hepsinden çıkarmak gerekiyor.

### Kural veritabanında, yalnız fonksiyonda değil

`odev_test_tutarli` kısıtı yeniden yazılırken **güçlendirildi**: çalışma
kağıdında `soru_sayisi` ve `cevap_anahtari` **null olmak zorunda**. Hangi
yoldan yazılırsa yazılsın anahtar giremiyor. Kusur provası J bunu
doğruladı: `odev_olustur`un temizlemesi kaldırıldığında ısıran şey
fonksiyon değil, tablo oldu.

Gönderim `durum = 'tamamlandi'` ile yazılıyor. `'puanlandi'` yalan
olurdu; `'incelemede'` öğretmene hiç bitmeyen bir değerlendirme kuyruğu
gösterir ve `acik_puanla`ya puanlanabilir görünürdü.

### Ölçümün çalışırken bulduğu üç kusur

Hepsi 5. grubun **önce/sonra fotoğrafı** sayesinde göründü — kod okuyarak
değil, çalıştırarak:

1. `odev_test_tutarli` çalışma kağıdını reddediyordu ("test değilse açık
   uçludur" diye yazılmıştı, 0001).
2. `kendi_karnem`in **gelişim grafiğine** `deger: null` bir nokta
   giriyordu — çocuğa olmayan bir düşüş gösterecekti.
3. `sinif_not_cizelgesi`nin **puan ızgarasında** baştan sona boş bir
   çalışma kağıdı sütunu açılıyordu.

Dördüncüsü arayüzde çıktı: öğretmenin sınıf sayfası `sinif_ogrencileri`
değil **`sinif_not_cizelgesi`** ucundan besleniyor. İlk yazdığım süzgeç
doğru uca konmamıştı; ekran taraması gösterdi.

### Ölçüm

- `calisma_kagidi_testleri.sql` — 12 grup. **Asıl ölçüm 5. grupta:**
  çalışma kağıdı eklenip gönderildikten sonra BEŞ ucun çalışma kağıdı
  dışı bütün sayıları, kağıt hiç yokken alınan fotoğrafla birebir aynı.
  **10 SQL kusur provasının hepsi ısırdı.**
- Prova D öğreticiydi: `acik_puanla`nın tür kapısı kaldırıldığında puan
  yine YAZILMIYOR (durum kapısı tutuyor) ama öğretmene yanlış sebep
  söyleniyor. Ölçüm başta yalnız hata koduna bakıyordu ve sessiz kaldı;
  mesaj da ölçülmeye başlandı.
- `calisma-kagidi-denetimi.mjs` — C1–C7, altı ekran ve 0086 çalışmamış
  sunucu. **7 arayüz kusur provasının hepsi ısırdı.**
- Prova 5 ilk hâlinde ısırmadı ve sebebi yine ölçümün kendisiydi:
  "çalışma kağıdı yok" durumu alanları hiç göndermeyerek taklit
  ediliyordu, oysa 0086 yayındayken sunucu onları **sıfır olarak** hep
  gönderiyor. Fikstür gerçek şekle çevrildi.

## 0087 — Çözüm sayfasında alt sınır kalkıyor (1 Kasım)

Öğretmenin isteği: *"5 sayfalık ödev verdiğimde öğrencilerin çözümü de 5
sayfa olarak göndermesi zorunluydu. Bazı öğrenciler kağıda çözüm yaptığı
için 3–4 sayfaya sığdırabiliyorlar. Dolayısıyla çözüm sayfası EN FAZLA
gönderdiğim soru kağıdının sayfası kadar olsun. Fakat ALT SINIR
OLMASIN."*

0078 iki kural getirmişti: **üst sınır** (en fazla `sayfa_limiti`) ve
**alt sınır** (tam o kadar). Üst sınır kaldı, alt sınır kalktı. 0078'in
gerekçesi yanlış değildi ("öğretmen çözüm yolunun tamamını görsün");
eksik olan, kağıda çözen öğrencinin 5 soruyu 3 sayfaya
sığdırabildiğiydi. Kural o öğrenciyi **olmayan bir sayfayı uydurmaya**
zorluyordu.

Kararı (soruldu): engel yerine **yumuşak bir onay** — "2 sayfalık ödeve
1 sayfa ekledin. Yine de gönderilsin mi?" 0056'daki boş optik
uyarısının aynı deseni: bir kez sorulur, "Yine de gönder" denince gider.

### Bayrak ne oldu

`odevler.tum_sayfalar` **düşürülmedi** (denetim izindeki eski satırlar
onu taşıyor), ama bütün satırlar `false`a çekildi ve bayrağı yazan iki
uç düzeltildi. Asıl tuzak `odev_guncelle`'deydi: 0079'daki
`tum_sayfalar = (d.tum_sayfalar or p_sayfa_limiti is not null)` satırı,
sayfa sayısı **her düzenlendiğinde** kuralı geri getirirdi.

`odev_kardeslere_yay` ve `odev_siniflara_kopyala` bayrağı yalnız
kopyaladığı için **bilerek kopyalanmadı** — gereksiz kopya, gereksiz
risk. Ölçümün 6. grubu o kararın doğruluğunu ayrıca sınıyor.

### Açıkça yazılan tuzak

0081 ve 0086'nın öz-denetimleri `odev_gonder` gövdesinde alt sınır
satırının **varlığını** arıyor (0078'i geri alan bir çağrıya karşı
konmuştu). 0087 o satırı kaldırdı; dolayısıyla **0081 tek başına yeniden
çalıştırılırsa hata verir, 0086 tek başına çalıştırılırsa 0087'yi
sessizce geri alır.** Zincir sırayla uygulandığında sorun yok. Bu, ileri
sarma dışında bir şey yapılacaksa okunması gereken not.

### Ölçüm

- `sayfa_alt_siniri_testleri.sql` — 9 grup. **6 kusur provasının hepsi
  ısırdı.** 7. grup özellikle değerli: bayrak elle `true` yapılsa bile
  eksik sayfalı gönderim geçiyor — yani kural veriden değil **koddan**
  kalktı.
- İki prova önce ısırmadı ve **ikisinin de sebebi koşum takımıydı**:
  biri temiz bir veritabanında koştuğu için temizlenecek satır
  bulamadı, öbürü yamanın SQL'i bozmasıydı. İkisi de düzeltilip
  tekrarlandı.
- Prova B öğretici: üst sınır **iki yerde** duruyor (`odev_gonder`'in
  kapısı ve `_cozum_yolu_gecerli`'nin yol kalıbı). Birini silmek
  gönderimi yine engelliyor, yalnız öğrenciye yanlış sebep söyleniyor.
- 0078 ve 0079'un **kendi test dosyaları yeniden yazıldı, silinmedi**:
  alt sınır iddiaları bugünkü kurala çevrildi, üst sınır ve yol kalıbı
  ölçümleri aynen duruyor.
- `sayfa-zorunlu-denetimi.mjs`'in B bölümü yeniden yazıldı (A bölümü
  0078 DOSYASINI ölçüyor, o değişmedi). **5 arayüz kusur provasının
  hepsi ısırdı.**
- Arayüzde ölü kalacak iki metin (`HER_SAYFA_GEREKCESI`,
  `eksikSayfaMetni`) ve `SayfaKurali.tumSayfalar` alanı **silindi** —
  `YUKLEME_IPUCU` dersi: ölü metin bırakılmıyor.

### Süpürmenin yakaladığı üç denetim — ders

Tam süpürme (59 denetim) **üç kırmızı** verdi ve üçü de 0087'nin bilerek
değiştirdiği kuralı ezberlemiş denetimlerdi. Gerçek bir gerileme yok; ama
"ilgisiz" diye geçilmedi, üçü de okundu ve **yeniden yazıldı**:

- `pdf-cozum-denetimi.mjs` — sayaç "3 / 3 sayfa eklendi · tamam"
  bekliyordu (0078'in katı dalı). P3'ün bütün önermesi döndü: artık
  "eksikken gönderilmez" değil, **"eksikken sorulur; Geri dön → hiçbir
  şey gitmez, Yine de gönder → gider"**. Fikstürler de bugünün şekline
  çekildi (`tum_sayfalar: false`) — 0086'nın 5. provasının dersi.
- `sayfa-duzenleme-denetimi.mjs` — D1 "önceki düzende verildi" notunu
  arıyordu. O not 0087'de kalktı (alt sınır yokken geçirilecek kural da
  yok), iddia **tersine** çevrildi: not çizilmemeli. Yeni D3: sayıya
  dokunulmadan kaydedilince `p_sayfa_limiti` **ağa gitmemeli**.
- `sayfa-siniri-denetimi.mjs` — B3/B4 yumuşak onayı bilmediği için
  gönderim hiç olmuyordu; o soru geçilerek ölçülüyor ve **sorulmadan
  hiçbir şeyin gitmediği** ayrıca kanıtlanıyor. B7'deki "eski ödev"
  dalının beklentisi tersine döndü.

Üç kapı için üç kusur provası, hepsi yeniden derlenerek:

| Prova | Kusur | Isırdı |
| --- | --- | --- |
| K1 | yumuşak onay kapısı atlatıldı | pdf-cozum P3, sayfa-siniri B3 (2 iddia), sayfa-zorunlu (2 iddia) |
| K2 | "önceki düzende" notu geri kondu | sayfa-duzenleme D1, sayfa-siniri B7 (2 fikstür) |
| K3 | `sinirDegisti` eski hâline döndü | sayfa-duzenleme D3, sayfa-siniri B7 (2 fikstür) |

**Ders:** bir kuralı kaldırmak, o kuralı ölçen testleri aramakla bitmiyor
— kuralın *metnini* ezberlemiş denetimler de var ve onlar ancak tam
süpürmede görünüyor. Bu turda üçü de yalnız süpürme sayesinde çıktı;
0087'nin kendi denetimi (`sayfa-zorunlu`) baştan yeşildi.

## 0088 — Yayarken son tarih de taşınsın (1 Kasım)

Öğretmenin bildirimi: *"Bir sınıfa yaptığım değişiklik diğer şubelere de
uygulansın dediğimde uygulanmıyor. Her şubeyi tek tek düzeltmem
gerekiyor."*

### Kırık kod değildi

`odev_kardeslere_yay` 0031'den beri son tarihi **bilerek** taşımıyordu;
gövdesinde yazılıydı: *"sinif_id, son_tarih, gec_teslim, yayinda ve
grup_id BİLEREK YOK"*, gerekçe *"her sınıfın kendi programı var"*.
Öğretmen düğmeyi görüyor, basıyor, içerik gerçekten taşınıyor — ama
değiştirdiği şey son tarih olduğu için ekranda hiçbir şey değişmiyor.

Gerekçe yanlış değildi (10A'nın dersi pazartesi, 10B'ninki çarşamba
olabilir). Eksik olan, bunun bir **seçim** olmamasıydı. Öğretmenin
kararı: onay penceresinde işaretlenebilir olsun, **varsayılan işaretli**.
Geç teslim izni ve yayında/taslak durumu taşınmamaya devam ediyor — yine
onun kararı; özellikle "yayında", diğer şubenin öğrencilerinin ödevi
anında görmesi demek olurdu.

### İmza değişti — 0007 tuzağı

`p_son_tarih_de boolean default true` eklemek **yeni bir fonksiyon**
yaratıyor. İki argümanlı sürüm açıkça düşürüldü, yetkiler yeni imzaya
yeniden verildi. Varsayılanın `true` olması bilinçli: önbellekteki eski
istemci iki argümanla çağırsa bile uç çözülür ve öğretmenin istediği gibi
davranır (Part VIII).

### Ölçümün ortaya çıkardığı ikinci iş

0085'in "Son teslim tarihi uzatıldı" rozeti `_odev_tarihleri`'nden
geliyor ve o yardımcı **yalnız `odev_guncellendi`** izlerini sayıyordu.
Yayma ise `kardeslere_yayildi` yazıyor. Dokunulmasaydı kardeş şubedeki
öğrenci ve veli tarihin değiştiğini **hiç görmezdi** — sessizce yeni
tarihi bulurdu. Yardımcı artık iki işlemi de sayıyor.

### İki gerçek hata — ikisini de ÖLÇÜM yakaladı

1. **Öz-denetim kendi kodumda ısırdı.**
   `pg_get_function_identity_arguments` parametre **adlarını** da
   taşıyor (`p_token text, p_id uuid`), yalnız tipleri değil. İlk yazım
   tiplerle karşılaştırıyordu ve "üç argümanlı fonksiyon yok" dedi.
2. **`odev_detay` yanlış kaynaktan kopyalandı.** 0083'ten alınmıştı;
   oysa onu en son **0085** tanımlamıştı. Kopya, 0085'in eklediği
   `tarihler` alanını **sessizce geri alıyordu**. Kod okumak yakalamadı;
   ölçümün 8. grubu yakaladı. Kural bir kez daha: **kaynak her zaman en
   son tanım.** Öz-denetime kalıcı bir kapı kondu.

### Ölçüm

- `kardes_son_tarih_testleri.sql` — 9 grup. **Altı kusur provasının
  hepsi ısırdı:** A2 (tarih hiç taşınmıyor, öz-denetimi atlatarak),
  B (kutu kapatılamıyor), C (yayma izi sayılmıyor → öğrenci uzatmayı
  görmüyor), D (kapsam genişledi), E (rapor değişmeyen tarihi "değişti"
  sayıyor), F (arşivdeki kardeş atlanmıyor).
- **Prova koşum takımı iki kez yanıltı verdi, ikisi de düzeltildi:**
  biri `calistir.sh`in olumsuz testlerde bilerek bastırdığı `ERROR`
  satırlarını başarısızlık sandı (çıkış koduna bakacak şekilde
  düzeltildi); öbürü PostgreSQL'in ölü olduğu bir anda "ısırdı" dedi.
  **Prova ısırdığında da önce koşum takımına bakılıyor.**
- `kardes_yayma_testleri.sql` **yeniden yazıldı, silinmedi**: eski
  `5g` ("son tarih taşındı — taşınmamalıydı") bugünkü kurala çevrildi ve
  yeni `5g2` eklendi (varsayılan açıkken taşınıyor).
- `kardes-yayma-denetimi.mjs` **yeniden yazıldı**: 2. gruptaki "son
  tarih TAŞINMAYANLAR'da" iddiası tersine döndü; kutu, iki liste, ağa
  giden değer ve rapor cümlesi için yeni kapılar kondu.
  **Dört arayüz kusur provasının hepsi ısırdı.**
- `kardes-yayma-metni.ts` + 11 birim testi: cümleler tek yerde.

### Açık kalan not

`odevler_listesi` (0086) "N sınıf" rozetini yalnız `grup_id is not null`
koşuluyla veriyor; `odev_detay` (0083/0085/0088) kardeş kartını ayrıca
`d.ogretmen_id = v_ogretmen` koşuluna bağlıyor. İkisi ayrışırsa listede
"3 sınıf" yazarken düzenleme ekranında hiçbir kardeş kartı çıkmaz.
Bugünkü veride `ogretmen_id` NOT NULL ve 0033'te geri dolduruldu, yani
bu turda yaşanan sorun bu değildi. Ayrı bir turda ele alınacak.

## 0089 — Ödev silme geri alınabilir olsun, yedek eksiksiz olsun (1 Kasım)

Öğretmenin bildirimi: *"Öğrenciler daha önceden gönderdikleri ödevleri
gönderilmemiş olarak görüyorlar. Göndermişler, hatta puanlandırılmış."*

Adli rapor (`supabase/panel-icin/kayip-gonderim-raporu.sql`) canlı
veritabanında koşturuldu: **19 gönderim denetim izinde var, bugün yok.**
Kayıp gerçek. Sebebin hangi yol olduğu bu tur yazılırken henüz
okunmamıştı; ama araştırma iki gerçek kusur çıkardı ve ikisi de bu
olayın sebebi olabilir.

### 1. Ödev silinince puanlar sessizce gidiyordu

`gonderimler.odev_id` yabancı anahtarı `on delete cascade`. Ödev
silinince gönderimler ve puanlar da siliniyor, ama denetim izine yalnız
`odev_silindi` yazılıyordu — silinen gönderimler için **tek satır bile
yoktu.** Arayüz uyarıyordu, sunucu kayıt tutmuyordu.

Silme yasaklanmadı: öğretmen ödevin sahibi. Silme **geri alınabilir**
oldu — gönderim varsa sebep zorunlu (0081'in kalıbı) ve silinen her
gönderim tam satırıyla `gonderim_odevle_silindi` olarak ize giriyor.

### 2. Yedek 0034'ten beri güncellenmemişti

Öğretmenin 1 Kasım'da aldığı **gerçek yedek dosyası ölçüldü**: 2,13 MB,
geçerli JSON, 989 gönderim ve 986 puan içeriyor — ama **12 tablo var, 13
tablo yok.** En acısı `denetim_izi`: 19 kayıp gönderimin tek kanıtı
orada ve yedekte yoktu. `odev_ek_sure` de yoktu, yani bir geri
yüklemede öğrencilerin kişisel teslim tarihleri sessizce kaybolurdu.

Giren: denetim izi (en yeni 50 000 satır + kesilme bayrağı),
`odev_ek_sure`, duyurular üçlüsü, anket üçlüsü, `okundu`, `ayarlar`.
Bilerek girmeyen: `oturumlar` (canlı jetonlar — `pin_hash`in dışarıda
bırakılmasıyla aynı gerekçe), `giris_denemeleri`, `uygulanan_migrationlar`.

**Kesilme SÖYLENİYOR.** Sessizce eksik yedek vermek, öğretmene elinde
tam bir kopya olduğunu sandırırdı; `yedekIzNotu` üç durumu üç ayrı
cümleyle ayırıyor (tam alındı / en yeni N satır alındı / bu yedekte yok).

### Bir cümle düzeltildi

Silme penceresindeki *"Bu işlem geri alınamaz."* **kaldırıldı** —
0089'dan beri doğru değil. Olmayan bir kesinlik söylemek, olmayan bir
güvence vermek kadar kötü.

### Ölçüm

- `silme_izi_testleri.sql` — 10 grup. **Yedi kusur provasının hepsi
  ısırdı:** A (sebep kapısı), B (iz hiç yazılmadı), C (iz tam satır
  taşımadı → puan yok), D (yedekteki iz boş), E ve F (öz-denetim
  yakaladı), **E2** (aynı jeton sızıntısı öz-denetimi atlattı → çalışma
  zamanı kapısı tek başına tuttu).
- `silme-izi-denetimi.mjs` **yeni denetim** (süpürme 59 → 60): sebep
  boşken ağa tek bir `odev_sil` çağrısı bile gitmiyor; `p_neden`
  gidiyor; gönderimsiz ödevde sebep sorulmuyor; yedek kartı üç durumu da
  söylüyor. **Dört arayüz kusur provası da ısırdı.**
- **Koşum takımı dersi (yine):** U4'ün ilk iki yazımı derlemeyi bozdu ve
  denetim ESKİ PAKETİ ölçtü — "ısırdı" sanılan sonuç bir öncekinin
  sonucuydu. Prova artık ancak `npm run build` "built in" dedikten sonra
  koşuyor. **Derlemeden geçmeyen bir yama prova değildir.**
- `kayip-gonderim-raporu.sql` yeni izi tanıyor ve bu **uçtan uca**
  doğrulandı: öğrenci gerçekten gönderdi (100 puan), öğretmen sebeple
  sildi, rapor *"ÖDEVLE BİRLİKTE SİLİNDİ · puan: 100.00 · sebep: … →
  İZDE SAKLI, GERİ ALINABİLİR"* dedi.

### Bu turun kabul ölçütü yayından SONRA

Öğretmen yayından sonra yeni bir yedek alacak ve o dosya aynı ölçümden
geçirilecek: **eksik tablo kalmadığı dosyanın kendisinde kanıtlanacak.**

## Soruşturma kapandı — "kaybolan gönderimler" aslında yeniden açmalar

Öğretmen, gönderilmiş ve **puanlanmış** ödevlerin "gönderilmedi"
göründüğünü bildirdi. Sonuç: **sistemde veri kaybı yok.** Dört yedek ve
denetim izi birlikte okununca tablo kapandı.

### Dört anlık görüntü (4 Ekim → 1 Kasım, dört hafta)

| | 4 Ekim | 15 Ekim | 19 Ekim | 1 Kasım |
| --- | --- | --- | --- | --- |
| Öğrenci | 377 | 379 | 379 | 379 |
| Ödev | 20 | 29 | 38 | 61 |
| Gönderim | 225 | 551 | 751 | 989 |

Kimlik kimlik karşılaştırıldı: **hiç ödev silinmemiş, hiç öğrenci
silinmemiş**, toplam **iki** gönderim kaybolmuş — ve ikisi de denetim
izindeki yeniden açma listesinde, öğretmenin kendi gerekçesiyle.

### Denetim izi: 19 satırın 17'si öğretmenin kendi işlemi

Gerekçeler onun yazdıkları: *"Soruda düzeltme yapıldı."*, *"Kaydırma
yapmış, düzeltme imkanı verildi."*, *"Çözüm kağıdı sisteme siyah görüntü
olarak ulaştı."*, *"Mazereti dolayısıyla ek süre verildi."* Kalan 2
satır, artık var olmayan ödevlere ait (0089 öncesi silmeler — 0089 tam o
sessizliği kapatıyor).

Bildirilen örnek listede: **"1. Tema Tekrarı"nda bir soru düzeltilince
altı öğrencinin gönderimi aynı gerekçeyle yeniden açılmış.** Önceki
puanları 62.50 ile 100.00 arasındaydı.

### ASIL KUSUR BURADA: "yeniden aç" = sil, ama kimse bunu görmüyor

`gonderimi_yeniden_ac` gönderim satırını **siliyor** (0081). Teknik
olarak doğru ve bilinçli bir karar; ama sonucunda:

- öğrenci ekranında ödev "gönderilmedi"ye dönüyor, **puanı kayboluyor**;
- öğretmen listesinde öğrenci "göndermemiş" görünüyor;
- **veli, çocuğunun ödevi hiç yapmadığını sanıyor.**

Öğretmen "sil" demedi, "yeniden aç" dedi. Öğrenci gerçekten göndermişti
ve puanı hesaplanmıştı. **İkisi de haklı; ürün ikisine de yanlış şey
söylüyor.** Öğretmenin endişesi ("velilere ödev yapmadı demek büyük
haksızlık olur") tam olarak bu davranıştan doğuyor.

Önerilen tur: yeniden açılmış gönderim, öğretmen ve veli ekranında
*"Yeniden açıldı — önceki gönderim 75 puan · soruda düzeltme yapıldı"*
diye görünsün. Veri denetim izinde zaten duruyor; yalnız ekrana
taşınacak.

### Yöntem dersi: anlık görüntü karşılaştırmasının kör noktası

İlk turda "veri kaybı yok" denildi ve bu **fazla kesin bir cümleydi**.
İki yedeği karşılaştırmak yalnız anlık görüntülerde VAR OLAN satırları
görebilir; iki yedek arasında oluşup yine o aralıkta silinen bir satır
görünmez. Bildirilen örneklerden biri (30 Ekim teslimli ödev) tam o kör
noktadaydı. Kesin cevap **denetim izinden** geldi, yedeklerden değil.

**Ders: anlık görüntü neyin kaybolduğunu değil, neyin kaldığını söyler.
"Ne oldu" sorusunun cevabı izdedir.**

## 0090 — Yeniden açmanın geçmişi ekranda görünsün (1 Kasım)

Bir üstteki soruşturmanın sonucu bu tur. Soruşturma "veri kaybı yok"
dedi ve asıl kusuru buldu: **"yeniden aç" = sil, ama kimse bunu
görmüyor.** 0090 o kusuru kapatıyor.

**Yeni veri üretilmiyor.** Hiçbir satır eklenmiyor, silinmiyor,
değiştirilmiyor. Bilgi `denetim_izi`de duruyordu — `eski` silinen
gönderimin tam satırını (puanı dahil), `yeni` sebebi ve verilen yeni
tarihi taşıyor. Tur onu **ekrana taşıyor**.

Hedef cümle, öğretmenin onayladığı hâliyle:

> **Yeniden açıldı** — önceki gönderim **75 puan** · soruda düzeltme
> yapıldı · 31 Ekim 2026

### Hesap tek yerde: `_gonderim_yeniden_acma`

0085'in `_odev_tarihleri` deseni birebir: `stable`, `security definer`,
istemciye kapalı. Üç ucun aynı yardımcıyı çağırması, aynı gerçeğin
öğretmene, öğrenciye ve veliye farklı görünmesini imkânsız kılıyor.
Sorgu kalıbı uydurulmadı: `ogrenci_odevleri`'nin `onceki_sayfalar` alanı
0082'den beri aynı izi aynı biçimde okuyor.

Aynı ödev iki kez açılabiliyor (0081'in `on conflict` dalı bunu
bekliyor), bu yüzden yardımcı **EN SON** açmayı döndürüyor; `zaman`
eşitse `id` karar veriyor (0085'in `ilk` dalındaki gerekçe).
`onceki_puan` kuralı `coalesce(ogretmen_puan, puan)` — `veli_paneli`in
bugünkü hesabıyla birebir aynı, yani açık uçlu ödevde de doğru puan.

### Veliye sebep gitmiyor — ve bu yeni bir karar değil

0081 sebebi öğrenciye `kanal = 'ogrenci'` mesajı olarak gönderiyor ve
gövdesinde açıkça yazıyor: *"VELİ GÖRMÜYOR (0025'in ayrımı)"*. Sebep çoğu
zaman öğrencinin kendi hatasını anlatıyor; o cümle öğrenciyle öğretmen
arasında. 0090 aynı sınırı sürdürüyor: veli `zaman`, `onceki_puan` ve
`yeni_son_tarih` alıyor; `neden` ve `onceki_durum` **sunucuda**
çıkarılıyor (`- 'neden' - 'onceki_durum'`). Part XXI: göstermediğini
gönderme — arayüzde saklamak yetmez.

### Veli ekranında bir damga kalktı

Veli kartı yeniden açılmış ödevde kırmızı **"Göndermedi"** yazıyordu. O
damga yanlış bilgiydi: çocuk göndermişti. Yerine "Yeniden açıldı" ve bir
açıklama geliyor — damga yine eksik bir iş olduğunu söylüyor ama
doğrusunu.

### Öğretmen ekranında bir cümle düzeldi

"Göndermeyenler" başlığının altında *"Bu öğrencilerden henüz gönderim
yok."* yazıyordu ve yeniden açılmış öğrenci için bu cümle **yanlıştı** —
öğretmen tam ona bakıp veliye ödevin yapılmadığını söyleyecekti. Cümle
artık kaç öğrencinin gönderiminin yeniden açıldığını da söylüyor.

**Sayım değişmedi:** o öğrencilerden gerçekten yeni bir gönderim
bekleniyor ve "göndermeyenlere ek süre ver" akışı (0084) onları hâlâ
kapsıyor. Listeden çıkarmak ayrı bir karar ve bu turda yok.

### Ölçüm

- `yeniden_acma_gorunurlugu_testleri.sql` — 10 grup. **Yedi kusur
  provası:** A (yardımcı ilk açmayı okudu → 4b), B (`coalesce` düştü →
  3b), C (sebep veliye sızdı → 6a + öz-denetim), D (öğrenci eşleşmesi
  düştü → 8a), F (kopya 0081'in `ek_sure`sini düşürdü → 9b + öz-denetim),
  G (bir uç alanı vermedi → 1c). **E** (yardımcı istemciye açık) tam
  süitte Faz 11 güvenlik denetimi tarafından DAHA ÖNCE yakalanıyor; 7.
  grup ona ek bir kat ve kendisi ayrıca ölçüldü.
- **B provası ilk yazımda ISIRMADI** ve kusur üründe değil ölçümdeydi:
  kapı `(…)::numeric <> 75` yazıyordu, `null <> 75` ise SQL'de NULL döner
  ve `if` hiç tetiklenmez. Dosyadaki bütün karşılaştırmalar bu yüzden
  `is distinct from`. **Isırmayan provada önce koşum takımına bakılır.**
- `yeniden-acma-denetimi.mjs` **F grubuyla genişletildi** (yeni dosya
  açılmadı, süpürme 60'ta kaldı): öğretmen satırında "göndermedi" yalnız
  başına durmuyor; öğrenci sebebi ekranda görüyor; **veli önceki puanı
  görüyor ama sebebi GÖRMÜYOR**; alan gelmezse üç ekran da bugünkü
  hâlinde; 360 px'te taşma yok. **Altı arayüz kusur provası da ısırdı.**
- **Görsel ölçüm iki kusur buldu, ikisi de düzeltildi.** (a) Öğretmen
  satırında etiket adın yanına konunca uzun öğrenci adı etiketlerin
  ALTINDA kalıyordu; ad okunamayan bir listenin ek süre kutusu da işe
  yaramaz. Etiket kaldırıldı, cümle kendi satırına indi ve durumu artık
  satırın VURGUSU ayırıyor (bekleyen koyu, yeniden gönderen soluk).
  (b) **0081'den kalma bir çelişki:** öğrenci listesi kişisel süre açıkken
  bile SINIFIN tarihini sayıyor, "Süresi doldu" yazıp düğmede "Ödeve bak"
  diyordu — sunucu kabul ederken ekran "yapamazsın" diyordu. Bu turun
  kapatmaya çalıştığı yanlış mesajın aynısı olduğu için burada
  düzeltildi (F6 + U6 provası).
- `yeniden-acma-metni.ts` 18 birim testi. Puan uydurulmuyor: puanlanmamış
  açık uçlu gönderimde cümle *"önceki gönderim"* deyip bitiyor.
- **Kabul ölçütü karşılandı:** panelde `yeniden-acilan-bekleyenler.sql`
  ile elle çıkardığımız liste artık öğretmenin kendi ekranında, sorgu
  çalıştırmadan görünüyor.

### Açık kalanlar

- **"Göndermeyenler" sayısı** yeniden açılanları dışlasın mı? Etiketi
  gördükten sonra karar vermek daha sağlıklı.
- Silinen gönderimi izden **geri yükleyen** bir uç (0089'un açık kalanı).
- Egress / soru PDF'i sıkıştırma.

## 0091 — Veli çizelgesi: not çizelgesi veliye verilecek kadar ayrıntılı (27 Kasım)

Öğretmenin isteği: *"Veli toplantısı var, öğrencilerin ödev durumları
için velilere karne gibi bir çizelge vermek istiyorum. 1 A4'e 2 öğrenci
olsun. Öğrenciyle ilgili sistemdeki tüm veriler yazmalı. Hangi ödev ne
zaman verilmiş. Kaç tanesini yapmış yapmamış. Kaç puan almış. O ödevde
sınıfının ortalaması kaçmış, o düzeydeki tüm sınıfların ortalaması
kaçmış. En çok eksik olduğu konular yazsın."* Sınıf kıyası **görünsün**,
eksik konular **girsin**.

### Çoğu zaten vardı — ve ekran da vardı

İlk planda yeni bir ekran (`VeliCizelgeleri.tsx`) vardı. **Yanlıştı.**
`SinifYazdirma.tsx` (0053) tam bu iş için yazılmış: sınıf listesi +
kesilip veliye verilen veli fişi, ve başlığında aynı gizlilik gerekçesi
yazılı. Eksik olan tek şey ÖDEV LİSTESİYDİ. Bu tur onu üçüncü bir çıktı
olarak ekliyor; fiş ve liste duruyor, öğretmen hangisini basacağını
seçiyor.

`sinif_not_cizelgesi` de istenenlerin çoğunu zaten döndürüyordu. Tur üç
eksiği kapattı ve **yeni hesap yazmadı**, var olan yardımcıları çağırdı:
veriliş tarihi `_odev_tarihleri` (0085), sınıf+düzey ortalaması
`_odev_kiyasi` (0047), soru dökümü `_soru_dokumu` (0020). Hücreye
`gecikmeli`, öğrenciye `eksik_konular` girdi — ikincisi
`sinif_ogrenci_ozeti`dekinin birebir aynı ifadesi, çünkü iki uç aynı şeyi
iki türlü hesaplarsa veliye başka, öğretmene başka konu yazılır.

### Korunan sınırlar

- **Teslim sayıları yine gitmiyor.** `_odev_kiyasi` sınıf ortalamasını
  veriyor ama kaç öğrencinin teslim ettiğini bilerek vermiyor —
  öğretmenin kendi kuralı. Hesap orada yapılmaya devam ediyor, yalnız
  dışarı çıkmıyor (Part XXI).
- **Kural 6:** hücre hangi soruların yanlış olduğunu NUMARA olarak
  veriyor; işaretlenen şık da anahtar da yok. Açık uçlu ödevde döküm hiç
  üretilmiyor.
- **Sınıfa sonradan katılan öğrenci** gelmeden önceki ödevde
  "Gönderilmedi" değil, *"Sınıfa sonra katıldı"* (0064). Süresi dolmamış
  ödev de "Gönderilmedi" değil, *"Süresi sürüyor"*.
- **Göndermediği ödev "0 puan" yazılmıyor**, "—" yazılıyor.

### Yarım A4 bir tasarım tercihi değil

Sınıf listesi HER öğrencinin puanını taşıyor; o kâğıdı bir veliye
uzatmak öbür çocukların bilgisini de vermek olurdu. `kod-fisi.ts` aynı
dersi taşıyor (öğrenci fişi ile veli fişi ayrı basılıyor) ve 0053 bu
ekranı zaten o karara göre kurmuştu. Denetim bunu ölçüyor: bir yarımda
başka öğrencinin adı geçmiyor, ve çizelge basılırken öbür iki bölüm
kâğıttan düşüyor.

### Künye: kâğıtta hangi dersin olduğu yazıyor

Öğretmenin sorusu: *"Matematik dersi olduğu yazıyor mu?"* **Yazmıyordu.**
Çizelge antedinde yalnız okul adı ve "Ödev çizelgesi" vardı; kâğıt
kesilip tek başına veliye gidiyor ve velinin elinde hangi dersin kâğıdı
olduğunu söyleyen hiçbir şey yoktu. Antede `KUNYE` girdi:
**"Matematik · Buket Topuzoğlu"**.

### Antete Ewalu maskotu girdi — ve bir milimetre yemedi

Öğretmenin isteği: *"Ödev çizelgesinde Ewalu maskotunun da görüntüsü
olsun. Okulun adı da tam görünsün. Arnavutköy Korkmaz Yiğit Anadolu
Lisesi'nde o Ewalu maskotunun arkasında okul adı da gözüken bir resim
var. Onu kullan."*

Tarif ettiği görsel **zaten vardı**: `EWALU_POZLARI.okul` — Ewalu
üniformalı, arkada okulun tabelası, Türk bayrağı ve Atatürk büstü. Yeni
görsel üretilmedi, **karaktere dokunulmadı** (Kural 9); var olan poz
çizelgenin antetine kondu.

**Boyu armanın boyunu aşmıyor (14 mm).** Antetin yüksekliğini arma
belirliyor; maskot onun altında kaldığı sürece çizelge bir milimetre
bile uzamıyor ve yarıma sığan ödev satırı **düşmüyor**. Bu bir tasarım
tercihi değil aritmetik: 14 mm'nin üstündeki her 10,17 mm bir ödev
satırı demek. Büyütmek istenirse bedeli ölçülü — yarım A4'te 6 satırdan
düşülür.

Kâğıda özgü iki tuzak ölçümle yakalandı:

- **Tembel yükleme kâğıtta boş basar.** `EwaluFigure` `loading="lazy"`
  kullanıyordu; yazdırırken sayfanın altındaki çizelgeler görünür alanın
  dışında kalıyor ve o maskotlar indirilmemiş oluyordu. Bileşene `acele`
  eklendi (`eager` + `sync` çözümleme). **Ekranda hiç görünmeyen bir
  kusur.**
- **Tarayıcı yazdırırken fotoğrafı soldurabiliyor**; baskı kuralına
  `print-color-adjust: exact` kondu.

### Veli kodu ve giriş yönlendirmesi çizelgeye girdi

Öğretmenin isteği: *"Bu çizelgede veli kodu ve sekizkyal giriş
yönlendirmesi yazsın. Uygulama olarak nasıl indirilebileceği yazsın."*
Metin uydurulmadı: `kod-fisi.ts`in veli fişinde kullandığı aynı dizeler
(`fisMetni('veli')`) çizelgeye de veriliyor, böylece iki kâğıt aynı şeyi
iki türlü anlatmıyor.

Kodun taşıdığı korumalar (denetimin F grubu hepsini ölçüyor):

- Kod **onay olmadan ağa gitmiyor**; diyalog yalnız VELİ kodunun
  basılacağını ve ekranın öğrencilere dönük bırakılmamasını söylüyor.
- **Öğrenci kodu bu kâğıda hiç girmiyor** — uç onu döndürse bile.
- Kodlar **tarayıcı deposuna yazılmıyor** (0017 ve `KodFisleri`in aynı
  kuralı); toplu uç yok, öğrenci başına `ogrenci_kodlari` çağrılıyor.
- Kod yoksa blok **hiç çizilmiyor**; boş bir *"Veli kodunuz:"* satırı
  basılmıyor ve çizelge kodsuz da basılabiliyor.

### Ölçüm aynı sabiti İKİ KEZ düzeltti

**(1)** `YARIMA_SIGAN_SATIR` ilk yazımda **12**'ydi ve yorumunda
*"ölçüldü"* yazıyordu. **Tahmindi.** En kötü hâl ölçülünce iki çizelge
**323,1 mm** tuttu — A4'ün yazılabilir boyunu 46 mm aşıyor. Sabit 8 oldu.

**Ders: "ölçüldü" diye yazılmış bir yorum, ölçümün kendisi değildir.**

**(2) 8 de yanlıştı.** O ölçümün fikstürü *temsilî*ydi: satırların ikisi
boş durumdaydı (*"süresi devam"*, *"kapsam dışı"*), o yüzden satır
başına 6,44 mm çıkıyordu. Her satırda soru dökümü **ve** *"gecikmeli"*
alt satırı olduğunda gerçek rakam **10,17 mm**; 8 satırlık iki çizelge
**287,4 mm**, A4'ü 10 mm aşıyor. Üstüne giriş bloğu geldi ve çizelgenin
sabit kısmını **66,63 → 113,43 mm** çıkardı: giriş bloğunun kendisi
**44,68 mm**, yani yarım A4'ün üçte biri (kurulum yönergesi tek başına
19,65 mm / 6 satır).

Ölçülen rakamlar (Chromium, `media: 'print'`, A4 − 2 × 10 mm kenar,
**kâğıdın genişliğinde**: 190 mm = 718 px):

| | sabit kısım | bütçe | sığan satır |
|---|---|---|---|
| kodsuz tam A4 | 74,83 mm | 277 mm | (277 − 74,83) / 10,17 = 19,9 → **19** |
| kodlu tam A4 | 121,62 mm | 277 mm | 15,3 → **15** |
| kodlu yarım A4 | 121,62 mm | 137 mm | 1,5 → **1** (yarım düzenin bırakılma sebebi) |

### Kâğıt başına BİR öğrenci — öğretmenin kararı

Öğretmen önce *"1 A4'e 2 öğrenci"* istedi, sonra giriş bloğunu istedi;
ikisi aynı kâğıda sığmadı. Ölçüm şunu gösterdi: giriş bloğuyla yarım
A4'te öğrenci başına **iki ödev satırı** kalıyor, yani 10 ödevlik bir
öğrenci 2,5 kâğıda yayılırdı. Bir tur koşullu düzen denendi (kodsuzsa
iki öğrenci, kodluysa bir); öğretmen koşulu kaldırdı:

> *"Bir A4 sayfasında sadece bir öğrencinin bilgileri olsun. Yani her
> öğrenci için bir A4 sayfası olacak."*

Artık **tek düzen** var ve kesme çizgisi de kalktı — kâğıdın tamamı tek
veliye gidiyor. Değişen tek şey satır sayısı, çünkü giriş bloğu sayfanın
46,8 mm'sini alıyor (öğretmen *"kurulum yönergesi kısaltılmasın"* dedi):

| | sabit kısım | sayfaya sığan ödev | ölçüm |
|---|---|---|---|
| kodsuz | 74,83 mm | **19 satır** | 259,9 / 277 mm (pay 17,1) |
| kodlu | 121,62 mm | **15 satır** | 266,0 / 277 mm (pay 11,0) |

Taşan satırlar sessizce kırpılmıyor; çizelge *"— 2/3"* başlığıyla
sonraki kâğıda geçiyor. Denetim parça sayısı kadar kâğıt çıktığını
**gerçek PDF'in sayfa sayısıyla** ölçüyor.

### Antetteki ad artık SINIFTAN geliyor

Öğretmenin düzeltmesi:

> *"Benim adım zaten logonun yani Sekiz'in yanında yazıyor. Her diğer
> öğretmenlerin de dersine giren öğretmen kimse onun adı yazsın. Mesela
> ben 9A, 9B, 10C, 11C sınıflarına giriyorum. Hepsine ödev gönderiyorum
> fakat ders işlediğim sınıflar bunlar."*

Künye sabitti (`OGRETMEN = 'Buket Topuzoğlu'`): başka bir öğretmenin
sınıfı için basılan kâğıtta da o ad çıkardı. Artık `kunyeSatiri`
**`sinif.ogretmenler`**e bakıyor.

**Yeni sunucu işi yok.** Kayıt `ogretmen_siniflari`nda (0033) ve
şemadaki kendi yorumu bu cümlenin aynısı — *"Hangi öğretmen hangi sınıfa
giriyor."* `sinif_not_cizelgesi` o adları **0063'ten beri** gönderiyor
(yönetici önce, sonra ad). Yayın zinciri değişmedi.

Kararlar:

- **Ortak sınıfta hepsi yazılıyor** (öğretmenin kararı): velinin elindeki
  kâğıt, çocuğun dersine giren bütün öğretmenleri göstersin.
- **Ödevi veren değil, derse giren.** Öğretmen ikisinin ayrı olduğunu
  söyledi; künye `odev.ogretmen`e değil `sinif.ogretmenler`e bakıyor.
  Ödev satırına ayrıca öğretmen adı **konmadı** (öğretmenin kararı).
- **Kayıt yoksa ad uydurulmuyor:** yalnız "Matematik" yazıyor, sarkık
  bir "·" basılmıyor. Kâğıdı basan öğretmenin adını oraya koymak,
  veliye doğrulanmamış bir bilgi vermek olurdu (Part VIII). Ekranda
  (kâğıtta değil) öğretmene "bu sınıfa kayıtlı öğretmen yok" uyarısı
  çıkıyor; basmadan önce görsün.

**Bilinen sınır:** `ogretmenler` tablosunda branş alanı yok, `DERS`
sabiti "Matematik". Sisteme matematik dışı bir zümre girerse künyede
yanlış ders yazar. 0033 bunu bilerek ertelemiş; zümre eklenirse
`ogretmenler.brans` bir sonraki turun işi.

**Ders: ölçüm fikstürü TEMSİLÎ değil EN KÖTÜ hâl olmalı.** Ve fikstürün
satır sayısı sabite eşitlenirse sabit kendini onaylar — artık fikstür 40
ödev veriyor, parçanın boyuna ekranın kendi sabiti karar veriyor, denetim
onu yazmıyor. Sabitler şişirilerek (6 → 8, 15 → 18) prova edildi: ölçüm
iki yerden de kırmızı yandı (287,4 ve 296,5 mm), birim test de.

### Bir test deseni düzeltildi

0090'ın testi *"zincirin SONU 0090 mu"* diye bakıyordu ve 0091 eklenince
kırıldı. O kapı her yeni turda kırılır ve kırıldığında 0090 hakkında
hiçbir şey söylemez. 0088'in testi doğru deseni zaten kullanıyordu:
**kaydın varlığı**. Sıranın kendisini her migration'ın önkoşul bloğu
zaten zorluyor. Düzeltildi.

### Ölçüm

- `veli_cizelgesi_testleri.sql` — 10 grup. **Altı kusur provası, hepsi
  ısırdı:** V1 veriliş `created_at`ten, V2 kıyas yok, V3 döküm tür
  süzgeci, V4 Kural 6 ihlali, V5 gecikme hep false, V6 konu alt sınırı.
  **V3 ilk yazımında ısırmadı** ve kusur kapıda değil provadaydı: açık
  uçlu ödevde anahtar yok, dolayısıyla hiçbir soru "yanlış" çıkamaz — o
  yarı süzgeçsiz bile yanlış bilgi üretmiyor. Sızdıran yarı
  `bos_sorular`: anahtarsız bir ödevde her soru "boş" görünür.
- `veli-cizelgesi-metni.ts` **51 birim testi**; `karne-sozu.ts`in yasaklı
  kelimeleri burada da ölçülüyor (kıyas iki kelime için serbest, çünkü
  öğretmen onu açıkça istedi). Beş test sabitlerin ölçülen mm
  değerleriyle tutarlı olduğunu kontrol ediyor — eski 8 rakamı tam böyle
  bir kapı olmadığı için yanlış kalmıştı.
- `veli-cizelgesi-denetimi.mjs` **yeni denetim** (süpürme 60 → 61):
  içerik, gizlilik, gerçek A4 ölçümü ve **gerçek PDF'in sayfa sayısı**,
  taşma, bozuk yanıt, veli kodu, kodsuz basım, maskot ve künye.
  **Yedi arayüz kusur provası da ısırdı.**

  Provalardan biri ilk denemede "geçti": yamanın tip hatası vardı,
  **derleme düştü** ve denetim eski paketi ölçtü. *Derleme çıktısına
  bakılmadan koşturulan bir prova, hiç koşturulmamış demektir.*
- Gerçek A4 çıktısı PDF olarak üretildi ve gözle doğrulandı.

### Süpürme bir kusur yakaladı — denetimin göremediği hâl

Çizelge bölümünün koruması `{cizelge && …}` yazıyordu ve **`{}` doğru
sayılıyor**: uç beklenmedik bir şey döndürdüğünde (eski sunucu, hata
gövdesi, boş nesne) ekran `cizelge.sinif.ad` satırında **çöküyordu**.

Bunu bu turun kendi denetimi bulamadı. D grubu *"iyi biçimli ama yeni
alanları olmayan"* yanıtı ölçüyordu; eksik olan hâl **bozuk** yanıttı.
Kırmızıyı `iki-ortalama-denetimi.mjs` yaktı: o denetim taklit etmediği
uçlara `{}` döndürüyor ve bu ekrana uğruyor.

Koruma artık **varlığı değil şekli** denetliyor (`sinif.ad` metin mi,
`odevler` ve `ogrenciler` dizi mi) ve denetime E grubu eklendi: dört ayrı
bozuk yanıtta çizelge çizilmiyor, ekran çökmüyor, **sınıf listesi ve veli
fişi etkilenmiyor**.

**Part VIII'in kuralı "alan gelmezse çizme" değil, "gelmeyen veri ekranı
BOZMASIN".** Bu ayrım bu turda ölçümle öğrenildi.

Aynı turda bir kez daha koşum takımı yanılttı: süpürmenin betiği oturum
yeniden başlayınca silinen geçici dizindeydi, ilk saniyede düştü ve
"koşuyor" diye bildirildi. **Çıktısına bakılmamıştı.** Bu oturumda koşum
takımının beşinci yanıltması.

### Açık kalanlar

- Çizelgeye girebilecek ama bu turda konmayanlar: kişisel ek süre (0081),
  yeniden açılmış gönderimler (0090 — veli sebebi görmüyor), puan
  bekleyen açık uçlu sayısı, çalışma kağıtları ayrı satır, aylık gelişim.
- Kurulum yönergesinin kısaltılması **öğretmen tarafından reddedildi**
  ("Kurulum yönergesi kısaltılmasın"); kodlu sayfada 15 satır kalıyor.
- Ödev satırına **öğretmen adı** konmaması öğretmenin kararı.
- `ogretmenler.brans` yok; matematik dışı zümre girerse künyedeki ders
  yanlış olur.
- Satır yüksekliğinin en kötü hâli 10,17 mm ve bunun 3,3 mm'si başlık
  altındaki soru dökümü, 2,9 mm'si durum altındaki *"gecikmeli"*. İkisi
  satır içine alınırsa sığan satır sayısı artar — ama ikisi de velinin
  en çok sorduğu şey, o yüzden küçültülmedi.

## 0092 — "Ders verdiğim sınıflar": künyedeki ad gerçeği söylesin (28 Kasım)

Öğretmenin sorusu: *"Şimdi hazır mı? Tüm sınıfların diğer öğretmen
arkadaşlarım için bu ödev çizelgesini alabilecek miyim?"* Ölçünce
0091'in künyesinin **yanlış ad bastığı** çıktı.

### Kusur 1 — erişim kaydı, ders kaydı sanılıyordu

Künye `sinif.ogretmenler`den geliyor, o da `ogretmen_siniflari`ndan.
Öğretmenin kendi sözleriyle:

> *"Zaten her sınıfın bir öğretmeni var. Ama ben sahip olduğum için tüm
> sınıflar bende var gözüküyor. Fakat benim girdiğim sınıflar 9A, 9B,
> 10C, 11C."*

Doğru: 0033'ün taşıması **bütün sınıfları yöneticiye bağlamış**
(*"Mevcut BÜTÜN sınıflar yöneticiye bağlanıyor"*) ve `sinif_ekle` her
yeni sınıfı da bağlıyor. Yani sahip için bu tablo **erişim** kaydı;
diğer öğretmenlerde erişim ile ders **aynı** şey.

Sonuç: başka bir öğretmenin sınıfı için basılan kâğıtta künyede
*"Matematik · Buket Topuzoğlu, Ayşe Demir"* yazıyordu. **Veliye giden
kâğıtta yanlış bilgi** — üstelik 0091'in kendi turunda eklenen bir
özellik yüzünden.

Çözüm ayrımı şemaya yazıyor: `ogretmen_siniflari.ders_veriyor`.
Varsayılan `true`, yani **diğer öğretmenlerin davranışı değişmiyor**.
Taşımada **sahibin kayıtları `false`**: ayarını yapana kadar künyede
yalnız "Matematik" yazar — eksik, ama yanlış değil. Veliye yanlış bir ad
basmaktansa hiç basmamak.

Süzgeç yalnız `sinif_not_cizelgesi`e kondu; veliye giden kâğıdın kaynağı
o. `ogretmen_siniflari`ndan ad listesi üreten öbür uçlar (müdür
ekranları) **erişim** listesi gösteriyor ve o bağlamda doğru.

### Kusur 2 — sahip bastığında öbür öğretmenin ödevleri kâğıtta yoktu

`_odeve_erisir` (0055): bir öğretmen kendi ödevlerini ve **platform
sahibinin** ödevlerini görür, başka öğretmeninkini görmez. Sahip de muaf
değildi. `sinif_not_cizelgesi` bunun kapısını zaten taşıyordu
(`p_onizleme` → `v_hepsi`) ama arayüz onu hiç geçmiyordu.

Öğretmenin kararı *"İkisi de olsun"*: sahip `p_onizleme` ile **tam
kapsamlı** basıyor, her öğretmen de kendi sınıfını basabiliyor. Bu yeni
bir yetki açmıyor — sahip o veriyi müdür önizlemesinden hâlihazırda
görüyor.

Kapsam artık **ekranda** yazılı (*"sınıfın bütün ödevleri"* /
*"yalnız sizin ve platform sahibinin"*). Kâğıda yazılmıyor: öğretmenin
bildirdiği gerçek düzende her sınıfın tek öğretmeni var, yani eksik
kapsam oluşmuyor ve veliye durmadan uyarı basmak gürültü olurdu.
Denetim bu satırın ekranda olduğunu **ve kâğıda çıkmadığını** ölçüyor.

### Testin bulduğu üçüncü kusur

İlk yazımda yalnız `ogretmen_sinif_ata` düzeltilmişti (o uç
`delete` + `insert` yaptığı için ders işaretini varsayılana döndürürdü).
Yeni test süiti *"sahibin 75 kaydı hâlâ ders_veriyor"* diye bağırdı:
**`sinif_ekle` de** yöneticiyi her yeni sınıfa bağlıyor ve işaret
varsayılanla `true` geliyordu. Arka kapı aynı turda kapatıldı — sahip
yeni sınıf açtığında kusur geri dönerdi.

Üç gövde de (`sinif_not_cizelgesi`, `ogretmen_sinif_ata`, `sinif_ekle`,
`ogretmenler_listesi`) **programla kopyalandı**, ezberden yazılmadı; öz
denetim 0091'in bütün alanlarını tek tek arıyor (0088'in dersi).

### Ekran

Öğretmenler ekranındaki "Sınıfları" penceresi artık **iki soru**
soruyor: *Erişir* ve *Ders*. Erişim kalkınca ders işareti de kalkıyor —
sunucu "atanmamış sınıfa ders işareti" isteğini zaten reddediyor,
ekranın tutarsız hâl göstermesi *"işaretledim ama olmadı"* dedirtirdi.

### Ölçüm

- `ders_verdigi_siniflar_testleri.sql` — **9 grup**, hepsi yeşil.
  **Üç kusur provası, üçü de ısırdı:** künye süzgeci kaldırıldı (3b),
  `ogretmen_sinif_ata`nın koruması silindi (7b), taşıma atlandı
  (migration hiç uygulanmadı).
- `veli-cizelgesi-denetimi.mjs`e I5 ve **J grubu** eklendi.
- Süpürme 61/61.

### Öğretmenin yapacağı tek iş

0092 yayınlandıktan sonra Öğretmenler ekranında kendi satırında ders
verdiği dört sınıfı (9A, 9B, 10C, 11C) **Ders** sütununda işaretlemek.

## Çizelgenin tasarımı: beyaz, sade, tek imza (28 Kasım)

Öğretmen: *"Kağıdın arka planı genel olarak beyaz olsun ve 8 platformuna
uygun olarak güzel bir şekilde tasarla. Tasarım modern ve seçkin olsun."*

### Önce hangi beyazı kastettiği ölçüldü

Kâğıt zaten beyaz basıyordu, koyu tema da yok. Sorunca çıktı: **ekranda**
krem görüyordu. Sebep, `--color-paper` (#fbfaf7) sayfa zemini ve
çizelgenin kendi zemininin olmaması. Çizelge artık `--color-surface`
(beyaz) üzerinde — zaten "kart yüzeyi" tokenı, çizelge de bir kart.

Maskot için de sordum; **fotoğraf kalsın** dedi, sekizgen portreye
çevrilmedi.

### Tasarım kararları — hepsi tasarım sisteminden

- **Kâğıttan kutu çerçevesi kalktı.** Çerçeve yarım düzenden kalmıştı:
  kâğıt ortadan kesilirken kesme çizgisi işe yarıyordu. Kâğıt başına bir
  öğrenciye geçilince kesilecek yer kalmadı; çizgi belgeyi daraltıyordu.
- **Ad ve sınıf aynı satırda, tabandan hizalı.** Üç ayrı blokla başlayan
  bir kâğıt yerine tek bir güçlü satır.
- **Özet iki sütun, 2:3 oranında.** Tek satırda beş sayı art arda
  geliyordu; veli hangisinin ne olduğunu ayırt edemeden okuyordu. Eşit
  bölünce sağdaki ortalamalar sarıyordu, oran içeriğin gerçek uzunluğuna
  göre verildi.
- **Tablo başlıkları ikincil tonda**, küçük harf aralığıyla. Veli bu
  kâğıtta ödev adını ve puanı arıyor; başlık yol gösterir, yarışmaz.
- **Puan koyu.** Renk **kullanılmadı**: düşük puanı kırmızıya boyamak
  çocuğu etiketlemek olurdu. Vurgu yalnız ağırlıkla.
- **Tek geometrik vurgu** (Kural 10): `GeometricDivider` — ince hat +
  sekiz köşeli yıldız düğümü, veli girişi bloğunun üstünde. Yeri
  bilinçli: belgenin "okul kaydı" kısmı orada bitiyor, "eve götürülecek
  yönerge" orada başlıyor.

### Tasarım ödev satırı YEMEDİ, KAZANDIRDI

Kalkan çerçeve ve birleşen ad satırı sabit kısmı küçülttü:

| | sabit kısım | sığan ödev |
|---|---|---|
| kodsuz | 74,83 → **57,27 mm** | 19 → **21** |
| kodlu | 121,62 → **107,55 mm** | 15 → **16** |

Ölçüm: kodsuz 270,8 / 277 mm, kodlu 270,2 / 277 mm. Yani aynı sınıf için
daha az kâğıt gidiyor.

### Ürünün adı da kâğıtta

Öğretmen: *"8 uygulamasının logosunu da ekle bir yere."*

**Yeri antet değil alt bilgi.** Antette okul arması var ve bu kâğıt
OKULUN belgesi; SEKİZ onu hazırlayan araç. İkisini üst üste koymak,
veliye "bu kâğıdı kim veriyor" sorusunu iki kez sordururdu. Alt imza
basılı belgelerin kendi geleneği.

Yeni bir şey çizilmedi: `SekizWordmark`in `xs` ölçüsü **zaten kesilip
dağıtılan kâğıt için** eklenmişti (kod fişi) ve orada ölçülmüştü.
`bicim="sade"` — yalnız ad, çünkü antette "MATEMATİK" zaten yazıyor.
İşaret **dönmüyor**: `acilistaDonsun` varsayılan false, sabit 8
(Kural 12 — dönüş yalnız dört yerde).

İlk yerleşimde imza ile kapanış notu tek bloktaydı; imza metni
daraltınca notun son kelimesi tek başına üçüncü satıra düşüyordu.
İmza artık kısa olan tarih satırının hizasında, uzun not tam
genişlikte. **Kâğıt bir satır bile uzamadı** — pay 9,2 / 9,8 mm.

### Bir savunma cümlesi çıkarıldı

Öğretmen: *"Sınıf ve düzey ortalamaları isimsizdir. Hangi öğrencinin
kaç aldığı yazmaz. Bu cümleler gereksiz."*

Haklı, ve sebebi ürünün kendi dil kuralında yazılı: **gerekçelendirme
dili yok**. Kâğıtta zaten yalnız o öğrencinin satırları var; sınıf ve
düzey sütunları isimsiz sayılar. Kimsenin aklına gelmeyecek bir şüpheyi
kâğıdın kendisi uyandırıyordu.

Kalan iki cümle duruyor — ikisi de velinin sayıyı yanlış okumasını
önleyen gerçek bilgi ("süresi dolmamış ödevler değerlendirmeye girmez",
"çalışma kağıtları puanlanmaz").

**Bir birim testi bu cümleye bekçilik ediyordu**
(`toContain('isimsiz')`). Silinmedi, **tersine çevrildi**: not artık
savunma cümlesi *taşımamalı*. Kapı eksik olanı değil, **olmaması
gerekeni** ölçüyor; cümleyi "eksik kalmış" diye geri koyan bir tur
burada kırmızı yanar.

### SEKİZ imzası büyüdü

*"8 logosunu daha görünür yapmalısın."* İmza zaten `text-ink`, yani
soluk değildi — mesele boyuttu. `xs` → `sm`: işaret **4,2 → 7,4 mm**.
Öğretmen antete taşımayı ve ayrı şerit açmayı seçmedi, aynı yerde iki
kat büyümesini istedi.

**Ödev satırı yine kaybolmadı:** kısalan not yer kazandırdı, büyüyen
imza harcadı; 21 ve 16 satır duruyor, pay 9,2 → 6,0 mm.

### Ölçüm yine şekle bağlıydı

Tablo başlıkları `uppercase` olunca `innerText` "VERİLDİ" döndürdü ve
A grubunda **altı ölçüm birden** kırmızı yandı — ürün doğruydu. Kontrol
`icerir` ile Türkçe-duyarlı hâle getirildi. **Bu denetimde ikinci kez**
aynı ders (ilki F2'ydi): bir ölçüm metni ekrandan okuyorsa, ekranın
büyük/küçük harf dönüşümünü de hesaba katmak zorunda.

---

## Kâğıtta sayfa sonu hiç oluşmadı — tek motorda yeşil olmanın bedeli (28 Kasım)

Öğretmen yarın basacağı 9A çıktısını aldı ve kâğıt kullanılamazdı:

> *"Bir öğrencinin bilgileri diğer öğrencinin sayfasına, yani A4'üne
> geçiyor. Her bir öğrencinin bilgileri tek bir A4'te olmalı… Yarın
> çıktı alırken hiçbir işe yaramaz."*

26 sayfalık çıktıda **hiçbir yerde sayfa sonu yoktu**: metin kâğıt
bitiminde ortadan kesiliyor, bir sonraki öğrencinin anteti aynı kâğıdın
altında başlıyordu. Bu bir tasarım kusuru değil **gizlilik kusuru**:
çizelge tek veliye veriliyor ve her kâğıt iki çocuğun bilgisini
taşıyordu.

### Kök sebep: sayfa sonu bir IZGARA ÖĞESİNE verilmişti

Çizelgeler tek sütunlu bir CSS ızgarasındaydı ve kural ızgara
**öğelerinin** üzerindeydi:

```css
.sk-veli-cizelge { break-after: page; }   /* ızgara öğesi */
```

**Blink (Chrome/Chromium) bunu uyguluyor, WebKit (Safari) yok sayıyor.**
Safari kuralı düşürünce `break-inside: avoid` de düştü — metnin satır
ortasından kesilmesinin sebebi bu.

Ürünün kendi çalışan deseni teşhisin kanıtıydı: kod fişleri üretimde
sorunsuz basılıyor ve orada kural **normal akıştaki blok kutuda**
(`.sk-fis-sayfa`). Aradaki tek fark buydu. Çizelge listesi bloğa
çevrildi (`display: block`, `space-y-3`), eski adlar (`page-break-*`)
payanda olarak eklendi.

**Kural: sayfa sonu ve `break-inside` asla bir ızgara ya da flex
öğesine verilmez — taşıyıcı normal akışta blok kutu olmalı.**

### Denetim neden görmedi — bu turun asıl dersi

C4 gerçek `page.pdf()` sayfasını sayıyordu ve **yeşildi**. İki sebeple:

1. **Tek motor.** Denetim Chromium'da koşuyor, kapta WebKit yok.
   Chromium kuralı uyguladığı için ölçüm kusuru göremezdi.
2. **Fikstür iki öğrenciydi.** Kusur ancak sınıf büyüdükçe sayıya
   dönüşüyor; iki öğrenciyle sayfa sayısı tesadüfen tutabiliyordu.

Kapatılan açık: **motor bağımsız değişmez ölçülüyor.** İhlal edilen şey
"Safari şöyle davranır" değil, "sayfa sonu blok kutuda olmalı"ydı —
ve bu her motorda ölçülebilir:

- **C5** — sayfa sonunu taşıyan kutunun ebeveyni `display: block`.
- **C6** — WebKit payandası (`page-break-after`) yerinde.
- **C4s** — gerçek sınıf boyutu: 25 öğrenci, veli kodlu → **tam 25
  kâğıt**. Fikstüre `ogrenciSayisi` eklendi.

> Tek motorda yeşil olmak, kâğıdın doğru olduğu anlamına gelmiyor.

### Aynı kök sebep veli fişlerinde de duruyor

`.sk-veli-fis` da bir ızgara öğesi ve `break-inside: avoid` orada da
WebKit'te düşüyor — Safari'de bir fiş sayfa ortasından bölünebilir.
Ayrı turda düzeltilecek; `.sk-fis-sayfa`, `.sk-onam-*`, `.sk-rapor` ve
tablo satırları etkilenmiyor (hepsi blok kutu ya da tablo satırı).

### Yan tur: uygulama kipinde sessiz yazdırma düğmesi

Aynı gün bildirilen ikinci kusur: *"Veli çizelgeleri sekmesine
tıkladığımda bir şey açılmıyor."* Üç düğme de ölüydü, hiçbiri kapalı
görünmüyordu, hata da çıkmıyordu. Sebep yine platformda: ana ekrana
eklenmiş bir uygulamada iOS/iPadOS Safari `window.print()`i **sessizce
yutuyor**.

Yazdırmayı çalıştıramayız; sessizliği kaldırabiliriz. `window.print()`
artık doğrudan çağrılmıyor — **yedi ekranın hepsi `useYazdir`den
geçiyor** ve uygulama kipinde nedeni ve çözümü söyleyen bir bildirim
çıkıyor.

Tespit **yalnız `navigator.standalone`** ile yapılıyor.
`matchMedia('(display-mode: standalone)')` cazipti ama masaüstü
Chrome/Edge'de kurulmuş bir PWA'da da `true` döner — orada yazdırma
ÇALIŞIYOR. **Çalışan bir şey için "çalışmıyor" demek, hiç uyarmamaktan
kötü.** Karar birim testiyle kilitli.

---

## 0094 — Duyuru da bildirim üretiyor, öğrenci tarafı kuruldu

Öğretmenin isteği, 0093 panelde çalıştırıldıktan hemen sonra geldi:

> *"Ben duyurular kısmına bir genel mesaj yazdığımda da bildirim gitsin."*

### Tetikleyicinin yeri, kuralın kendisinden önemliydi

`duyuru_yayinla` (0065) önce duyuruyu yazıyor, gideceği şubeleri **sonra**
ekliyor:

```sql
insert into public.duyurular (...) returning id into v_id;
insert into public.duyuru_siniflari (duyuru_id, sinif_id)
select v_id, x from unnest(v_siniflar) x;
```

`duyurular` üzerine konan bir tetikleyici duyuruyu **henüz kimseye
gitmemişken** görürdü: izleyicisi olmayan bir duyuru. Kime gideceğini
sorsa boş küme bulur ve **sessizce** hiç bildirim üretmezdi — hata
vermeden, çalışıyor görünerek.

Tetikleyici bu yüzden `duyuru_siniflari` üzerinde. Bu, bir tur önceki
sayfa sonu kusurunun dersinin aynısı:

> Taşıyıcı, bilginin tam olduğu yerde olmalı.

Karar `10i` ile ölçülüyor: tetikleyicinin hangi tabloda olduğu `pg_class`
üzerinden okunuyor. Yanlış tabloya taşınırsa yalnız sonuç değil, **sebep**
de kırmızıya dönüyor.

### Testler kısıtı yakaladı — duyuru yayınlanamıyordu

İlk koşuda `0065`in kendi testleri patladı:

```
ERROR: new row for relation "bildirim_kuyrugu"
       violates check constraint "bildirim_kuyrugu_tur_check"
```

0093 `tur` sütununa dört değer saymıştı. Beşincisi eklenmeden tetikleyici
ilk duyuruda patlıyor ve hata tetikleyicinin içinden geldiği için
**öğretmen "duyuru kaydedilemedi" der, sebebini göremezdi.**

Kısıt **kaldırılmadı, genişletildi**: liste yine kapalı, yalnız `duyuru`
eklendi. Açık uçlu bırakmak, yazım hatasıyla gelen bir türün (`duyru`)
sessizce kuyruğa girip hiçbir yere gitmemesine yol açardı. `10j` bunu
ölçüyor.

### Yedi prova

Her kural tek tek kaldırılıp testin kırmızıya döndüğü görüldü:
kaldırılmış duyuru denetimi · arşiv şube denetimi · pasif öğrenci
elemesi · metnin duyurudan gelmesi · tetikleyicinin tablosu · fonksiyonun
`anon`a kapalılığı · tür kısıtı. Yedisi de döndü.

### Metin bildirime konuyor — mesajdan farklı, bilerek

0093'te öğretmenin **özel mesajının** metni bildirime konmamıştı: kilit
ekranı başkası tarafından görülebilir. Duyuruda konuyor, çünkü duyuru
zaten bütün şubeye yapılan bir ilan — kişiye özel bilgi taşımıyor ve
bütün değeri anındalığında. Karar öğretmenin.

### Service worker: güvence "yokluk"tan "kapsam"a geçti

`pwa-denetimi` bugüne kadar **hiç service worker olmadığını** ölçüyordu
ve gerekçesi doğruydu: kökte (`sekizkyal.com/`) eski uygulama duruyor,
yanlış kapsamlı bir işçi onu ele geçirebilirdi. `kod-fisi.ts` de bu
kararı not etmişti.

Bildirim bir service worker gerektiriyor. Eski uygulamanın korunması yine
güvence altında ama **koruyan şey artık yokluk değil**:

- **Tembel kayıt** — bildirimi açmayan öğrencinin cihazında hiç oluşmuyor.
- **Kapsam `/yeni/`** — kökü kontrol etmesi tarayıcı tarafından
  engelleniyor; kayıttan sonra kök sayfa açılıp kontrolcüsüz olduğu
  **ölçülerek** doğrulanıyor.
- **`fetch` dinleyicisi yok** — hiçbir isteği karşılamıyor, yani sürüm
  denetimini de bozamıyor. Önbellekleyen bir işçi öğretmenin "yayına
  aldım ama değişmedi" demesine yol açardı.

Dördü de `pwa-denetimi` 5. bölümde ölçülüyor. `kod-fisi.ts`'deki artık
doğru olmayan not düzeltildi — **yanlış kalmış bir gerekçe, hiç
yazılmamış gerekçeden kötü.**

### Öğrenci kartı: izin yalnız dokunuşla

`BildirimKarti` panonun altında, `KodYenilemeKarti`'nın üstünde. Ayrı bir
Ayarlar ekranı açılmadı; kabukta dört sekme var ve bu bir kez dokunulup
bırakılacak bir iş.

İzin **sayfa açılışında hiç istenmiyor**. İki sebeple: tarayıcı kullanıcı
hareketi olmayan isteği sessizce reddediyor, ve ne için izin istendiğini
okumadan "hayır" diyen öğrenciye tarayıcı **bir daha sormuyor**. Tek
atışlık bir hak, açıklama okunmadan harcanmamalı. `B1` bunu sayıyor.

Reddedilmiş izinde "aç" düğmesi **gösterilmiyor** — yazdırma kusurunda
öğrenilen ders: çalışmayan düğme, olmayan düğmeden kötü.

### Son tarih hatırlatması olmadan dört olaydan biri hiç çalışmıyordu

Diğer üçü öğretmenin bir eyleminden doğuyor ve tetikleyici kuyruğa
yazıyor. "Son tarih yarın" ise **zamanın geçmesinden** doğuyor; onu
kuyruğa koyacak tetikleyici olamaz. `push-gonder` artık **anahtarla**
çağrıldığında `son_tarih_hatirlatmalarini_kuyrukla()` çalıştırıyor;
jetonla gelen dürtmede çalıştırmıyor (yoksa günde bir olması gereken iş
günde onlarca kez koşardı). `.github/workflows/bildirim-supurme.yml`
akşam 19:23'te çağırıyor.

### Ölçülemeyen

Bildirimin telefona **düştüğü**. Konteynerde gerçek push servisi de
telefon da yok. Ölçülen: kuyruğun kararı, kartın davranışı, servis
işçisinin sınırları. Teslim, öğretmenin kendi telefonunda görülecek.

---

## 0095 — Veliye mesaj bildirimi

Öğretmenin sorusu önce şuydu: *"Bana bir bildirim gelmeyecek mi? Mesela
öğrenci ya da veli mesajı gönderildiğinde."* Cevap hayırdı — 0093 bilerek
dar tutulmuştu. Ardından kararını verdi:

> *"Veliye bildirim mesaj gönderildiğinde gitsin."*

Kapsam tam olarak istenen kadar: **yalnız öğretmenden veliye giden
mesaj.** Ödev, puan, duyuru ve son tarih veliye gitmiyor.

### Metin bildirime KONMUYOR — duyurunun tersi

0094'te duyurunun metnini bildirime koymuştuk, çünkü duyuru bütün şubeye
açık bir ilan. Veli yazışması bunun tam tersi: orada **ödeme**
konuşuluyor ve öğretmenin kuralı açık — *"Ödeme detaylarını öğrenci
görmesin."*

Bildirim kilit ekranında görünür; velinin telefonu evde masada durabilir.
Metni koymak, kapalı bir kanalı kilit ekranında açmak olurdu.

**Prova bunu gösterdi:** metin konsaydı kilit ekranına düşecek cümle
test fikstüründe aynen görüldü — *"Ödeme için haftaya uğrayabilir
misiniz?"*

### En kritik yer: rol ayrımı

`_oturum` veli jetonunda **çocuğun** kimliğini döndürüyor. Yani kuyrukta
veli satırıyla öğrenci satırının `kisi_id`si **aynı**; ayıran tek şey
`rol`. 0093'ün `bildirim_kuyrugu_al` fonksiyonundaki

```sql
where a.rol = k.rol and a.kisi_id = k.kisi_id
```

koşulu düşerse öğretmen-veli yazışması **çocuğun telefonuna** düşer.
`11d` bunu ölçüyor ve prova kırmızıya döndürdü.

### Kapatma kapısı daraldı, gevşemedi

0093'te `push_aboneligi_birak` "yalnız öğrenci" diyordu; sebebi güvenlik
denetiminin yakaladığı gerçek bir kusurdu — veli, çocuğunun bildirimini
kapatabiliyordu. Veli artık kendi bildirimini kapatabilmeli, ama
çocuğununkine dokunamamalı. Kapı kaldırılmadı, **rol üzerinden
daraltıldı**: herkes yalnız kendi rolünün satırını siliyor.

Dikkat çekici ayrıntı: koruma artık bir **hata** değil, bir **etkisizlik**.
Veli çocuğunun uç adresiyle çağırırsa çağrı patlamıyor, hiçbir şey
silmiyor. Test de buna göre değişti — ölçülen şey istisna değil, **sonuç**:
kayıt duruyor mu.

### Denetim yine kusur buldu: onamsız veli

İlk yazımda onam kapısı yoktu. `guvenlik_denetimi.sql` ve
`onam_testleri.sql` 9. grup aynı anda yakaladı: **onam vermemiş bir veli
bildirim açabiliyordu** — yani KVKK onayı alınmadan cihaz adresi
saklanacak ve ona çocuğu hakkında haber gönderilecekti. Üç ucun üçünde de
`_onam_kapisi` var artık.

> İki turda üst üste, kusuru bulan şey denetimin kendisi oldu.

### Tek tarayıcı, tek abonelik — ekran yalan söylemesin

Bir tarayıcı bir origin için **tek** push aboneliği tutabilir. Aynı
telefonda önce öğrenci, sonra veli giriş yaparsa kayıt sonuncuya geçiyor.
Bu bizim kusurumuz değil, tarayıcının kuralı — ama sessiz bırakılırsa
öğrencinin kartı "bildirimler açık" der, hiçbir bildirim gelmez ve kimse
sebebini anlamaz.

Yeni uç `push_abone_mi` bunu çözüyor: kart tarayıcıya değil **sunucuya**
soruyor, "bu cihazdaki kayıt benim mi". `B10` iki yönde de ölçüyor —
sunucu "benim değil" deyince kapalı, "benim" deyince açık.

### Kart rolü oturumdan okuyor

Metinler role göre değişiyor (öğrenciye "sen", veliye "siz"; kapsam da
farklı). Rol prop olsaydı iki çağrı yerinden biri yanlış yazıldığında
veli ekranında senli bir cümle ya da **veliye hiç gelmeyecek olayların
sözü** görünürdü. Oturum zaten rolü taşıyor; tek kaynaktan okumak o
kusuru imkânsız kılıyor. `B9` ikisini de ölçüyor.

---

## 0097 — Bildirim anında gelmiyordu: unutulmuş tek bir yetki

Öğretmen canlıda denedi ve bildirim gelmedi. Teslim zincirinin tamamı
sağlamdı — bildirim sonunda düştü, ama ancak elle çalıştırılan süpürmeyle,
saatler sonra.

### Kök sebep, kayıtların söylediği

```
16:23:04  POST 200   ← elle süpürme (başlık anahtarı)
16:24:27  POST 401   ← tarayıcının dürtmesi
16:26:28  POST 401
16:27:13  POST 401
```

Yerel ölçüm gerisini verdi:

| Fonksiyon | service_role |
|---|---|
| `bildirim_kuyrugu_al` | ✅ |
| `bildirim_isaretle` | ✅ |
| `push_abonelik_sil` | ✅ |
| **`oturum_gecerli_mi`** | **✗** |

0096'da yazılan

```sql
revoke all on function public.oturum_gecerli_mi(text)
  from public, anon, authenticated;
grant execute on function public.oturum_gecerli_mi(text)
  to anon, authenticated;
```

service_role'ün PUBLIC üzerinden gelen örtük EXECUTE hakkını düşürdü ve
geri vermedi. Edge Function o rolle çalışıyor.

### Asıl mesele: yazılı ders, test değildir

Bu tuzak bu depoda **daha önce yaşanmıştı**. `calistir.sh`'ın başında,
2026'dan kalma bir not duruyor:

> *"0005'in service_role'ün EXECUTE hakkını PUBLIC üzerinden düşürdüğü
> CANLIDA anlaşıldı. Taklit gerçeğe ne kadar yakınsa, hata o kadar erken
> yakalanır."*

Ders yazılmıştı. Ölçüye çevrilmemişti. Bu yüzden tekrarlandı.

`gonderici_yetkileri_testleri.sql` o boşluğu kapatıyor: göndericinin
çağırdığı **altı ucun her biri**, `set role service_role` ile gerçekten o
kimliğe geçilerek çağrılıyor. Kataloğa `has_function_privilege` ile
sormak yetmez — **sormak, denemekle aynı şey değil.**

Prova aynen bugünkü kusuru geri koyuyor ve test kırmızıya dönüyor:

```
13a: gönderici 6 uçtan 1'inde takılıyor:
     select public.oturum_gecerli_mi('zzz…') → 42501
```

### İkinci kusur: etiket paylaşılan bir değerdi

`sw.js` bildirimi `tag: yol` ile gösteriyordu. `yol` paylaşılıyor —
bütün mesajlar `/ogrenci/mesajlar`, bütün duyurular `/ogrenci`. Aynı
etiketli ikinci bildirim birincinin **yerine** geçiyor ve
`renotify: false` olduğu için **ses çıkarmıyor**.

Ölçülen: bir süpürme üç bildirim gönderdi, öğretmen bir tane gördü ve
"bildirim gelmedi" dedi. Haklıydı.

Etiket artık olayın kimliği: `tur:kaynak`. `bildirim_kuyrugu_al` bu iki
alanı da döndürüyor.

**Düzeltmenin kendisi de aynı kusuru küçük ölçekte tekrarladı.** Kaynağı
olmayan yük için yedek değer `Date.now()` idi; yeni denetim kapısı (B12)
aynı milisaniyede gelen iki bildirimin yine çakıştığını yakaladı.
Rastgele ek konuldu.

> Kapının ilk iş olarak kendi düzeltmesini yakalaması, kapının çalıştığının
> en iyi kanıtı.

### Üçüncü kusur: "gönderildi" iki anlama geliyordu

Aboneliği olmayan satır da başarılı sayılıyordu (0093'ün bilinçli
kuralı) ama aynı sayıya giriyordu. Süpürme `gonderilen: 3` diyordu,
hiçbir telefon çalmamıştı. Teşhis bu yüzden uzadı.

Artık `cihazsiz` ayrı sayılıyor ve gerçekten ulaşılan cihaza
`push_basari_yaz` ile damga vuruluyor — `son_basari` dolu bir abonelik,
o cihaza gidildiğinin kanıtı. 0093 sütunu açmış ama hiç yazmamıştı.

### Rozet — söz verilmedi

`setAppBadge` servis işçisinden, bekleyen bildirim sayısıyla çağrılıyor.
iPhone'da Safari'nin servis işçisinde bu yeteneği sunup sunmadığı
konteynerden ölçülemiyor. Desteklenmiyorsa blok sessizce geçiliyor ve
bildirimin kendisi yine görünüyor. Öğretmene de böyle söylendi:
**güvenilir kanal bildirimin kendisi, rozet değil.**

## 0098 — Ana ekran rozeti: sayıyı sunucu söylüyor

Öğretmenin bildirdiği hâl, 0097'den sonra: *"Mesaj yazdım, hemen bildirim
geldi, onda sorun yok. Fakat ben uygulamanın üzerinde bildirim sayısını
görmek istiyorum."*

Yani teslim zinciri kapandı; eksik olan rozet.

### 0097'de yazdığım rozet bloğunun iki kusuru vardı

```js
try {
  const bekleyen = await self.registration.getNotifications();
  await self.navigator.setAppBadge(bekleyen.length || 1);
} catch {}
```

**(a) Sayı yanlış şeyi sayıyordu.** `getNotifications()` o anda EKRANDA
DURAN bildirimleri veriyor, "kaç okunmamış haber var"ı değil. Bildirim
merkezini temizleyen kişi için sıfır döner, oysa haber hâlâ okunmamış.

**(b) İki çağrı aynı `try` içindeydi.** `getNotifications()` bir
tarayıcıda hata verirse `setAppBadge` **hiç çağrılmıyordu** — rozet
sessizce düşüyor ve sebebi hiçbir yere yazılmıyor.

İkincisi, konteynerdeki Chromium o çağrıyı sorunsuz yaptığı için kendi
ölçümümle **görülemezdi**. Ancak bilerek bozulan bir sahne gösterebilir:
`B13`, `getNotifications`'ı patlatıp rozetin yine yazıldığını ölçüyor.
Provasında eski kod geri konduğunda dört kapı birden kırmızıya dönüyor ve
"HİÇ ÇAĞRI YOK" yazıyor.

> Boş veriyle geçen bir ölçüm, ölçüm değil. B13'ün ilk yazımında iki satır
> `every(...)` kullanıyordu ve dizi boşken ✓ veriyordu; uzunluk şartın
> parçası yapıldı. 0097'de aynı dersi `grep` hiçbir şey yazdırmadığında
> almıştım.

### "Gönderildi" ile "görüldü" ayrı iki şey

Kuyrukta `gonderildi` vardı, `goruldu` yoktu. İkisi aynı şey değil:
bildirim gider, kişi iki gün uygulamayı açmaz. Rozetin anlamı ikincisi.

- `bildirim_kuyrugu` artık `goruldu timestamptz` taşıyor.
- `bildirim_kuyrugu_al` her satıra `rozet` koyuyor: o kişinin görülmemiş
  haber sayısı, **satırın kendisi dahil** (telefon bildirimi gösterdiği
  anda doğru sayıyı yazsın).
- Yeni `bildirim_goruldu(p_token)`: uygulama açılınca rozet sıfırlanıyor.

**Rozetin kendi penceresi var:** ölü satır (`deneme >= 5`) ve 30 günden
eski satır sayılmıyor. `vazgecildi` bu işi görmüyor — o yalnız hiç
gönderilemeyeni 24 saat sonra emekliye ayırıyor. Pencere olmasa hiç
uygulama açmayan bir öğrencide rozet "193" derdi ve kimseye bir şey
anlatmazdı.

### Asıl risk rol karışması

Öğrenci ve veli **aynı `kisi_id`yi** taşıyor: velinin oturumunda
`ogrenci_id` çocuğun kimliği. İkisini yalnız `rol` ayırıyor. Süzgeçte rol
olmasaydı veli uygulamayı açtığında **çocuğun rozeti de** sıfırlanır,
çocuk yeni ödevi hiç görmezdi. `rozet_testleri.sql` 14e tam bunu ölçüyor;
provası (rol süzgecini silmek) kırmızıya dönüyor.

Vekâlette temizlik yok (0096'nın abonelikte verdiği kararla aynı yerde):
sahip bir bakmak için girdiğinde asıl öğretmenin haberleri "görüldü"
sayılmamalı.

### Rozet hâlâ söz verilmiyor — ama artık sınanabiliyor

WebKit'in kendi belgesi şunu yazıyor: kişi bildirim iznini açık bırakıp
**rozeti iOS Ayarlar'dan kapatmış** olabilir, ve *"bu tercihi web
uygulamasına hiç açmıyoruz"*. Yani kod rozetin görünüp görünmediğini
**soramıyor**.

Sorulamayan şey sınanabilir: öğretmenin kartında "Rozeti sına" düğmesi
sayfadan bir rozet yazıyor ve bakmayı kişiye bırakıyor.

- Görünüyorsa → iOS tercihi açık, kusur push yolunda.
- Görünmüyorsa → tercih kapalı; kodda yapılacak bir şey yok.

Teşhis tahminle değil bakarak bitiyor. Düğme yalnız öğretmende: öğrencinin
panosunda bir sınama düğmesinin işi yok.

**Sıradaki olasılık, ölçüm sonrası:** Safari 18.4'ten beri *Declarative
Web Push* var — yük `web_push: 8030` ve `notification.app_badge` taşıyınca
rozeti işletim sistemi kendisi yazıyor, servis işçisi hiç koşmadan. Bu tura
**girilmedi**, çünkü WebKit'in açıklayıcısı geçersiz declarative yükün
*"yerde bırakıldığını"* (dropped on the floor) yazıyor: biçim yanlışsa
bildirim tamamen gitmeyebilir. Çalışan teslim yolunu rozet için riske
atmanın sırası, ölçüm "iOS tarafı açık" dedikten sonra.
