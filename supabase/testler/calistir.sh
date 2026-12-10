#!/usr/bin/env bash
# =============================================================================
# SEKİZ — migration ve güvenlik testlerini yerel PostgreSQL üzerinde çalıştırır.
#
# Supabase'e dokunmadan, sıfırdan bir veritabanı kurar, tüm migration'ları
# uygular ve davranış testlerini çalıştırır. Herhangi bir test başarısız
# olursa script sıfırdan farklı bir kodla çıkar.
#
# Kullanım:  supabase/testler/calistir.sh
# Gerekli:   postgresql-16 (initdb, pg_ctl, psql)
# =============================================================================
set -euo pipefail

PGBIN=${PGBIN:-/usr/lib/postgresql/16/bin}
PORT=${PORT:-5433}
SOCK=${SOCK:-/tmp}
DB=sekiz_test
KOK="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
# `kopya_temizlik_testleri.sql` panel dosyalarının GERÇEK metnini okuyup
# çalıştırıyor; kökü buradan öğreniyor.
export SEKIZ_KOK="$KOK"

psql_() { psql -h "$SOCK" -p "$PORT" -U sekiz -v ON_ERROR_STOP=1 "$@"; }

echo "==> Veritabanı sıfırlanıyor"
psql_ -d postgres -qc "drop database if exists $DB;" -c "create database $DB;"

echo "==> Supabase ortamı taklit ediliyor (roller + extensions + storage)"
# ÖNEMLİ: Supabase'de pgcrypto `extensions` şemasında kuruludur, `public`'te
# DEĞİL. İlk taklidimizde eklentiyi public'e kurmuştuk ve bu yüzden
# "function digest(text, unknown) does not exist" hatası yerelde yakalanmadı,
# ancak canlıda ortaya çıktı. Taklit artık gerçeğe sadık.
psql_ -q -d "$DB" <<'SQL'
-- `service_role` de taklit edilmeli. Yoksa Edge Function'ın yetkisi
-- yerelde hiç ölçülmez — nitekim ölçülmediği için, 0005'in service_role'ün
-- EXECUTE hakkını PUBLIC üzerinden düşürdüğü CANLIDA anlaşıldı.
-- Taklit gerçeğe ne kadar yakınsa, hata o kadar erken yakalanır.
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if;
end $$;
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists storage;
create table if not exists storage.buckets (
  id text primary key, name text, public boolean,
  file_size_limit bigint, allowed_mime_types text[]);
create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
SQL

