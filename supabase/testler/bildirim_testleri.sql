-- =============================================================================
-- SEKİZ — ÖĞRENCİ BİLDİRİMLERİ (0093)
--
-- Öğretmenin aktardığı istek: "Öğrenciler ödev geldiğinde bildirim gelmesini
-- istiyorlar."
--
-- BU DOSYANIN ÖLÇEMEDİĞİ ŞEY: bildirimin telefona DÜŞTÜĞÜ. O, gerçek bir push
-- servisi ve gerçek bir cihaz gerektiriyor. Burada ölçülen, gönderimin
-- dayandığı KARAR: kime, ne zaman, kaç kez.
--
-- Ölçülen:
--   1. Yeni ödev: yayınlanınca sınıfa düşüyor; TASLAK sessiz
--   2. Kapsam: arşiv sınıf ve pasif öğrenci dışarıda
--   3. Aynı olay iki kez kuyruğa girmiyor
--   4. Puan: yalnız ÖĞRETMENİN verdiği puan haber ediliyor
--   5. Mesaj: öğrenci kanalı öğrenciye; veli kanalı ÖĞRENCİYE DEĞİL
--   6. Yetki: abonelik role bağlı; kimlik role göre (0095, 0096)
--   7. Son tarih: yarın teslimi olup göndermeyene; gönderene YOK
--   8. Gönderici uçları `anon`a kapalı
-- =============================================================================

do $$
declare
  ek    text := substr(md5(random()::text), 1, 6);
  jt    text;                 -- öğretmen
  s_id  uuid;
  v_s   uuid;                 -- sınıf
  v_ars uuid;                 -- arşiv sınıf
  o_a   uuid;                 -- gönderen öğrenci
  o_b   uuid;                 -- göndermeyen öğrenci
  o_p   uuid;                 -- pasif öğrenci
  o_ars uuid;                 -- arşiv sınıftaki öğrenci
  joa   text;
  job   text;
  jva   text;
  d_tas uuid;                 -- taslak ödev
  d_yay uuid;                 -- yayınlanan ödev
  d_yar uuid;                 -- yarın teslimli ödev
  g_id  uuid;
  m_id  uuid;
  n     integer;
  metin text;
