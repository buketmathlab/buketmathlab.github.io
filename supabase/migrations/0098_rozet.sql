-- =============================================================================
-- 0098 — ROZET: SAYIYI SUNUCU SÖYLÜYOR, GÖRÜLEN SATIR DAMGALANIYOR
--
-- Öğretmenin bildirdiği hâl: "Mesaj yazdım, hemen bildirim geldi, onda
-- sorun yok. Fakat ben uygulamanın üzerinde bildirim sayısını görmek
-- istiyorum." Yani 0097'den sonra teslim çalışıyor; eksik olan ROZET.
--
-- -----------------------------------------------------------------------------
-- 1. KENDİ KODUMDAKİ KUSUR — SAYIYI YANLIŞ YERDEN ALIYORDUM
--
-- Servis işçisi rozeti şöyle yazıyordu:
--
--     const bekleyen = await self.registration.getNotifications();
--     await self.navigator.setAppBadge(bekleyen.length || 1);
--
-- İki kusur bir arada:
--
--   a) SAYI YANLIŞ ŞEYİ SAYIYOR. `getNotifications()` O ANDA EKRANDA
--      DURAN bildirimleri veriyor — "kaç okunmamış haber var"ı değil.
--      Bildirim merkezi temizlenince sayı sıfırlanıyor, oysa haber
--      hâlâ okunmamış.
--
--   b) İKİSİ AYNI `try` İÇİNDE. `getNotifications()` herhangi bir
--      tarayıcıda hata verirse `setAppBadge` HİÇ ÇAĞRILMIYOR — rozet
--      sessizce düşüyor ve sebebi hiçbir yere yazılmıyor. Konteynerde
--      Chromium bu çağrıyı sorunsuz yaptığı için kendi ölçümüm bunu
--      göremezdi. İki çağrı artık ayrı korumalarda ve sayı SUNUCUDAN
--      geliyor.
--
-- -----------------------------------------------------------------------------
-- 2. "GÖRÜLDÜ" OLMADAN ROZET SAYILAMAZ
--
-- Rozetin anlamı "kaç tane okunmamış haberin var". Kuyrukta bunu
-- söyleyecek bir alan yoktu: `gonderildi` yalnız "telefona gitti"
-- diyor, "kişi gördü" demiyor. İkisi aynı şey değil — bildirim gider,
-- kişi iki gün uygulamayı açmaz.
--
-- Bu yüzden `goruldu` damgası eklendi. Uygulama açıldığında
-- `bildirim_goruldu` o kişinin bekleyen satırlarını damgalıyor, rozet de
-- sıfırlanıyor. Tek doğru kaynak sunucu: telefon kapalıyken gelen
-- bildirimin sayıyı doğru yazabilmesinin tek yolu bu.
--
-- -----------------------------------------------------------------------------
-- 3. SAYI NEDEN 30 GÜNLE SINIRLI
--
-- `goruldu` yalnız uygulama açılınca damgalanıyor. Hiç açmayan bir
-- öğrencide satırlar birikir ve rozet ayların sayısını gösterirdi —
-- "193 okunmamış" kimseye bir şey anlatmaz. Bayat satır sayılmıyor.
--
-- `vazgecildi` bu işi görmüyor: o yalnız HİÇ GÖNDERİLEMEMİŞ satırları
-- 24 saat sonra emekliye ayırıyor. Gönderilmiş ama görülmemiş satırın
-- ömrü yok; penceresi burada veriliyor.
--
-- -----------------------------------------------------------------------------
-- 4. VEKÂLETTE ROZET TEMİZLENMİYOR
--
-- Sahip başka bir öğretmenin hesabına geçtiğinde (`vekil_id` dolu) o
-- öğretmenin kuyruğu DAMGALANMIYOR. Damgalasaydık: sahip bir bakmak
-- için girdiğinde asıl öğretmenin okunmamış haberleri "görüldü" sayılır
-- ve o öğretmen rozeti hiç görmezdi. 0096 abonelikte aynı kararı
-- vermişti; burada da aynı yerde duruyor.
--
-- Hata fırlatılmıyor, sessiz sıfır dönülüyor: vekâlet bir kusur değil,
-- meşru bir durum. Ekranda hata göstermenin sebebi yok.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- GÖRÜLDÜ DAMGASI
-- -----------------------------------------------------------------------------
alter table public.bildirim_kuyrugu
  add column if not exists goruldu timestamptz;

