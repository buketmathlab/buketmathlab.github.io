-- =============================================================================
-- 0095 — VELİYE BİLDİRİM: ÖĞRETMEN MESAJ YAZINCA
--
-- Öğretmenin isteği:
--
--   "Veliye bildirim mesaj gönderildiğinde gitsin."
--
-- 0093 bilerek dar tutulmuştu: "BU TUR YALNIZ ÖĞRENCİ. Tablolar rol
-- taşıyor, yani veli ve öğretmen sonradan eklenebilir." Eklenen bu.
--
-- KAPSAM TAM OLARAK İSTENEN KADAR: yalnız ÖĞRETMENDEN VELİYE giden
-- mesaj. Ödev, puan, duyuru ve son tarih veliye gitmiyor — istenmedi.
--
-- -----------------------------------------------------------------------------
-- 1. MESAJIN METNİ BİLDİRİME KONMUYOR — ÖDEME KURALI
--
-- Duyuruda metni koymuştuk, çünkü duyuru bütün şubeye açık bir ilan.
-- Veli yazışması bunun tam tersi: orada ÖDEME konuşuluyor ve
-- öğretmenin kuralı açık — "Ödeme detaylarını öğrenci görmesin."
--
-- Bildirim kilit ekranında görünür. Velinin telefonu evde masada
-- durabilir, çocuk yanından geçebilir. Metni koymak, kapalı bir kanalı
-- kilit ekranında açmak olurdu.
--
-- Bu yüzden 0093'teki öğrenci mesajı kuralının aynısı: yalnız "mesaj
-- var" deniyor, içeriği uygulamada.
--
-- -----------------------------------------------------------------------------
-- 2. VELİ SATIRI ÖĞRENCİNİN CİHAZINA GİTMİYOR
--
-- Kuyruk ile abonelik `rol` üzerinden eşleşiyor (0093
-- `bildirim_kuyrugu_al`: `a.rol = k.rol and a.kisi_id = k.kisi_id`).
-- Veli jetonunda `_oturum` ÇOCUĞUN kimliğini döndürdüğü için `kisi_id`
-- ikisinde de aynı; ayıran tek şey `rol`. O koşul olmasaydı
-- öğretmen-veli yazışması çocuğun telefonuna düşerdi.
--
-- Bu, bu dosyanın en kritik yeri ve 11c ile ölçülüyor.
--
-- -----------------------------------------------------------------------------
-- 3. KAPATMA KAPISI DEĞİŞTİ, GEVŞEMEDİ
--
-- 0093'te `push_aboneligi_birak` "yalnız öğrenci" diyordu. Sebebi
-- güvenlik denetiminin yakaladığı gerçek bir kusurdu: veli jetonu
-- çocuğun kimliğini taşıdığı için VELİ, ÇOCUĞUNUN bildirimini
-- kapatabiliyordu.
--
-- Veli artık kendi bildirimini kapatabilmeli. Kapı kaldırılmıyor,
-- DARALTILIYOR: herkes yalnız KENDİ ROLÜNÜN satırını siliyor. Veli
-- çocuğunun kaydına, öğrenci velisininkine hâlâ dokunamıyor.
--
-- -----------------------------------------------------------------------------
-- 4. TEK TARAYICI, TEK ABONELİK — PLATFORM SINIRI
--
-- Bir tarayıcı, bir origin için YALNIZ BİR push aboneliği tutabilir.
-- Aynı telefonun aynı tarayıcısında önce öğrenci, sonra veli giriş
-- yaparsa ikinci abonelik birincinin üstüne yazılır (`on conflict
-- (endpoint)`). Bu bizim kusurumuz değil, tarayıcının kuralı.
--
-- SESSİZ BIRAKMIYORUZ: `push_abone_mi` ucu, cihazdaki aboneliğin
-- ŞU ANKİ role ait olup olmadığını söylüyor. Kart bunu soruyor, yani
-- devri alınmış bir cihazda "bildirimler açık" yazmıyor — "kapalı"
-- diyor ve yeniden açılabiliyor. Ekranın doğru söylemesi, kusuru
-- gizlemekten iyi.
--

-- -----------------------------------------------------------------------------
-- 5. ONAMSIZ VELİ BİLDİRİM AÇAMAZ
--
-- İlk yazımda onam kapısı yoktu ve denetim yakaladı: onay vermemiş bir
-- veli bildirim açabiliyordu, yani KVKK onayı alınmadan cihaz adresi
-- saklanacaktı. Üç ucun üçünde de `_onam_kapisi` (0034) var.
-- =============================================================================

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