echo "==> Migration'lar uygulanıyor"
for f in "$KOK"/supabase/migrations/*.sql; do
  printf '    %-42s' "$(basename "$f")"
  psql_ -q -d "$DB" -f "$f" >/dev/null
  echo "OK"
done

echo "==> Davranış ve güvenlik testleri"
psql_ -d "$DB" -f "$KOK/supabase/testler/guvenlik_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Ödev PDF testleri (0007)"
psql_ -d "$DB" -f "$KOK/supabase/testler/odev_pdf_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Ödev düzenleme testleri (0008)"
psql_ -d "$DB" -f "$KOK/supabase/testler/odev_duzenleme_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Öğrenci yükleme testleri (0009)"
psql_ -d "$DB" -f "$KOK/supabase/testler/ogrenci_yukleme_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Geç teslim testleri (0010)"
psql_ -d "$DB" -f "$KOK/supabase/testler/gec_teslim_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Gönderim takibi testleri (0011)"
psql_ -d "$DB" -f "$KOK/supabase/testler/gonderim_takibi_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Özel ders sınıfı testleri (0012)"
psql_ -d "$DB" -f "$KOK/supabase/testler/ozel_ders_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Öğrenci istatistik testleri (0013)"
psql_ -d "$DB" -f "$KOK/supabase/testler/ogrenci_istatistik_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Pano detay testleri (0015)"
psql_ -d "$DB" -f "$KOK/supabase/testler/pano_detay_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Arşiv testleri (0016)"
psql_ -d "$DB" -f "$KOK/supabase/testler/arsiv_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Kodlar testleri (0017 kaldırıldı, 0018)"
psql_ -d "$DB" -f "$KOK/supabase/testler/kodlar_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Veliler ve mesajlaşma testleri (0019)"
psql_ -d "$DB" -f "$KOK/supabase/testler/veliler_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Konu analizi testleri (0020)"
psql_ -d "$DB" -f "$KOK/supabase/testler/konu_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Özel ders takibi testleri (0021)"
psql_ -d "$DB" -f "$KOK/supabase/testler/ozel_ders_takibi_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Bildirim sayıları testleri (0022)"
psql_ -d "$DB" -f "$KOK/supabase/testler/bildirim_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Konu karnesi testleri (0023)"
psql_ -d "$DB" -f "$KOK/supabase/testler/konu_karnesi_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Toplu öğrenci ekleme testleri (0024)"
psql_ -d "$DB" -f "$KOK/supabase/testler/toplu_ogrenci_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Toplu eklemede eşleştirme testleri (0043)"
psql_ -d "$DB" -f "$KOK/supabase/testler/toplu_eslestirme_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> İki ayrı yazışma testleri (0025)"
psql_ -d "$DB" -f "$KOK/supabase/testler/iki_yazisma_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Kendi konu karnem testleri (0026)"
psql_ -d "$DB" -f "$KOK/supabase/testler/kendi_karnem_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> PIN değiştirme testleri"
psql_ -d "$DB" -f "$KOK/supabase/testler/pin_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Genel ortalama testleri (0029)"
psql_ -d "$DB" -f "$KOK/supabase/testler/genel_ortalama_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Çoklu sınıf ödevi testleri (0030)"
psql_ -d "$DB" -f "$KOK/supabase/testler/coklu_sinif_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Kardeş ödevlere yayma testleri (0031)"
psql_ -d "$DB" -f "$KOK/supabase/testler/kardes_yayma_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Ewalu mesaj testleri (0032)"
psql_ -d "$DB" -f "$KOK/supabase/testler/ewalu_mesaj_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Faz 11 güvenlik denetimi"
psql_ -d "$DB" -f "$KOK/supabase/testler/guvenlik_denetimi.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Öğretmen kapsamı testleri (0033)"
psql_ -d "$DB" -f "$KOK/supabase/testler/ogretmen_kapsami_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Sürüm defteri testleri (0041)"
psql_ -d "$DB" -f "$KOK/supabase/testler/defter_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Analiz testleri (0040)"
psql_ -d "$DB" -f "$KOK/supabase/testler/analiz_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Veli onamı testleri (0034)"
psql_ -d "$DB" -f "$KOK/supabase/testler/onam_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Kopya öğrenci temizliği testleri (panel-icin dosyaları)"
psql_ -d "$DB" -f "$KOK/supabase/testler/kopya_temizlik_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Numara sırası testleri (0044)"
psql_ -d "$DB" -f "$KOK/supabase/testler/numara_sirasi_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Kodu yenile testleri (0045)"
psql_ -d "$DB" -f "$KOK/supabase/testler/kod_yenile_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Kendi kodumu yenile testleri (0046)"
psql_ -d "$DB" -f "$KOK/supabase/testler/kendi_kodum_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Yazışma listesi testleri (0048)"
psql_ -d "$DB" -f "$KOK/supabase/testler/yazisma_listesi_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Sınıf öğrenci özeti testleri (0051 + 0052 + 0053)"
psql_ -d "$DB" -f "$KOK/supabase/testler/sinif_ogrenci_ozeti_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Öğretmen sınıfları testleri (0050)"
psql_ -d "$DB" -f "$KOK/supabase/testler/ogretmen_siniflari_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Sınıf velileri kanal onarımı testleri (0049)"
psql_ -d "$DB" -f "$KOK/supabase/testler/sinif_velileri_kanal_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Ödev kıyası testleri (0047)"
psql_ -d "$DB" -f "$KOK/supabase/testler/odev_kiyasi_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Ad kuyruğu (cinsiyet/pansiyon) temizliği testleri"
psql_ -d "$DB" -f "$KOK/supabase/testler/ad_kuyrugu_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Öğrenci adı düzeltme testleri (panel-icin dosyası)"
psql_ -d "$DB" -f "$KOK/supabase/testler/ad_duzeltme_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Sayfa sınırı testleri (0054)"
psql_ -d "$DB" -f "$KOK/supabase/testler/sayfa_siniri_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Her sayfa zorunlu testleri (0078)"
psql_ -d "$DB" -f "$KOK/supabase/testler/sayfa_zorunlu_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Sayfa sayısı düzenleme testleri (0079)"
psql_ -d "$DB" -f "$KOK/supabase/testler/sayfa_duzenleme_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> İki ortalama testleri (0080)"
psql_ -d "$DB" -f "$KOK/supabase/testler/iki_ortalama_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Yöneticinin ödevi + puan düzeltme testleri (0055)"
psql_ -d "$DB" -f "$KOK/supabase/testler/ortak_odev_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Gönderim iptali testleri (0081)"
psql_ -d "$DB" -f "$KOK/supabase/testler/gonderim_iptali_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Yeniden açma görünürlüğü testleri (0090)"
psql_ -d "$DB" -f "$KOK/supabase/testler/yeniden_acma_gorunurlugu_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Silme izi ve yedek testleri (0089)"
psql_ -d "$DB" -f "$KOK/supabase/testler/silme_izi_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Kardeş son tarihi testleri (0088)"
psql_ -d "$DB" -f "$KOK/supabase/testler/kardes_son_tarih_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Sayfa alt sınırı testleri (0087)"
psql_ -d "$DB" -f "$KOK/supabase/testler/sayfa_alt_siniri_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Çalışma kağıdı testleri (0086)"
psql_ -d "$DB" -f "$KOK/supabase/testler/calisma_kagidi_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Ödev tarihleri testleri (0085)"
psql_ -d "$DB" -f "$KOK/supabase/testler/odev_tarihleri_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Ek süre verme testleri (0084)"
psql_ -d "$DB" -f "$KOK/supabase/testler/ek_sure_verme_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Sınıflara verme testleri (0083)"
psql_ -d "$DB" -f "$KOK/supabase/testler/siniflara_verme_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Yeniden yükleme testleri (0082)"
psql_ -d "$DB" -f "$KOK/supabase/testler/yeniden_yukleme_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Gönderimi yeniden açma testleri (0056)"
psql_ -d "$DB" -f "$KOK/supabase/testler/yeniden_acma_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Veli adı listelerde testleri (0057)"
psql_ -d "$DB" -f "$KOK/supabase/testler/veli_adi_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Mesajda öğretmen seçimi testleri (0058)"
psql_ -d "$DB" -f "$KOK/supabase/testler/mesaj_ogretmen_secimi_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Müdür hesabı ve ortak sınıf sayfası testleri (0060–0063)"
psql_ -d "$DB" -f "$KOK/supabase/testler/mudur_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Sınıf listesi esas testleri (0064)"
psql_ -d "$DB" -f "$KOK/supabase/testler/sinif_listesi_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Genel sayfası ve duyuru testleri (0065)"
psql_ -d "$DB" -f "$KOK/supabase/testler/duyuru_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Okul ödevleri testleri (0067)"
psql_ -d "$DB" -f "$KOK/supabase/testler/okul_odevleri_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Boş sınıf silme testleri (0068)"
psql_ -d "$DB" -f "$KOK/supabase/testler/sinif_silme_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Soru iptali testleri (0072)"
psql_ -d "$DB" -f "$KOK/supabase/testler/soru_iptali_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Deneme hesabı testleri (0073, 0074)"
psql_ -d "$DB" -f "$KOK/supabase/testler/deneme_hesabi_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Proje raporu testleri (0075)"
psql_ -d "$DB" -f "$KOK/supabase/testler/proje_raporu_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Anket testleri (0076)"
psql_ -d "$DB" -f "$KOK/supabase/testler/anket_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Veli çizelgesi testleri (0091)"
psql_ -d "$DB" -f "$KOK/supabase/testler/veli_cizelgesi_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Ders verdiği sınıflar testleri (0092)"
psql_ -d "$DB" -f "$KOK/supabase/testler/ders_verdigi_siniflar_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Gönderemiyor raporu testleri (panel-icin dosyası)"
psql_ -d "$DB" -f "$KOK/supabase/testler/gonderemiyor_raporu_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Bildirim testleri (0093)"
psql_ -d "$DB" -f "$KOK/supabase/testler/bildirim_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Öğretmen bildirimi testleri (0096)"
psql_ -d "$DB" -f "$KOK/supabase/testler/ogretmen_bildirimi_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Veli bildirimi testleri (0095)"
psql_ -d "$DB" -f "$KOK/supabase/testler/veli_bildirimi_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Duyuru bildirimi testleri (0094)"
psql_ -d "$DB" -f "$KOK/supabase/testler/duyuru_bildirimi_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Gönderici yetkileri testleri (0097)"
psql_ -d "$DB" -f "$KOK/supabase/testler/gonderici_yetkileri_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Rozet testleri (0098)"
psql_ -d "$DB" -f "$KOK/supabase/testler/rozet_testleri.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo "==> Anon izolasyon testleri"
psql_ -d "$DB" -f "$KOK/supabase/testler/anon_izolasyon.sql" 2>&1 \
  | sed 's/psql:[^ ]*sql:[0-9]*: //' | grep -E 'NOTICE|ERROR' | sed 's/^NOTICE:  //'

echo ""
echo "TÜM MIGRATION VE TESTLER BAŞARILI"
