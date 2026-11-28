import { createContext, useContext } from 'react';

export type ToastTuru = 'bilgi' | 'basari' | 'hata';

/**
 * Bildirimin yanındaki eylem düğmesi.
 *
 * NEDEN VAR: "ana ekrana eklenen uygulamada yazdırma çalışmıyor" uyarısı
 * öğretmene bir İŞ bırakıyordu — tarayıcıyı bulup adresi yazmak.
 *   "Tarayıcıda aç düğmesini ekle"
 * Eylem taşıyan bildirim KENDİLİĞİNDEN KAPANMIYOR: dört saniyede kaybolan
 * bir düğmeye yetişmek, hiç düğme olmamasından beter.
 */
export type ToastEylemi = {
  etiket: string;
  calistir: () => void;
};

export type ToastApi = {
  bildir: (metin: string, tur?: ToastTuru, eylem?: ToastEylemi) => void;
};

/**
 * Bağlam ve hook, sağlayıcı bileşeninden ayrı dosyada duruyor: bir dosya hem
 * bileşen hem yardımcı dışa aktarınca Fast Refresh bozuluyor.
 */
export const ToastBaglami = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const b = useContext(ToastBaglami);
  if (!b) throw new Error('useToast, ToastSaglayici içinde kullanılmalı');
  return b;
}