-- Rozet her bildirimde bir kez sayılıyor (kuyruk satırı başına bir alt
-- sorgu). Dizin olmadan bu, kuyruk büyüdükçe tam tarama olurdu.
create index if not exists bildirim_kuyrugu_gorulmemis_idx
  on public.bildirim_kuyrugu (rol, kisi_id)
  where goruldu is null and vazgecildi is null;

-- -----------------------------------------------------------------------------
-- KUYRUK SATIRI ARTIK ROZET SAYISINI DA TAŞIYOR
-- -----------------------------------------------------------------------------
create or replace function public.bildirim_kuyrugu_al(p_adet integer default 50)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_sonuc jsonb;
begin
  update public.bildirim_kuyrugu
     set vazgecildi = now()
   where gonderildi is null
     and vazgecildi is null
     and olusturma < now() - interval '24 hours';

  select coalesce(jsonb_agg(satir), '[]'::jsonb) into v_sonuc from (
    select jsonb_build_object(
             'id', k.id,
             'baslik', k.baslik,
             'metin', k.metin,
             'yol', k.yol,
             -- 0097: servis işçisi BENZERSİZ ETİKET kurabilsin diye.
             -- Olmadığında bütün mesaj bildirimleri aynı etiketi taşıyor
             -- ve ikincisi birincinin üstüne SESSİZCE yazılıyordu.
             'tur', k.tur,
             'kaynak', k.kaynak_id,
             /*
              * 0098 — ROZET SAYISI.
              *
              * O KİŞİNİN görülmemiş haber sayısı. Bu satırın kendisi de
              * sayılıyor (`goruldu` henüz boş), yani telefon bildirimi
              * gösterdiği anda rozet doğru sayıyı yazıyor.
              *
              * `deneme < 5`: beş kez gönderilemeyen satır ölü sayılıyor
              * (`bildirim_isaretle` orada duruyor). Saymaya devam etsek
              * rozet bir daha asla düşmeyecek bir sayıda takılı kalırdı.
              */
             'rozet', (
               select count(*)
                 from public.bildirim_kuyrugu b
                where b.rol = k.rol
                  and b.kisi_id = k.kisi_id
                  and b.goruldu is null
                  and b.vazgecildi is null
                  and b.deneme < 5
                  and b.olusturma > now() - interval '30 days'),
             'abonelikler', (
               select coalesce(jsonb_agg(jsonb_build_object(
                        'endpoint', a.endpoint,
                        'p256dh', a.p256dh,
                        'auth', a.auth)), '[]'::jsonb)
                 from public.push_abonelikleri a
                where a.rol = k.rol and a.kisi_id = k.kisi_id)
           ) as satir
      from public.bildirim_kuyrugu k
     where k.gonderildi is null
       and k.vazgecildi is null
       and k.deneme < 5
     order by k.olusturma
     limit greatest(1, least(coalesce(p_adet, 50), 200))
  ) s;

  return v_sonuc;
end;
$$;

-- -----------------------------------------------------------------------------
-- UYGULAMA AÇILDI — ROZETİ SIFIRLA
-- -----------------------------------------------------------------------------
/*
 * TARAYICIYA AÇIK UÇ. Kendi oturumundan başkasının satırına
 * dokunamıyor: kimlik jetondan okunuyor, parametre olarak alınmıyor.
 *
 * GEÇERSİZ JETONDA FIRLATIYOR (`_oturum` 28000 veriyor ve yakalanmıyor).
 * `oturum_gecerli_mi` tersini yapıyor çünkü onun işi "geçerli mi"
 * sorusuna cevap vermek; bunun işi bir yazma ve yetkisiz çağrı sessizce
 * başarılı görünmemeli. Güvenlik denetiminin 1b döngüsü de tam bunu
 * ölçüyor — muafiyet istemeyen tek doğru davranış bu.
 */
