-- =============================================================================
-- 0093 — ÖĞRENCİYE BİLDİRİM: ABONELİK, KUYRUK VE TETİKLEYİCİLER
--
-- Öğretmenin aktardığı istek:
--
--   "Öğrenciler ödev geldiğinde bildirim gelmesini istiyorlar. Yani
--    uygulamanın üzerinde bir bildirim olsun istiyorlar."
--
-- Dört olay seçildi: yeni ödev · son tarih yaklaşıyor · puanın verildi ·
-- öğretmenden mesaj.
--
-- -----------------------------------------------------------------------------
-- 1. İŞ BÖLÜMÜ: KARAR BURADA, GÖNDERİM EDGE FUNCTION'DA
--
-- `dosya-url` fonksiyonunun kendi başlığındaki kural aynen geçerli:
-- "fonksiyon karar vermiyor, yalnız imzalıyor." Burada da kimin hangi
-- bildirimi alacağına VERİTABANI karar veriyor; Edge Function yalnız
-- gönderiyor. Yetki ve kapsam kuralları değişirse tek yerde değişir.
--
-- -----------------------------------------------------------------------------
-- 2. NEDEN KUYRUK VAR — "DÜRTME" KAYBOLABİLİR
--
-- Bildirimi hızlı göndermenin yolu, öğretmen ödevi yayınlayınca
-- istemcinin Edge Function'ı dürtmesi. Ama o çağrı kaçabilir: öğretmen
-- sekmeyi kapatır, ağ düşer, tarayıcı uyur.
--
-- Bu yüzden OLAY ile GÖNDERİM ayrıldı. Olayı TETİKLEYİCİ kuyruğa yazıyor
-- — bu kısım işlemle birlikte, kaybolmaz. Gönderim ayrı: dürtme gelirse
-- hemen, gelmezse zamanlanmış süpürmede. Yani en kötü ihtimalle bildirim
-- GECİKİR, hiç gitmemezlik etmez.
--
-- -----------------------------------------------------------------------------
-- 3. AYNI OLAY İKİ KEZ GİTMEZ
--
-- Kuyrukta (kisi_id, tur, kaynak_id) TEKİL. Bir ödev yayından kaldırılıp
-- yeniden yayına alınırsa, süpürme iki kez koşarsa ya da hatırlatma
-- günde iki kez çalışırsa öğrenciye ikinci bir bildirim gitmez.
-- Öğrenciyi aynı şeyle iki kez dürtmek, hiç dürtmemekten kötü.
--
-- -----------------------------------------------------------------------------
-- 4. KVKK — PUSH ADRESİ KİŞİSEL VERİDİR
--
-- `push_abonelikleri.endpoint` bir cihaza işaret eder ve öğrenciler
-- reşit değil. Bu yüzden:
--   • Abonelik tablosunu okuyan uçlar `anon`a KAPALI. Tarayıcıdaki anon
--     anahtarıyla kimse abonelik listesi çekemez; yalnız kendi cihazını
--     ekleyip silebilir.
--   • Öğrenci bildirimi kapatınca kayıt SİLİNİYOR, "pasif" işaretlenmiyor.
--   • Ölü abonelik (404/410) gönderimde siliniyor; cihaz listesi şişmiyor.
--
-- -----------------------------------------------------------------------------
-- 5. BU TUR YALNIZ ÖĞRENCİ
--
-- İstek öğrencilerden geldi. Tablolar rol taşıyor, yani veli ve öğretmen
-- sonradan eklenebilir; ama bu turda yalnız 'ogrenci' satırı üretiliyor.
-- Veliye bildirim ayrı bir tur: onam metni ve içerik ayrı düşünülmeli.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- TABLOLAR
-- -----------------------------------------------------------------------------

