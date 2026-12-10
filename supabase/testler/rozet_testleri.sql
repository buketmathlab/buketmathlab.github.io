-- =============================================================================
-- SEKİZ — ANA EKRAN ROZETİ (0098)
--
-- Öğretmenin bildirdiği hâl: "Mesaj yazdım, hemen bildirim geldi, onda
-- sorun yok. Fakat ben uygulamanın üzerinde bildirim sayısını görmek
-- istiyorum."
--
-- Rozetin anlamı "kaç okunmamış haberin var". Bunu bilen tek yer kuyruk:
-- servis işçisinin elindeki `getNotifications()` yalnız O ANDA EKRANDA
-- DURAN bildirimleri sayıyor. Yani sayı sunucudan gelmeli ve "görüldü"
-- diye bir hâl olmalı.
--
-- Ölçülen:
--   14a Kuyruk satırı `rozet` taşıyor ve sayı 1
--   14b İkinci haber geldiğinde sayı 2
--   14c `bildirim_goruldu` damgalıyor, sayı düşüyor
--   14d Çağıran YALNIZ KENDİ satırlarını temizliyor
--   14e ROL AYRIMI: velinin temizliği öğrencinin rozetini düşürmüyor
--   14f Vekâlette temizlik YOK (sessiz sıfır)
--   14g Müdür bu ucu çağıramıyor (42501)
--   14h Çöp jeton FIRLATIYOR — sessizce başarılı görünmüyor
--   14i Ölü satır (deneme 5) ve bayat satır (30 günden eski) sayılmıyor
--   14j Sütun ve kısmi dizin yerinde
--   14k Yetkiler: uç tarayıcıya AÇIK, kuyruk okuma anon'a KAPALI
-- =============================================================================

do $rz$
declare
  ek    text := substr(md5(random()::text), 1, 6);
  jt    text;                 -- sahip öğretmen
  jvek  text;                 -- sahibin vekâlet jetonu
  jmud  text;                 -- müdür
  s_id  uuid;
  s2_id uuid;
  mud   uuid;
  v_s   uuid;
  o_a   uuid;
  joa   text;
  jva   text;
  n     integer;
  r1    integer;
  r2    integer;