create or replace function public.bildirim_goruldu(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v      record;
  v_kisi uuid;
  v_adet integer;
begin
  select * into v from public._oturum(p_token);

  -- MÜDÜR DIŞARIDA: kuyruğu yok (0096). Kapı 42501 ile kapanıyor ki
  -- "çalıştı ama hiçbir şey yapmadı" diye bir üçüncü hâl doğmasın.
  if v.rol not in ('ogrenci', 'veli', 'ogretmen') then
    raise exception 'Bu hesap türünde bildirim rozeti yok.' using errcode = '42501';
  end if;

  -- VEKÂLET: başkasının rozetini temizlemiyoruz (4. madde). Sessiz sıfır.
  if v.vekil_id is not null then
    return jsonb_build_object('temizlenen', 0);
  end if;

  -- ONAM KAPISI (0034). Öğrenci ve öğretmen rolünde etkisiz; yalnız
  -- veliyi süzüyor. Onam vermemiş velinin kuyruğu zaten boş olurdu ama
  -- kapı burada da duruyor: bildirim uçlarının hepsi aynı kapıdan geçsin.
  perform public._onam_kapisi(v.rol, v.ogrenci_id);

  -- KİMLİK ROLE GÖRE — 0096'daki eşlemenin aynısı. Öğrenci ve velide
  -- ÇOCUĞUN kimliği (ikisini `rol` ayırıyor), öğretmende ÖĞRETMENİN.
  v_kisi := case when v.rol = 'ogretmen' then v.ogretmen_id else v.ogrenci_id end;
  if v_kisi is null then
    raise exception 'Oturum kimliği okunamadı.' using errcode = '28000';
  end if;

  update public.bildirim_kuyrugu
     set goruldu = now()
   where rol = v.rol
     and kisi_id = v_kisi
     and goruldu is null;
  get diagnostics v_adet = row_count;

  return jsonb_build_object('temizlenen', v_adet);
end;
$$;

revoke all on function public.bildirim_goruldu(text) from public, anon, authenticated;
grant execute on function public.bildirim_goruldu(text) to anon, authenticated;

-- 0097'nin dersi: `revoke all ... from public`, service_role'ün PUBLIC
-- üzerinden gelen örtük EXECUTE hakkını da düşürüyor. Gönderici bu ucu
-- çağırmıyor ama kuyruğu okuyan uç yeniden yazıldı — yetkisi tazeleniyor.
grant execute on function public.bildirim_kuyrugu_al(integer) to service_role;

-- -----------------------------------------------------------------------------
-- KENDİNİ DENETLE
-- -----------------------------------------------------------------------------
do $$
declare
  eksik text[] := '{}';
  uc    text;
  UCLAR constant text[] := array[
    'public.oturum_gecerli_mi(text)',
    'public.bildirim_kuyrugu_al(integer)',
    'public.bildirim_isaretle(uuid[],boolean)',
    'public.push_abonelik_sil(text)',
    'public.son_tarih_hatirlatmalarini_kuyrukla()',
    'public.push_basari_yaz(text[])'
  ];
begin
  if not exists (select 1 from information_schema.columns
                  where table_schema = 'public'
                    and table_name = 'bildirim_kuyrugu'
                    and column_name = 'goruldu') then
    eksik := eksik || 'goruldu sütunu yok — rozet sayılamaz'::text;
  end if;

  if to_regprocedure('public.bildirim_goruldu(text)') is null then
    eksik := eksik || 'bildirim_goruldu yok'::text;
  end if;

  -- Uygulama bu ucu tarayıcıdan çağırıyor; kapalı olsa rozet hiç düşmezdi.
  if not has_function_privilege('anon', 'public.bildirim_goruldu(text)', 'execute') then
    eksik := eksik || 'bildirim_goruldu anon''a KAPALI — rozet sıfırlanamaz'::text;
  end if;

  -- 0097'nin asıl dersi: göndericinin çağırdığı her uç service_role'a açık mı.
  foreach uc in array UCLAR loop
    if to_regprocedure(uc) is null then
      eksik := eksik || (uc || ' yok');
    elsif not has_function_privilege('service_role', uc, 'execute') then
      eksik := eksik || (uc || ' service_role''a KAPALI — dürtme 401 verir');
    end if;
  end loop;

  if array_length(eksik, 1) > 0 then
    raise exception '0098 eksik: %', array_to_string(eksik, ' | ');
  end if;
end $$;

select public._migration_kaydet('0098');