create table if not exists public.push_abonelikleri (
  id          uuid primary key default gen_random_uuid(),
  rol         text not null check (rol in ('ogrenci', 'veli', 'ogretmen')),
  kisi_id     uuid not null,
  -- Cihaz başına tek satır: tarayıcı aynı aboneliği tekrar gönderirse
  -- yenisi yazılmıyor, var olan tazeleniyor.
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  olusturma   timestamptz not null default now(),
  son_basari  timestamptz,
  hata_sayisi integer not null default 0
);

create index if not exists push_abonelikleri_kisi_idx
  on public.push_abonelikleri (rol, kisi_id);

create table if not exists public.bildirim_kuyrugu (
  id          uuid primary key default gen_random_uuid(),
  rol         text not null check (rol in ('ogrenci', 'veli', 'ogretmen')),
  kisi_id     uuid not null,
  tur         text not null check (tur in ('yeni_odev', 'son_tarih', 'puan', 'mesaj')),
  baslik      text not null,
  metin       text not null,
  -- Bildirime dokununca açılacak ekran (uygulama içi yol).
  yol         text not null,
  -- Olayın kaynağı: ödev kimliği, gönderim kimliği, mesaj kimliği.
  kaynak_id   uuid not null,
  olusturma   timestamptz not null default now(),
  gonderildi  timestamptz,
  -- BAYATLAYAN BİLDİRİM GÖNDERİLMEDEN EMEKLİYE AYRILIYOR (aşağıdaki
  -- `bildirim_kuyrugu_al`). Damgası burada duruyor ki "gitmedi" ile
  -- "gitmesine gerek kalmadı" birbirine karışmasın.
  vazgecildi  timestamptz,
  deneme      integer not null default 0
);

-- AYNI OLAY İKİ KEZ KUYRUĞA GİRMESİN (yukarıdaki 3. bölüm).
create unique index if not exists bildirim_kuyrugu_tekil_idx
  on public.bildirim_kuyrugu (kisi_id, tur, kaynak_id);

-- Gönderici yalnız bekleyenleri istiyor; kısmi dizin küçük kalır.
create index if not exists bildirim_kuyrugu_bekleyen_idx
  on public.bildirim_kuyrugu (olusturma)
  where gonderildi is null and vazgecildi is null;

-- -----------------------------------------------------------------------------
-- KUYRUĞA YAZAN YARDIMCI
--
-- Tek kapı: bütün tetikleyiciler buradan geçiyor. Tekillik çakışması
-- SESSİZCE yutuluyor — "zaten haber verilmiş" bir hata değil.
-- -----------------------------------------------------------------------------
create or replace function public._bildirim_kuyrukla(
  p_rol       text,
  p_kisi_id   uuid,
  p_tur       text,
  p_baslik    text,
  p_metin     text,
  p_yol       text,
  p_kaynak_id uuid
)
returns void
language sql
security definer
set search_path = public, extensions, pg_temp
as $$
  insert into public.bildirim_kuyrugu (rol, kisi_id, tur, baslik, metin, yol, kaynak_id)
  values (p_rol, p_kisi_id, p_tur, p_baslik, p_metin, p_yol, p_kaynak_id)
  on conflict (kisi_id, tur, kaynak_id) do nothing;
$$;

