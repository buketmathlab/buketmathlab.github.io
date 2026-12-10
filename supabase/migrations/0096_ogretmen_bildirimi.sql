-- =============================================================================
-- 0096 — ÖĞRETMENE BİLDİRİM: ÖĞRENCİ YA DA VELİ MESAJ YAZINCA
--
-- Öğretmenin sorusu:
--
--   "Bir veli ya da öğrenci mesaj gönderdiğinde bana da bildirim gelecek mi?"
--
-- Gelmiyordu: 0093'ten beri tek kural "mesajı ÖĞRETMEN yazdıysa" idi.
-- Gelen mesaj hiç kimseye bildirim üretmiyordu.
--
-- -----------------------------------------------------------------------------
-- 1. AD KİLİT EKRANINDA GÖRÜNMÜYOR — ÖĞRETMENİN KARARI
--
-- "Ada Y.'nın velisinden mesaj" yazmak, uygulamayı açmadan kimden
-- geldiğini bildirirdi. Ama bildirim kilit ekranında durur ve öğretmenin
-- telefonu öğretmenler odasında masada olabilir; bir meslektaşı o adı
-- görürdü. Öğrenci-veli yazışmasının KİME ait olduğu da kişisel veri.
--
-- Öğretmen "ad görünmesin" dedi. Bildirim yalnız "Yeni mesaj var"
-- diyor; kimden geldiği uygulamada.
--
-- Bu, 0093 (öğrenci mesajı) ve 0095 (veli mesajı) kuralıyla da tutarlı:
-- yazışmanın içeriği kilit ekranına çıkmıyor.
--
-- -----------------------------------------------------------------------------
-- 2. HANGİ ÖĞRETMENE — MESAJIN KENDİ ALANINDAN
--
-- `mesajlar.ogretmen_id` (0033, 0058) mesajın hangi öğretmene ait
-- olduğunu taşıyor; veli ya da öğrenci birden çok öğretmeni varsa
-- seçiyor. Bildirim o alana göre yönleniyor.
--
-- `ogretmen_id` boşsa bildirim ÜRETİLMİYOR: kime gideceği belli olmayan
-- bir bildirimi herkese göndermek, yazışmayı ilgisiz öğretmenlere
-- duyurmak olurdu.
--
-- BU İKİNCİ KAT. Sütun 0033'ten beri NOT NULL, yani sahipsiz mesaj zaten
-- yazılamıyor; ölçüldü ve test de şemayı ölçüyor. Tetikleyicideki
-- denetim yine de duruyor: tetikleyici kendi ayakları üzerinde durmalı.
--
-- -----------------------------------------------------------------------------
-- 3. VEKÂLETTE ABONELİK YASAK
--
-- Sahip, başka bir öğretmenin hesabına geçebiliyor (vekâlet). O sırada
-- `_oturum` HEDEF ÖĞRETMENİN kimliğini döndürüyor. Abonelik bu hâlde
-- açılabilseydi, sahibin TELEFONU başka bir öğretmenin kimliğiyle
-- kaydedilir ve o öğretmenin yazışma bildirimleri sahibin telefonuna
-- düşerdi.
--
-- `duyuru_yayinla` ve `mesaj_gonder` vekâlette zaten yasak (0065, 0058);
-- aynı gerekçe burada da geçerli.
--
-- -----------------------------------------------------------------------------
-- 4. DÜRTME ARTIK HER ROLDEN — YENİ UÇ `oturum_gecerli_mi`
--
-- Bildirimin hızlı çıkması, istemcinin `push-gonder`'i dürtmesine bağlı.
-- Şimdiye kadar dürtmeyi yalnız ÖĞRETMEN yapabiliyordu, çünkü fonksiyon
-- jetonu `bildirim_sayilari` ile doğruluyordu ve o uç öğretmene özel.
--
-- Ama gelen mesaj öğretmenin tarayıcısından DOĞMUYOR; öğrencinin ya da
-- velinin tarayıcısından doğuyor. O taraf dürtemezse öğretmenin
-- bildirimi akşamki süpürmeye kadar bekler — yani saatlerce.
--
-- `oturum_gecerli_mi` bunun için: "bu jeton canlı bir oturum mu", rol
-- sormadan. Kuyruğu boşaltmak zaten içerik üretmiyor (içerik kuyruktan
-- geliyor); korunan şey ücretsiz çağrı hakkının tüketilmesi ve geçerli
-- bir oturum bunun için yeterli bir bariyer.
--
-- UÇ KİMLİK SIZDIRMIYOR: yalnız true/false dönüyor, kim olduğunu değil.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- OTURUM CANLI MI — rol sormadan
-- -----------------------------------------------------------------------------
create or replace function public.oturum_gecerli_mi(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v record;
begin
  -- `_oturum` geçersiz jetonda 28000 fırlatıyor; burada onu yakalayıp
  -- sessiz bir "false"a çeviriyoruz. Dürtme yolunda hata gövdesi
  -- okunmuyor, yalnız sonuç.
  begin
    select * into v from public._oturum(p_token);
  exception when others then
    return jsonb_build_object('gecerli', false);
  end;
  return jsonb_build_object('gecerli', v.rol is not null);
end;
$$;

revoke all on function public.oturum_gecerli_mi(text) from public, anon, authenticated;
grant execute on function public.oturum_gecerli_mi(text) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- ABONELİK UÇLARI: ÖĞRETMEN DE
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
  v      record;
  v_kisi uuid;
begin
  select * into v from public._oturum(p_token);

  -- MÜDÜR DIŞARIDA: müdürün yazışması yok, bildirilecek bir olayı da yok.
  if v.rol not in ('ogrenci', 'veli', 'ogretmen') then
    raise exception 'Bildirim bu hesap türünde açılamaz.' using errcode = '42501';
  end if;

  -- VEKÂLETTE ABONELİK YASAK (3. madde): sahibin telefonu başka bir
  -- öğretmenin kimliğiyle kaydedilir ve onun bildirimleri buraya düşerdi.
  if v.vekil_id is not null then
    raise exception 'Başka bir öğretmenin hesabındayken bildirim açamazsınız. '
                    'Kendi hesabınıza dönün.'
      using errcode = '42501';
  end if;

  -- ONAM KAPISI (0034). Öğrenci ve öğretmen rolünde etkisiz; yalnız
  -- veliyi süzüyor. KVKK onayı alınmadan cihaz adresi saklanmamalı.
  perform public._onam_kapisi(v.rol, v.ogrenci_id);

  if p_endpoint is null or length(btrim(p_endpoint)) = 0
     or p_p256dh is null or p_auth is null then
    raise exception 'Abonelik bilgisi eksik.' using errcode = '22023';
  end if;

  -- KİMLİK ROLE GÖRE: öğrenci ve velide ÇOCUĞUN kimliği (ikisini `rol`
  -- ayırıyor), öğretmende ÖĞRETMENİN kimliği.
  v_kisi := case when v.rol = 'ogretmen' then v.ogretmen_id else v.ogrenci_id end;
  if v_kisi is null then
    raise exception 'Oturum kimliği okunamadı.' using errcode = '28000';
  end if;

  insert into public.push_abonelikleri (rol, kisi_id, endpoint, p256dh, auth)
  values (v.rol, v_kisi, btrim(p_endpoint), p_p256dh, p_auth)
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
  v      record;
  v_kisi uuid;
begin
  select * into v from public._oturum(p_token);

  if v.rol not in ('ogrenci', 'veli', 'ogretmen') then
    raise exception 'Bildirimi bu hesap türü kapatamaz.' using errcode = '42501';
  end if;

  perform public._onam_kapisi(v.rol, v.ogrenci_id);

  v_kisi := case when v.rol = 'ogretmen' then v.ogretmen_id else v.ogrenci_id end;

  -- HERKES YALNIZ KENDİ ROLÜNÜN SATIRINI (0095). Veli çocuğunun
  -- bildirimini kapatamıyor; kapatma kararı cihazın sahibinin.
  --
  -- KAPATAN SİLİYOR, İŞARETLEMİYOR (KVKK).
  delete from public.push_abonelikleri
   where endpoint = btrim(p_endpoint)
     and kisi_id = v_kisi
     and rol = v.rol;

  return jsonb_build_object('abone', false);
end;
$$;

create or replace function public.push_abone_mi(p_token text, p_endpoint text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v      record;
  v_kisi uuid;
begin
  select * into v from public._oturum(p_token);

  if v.rol not in ('ogrenci', 'veli', 'ogretmen') then
    raise exception 'Bu uç bu hesap türü için değil.' using errcode = '42501';
  end if;

  perform public._onam_kapisi(v.rol, v.ogrenci_id);

  v_kisi := case when v.rol = 'ogretmen' then v.ogretmen_id else v.ogrenci_id end;

  return jsonb_build_object('abone', exists (
    select 1 from public.push_abonelikleri
     where endpoint = btrim(coalesce(p_endpoint, ''))
       and kisi_id = v_kisi
       and rol = v.rol
  ));
end;
$$;

-- -----------------------------------------------------------------------------
-- TETİKLEYİCİ 3 YENİDEN — ÜÇ YÖN
-- -----------------------------------------------------------------------------
create or replace function public.tetik_bildirim_mesaj()
returns trigger
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_kanal text := coalesce(new.kanal, 'veli');
begin
  if new.kimden = 'ogretmen' then
    if v_kanal = 'ogrenci' then
      perform public._bildirim_kuyrukla(
        'ogrenci', new.ogrenci_id, 'mesaj',
        'Öğretmeninden mesaj',
        'Mesajlar sekmesinden okuyabilirsin.',
        '/ogrenci/mesajlar',
        new.id
      );
    else
      -- METİN YOK (0095): veli yazışmasında ödeme konuşuluyor.
      perform public._bildirim_kuyrukla(
        'veli', new.ogrenci_id, 'mesaj',
        'Öğretmenden mesaj',
        'Mesajlar sekmesinden okuyabilirsiniz.',
        '/veli/mesajlar',
        new.id
      );
    end if;

  else
    -- GELEN MESAJ → ÖĞRETMENE (0096).
    --
    -- Kime gideceği belli değilse bildirim üretilmiyor. Sütun NOT NULL
    -- olduğu için buraya bugün düşülmüyor; kısıt bir gün gevşetilirse
    -- tetikleyici sessizce yanlış davranmasın diye duruyor.
    if new.ogretmen_id is null then return new; end if;

    -- AD YOK (1. madde): öğretmenin kararı. Kilit ekranı öğretmenler
    -- odasında başkasının gözüne girebilir.
    perform public._bildirim_kuyrukla(
      'ogretmen', new.ogretmen_id, 'mesaj',
      'Yeni mesaj var',
      'Mesajlar sekmesinden okuyabilirsiniz.',
      '/ogretmen/mesajlar',
      new.id
    );
  end if;

  return new;
end;
$$;

revoke all on function public.tetik_bildirim_mesaj() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- KENDİNİ DENETLE
-- -----------------------------------------------------------------------------
do $$
declare
  eksik text[] := '{}';
begin
  if to_regprocedure('public.oturum_gecerli_mi(text)') is null then
    eksik := eksik || 'oturum_gecerli_mi yok'::text;
  end if;

  -- Dürtmeyi tarayıcı yapıyor; uç kapalıysa gelen mesajın bildirimi
  -- akşamki süpürmeye kadar bekler.
  if not has_function_privilege('anon', 'public.oturum_gecerli_mi(text)', 'execute') then
    eksik := eksik || 'oturum_gecerli_mi anon''a kapalı — dürtme çalışmaz'::text;
  end if;

  if has_function_privilege('anon', 'public.tetik_bildirim_mesaj()', 'execute') then
    eksik := eksik || 'tetik_bildirim_mesaj anon''a açık!'::text;
  end if;

  if to_regclass('public.push_abonelikleri') is null then
    eksik := eksik || '0093 çalışmamış: push_abonelikleri yok'::text;
  end if;

  if array_length(eksik, 1) > 0 then
    raise exception '0096 eksik: %', array_to_string(eksik, ' | ');
  end if;
end $$;

select public._migration_kaydet('0096');
