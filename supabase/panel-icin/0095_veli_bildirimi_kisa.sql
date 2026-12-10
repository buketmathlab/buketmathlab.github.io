-- SEKİZ — 0095: Veliye mesaj bildirimi
-- Supabase panelinde SQL Editor'a yapıştırıp Run deyin.
-- Açıklamalı tam sürüm: supabase/migrations/0095_veli_bildirimi.sql
--
-- ÖNCE YEDEK ALIN. (Öğretmen ekranı → Ayarlar → Verinizin yedeği)
-- 0093 VE 0094 ÇALIŞMIŞ OLMALI.
--
-- NE YAPIYOR
--
-- Öğretmenin isteği: "Veliye bildirim mesaj gönderildiğinde gitsin."
--
--   • Öğretmen VELİ yazışmasına mesaj yazınca veliye bildirim gider.
--   • MESAJIN METNİ BİLDİRİME KONMAZ. Veli yazışmasında ödeme
--     konuşuluyor ve bildirim kilit ekranında görünür; yalnız
--     "mesaj var" denir, içeriği uygulamada okunur.
--   • Veli bildirimi ÖĞRENCİNİN telefonuna gitmez.
--   • Veli de kendi cihazında bildirim açıp kapatabilir; ama
--     ÇOCUĞUNUN bildirimini kapatamaz.
--   • ONAM VERMEMİŞ VELİ bildirim açamaz (KVKK).
--
-- NE DEĞİŞMİYOR: öğrencinin beş olayı aynen duruyor.
--
-- YENİ UÇ: `push_abone_mi`. Bir tarayıcı tek abonelik tutabildiği için,
-- aynı telefonda hem öğrenci hem veli giriş yaparsa kayıt sonuncuya
-- geçer. Bu uç, karttaki "açık/kapalı" yazısının doğru olmasını sağlar.

-- -----------------------------------------------------------------------------
-- ABONELİK: VELİ DE AÇABİLİR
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

  -- ÖĞRENCİ VE VELİ. Öğretmen hâlâ dışarıda: istenmedi ve içeriği ayrı
  -- düşünülmeli (öğretmen bütün sınıfların mesajını alır).
  if v.rol not in ('ogrenci', 'veli') then
    raise exception 'Bildirim yalnız öğrenci ve veli hesabında açılabilir.'
      using errcode = '42501';
  end if;

  /*
   * ONAM KAPISI (0034) — DENETİMİN YAKALADIĞI KUSUR.
   *
   * İlk yazımda yoktu. Onam vermemiş bir veli bildirim açabiliyordu;
   * yani KVKK onayı alınmadan cihazının adresi saklanacak ve ona
   * çocuğu hakkında haber gönderilecekti. `guvenlik_denetimi.sql` ile
   * `onam_testleri.sql` 9. grup ikisi birden yakaladı.
   *
   * Öğrenci rolünde etkisiz: kapı yalnız veliyi süzüyor.
   */
  perform public._onam_kapisi(v.rol, v.ogrenci_id);

  if p_endpoint is null or length(btrim(p_endpoint)) = 0
     or p_p256dh is null or p_auth is null then
    raise exception 'Abonelik bilgisi eksik.' using errcode = '22023';
  end if;

  -- ROL OTURUMDAN GELİYOR, GÖVDEDEN DEĞİL. İstemciden "ben veliyim"
  -- demek yetmemeli; jeton ne diyorsa o.
  insert into public.push_abonelikleri (rol, kisi_id, endpoint, p256dh, auth)
  values (v.rol, v.ogrenci_id, btrim(p_endpoint), p_p256dh, p_auth)
  on conflict (endpoint) do update
    set rol = excluded.rol,
        kisi_id = excluded.kisi_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        hata_sayisi = 0;

  return jsonb_build_object('abone', true);
end;
$$;

-- -----------------------------------------------------------------------------
-- KAPATMA: HERKES YALNIZ KENDİ ROLÜNÜN SATIRINI
-- -----------------------------------------------------------------------------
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

  if v.rol not in ('ogrenci', 'veli') then
    raise exception 'Bildirimi yalnız öğrenci ve veli kapatabilir.'
      using errcode = '42501';
  end if;

  /*
   * ONAM KAPISI (0034) — DENETİMİN YAKALADIĞI KUSUR.
   *
   * İlk yazımda yoktu. Onam vermemiş bir veli bildirim açabiliyordu;
   * yani KVKK onayı alınmadan cihazının adresi saklanacak ve ona
   * çocuğu hakkında haber gönderilecekti. `guvenlik_denetimi.sql` ile
   * `onam_testleri.sql` 9. grup ikisi birden yakaladı.
   *
   * Öğrenci rolünde etkisiz: kapı yalnız veliyi süzüyor.
   */
  perform public._onam_kapisi(v.rol, v.ogrenci_id);

  /*
   * `rol = v.rol` KOŞULU, 0093'TEKİ KAPININ YERİNİ ALIYOR.
   *
   * Orada "yalnız öğrenci" deniyordu çünkü veli jetonu çocuğun
   * kimliğini taşıyor ve veli, çocuğunun bildirimini kapatabiliyordu.
   * Veli artık kendi bildirimini kapatabilmeli; ama çocuğununkine hâlâ
   * dokunamamalı. Rolü koşula koymak ikisini birden sağlıyor.
   *
   * KAPATAN SİLİYOR, İŞARETLEMİYOR (KVKK): pasif bir satır bırakmak,
   * "kapattım" diyenin cihaz adresini tutmaya devam etmek olurdu.
   */
  delete from public.push_abonelikleri
   where endpoint = btrim(p_endpoint)
     and kisi_id = v.ogrenci_id
     and rol = v.rol;

  return jsonb_build_object('abone', false);