-- -----------------------------------------------------------------------------
-- TETİKLEYİCİ 1 — YENİ ÖDEV
--
-- Ölçüt `yayinda`nın DOĞRUYA DÖNMESİ, satırın oluşması değil: ödev
-- taslak olarak kaydediliyor ve yayınlamak ayrı bir adım (`OdevOlustur`
-- ekranının kendi cümlesi: "Ödev taslak olarak kaydedilir. Yayınlamak
-- ayrı bir adımdır."). Taslak için bildirim göndermek, öğrenciyi
-- görmediği bir ödev için uyandırmak olurdu.
-- -----------------------------------------------------------------------------
create or replace function public.tetik_bildirim_yeni_odev()
returns trigger
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
begin
  -- Yayında değilse ya da zaten yayındaysa (güncelleme) iş yok.
  if not new.yayinda then return new; end if;
  if tg_op = 'UPDATE' and old.yayinda then return new; end if;

  -- Arşiv sınıfa bildirim gitmez: o sınıf artık kullanılmıyor.
  if public._sinif_arsivde(new.sinif_id) then return new; end if;

  insert into public.bildirim_kuyrugu (rol, kisi_id, tur, baslik, metin, yol, kaynak_id)
  select 'ogrenci', o.id, 'yeni_odev',
         'Yeni ödev',
         new.baslik || ' · son tarih ' ||
           to_char(new.son_tarih, 'DD.MM.YYYY'),
         '/ogrenci/odev/' || new.id::text,
         new.id
    from public.ogrenciler o
   where o.sinif_id = new.sinif_id
     and o.aktif
  on conflict (kisi_id, tur, kaynak_id) do nothing;

  return new;
end;
$$;

drop trigger if exists odevler_bildirim on public.odevler;
create trigger odevler_bildirim
  after insert or update of yayinda on public.odevler
  for each row execute function public.tetik_bildirim_yeni_odev();

-- -----------------------------------------------------------------------------
-- TETİKLEYİCİ 2 — PUANIN VERİLDİ
--
-- YALNIZ ÖĞRETMENİN VERDİĞİ PUAN. Test ödevinde puanı sistem gönderim
-- anında hesaplıyor ve öğrenci sonucu zaten o ekranda görüyor; orada
-- bildirim göndermek, öğrencinin elindeki telefonu kendi yaptığı iş için
-- titretmek olurdu. Açık uçlu ödevde ise puan GÜNLER SONRA geliyor ve
-- öğrencinin bundan haberi olmuyor — bildirimin karşılığı olan an bu.
-- -----------------------------------------------------------------------------
create or replace function public.tetik_bildirim_puan()
returns trigger
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_baslik text;
begin
  -- Öğretmen puanı yoktan var olduysa haber ver; düzeltmeler için değil.
  if new.ogretmen_puan is null then return new; end if;
  if old.ogretmen_puan is not null then return new; end if;

  select d.baslik into v_baslik from public.odevler d where d.id = new.odev_id;

  perform public._bildirim_kuyrukla(
    'ogrenci', new.ogrenci_id, 'puan',
    'Puanın verildi',
    coalesce(v_baslik, 'Ödev') || ' · ' ||
      trim(to_char(new.ogretmen_puan, 'FM999D99')) || ' puan',
    '/ogrenci/odev/' || new.odev_id::text,
    new.id
  );

  return new;
end;
$$;

drop trigger if exists gonderimler_bildirim on public.gonderimler;
create trigger gonderimler_bildirim
  after update of ogretmen_puan on public.gonderimler
  for each row execute function public.tetik_bildirim_puan();

-- -----------------------------------------------------------------------------
-- TETİKLEYİCİ 3 — ÖĞRETMENDEN MESAJ
--
-- Yalnız ÖĞRENCİ kanalı (0025). Veli kanalındaki mesaj veliye ait ve bu
-- turda veliye bildirim yok; öğrenciye velinin yazışmasını haber vermek
-- ayrıca yanlış olurdu.
--
-- MESAJIN METNİ BİLDİRİME KONMUYOR. Bildirim kilit ekranında görünür ve
-- telefon başkasının elinde olabilir; öğretmen-öğrenci yazışması orada
-- okunmamalı. Yalnız "mesaj var" deniyor, içeriği uygulamada.
-- -----------------------------------------------------------------------------
create or replace function public.tetik_bildirim_mesaj()
returns trigger
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
begin
  if new.kimden <> 'ogretmen' then return new; end if;
  if coalesce(new.kanal, 'veli') <> 'ogrenci' then return new; end if;

  perform public._bildirim_kuyrukla(
    'ogrenci', new.ogrenci_id, 'mesaj',
    'Öğretmeninden mesaj',
    'Mesajlar sekmesinden okuyabilirsin.',
    '/ogrenci/mesajlar',
    new.id
  );

  return new;
end;
$$;

drop trigger if exists mesajlar_bildirim on public.mesajlar;
create trigger mesajlar_bildirim
  after insert on public.mesajlar
  for each row execute function public.tetik_bildirim_mesaj();

-- -----------------------------------------------------------------------------
-- SON TARİH HATIRLATMASI — tetikleyici değil, zamanlanmış
--
-- Bu olayın bir "anı" yok: kimse bir şey yapmıyor, zaman geçiyor. Bu
-- yüzden günde bir koşuyor ve YARIN teslimi olan, HENÜZ GÖNDERMEMİŞ
-- öğrencilere yazıyor. Gönderene hatırlatma gitmez — işini yapmış
-- öğrenciyi dürtmek güveni yıpratır.
--
-- Tekillik anahtarı sayesinde gün içinde iki kez koşsa da ikinci
-- bildirim üretmiyor.
-- -----------------------------------------------------------------------------
create or replace function public.son_tarih_hatirlatmalarini_kuyrukla()
returns integer
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_yarin date := ((now() at time zone 'Europe/Istanbul')::date + 1);
  v_adet  integer;
begin
  insert into public.bildirim_kuyrugu (rol, kisi_id, tur, baslik, metin, yol, kaynak_id)
  select 'ogrenci', o.id, 'son_tarih',
         'Son tarih yarın',
         d.baslik || ' ödevini henüz göndermedin.',
         '/ogrenci/odev/' || d.id::text,
         d.id
    from public.odevler d
    join public.ogrenciler o on o.sinif_id = d.sinif_id and o.aktif
   where d.yayinda
     and d.son_tarih = v_yarin
     and not public._sinif_arsivde(d.sinif_id)
     and not exists (
           select 1 from public.gonderimler g
            where g.odev_id = d.id and g.ogrenci_id = o.id)
  on conflict (kisi_id, tur, kaynak_id) do nothing;

  get diagnostics v_adet = row_count;
  return v_adet;
end;
$$;

-- -----------------------------------------------------------------------------
-- ABONELİK UÇLARI — öğrencinin kendi cihazı
-- -----------------------------------------------------------------------------
create or replace function public.push_abone_ol(
  p_token    text,
  p_endpoint text,
  p_p256dh   text,
  p_auth     text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v record;
begin
  select * into v from public._oturum(p_token);

  -- BU TURDA YALNIZ ÖĞRENCİ. Başka rol gelirse sessizce yok sayılmıyor,
  -- açıkça söyleniyor: yarın veli eklenince burası bilinçle değişsin.
  if v.rol <> 'ogrenci' then
    raise exception 'Bildirim şimdilik yalnız öğrenci hesabında açılabilir.'
      using errcode = '42501';
  end if;

  if p_endpoint is null or length(btrim(p_endpoint)) = 0
     or p_p256dh is null or p_auth is null then
    raise exception 'Abonelik bilgisi eksik.' using errcode = '22023';
  end if;

  insert into public.push_abonelikleri (rol, kisi_id, endpoint, p256dh, auth)
  values ('ogrenci', v.ogrenci_id, btrim(p_endpoint), p_p256dh, p_auth)
  on conflict (endpoint) do update
    set rol = excluded.rol,
        kisi_id = excluded.kisi_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        hata_sayisi = 0;

  return jsonb_build_object('abone', true);
end;
$$;

create or replace function public.push_aboneligi_birak(p_token text, p_endpoint text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v record;
begin
  select * into v from public._oturum(p_token);

  /*
   * ROL KAPISI — GÜVENLİK DENETİMİNİN YAKALADIĞI KUSUR.
   *
   * İlk yazımda yalnız `kisi_id = v.ogrenci_id` vardı. Veli jetonunda
   * `_oturum` ÇOCUĞUN kimliğini döndürüyor; yani veli, çocuğunun
   * telefonundaki bildirimi kapatabiliyordu. Küçük ama gerçek: kapatma
   * kararı cihazın sahibinin.
   */
  if v.rol <> 'ogrenci' then
    raise exception 'Bildirimi yalnız öğrencinin kendisi kapatabilir.'
      using errcode = '42501';
  end if;

  -- KAPATAN SİLİYOR, İŞARETLEMİYOR (KVKK). Pasif bir satır bırakmak,
  -- "kapattım" diyen öğrencinin cihaz adresini tutmaya devam etmek olurdu.
  delete from public.push_abonelikleri
   where endpoint = btrim(p_endpoint)
     and kisi_id = v.ogrenci_id;

  return jsonb_build_object('abone', false);
end;
$$;

-- -----------------------------------------------------------------------------
-- GÖNDERİCİNİN UÇLARI — `anon`a KAPALI
--
-- Bu üçü abonelik adreslerini ve bildirim metinlerini görüyor. Tarayıcıya
-- açık olsalardı, anon anahtarıyla herkes bütün öğrencilerin cihaz
-- adreslerini çekebilirdi. Yalnız Edge Function'ın `service_role`
-- anahtarıyla çağrılıyorlar.
-- -----------------------------------------------------------------------------
/*
 * TAZELİK KURALI — BİRİKMİŞ KUYRUK AÇILIŞTA SEL OLMASIN.
 *
 * İlk yazımda bu uç yalnız "gönderilmemiş" satırlara bakıyordu, YAŞA
 * BAKMIYORDU. Öğretmenin sıralaması düşünülünce kusur çıktı: SQL
 * panelde çalıştırılır ve gönderici günler sonra bağlanırsa, ilk koşuda
 * biriken her şey bir anda giderdi. Öğrenci yirmi bildirimi aynı anda
 * alır — ve bir haftalık "yeni ödev" haberi zaten anlamsız.
 *
 * Bu yüzden uç ÖNCE bayatlamışları emekliye ayırıyor, SONRA tazeleri
 * veriyor. 24 saat bilinçli: bir günü geçmiş bildirimin öğrenciye
 * söyleyeceği bir şey kalmıyor, ödev zaten uygulamada görünüyor.
 *
 * Emekliye ayırmak SİLMEK DEĞİL: `vazgecildi` damgası kalıyor, yani
 * "neden gitmedi" sorusunun cevabı kayıtta duruyor.
 */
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

create or replace function public.bildirim_isaretle(p_idler uuid[], p_basarili boolean)
returns integer
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_adet integer;
begin
  if p_basarili then
    update public.bildirim_kuyrugu
       set gonderildi = now()
     where id = any(p_idler) and gonderildi is null;
  else
    -- Başarısızda damga atılmıyor: `deneme` artıyor ve beşte duruyor.
    -- Sonsuza kadar denemek, ölü bir cihaz için her süpürmede ağ
    -- harcamak demekti.
    update public.bildirim_kuyrugu
       set deneme = deneme + 1
     where id = any(p_idler) and gonderildi is null;
  end if;
  get diagnostics v_adet = row_count;
  return v_adet;
end;
$$;

create or replace function public.push_abonelik_sil(p_endpoint text)
returns integer
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_adet integer;
begin
  -- Push servisi 404/410 dediyse o cihaz artık yok.
  delete from public.push_abonelikleri where endpoint = btrim(p_endpoint);
  get diagnostics v_adet = row_count;
  return v_adet;
end;
$$;

-- -----------------------------------------------------------------------------
-- YETKİLER
-- -----------------------------------------------------------------------------
-- Öğrencinin kendi cihazı: açık.
grant execute on function public.push_abone_ol(text, text, text, text)
  to anon, authenticated;
grant execute on function public.push_aboneligi_birak(text, text)
  to anon, authenticated;

-- Gönderici uçları ve kuyruğa yazan yardımcı: tarayıcıya KAPALI.
revoke all on function public.bildirim_kuyrugu_al(integer) from public, anon, authenticated;
revoke all on function public.bildirim_isaretle(uuid[], boolean) from public, anon, authenticated;
revoke all on function public.push_abonelik_sil(text) from public, anon, authenticated;
revoke all on function public.son_tarih_hatirlatmalarini_kuyrukla() from public, anon, authenticated;
revoke all on function public._bildirim_kuyrukla(text, uuid, text, text, text, text, uuid)
  from public, anon, authenticated;

/*
 * TETİKLEYİCİ FONKSİYONLARI DA KAPATILIYOR — DENETİMİN YAKALADIĞI KUSUR.
 *
 * 0005 şemadaki bütün fonksiyonları `anon`dan almıştı ama o KENDİNDEN
 * ÖNCEKİLER için geçerli; sonradan yaratılan her fonksiyon `public`
 * rolüne açık doğuyor. Güvenlik denetimi (`guvenlik_denetimi.sql` 1a)
 * bu üçünü yakaladı: `anon` anahtarıyla çağrılabiliyorlardı.
 *
 * Tetikleyici gövdesi doğrudan çağrıldığında zararsız görünüyor (42883
 * veriyor) ama kapıyı açık bırakmanın gerekçesi yok: bunlar tablo
 * olaylarıyla çalışır, API yüzeyinde hiç bulunmamalı.
 */
revoke all on function public.tetik_bildirim_yeni_odev() from public, anon, authenticated;
revoke all on function public.tetik_bildirim_puan() from public, anon, authenticated;
revoke all on function public.tetik_bildirim_mesaj() from public, anon, authenticated;

grant execute on function public.bildirim_kuyrugu_al(integer) to service_role;
grant execute on function public.bildirim_isaretle(uuid[], boolean) to service_role;
grant execute on function public.push_abonelik_sil(text) to service_role;
grant execute on function public.son_tarih_hatirlatmalarini_kuyrukla() to service_role;

-- -----------------------------------------------------------------------------
-- KENDİNİ DENETLE
-- -----------------------------------------------------------------------------
do $$
declare
  eksik text[] := '{}';
begin
  if to_regclass('public.push_abonelikleri') is null then
    eksik := eksik || 'push_abonelikleri yok'::text;
  end if;
  if to_regclass('public.bildirim_kuyrugu') is null then
    eksik := eksik || 'bildirim_kuyrugu yok'::text;
  end if;

  -- Tekillik dizini olmadan aynı olay iki kez gider.
  if not exists (select 1 from pg_indexes
                  where schemaname = 'public'
                    and indexname = 'bildirim_kuyrugu_tekil_idx') then
    eksik := eksik || 'tekillik dizini yok'::text;
  end if;

  for i in 1..3 loop
    if not exists (
      select 1 from pg_trigger
       where tgname = (array['odevler_bildirim',
                             'gonderimler_bildirim',
                             'mesajlar_bildirim'])[i]
         and not tgisinternal) then
      eksik := eksik || ('tetikleyici yok: ' ||
        (array['odevler_bildirim','gonderimler_bildirim','mesajlar_bildirim'])[i]);
    end if;
  end loop;

  if to_regprocedure('public.push_abone_ol(text,text,text,text)') is null then
    eksik := eksik || 'push_abone_ol yok'::text;
  end if;
  if to_regprocedure('public.bildirim_kuyrugu_al(integer)') is null then
    eksik := eksik || 'bildirim_kuyrugu_al yok'::text;
  end if;
  if to_regprocedure('public.son_tarih_hatirlatmalarini_kuyrukla()') is null then
    eksik := eksik || 'son_tarih_hatirlatmalarini_kuyrukla yok'::text;
  end if;

  -- KVKK KAPISI: abonelik listesini okuyan uç tarayıcıya AÇIK OLMAMALI.
  if has_function_privilege('anon', 'public.bildirim_kuyrugu_al(integer)', 'execute') then
    eksik := eksik || 'bildirim_kuyrugu_al anon''a açık!'::text;
  end if;

  if array_length(eksik, 1) > 0 then
    raise exception '0093 eksik: %', array_to_string(eksik, ' | ');
  end if;
end $$;

select public._migration_kaydet('0093');