begin
  raise notice '--- Kurulum ---';
  update public.ogretmenler set pin_hash =
    extensions.crypt('Rozet!2026', extensions.gen_salt('bf', 10)) where yonetici;
  jt := (public.giris('Rozet!2026'))->>'token';
  select id into s_id from public.ogretmenler where yonetici;

  insert into public.siniflar (seviye, sube) values (10, 'R')
    on conflict (seviye, sube) do update set arsiv = false returning id into v_s;
  insert into public.ogretmen_siniflari (ogretmen_id, sinif_id)
    values (s_id, v_s) on conflict do nothing;

  delete from public.bildirim_kuyrugu;
  delete from public.push_abonelikleri;
  delete from public.giris_kodlari where ogrenci_id in
    (select id from public.ogrenciler where sinif_id = v_s);
  delete from public.ogrenciler where sinif_id = v_s;

  o_a := (public.ogrenci_ekle(jt, 'Rana Rozet ' || ek, 'okul', v_s))->>'id';
  joa := (public.giris((select kod from public.giris_kodlari
                         where ogrenci_id = o_a and rol = 'ogrenci')))->>'token';
  jva := (public.giris((select kod from public.giris_kodlari
                         where ogrenci_id = o_a and rol = 'veli')))->>'token';
  perform public.onam_ver(jva, public._gecerli_onam_surumu(), 'Rana Velisi');

  -- ===========================================================================
  raise notice '--- 14a/14b. Kuyruk satırı rozet sayısını taşıyor ---';
  -- ===========================================================================
  -- SAYI SATIRIN KENDİSİNİ DE İÇERİYOR: telefon bildirimi gösterdiği
  -- anda rozet doğru sayıyı yazmalı, bir sonraki bildirimi beklememeli.
  insert into public.bildirim_kuyrugu (rol, kisi_id, tur, baslik, metin, yol, kaynak_id)
  values ('ogrenci', o_a, 'yeni_odev', 'Yeni ödev', 'Bak', '/ogrenci', gen_random_uuid());

  select (e->>'rozet')::integer into r1
    from jsonb_array_elements(public.bildirim_kuyrugu_al(200)) e
   where (e->>'tur') = 'yeni_odev';
  if r1 is null then
    raise exception '14a: kuyruk satırında rozet YOK — sayı servis işçisine gidemez';
  end if;
  if r1 <> 1 then
    raise exception '14a2: tek haberde rozet % , 1 bekleniyordu', r1;
  end if;

  insert into public.bildirim_kuyrugu (rol, kisi_id, tur, baslik, metin, yol, kaynak_id)
  values ('ogrenci', o_a, 'mesaj', 'Mesaj', 'Bak', '/ogrenci/mesajlar', gen_random_uuid());

  select (e->>'rozet')::integer into r2
    from jsonb_array_elements(public.bildirim_kuyrugu_al(200)) e
   where (e->>'tur') = 'mesaj';
  if r2 <> 2 then
    raise exception '14b: iki haberde rozet % , 2 bekleniyordu', r2;
  end if;

  -- ===========================================================================
  raise notice '--- 14c. Uygulama açıldı: damga düşüyor, sayı sıfırlanıyor ---';
  -- ===========================================================================
  n := ((public.bildirim_goruldu(joa))->>'temizlenen')::integer;
  if n <> 2 then
    raise exception '14c: % satır temizlendi, 2 bekleniyordu', n;
  end if;

  select count(*) into n from public.bildirim_kuyrugu
   where rol = 'ogrenci' and kisi_id = o_a and goruldu is null;
  if n <> 0 then
    raise exception '14c2: % satır damgalanmadan kaldı', n;
  end if;

  -- Damga düştükten SONRA gelen haber 1'den başlıyor. Düşmeseydi rozet
  -- okunmuş haberleri saymaya devam eder ve bir daha asla sıfırlanmazdı.
  insert into public.bildirim_kuyrugu (rol, kisi_id, tur, baslik, metin, yol, kaynak_id)
  values ('ogrenci', o_a, 'puan', 'Puan', 'Bak', '/ogrenci', gen_random_uuid());
  select (e->>'rozet')::integer into r1
    from jsonb_array_elements(public.bildirim_kuyrugu_al(200)) e
   where (e->>'tur') = 'puan';
  if r1 <> 1 then
    raise exception '14c3: temizlikten sonra rozet % , 1 bekleniyordu', r1;
  end if;

  -- ===========================================================================
  raise notice '--- 14d/14e. Herkes YALNIZ kendi rozetini temizliyor ---';
  -- ===========================================================================
  -- 14e ASIL ÖLÇÜM. Öğrenci ve veli AYNI `kisi_id`yi taşıyor (velinin
  -- oturumunda `ogrenci_id` ÇOCUĞUN kimliği); ikisini yalnız `rol`
  -- ayırıyor. Süzgeçte rol olmasaydı veli uygulamayı açtığında
  -- ÖĞRENCİNİN rozeti de sıfırlanır, çocuk yeni ödevi hiç görmezdi.
  insert into public.bildirim_kuyrugu (rol, kisi_id, tur, baslik, metin, yol, kaynak_id)
  values ('veli', o_a, 'mesaj', 'Öğretmenden mesaj', 'Bak', '/veli/mesajlar',
          gen_random_uuid());
  insert into public.bildirim_kuyrugu (rol, kisi_id, tur, baslik, metin, yol, kaynak_id)
  values ('ogretmen', s_id, 'mesaj', 'Yeni mesaj var', 'Bak', '/ogretmen/mesajlar',
          gen_random_uuid());

  n := ((public.bildirim_goruldu(jva))->>'temizlenen')::integer;
  if n <> 1 then
    raise exception '14e: veli temizliği % satır tuttu, 1 bekleniyordu', n;
  end if;

  if not exists (select 1 from public.bildirim_kuyrugu
                  where rol = 'ogrenci' and kisi_id = o_a and goruldu is null) then
    raise exception '14e2: VELİNİN temizliği ÖĞRENCİNİN rozetini düşürdü';
  end if;
  if not exists (select 1 from public.bildirim_kuyrugu
                  where rol = 'ogretmen' and kisi_id = s_id and goruldu is null) then
    raise exception '14d: velinin temizliği ÖĞRETMENİN rozetini düşürdü';
  end if;

  -- ===========================================================================
  raise notice '--- 14f. Vekâlette temizlik yok ---';
  -- ===========================================================================
  -- Sahip başka öğretmenin hesabına geçtiğinde `_oturum` HEDEFİN
  -- kimliğini veriyor. Temizlesek: sahip bir bakmak için girdiğinde o
  -- öğretmenin okunmamış haberleri "görüldü" olur ve o öğretmen rozeti
  -- hiç görmezdi. 0096 abonelikte aynı kararı vermişti.
  s2_id := (public.ogretmen_ekle(jt, 'Vekil Rozet ' || ek, 'VekilR!' || ek))->>'id';
  jvek := (public.ogretmen_olarak_gir(jt, s2_id))->>'token';

  insert into public.bildirim_kuyrugu (rol, kisi_id, tur, baslik, metin, yol, kaynak_id)
  values ('ogretmen', s2_id, 'mesaj', 'Yeni mesaj var', 'Bak', '/ogretmen/mesajlar',
          gen_random_uuid());

  n := ((public.bildirim_goruldu(jvek))->>'temizlenen')::integer;
  if n <> 0 then
    raise exception '14f: vekâlette % satır temizlendi, 0 bekleniyordu', n;
  end if;
  if not exists (select 1 from public.bildirim_kuyrugu
                  where rol = 'ogretmen' and kisi_id = s2_id and goruldu is null) then
    raise exception '14f2: vekâlet ASIL ÖĞRETMENİN rozetini düşürdü';
  end if;

  -- ===========================================================================
  raise notice '--- 14g/14h. Müdür kapalı, çöp jeton fırlatıyor ---';
  -- ===========================================================================
  mud := (public.mudur_ekle(jt, 'Müdür Rozet ' || ek, 'MudurR!' || ek))->>'id';
  jmud := (public.giris('MudurR!' || ek))->>'token';

  -- SEBEP DE ÖLÇÜLÜYOR, YALNIZ RED DEĞİL.
  --
  -- İlk yazımda yalnız `when sqlstate '42501'` yakalanıyordu. Provada
  -- (rol kapısı silinince) test kırmızıya döndü ama mesaj "kimlik" oldu:
  -- müdürün `ogrenci_id`si boş olduğu için akış aşağıdaki 28000'e
  -- düşüyordu. Test haber veriyordu ama YANLIŞ YERİ gösteriyordu.
  --
  -- 0097'nin dersi tam buydu: belirsiz bir sonuç, teşhiste zaman
  -- kaybettiriyor. Artık red doğru sebeple mi olmuş, o da yazılı.
  declare
    v_gecti boolean := false;
  begin
    begin
      perform public.bildirim_goruldu(jmud);
      v_gecti := true;
    exception
      when sqlstate '42501' then null;
      when others then
        raise exception '14g2: müdür reddedildi ama YANLIŞ SEBEPLE: % (%) '
                        '— rol kapısı gövdenin başında olmalı', sqlstate, sqlerrm;
    end;
    if v_gecti then
      raise exception '14g: MÜDÜR rozet ucunu çağırabildi';
    end if;
  end;

  -- ÇÖP JETON FIRLATMALI. `oturum_gecerli_mi` tersini yapıyor çünkü onun
  -- işi soruya cevap vermek; bu bir YAZMA ucu ve yetkisiz çağrı sessizce
  -- başarılı görünmemeli. Güvenlik denetiminin 1b döngüsü de bunu
  -- bekliyor — muafiyet istemeyen tek doğru davranış bu.
  begin
    perform public.bildirim_goruldu(repeat('x', 64));
    raise exception '14h: ÇÖP JETON kabul edildi';
  exception when sqlstate '28000' or sqlstate '42501' then null;
  end;

  -- ===========================================================================
  raise notice '--- 14i. Ölü ve bayat satır sayılmıyor ---';
  -- ===========================================================================
  delete from public.bildirim_kuyrugu;

  -- ÖLÜ SATIR: beş kez gönderilemedi, `bildirim_isaretle` artık denemiyor.
  -- Saymaya devam etsek rozet bir daha asla düşmeyecek bir sayıda
  -- takılı kalırdı.
  insert into public.bildirim_kuyrugu
    (rol, kisi_id, tur, baslik, metin, yol, kaynak_id, deneme)
  values ('ogrenci', o_a, 'yeni_odev', 'Ölü', 'Bak', '/ogrenci', gen_random_uuid(), 5);

  -- BAYAT SATIR: gönderildi ama kişi 40 gündür uygulamayı açmadı.
  -- `vazgecildi` bunu yakalamıyor (o yalnız HİÇ gönderilemeyeni emekliye
  -- ayırıyor), o yüzden rozetin kendi penceresi var.
  insert into public.bildirim_kuyrugu
    (rol, kisi_id, tur, baslik, metin, yol, kaynak_id, olusturma, gonderildi)
  values ('ogrenci', o_a, 'puan', 'Bayat', 'Bak', '/ogrenci', gen_random_uuid(),
          now() - interval '40 days', now() - interval '40 days');

  insert into public.bildirim_kuyrugu (rol, kisi_id, tur, baslik, metin, yol, kaynak_id)
  values ('ogrenci', o_a, 'mesaj', 'Taze', 'Bak', '/ogrenci/mesajlar', gen_random_uuid());

  select (e->>'rozet')::integer into r1
    from jsonb_array_elements(public.bildirim_kuyrugu_al(200)) e
   where (e->>'tur') = 'mesaj';
  if r1 <> 1 then
    raise exception '14i: rozet % , yalnız taze satır (1) sayılmalıydı', r1;
  end if;

  -- ===========================================================================
  raise notice '--- 14j/14k. Sütun, dizin, yetkiler ---';
  -- ===========================================================================
  if not exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'bildirim_kuyrugu'
                    and column_name = 'goruldu') then
    raise exception '14j: goruldu sütunu yok';
  end if;

  -- Rozet her kuyruk satırı için bir alt sorgu koşuyor; dizin olmadan
  -- kuyruk büyüdükçe tam tarama olurdu.
  if not exists (select 1 from pg_indexes
                  where schemaname = 'public'
                    and indexname = 'bildirim_kuyrugu_gorulmemis_idx') then
    raise exception '14j2: görülmemiş dizini yok';
  end if;

  -- Uygulama bu ucu tarayıcıdan çağırıyor; kapalı olsa rozet hiç düşmezdi.
  if not has_function_privilege('anon', 'public.bildirim_goruldu(text)', 'execute') then
    raise exception '14k: bildirim_goruldu anon''a kapalı — rozet sıfırlanamaz';
  end if;
  -- KVKK kapısı yerinde kalmalı: kuyruğun kendisi tarayıcıya açılmıyor.
  if has_function_privilege('anon', 'public.bildirim_kuyrugu_al(integer)', 'execute') then
    raise exception '14k2: bildirim_kuyrugu_al anon''a AÇIK!';
  end if;

  raise notice '';
  raise notice 'ROZET TESTLERİ: 11 ÖLÇÜM GEÇTİ';
end $rz$;
