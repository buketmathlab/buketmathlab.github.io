/**
 * MARKA METNİ — sloganın tek kaynağı.
 *
 * Öğretmenin isteği: *"Sekiz'den sonsuza sloganı bir yerde yazsın."*
 * Yazımı onun seçimi: marka adı üründe her yerde büyük harfle SEKİZ
 * olarak geçiyor, slogan da o yazımı sürdürüyor.
 *
 * DÖRT YERDE GÖRÜNÜYOR — ve hepsi bu dosyadan okuyor: giriş ekranı,
 * yan menü, veli çizelgesi kâğıdı, tanıtım kapanışı. Slogan dört
 * dosyaya ayrı ayrı yazılsaydı biri değişince öbürleri sessizce
 * eskirdi.
 *
 * ŞEKİL İDDİASI DEĞİL, YÖN.
 *
 * `docs/tasarim-sistemi.md`in bağlayıcı yazım kuralı bazı ifadeleri
 * yasaklıyor: "8 yan yatınca…", "sonsuzluk işaretidir", "sonsuzluk
 * sembolüne dönüşür". Hepsi okuyucuya GEOMETRİ anlatıyor; amaç o değil.
 * Bu slogan şekilden söz etmiyor; belgenin kendi cümlesiyle aynı
 * çizgide duruyor:
 *
 *     "Matematikte sonsuzluk bir sayı değil, bir yöndür."
 *
 * Kurulan bağ: matematik → sonsuzluk → süreklilik → öğrenme → gelişim.
 * `marka-metni.test.ts` bu sınırı kodda da tutuyor — kural belgede
 * kalırsa bir tur sonra sessizce aşılabilir.
 *
 * "ÖĞRENMENİN SONU YOK." İLE İŞ BÖLÜMÜ.
 *
 * Ürünün bir marka cümlesi zaten var ve yalnız tanıtım KAPANIŞINDA
 * duruyor (üç yerdeyken bire indirilmişti; her yere konan cümle
 * ağırlığını kaybediyor). İkisi yarışmıyor:
 *   · SLOGAN markanın adının yanında durur — işaretin altında, kimliğin
 *     parçası olarak.
 *   · "Öğrenmenin sonu yok." kapanış cümlesidir — sayfanın vardığı yer.
 */

/**
 * Markanın sloganı.
 *
 * Kesme işareti DÜZ (`'`), tipografik değil: ürün marka eklerini zaten
 * böyle yazıyor (`SEKİZ'in`, `8'in` — ölçüldü, 12 ve 6 kullanım).
 * Tek bir yerde tipografik kesmeye geçmek, aynı ekranda iki ayrı
 * yazım demek olurdu.
 */
export const SLOGAN = "SEKİZ'den sonsuza";