begin
  raise notice '--- Kurulum ---';
  update public.ogretmenler set pin_hash =
    extensions.crypt('Bildirim!2026', extensions.gen_salt('bf', 10)) where yonetici;
  jt := (public.giris('Bildirim!2026'))->>'token';
  select id into s_id from public.ogretmenler where yonetici;

  insert into public.siniflar (seviye, sube) values (12, 'B')
    on conflict (seviye, sube) do update set arsiv = false returning id into v_s;
  insert into public.siniflar (seviye, sube) values (12, 'C')
    on conflict (seviye, sube) do update set arsiv = false returning id into v_ars;
  insert into public.ogretmen_siniflari (ogretmen_id, sinif_id)
    values (s_id, v_s), (s_id, v_ars) on conflict do nothing;

  delete from public.bildirim_kuyrugu;
  delete from public.push_abonelikleri;
  delete from public.gonderimler
   where odev_id in (select id from public.odevler where sinif_id in (v_s, v_ars));
  delete from public.denetim_izi where tablo = 'odevler'
     and kayit_id in (select id from public.odevler where sinif_id in (v_s, v_ars));
  delete from public.odevler where sinif_id in (v_s, v_ars);
  delete from public.mesajlar where ogrenci_id in
    (select id from public.ogrenciler where sinif_id in (v_s, v_ars));
  delete from public.giris_kodlari where ogrenci_id in
    (select id from public.ogrenciler where sinif_id in (v_s, v_ars));
  delete from public.ogrenciler where sinif_id in (v_s, v_ars);

  o_a := (public.ogrenci_ekle(jt, 'Alp Bildirim ' || ek, 'okul', v_s))->>'id';
  o_b := (public.ogrenci_ekle(jt, 'Berk Bildirim ' || ek, 'okul', v_s))->>'id';
  o_p := (public.ogrenci_ekle(jt, 'Pasif Bildirim ' || ek, 'okul', v_s))->>'id';
  o_ars := (public.ogrenci_ekle(jt, 'Arşiv Bildirim ' || ek, 'okul', v_ars))->>'id';
  update public.ogrenciler set aktif = false where id = o_p;
  update public.siniflar set arsiv = true where id = v_ars;

  joa := (public.giris((select kod from public.giris_kodlari
                         where ogrenci_id = o_a and rol = 'ogrenci')))->>'token';
  job := (public.giris((select kod from public.giris_kodlari
                         where ogrenci_id = o_b and rol = 'ogrenci')))->>'token';
  jva := (public.giris((select kod from public.giris_kodlari
                         where ogrenci_id = o_a and rol = 'veli')))->>'token';

  -- ===========================================================================
  raise notice '--- 1. Yeni ödev: TASLAK sessiz, yayın haber ediyor ---';
  -- ===========================================================================
  d_tas := (public.odev_olustur(jt, 'Taslak ' || ek, null, v_s, 'acik',
            current_date + 7))->>'id';

  if exists (select 1 from public.bildirim_kuyrugu where kaynak_id = d_tas) then
    raise exception '1a: TASLAK ödev bildirim üretti — öğrenci görmediği ödev için uyandırılıyor';
  end if;

  perform public.odev_yayinla(jt, d_tas);

  select count(*) into n from public.bildirim_kuyrugu
   where kaynak_id = d_tas and tur = 'yeni_odev';
  -- Sınıfta üç öğrenci var ama biri PASİF: iki satır bekleniyor.
  if n <> 2 then
    raise exception '1b: yayın sonrası % satır, 2 bekleniyordu', n;
  end if;

  select baslik into metin from public.bildirim_kuyrugu where kaynak_id = d_tas limit 1;
  if metin <> 'Yeni ödev' then
    raise exception '1c: başlık beklenmedik: %', metin;
  end if;

  -- ===========================================================================
  raise notice '--- 2. Kapsam: arşiv sınıf ve pasif öğrenci dışarıda ---';
  -- ===========================================================================
  if exists (select 1 from public.bildirim_kuyrugu where kisi_id = o_p) then
    raise exception '2a: PASİF öğrenciye bildirim kuyruğa girdi';
  end if;

  d_yay := (public.odev_olustur(jt, 'Arşiv ödevi ' || ek, null, v_ars, 'acik',
            current_date + 7))->>'id';
  perform public.odev_yayinla(jt, d_yay);
  if exists (select 1 from public.bildirim_kuyrugu where kaynak_id = d_yay) then
    raise exception '2b: ARŞİV sınıfta bildirim üretildi';
  end if;

  -- ===========================================================================
  raise notice '--- 3. Aynı olay iki kez kuyruğa girmiyor ---';
  -- ===========================================================================
  -- Yayından kaldırıp yeniden yayınlamak ikinci bildirim üretmemeli:
  -- öğrenciyi aynı ödev için iki kez dürtmek güveni yıpratır.
  update public.odevler set yayinda = false where id = d_tas;
  update public.odevler set yayinda = true  where id = d_tas;

  select count(*) into n from public.bildirim_kuyrugu
   where kaynak_id = d_tas and tur = 'yeni_odev';
  if n <> 2 then
    raise exception '3a: yeniden yayın % satıra çıkardı, 2 olmalıydı', n;
  end if;

  -- ===========================================================================
  raise notice '--- 4. Puan: yalnız ÖĞRETMENİN verdiği puan ---';
  -- ===========================================================================
  perform public.odev_gonder(joa, d_tas, 'cozum/' || d_tas || '/' || o_a || '.jpg');
  select id into g_id from public.gonderimler
   where odev_id = d_tas and ogrenci_id = o_a;

  if exists (select 1 from public.bildirim_kuyrugu where tur = 'puan' and kisi_id = o_a) then
    raise exception '4a: gönderim anında "puan" bildirimi üretildi';
  end if;

  perform public.acik_puanla(jt, g_id, 85, 'Eline sağlık.');

  select count(*) into n from public.bildirim_kuyrugu
   where tur = 'puan' and kisi_id = o_a and kaynak_id = g_id;
  if n <> 1 then
    raise exception '4b: öğretmen puanı sonrası % satır, 1 bekleniyordu', n;
  end if;

  /*
   * PUAN DÜZELTİLİRSE İKİNCİ BİLDİRİM GİTMİYOR.
   *
   * Düzeltme doğrudan tabloya yazılıyor, `acik_puanla` ile değil: o uç
   * verilmiş puanın değiştirilmesini kurala bağlıyor ("yalnız platformun
   * sahibi") ve burada ölçülen şey o kural değil, TETİKLEYİCİNİN koşulu
   * — `ogretmen_puan` yoktan var olduğunda haber ver, sonraki her
   * değişiklikte sus. Yetki kuralı kendi testinde ölçülüyor.
   */
  update public.gonderimler set ogretmen_puan = 90 where id = g_id;
  select count(*) into n from public.bildirim_kuyrugu
   where tur = 'puan' and kisi_id = o_a;
  if n <> 1 then
    raise exception '4c: puan düzeltmesi ikinci bildirim üretti (%)', n;
  end if;

  -- ===========================================================================
  raise notice '--- 5. Mesaj: yalnız öğrenci kanalı, METİN SIZMIYOR ---';
  -- ===========================================================================
  perform public.mesaj_gonder(jt, 'Gizli kalmasi gereken cumle ' || ek, o_a, 'ogrenci');
  select id into m_id from public.mesajlar
   where ogrenci_id = o_a and kanal = 'ogrenci' order by created_at desc limit 1;

  select count(*) into n from public.bildirim_kuyrugu
   where tur = 'mesaj' and kisi_id = o_a and kaynak_id = m_id;
  if n <> 1 then
    raise exception '5a: öğrenci kanalı mesajı % satır üretti, 1 bekleniyordu', n;
  end if;

  -- KİLİT EKRANI TESTİ: bildirimde mesajın kendisi YAZMAMALI. Telefon
  -- başkasının elinde olabilir; öğretmen-öğrenci yazışması orada okunmaz.
  select k.metin into metin from public.bildirim_kuyrugu k where k.kaynak_id = m_id;
  if metin like '%Gizli kalmasi gereken%' then
    raise exception '5b: MESAJ METNİ bildirime sızdı: %', metin;
  end if;

  -- VELİ KANALI ÖĞRENCİYE GİTMEZ.
  --
  -- 0095'te veli kanalı artık VELİYE bildirim üretiyor; bu satır onu
  -- ölçmüyor (o `veli_bildirimi_testleri.sql`'de). Burada ölçülen şey
  -- değişmedi ve değişmemeli: öğretmen-veli yazışması ÖĞRENCİNİN
  -- kuyruğuna düşmemeli. `kisi_id` iki rolde de aynı olduğu için
  -- sayımın `rol` ile daraltılması şart — 0093'te bu koşul yoktu, çünkü
  -- o zaman veli satırı hiç üretilmiyordu.
  perform public.mesaj_gonder(jt, 'Veliye not ' || ek, o_a, 'veli');
  select count(*) into n from public.bildirim_kuyrugu
   where tur = 'mesaj' and kisi_id = o_a and rol = 'ogrenci';
  if n <> 1 then
    raise exception '5c: VELİ kanalı öğrenciye bildirim üretti (%)', n;
  end if;

  -- Öğrencinin kendi yazdığı mesaj da bildirim üretmemeli.
  perform public.mesaj_gonder(joa, 'Hocam soru sormak istiyorum ' || ek, o_a, 'ogrenci');
  select count(*) into n from public.bildirim_kuyrugu
   where tur = 'mesaj' and kisi_id = o_a and rol = 'ogrenci';
  if n <> 1 then
    raise exception '5d: öğrencinin KENDİ mesajı bildirim üretti (%)', n;
  end if;

  -- ===========================================================================
  raise notice '--- 6. Yetki: abonelik ROLE BAĞLI (0095) ---';
  -- ===========================================================================
  perform public.push_abone_ol(joa, 'https://push.ornek/a1', 'p256-a', 'auth-a');
  if (select count(*) from public.push_abonelikleri where kisi_id = o_a) <> 1 then
    raise exception '6a: öğrenci kendi cihazını ekleyemedi';
  end if;

  -- Aynı cihaz ikinci kez: yeni satır değil, tazeleme.
  perform public.push_abone_ol(joa, 'https://push.ornek/a1', 'p256-yeni', 'auth-yeni');
  if (select count(*) from public.push_abonelikleri where kisi_id = o_a) <> 1 then
    raise exception '6b: aynı cihaz ikinci satır açtı';
  end if;

  -- 0096: ÖĞRETMEN DE ABONE OLABİLİR (gelen mesaj bildirimi). Kritik
  -- ayrıntı KİMLİK: öğretmen satırı ÖĞRETMENİN kimliğiyle kaydedilmeli.
  -- `_oturum` öğretmende `ogrenci_id`yi null döndürüyor; eski kod onu
  -- yazsaydı satır kimsesiz kalır ve hiçbir bildirim eşleşmezdi.
  perform public.push_abone_ol(jt, 'https://push.ornek/t1', 'p', 'a');
  if not exists (select 1 from public.push_abonelikleri
                  where endpoint = 'https://push.ornek/t1'
                    and rol = 'ogretmen' and kisi_id = s_id) then
    raise exception '6c: öğretmen aboneliği ÖĞRETMEN kimliğiyle kaydedilmedi';
  end if;
  perform public.push_aboneligi_birak(jt, 'https://push.ornek/t1');
  if exists (select 1 from public.push_abonelikleri
              where endpoint = 'https://push.ornek/t1') then
    raise exception '6c2: öğretmen kendi aboneliğini kapatamadı';
  end if;

  -- 0095: VELİ DE ABONE OLABİLİR (öğretmenin isteği). Rol oturumdan
  -- geliyor; istemcinin "ben veliyim" demesi yetmiyor.
  --
  -- ÖNCE ONAM. Denetim, onamsız velinin bildirim açabildiğini yakaladı;
  -- uçlar artık `_onam_kapisi`'ndan geçiyor. Testin onam vermesi, o
  -- kapının gerçekten orada olduğunun da kanıtı.
  perform public.onam_ver(jva, public._gecerli_onam_surumu(), 'Alp Velisi');
  perform public.push_abone_ol(jva, 'https://push.ornek/v1', 'p', 'a');
  if (select count(*) from public.push_abonelikleri
       where kisi_id = o_a and rol = 'veli') <> 1 then
    raise exception '6d: VELİ kendi cihazını ekleyemedi';
  end if;

  -- İKİ ROL, İKİ SATIR, AYNI KİŞİ KİMLİĞİ. `_oturum` veli jetonunda
  -- ÇOCUĞUN kimliğini döndürdüğü için `kisi_id` ikisinde de aynı;
  -- ayıran tek şey `rol`. Veli kaydı öğrencininkini ezmemeli.
  if (select count(*) from public.push_abonelikleri where kisi_id = o_a) <> 2 then
    raise exception '6d2: veli kaydı öğrencininkinin üstüne yazdı';
  end if;

  -- VELİ ÇOCUĞUN BİLDİRİMİNİ KAPATAMAZ. 0093'te bu bir 42501'di; 0095'te
  -- kapı daraldı (herkes kendi rolünü siler), yani çağrı patlamıyor ama
  -- HİÇBİR ŞEY SİLMİYOR. Ölçülen şey sonuç: kayıt duruyor mu.
  perform public.push_aboneligi_birak(jva, 'https://push.ornek/a1');
  if not exists (select 1 from public.push_abonelikleri
                  where endpoint = 'https://push.ornek/a1' and rol = 'ogrenci') then
    raise exception '6e: VELİ, çocuğunun aboneliğini kapatabildi';
  end if;

  -- Ama KENDİ aboneliğini kapatabilmeli.
  perform public.push_aboneligi_birak(jva, 'https://push.ornek/v1');
  if exists (select 1 from public.push_abonelikleri where endpoint = 'https://push.ornek/v1') then
    raise exception '6f: veli kendi aboneliğini kapatamadı';
  end if;

  -- Başka öğrenci başkasının cihazını silemez.
  perform public.push_aboneligi_birak(job, 'https://push.ornek/a1');
  if (select count(*) from public.push_abonelikleri where kisi_id = o_a) <> 1 then
    raise exception '6g: BAŞKA öğrenci cihazı sildi';
  end if;

  -- Sahibi siler ve kayıt GERÇEKTEN gider (KVKK: pasif işaretlenmiyor).
  perform public.push_aboneligi_birak(joa, 'https://push.ornek/a1');
  if exists (select 1 from public.push_abonelikleri where kisi_id = o_a) then
    raise exception '6h: öğrenci kapattı ama cihaz adresi duruyor';
  end if;

  -- ===========================================================================
  raise notice '--- 7. Son tarih: göndermeyene, gönderene DEĞİL ---';
  -- ===========================================================================
  d_yar := (public.odev_olustur(jt, 'Yarın teslim ' || ek, null, v_s, 'acik',
            ((now() at time zone 'Europe/Istanbul')::date + 1)))->>'id';
  perform public.odev_yayinla(jt, d_yar);
  -- A gönderiyor, B göndermiyor.
  perform public.odev_gonder(joa, d_yar, 'cozum/' || d_yar || '/' || o_a || '.jpg');

  perform public.son_tarih_hatirlatmalarini_kuyrukla();

  if exists (select 1 from public.bildirim_kuyrugu
              where tur = 'son_tarih' and kaynak_id = d_yar and kisi_id = o_a) then
    raise exception '7a: GÖNDEREN öğrenciye son tarih hatırlatması gitti';
  end if;
  if not exists (select 1 from public.bildirim_kuyrugu
                  where tur = 'son_tarih' and kaynak_id = d_yar and kisi_id = o_b) then
    raise exception '7b: göndermeyen öğrenciye hatırlatma gitmedi';
  end if;

  -- İkinci koşu ikinci satır üretmemeli (gün içinde iş iki kez çalışabilir).
  perform public.son_tarih_hatirlatmalarini_kuyrukla();
  select count(*) into n from public.bildirim_kuyrugu
   where tur = 'son_tarih' and kaynak_id = d_yar;
  if n <> 1 then
    raise exception '7c: ikinci koşu % satıra çıkardı', n;
  end if;

  -- Günü gelmemiş ödev hatırlatma üretmiyor (d_tas son tarihi +7 gün).
  if exists (select 1 from public.bildirim_kuyrugu
              where tur = 'son_tarih' and kaynak_id = d_tas) then
    raise exception '7d: günü gelmemiş ödev için hatırlatma üretildi';
  end if;

  -- ===========================================================================
  raise notice '--- 8. Gönderici uçları tarayıcıya kapalı ---';
  -- ===========================================================================
  -- Cihaz adresleri kişisel veri; anon anahtarıyla okunamamalı.
  if has_function_privilege('anon', 'public.bildirim_kuyrugu_al(integer)', 'execute')
     or has_function_privilege('anon', 'public.push_abonelik_sil(text)', 'execute')
     or has_function_privilege('anon', 'public.bildirim_isaretle(uuid[],boolean)', 'execute')
     or has_function_privilege('anon',
          'public.son_tarih_hatirlatmalarini_kuyrukla()', 'execute') then
    raise exception '8a: gönderici uçlarından biri anon''a AÇIK';
  end if;

  -- Kuyruk okuma gerçekten çalışıyor ve abonelikleri birlikte veriyor.
  perform public.push_abone_ol(job, 'https://push.ornek/b1', 'p256-b', 'auth-b');
  select jsonb_array_length(public.bildirim_kuyrugu_al(100)) into n;
  if n = 0 then
    raise exception '8b: kuyrukta satır var ama uç boş döndü';
  end if;

  -- Başarısız işaretleme damga atmıyor, denemeyi artırıyor.
  select id into g_id from public.bildirim_kuyrugu where gonderildi is null limit 1;
  perform public.bildirim_isaretle(array[g_id], false);
  if (select deneme from public.bildirim_kuyrugu where id = g_id) <> 1
     or (select gonderildi from public.bildirim_kuyrugu where id = g_id) is not null then
    raise exception '8c: başarısız işaretleme yanlış davrandı';
  end if;

  perform public.bildirim_isaretle(array[g_id], true);
  if (select gonderildi from public.bildirim_kuyrugu where id = g_id) is null then
    raise exception '8d: başarılı işaretleme damga atmadı';
  end if;

  -- ===========================================================================
  raise notice '--- 9. Bayat bildirim gönderilmiyor (tazelik kuralı) ---';
  -- ===========================================================================
  /*
   * NEDEN ÖLÇÜLÜYOR: SQL panelde çalıştırılıp gönderici günler sonra
   * bağlanırsa, biriken her şey ilk koşuda bir anda giderdi. Öğrenci
   * yirmi bildirimi aynı anda alır ve bir haftalık "yeni ödev" haberi
   * zaten anlamsız.
   */
  insert into public.bildirim_kuyrugu
    (rol, kisi_id, tur, baslik, metin, yol, kaynak_id, olusturma)
  values ('ogrenci', o_b, 'yeni_odev', 'Eski', 'Bayat satır', '/ogrenci',
          gen_random_uuid(), now() - interval '3 days')
  returning id into g_id;

  perform public.bildirim_kuyrugu_al(200);

  if (select vazgecildi from public.bildirim_kuyrugu where id = g_id) is null then
    raise exception '9a: 3 gün önceki satır emekliye ayrılmadı';
  end if;
  if (select gonderildi from public.bildirim_kuyrugu where id = g_id) is not null then
    raise exception '9b: bayat satır GÖNDERİLDİ damgası aldı — emekli ile gönderilmiş karıştı';
  end if;

  -- Bayat satır dönen listede OLMAMALI.
  if exists (
    select 1 from jsonb_array_elements(public.bildirim_kuyrugu_al(200)) e
     where (e->>'id')::uuid = g_id
  ) then
    raise exception '9c: bayat satır gönderilecekler listesinde';
  end if;

  -- TAZE satır dönmeye devam ediyor: kural fazla geniş süpürmüyor.
  insert into public.bildirim_kuyrugu
    (rol, kisi_id, tur, baslik, metin, yol, kaynak_id)
  values ('ogrenci', o_b, 'yeni_odev', 'Taze', 'Bugünkü satır', '/ogrenci',
          gen_random_uuid())
  returning id into m_id;

  if not exists (
    select 1 from jsonb_array_elements(public.bildirim_kuyrugu_al(200)) e
     where (e->>'id')::uuid = m_id
  ) then
    raise exception '9d: TAZE satır da süpürüldü — kural fazla geniş';
  end if;

  raise notice '';
  raise notice 'BİLDİRİM TESTLERİ: 9 GRUP GEÇTİ';
end $$;