end;
$$;

-- -----------------------------------------------------------------------------
-- BU CİHAZDAKİ ABONELİK BENİM Mİ
--
-- Tarayıcı "abonelik var" diyor ama KİMİN adına olduğunu bilmiyor. Aynı
-- tarayıcıda rol değişmişse (4. madde) kayıt ötekine geçmiş olabilir.
-- Kart bunu sorup doğruyu gösteriyor.
-- -----------------------------------------------------------------------------
create or replace function public.push_abone_mi(p_token text, p_endpoint text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v record;
begin
  select * into v from public._oturum(p_token);

  if v.rol not in ('ogrenci', 'veli') then
    raise exception 'Bu uç yalnız öğrenci ve veli içindir.' using errcode = '42501';
  end if;

  /*
   * ONAM KAPISI (0034) — DENETİMİN YAKALADIĞI KUSUR.
   *
   * İlk yazımda yoktu. Onam vermemiş bir veli bildirim açabiliyordu;
   * yani KVKK onayı alınmadan cihazının adresi saklanacak ve ona
   * çocuğu hakkında haber gönderilecekti. `guvenlik_denetimi.sql` ile
   * `onam_testleri.sql` 9. grup ikisi birden yakaladı.
   *
   * Öğrenci rolünde etkisiz: kapı yalnız veliyi süzüyor.
   */
  perform public._onam_kapisi(v.rol, v.ogrenci_id);

  return jsonb_build_object('abone', exists (
    select 1 from public.push_abonelikleri
     where endpoint = btrim(coalesce(p_endpoint, ''))
       and kisi_id = v.ogrenci_id
       and rol = v.rol
  ));
end;
$$;

-- -----------------------------------------------------------------------------
-- TETİKLEYİCİ 3 YENİDEN — ARTIK İKİ KANAL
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
  -- Yalnız ÖĞRETMENİN yazdığı mesaj. Öğrencinin ya da velinin yazdığı
  -- mesaj öğretmene bildirim üretmiyor (bu turda öğretmen kapsam dışı).
  if new.kimden <> 'ogretmen' then return new; end if;

  if v_kanal = 'ogrenci' then
    perform public._bildirim_kuyrukla(
      'ogrenci', new.ogrenci_id, 'mesaj',
      'Öğretmeninden mesaj',
      'Mesajlar sekmesinden okuyabilirsin.',
      '/ogrenci/mesajlar',
      new.id
    );
  elsif v_kanal = 'veli' then
    -- METİN YOK. Ödeme kuralı: veli yazışması kilit ekranında
    -- okunabilir olmamalı. Dosyanın başındaki 1. madde.
    perform public._bildirim_kuyrukla(
      'veli', new.ogrenci_id, 'mesaj',
      'Öğretmenden mesaj',
      'Mesajlar sekmesinden okuyabilirsiniz.',
      '/veli/mesajlar',
      new.id
    );
  end if;

  return new;
end;
$$;

revoke all on function public.tetik_bildirim_mesaj() from public, anon, authenticated;
revoke all on function public.push_abone_mi(text, text) from public, anon, authenticated;
grant execute on function public.push_abone_mi(text, text) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- KENDİNİ DENETLE
-- -----------------------------------------------------------------------------
do $$
declare
  eksik text[] := '{}';
begin
  if to_regprocedure('public.push_abone_mi(text,text)') is null then
    eksik := eksik || 'push_abone_mi yok'::text;
  end if;

  -- Tarayıcıdan çağrılamayan bir uç, karta hiçbir işe yaramaz.
  if not has_function_privilege('anon', 'public.push_abone_mi(text,text)', 'execute') then
    eksik := eksik || 'push_abone_mi anon''a kapalı — kart soramaz'::text;
  end if;

  -- Tetikleyici gövdesi API yüzeyinde bulunmamalı.
  if has_function_privilege('anon', 'public.tetik_bildirim_mesaj()', 'execute') then
    eksik := eksik || 'tetik_bildirim_mesaj anon''a açık!'::text;
  end if;

  -- 0093 ÇALIŞMADAN BU DOSYANIN ANLAMI YOK.
  if to_regclass('public.push_abonelikleri') is null then
    eksik := eksik || '0093 çalışmamış: push_abonelikleri yok'::text;
  end if;

  if array_length(eksik, 1) > 0 then
    raise exception '0095 eksik: %', array_to_string(eksik, ' | ');
  end if;
end $$;

select public._migration_kaydet('0095');
