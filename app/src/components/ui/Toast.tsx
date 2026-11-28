import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { ToastBaglami, type ToastEylemi, type ToastTuru } from './toast-baglam';

type Kayit = { id: number; metin: string; tur: ToastTuru; eylem?: ToastEylemi };

const RENKLER: Record<ToastTuru, string> = {
  bilgi: 'bg-ink text-paper',
  basari: 'bg-success text-paper',
  hata: 'bg-danger text-paper',
};

/** Kendiliğinden kapanan bildirimin ömrü. */
const OMUR_MS = 4000;

export function ToastSaglayici({ children }: { children: ReactNode }) {
  const [kayitlar, setKayitlar] = useState<Kayit[]>([]);

  const kapat = useCallback((id: number) => {
    setKayitlar((k) => k.filter((x) => x.id !== id));
  }, []);

  const bildir = useCallback(
    (metin: string, tur: ToastTuru = 'bilgi', eylem?: ToastEylemi) => {
      const id = Date.now() + Math.random();
      setKayitlar((k) => [...k, { id, metin, tur, ...(eylem ? { eylem } : {}) }]);
      /**
       * EYLEMLİ BİLDİRİM KENDİLİĞİNDEN KAPANMIYOR.
       * Dört saniyede kaybolan bir düğmeye yetişmek, hiç düğme
       * olmamasından beter; kapatmayı kullanan kişi seçiyor.
       */
      if (!eylem) {
        window.setTimeout(() => kapat(id), OMUR_MS);
      }
    },
    [kapat],
  );

  const api = useMemo(() => ({ bildir }), [bildir]);

  return (
    <ToastBaglami.Provider value={api}>
      {children}
      {/* Hatalar assertive, diğerleri polite duyurulur. */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4 sk-alt-guvenli"
        role="region"
        aria-label="Bildirimler"
      >
        {kayitlar.map((k) => (
          <div
            key={k.id}
            role={k.tur === 'hata' ? 'alert' : 'status'}
            aria-live={k.tur === 'hata' ? 'assertive' : 'polite'}
            className={cn(
              'pointer-events-auto max-w-[92vw] rounded-sk-md px-4 py-3 text-[14px] font-semibold shadow-sk-md',
              RENKLER[k.tur],
            )}
          >
            <p>{k.metin}</p>
            {k.eylem && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {/* Dokunma hedefi 44 px: kâğıt başında, aceleyle basılıyor. */}
                <button
                  type="button"
                  onClick={() => {
                    k.eylem?.calistir();
                    kapat(k.id);
                  }}
                  className="min-h-[44px] rounded-sk-sm bg-paper px-4 font-semibold text-ink"
                >
                  {k.eylem.etiket}
                </button>
                <button
                  type="button"
                  onClick={() => kapat(k.id)}
                  className="min-h-[44px] rounded-sk-sm border border-paper/40 px-4 font-semibold"
                >
                  Kapat
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </ToastBaglami.Provider>
  );
}
