import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { BACKEND_ORIGIN } from '../api/client';

interface ImageGalleryProps {
  images?: string[];
  compact?: boolean;
}

function resolveImgUrl(url: string): string {
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${BACKEND_ORIGIN}${url}`;
}

export function ImageGallery({ images = [], compact = false }: ImageGalleryProps) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight')
        setLightboxIdx((i) => (i === null ? null : (i + 1) % images.length));
      if (e.key === 'ArrowLeft')
        setLightboxIdx((i) =>
          i === null ? null : (i - 1 + images.length) % images.length
        );
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, images.length]);

  if (!images || images.length === 0) return null;

  const visible = images.slice(0, 4);
  const extraCount = images.length - 4;
  const heightClass = compact ? 'h-48' : 'h-64 md:h-80';

  return (
    <>
      <div
        className="mt-3 mb-4 rounded-2xl overflow-hidden border border-ocean-100 bg-ocean-50/40"
        onClick={(e) => e.stopPropagation()}
      >
        {images.length === 1 && (
          <button
            type="button"
            onClick={() => setLightboxIdx(0)}
            className="w-full block overflow-hidden group"
          >
            <img
              src={resolveImgUrl(images[0])}
              alt="Ảnh bài viết"
              className={`w-full ${compact ? 'max-h-72' : 'max-h-[460px]'} object-cover group-hover:scale-[1.01] transition`}
            />
          </button>
        )}

        {images.length === 2 && (
          <div className="grid grid-cols-2 gap-1">
            {visible.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className={`overflow-hidden ${heightClass} group`}
              >
                <img
                  src={resolveImgUrl(img)}
                  alt={`Ảnh ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition"
                />
              </button>
            ))}
          </div>
        )}

        {images.length === 3 && (
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => setLightboxIdx(0)}
              className={`row-span-2 overflow-hidden ${
                compact ? 'h-64' : 'h-80 md:h-96'
              } group`}
            >
              <img
                src={resolveImgUrl(visible[0])}
                alt="Ảnh 1"
                className="w-full h-full object-cover group-hover:scale-105 transition"
              />
            </button>
            {visible.slice(1).map((img, idx) => (
              <button
                key={idx + 1}
                type="button"
                onClick={() => setLightboxIdx(idx + 1)}
                className={`overflow-hidden ${
                  compact ? 'h-[126px]' : 'h-[158px] md:h-[190px]'
                } group`}
              >
                <img
                  src={resolveImgUrl(img)}
                  alt={`Ảnh ${idx + 2}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition"
                />
              </button>
            ))}
          </div>
        )}

        {images.length >= 4 && (
          <div className="grid grid-cols-2 gap-1">
            {visible.map((img, idx) => {
              const isLastWithMore = idx === 3 && extraCount > 0;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  className={`relative overflow-hidden ${
                    compact ? 'h-40' : 'h-52 md:h-64'
                  } group`}
                >
                  <img
                    src={resolveImgUrl(img)}
                    alt={`Ảnh ${idx + 1}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition"
                  />
                  {isLastWithMore && (
                    <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center text-white text-2xl font-bold backdrop-blur-[1px]">
                      +{extraCount}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Lightbox xem toàn bộ ảnh */}
      {lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 flex flex-col items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="w-full max-w-5xl flex items-center justify-between text-white mb-3"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-sm font-semibold bg-white/10 px-3 py-1 rounded-full">
              {lightboxIdx + 1} / {images.length}
            </span>
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition"
              title="Đóng (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            className="relative w-full max-w-5xl flex-1 flex items-center justify-center min-h-0"
            onClick={(e) => e.stopPropagation()}
          >
            {images.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIdx(
                    (lightboxIdx - 1 + images.length) % images.length
                  )
                }
                className="absolute left-2 p-2.5 rounded-full bg-white/15 hover:bg-white/30 text-white transition"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <img
              src={resolveImgUrl(images[lightboxIdx])}
              alt={`Ảnh ${lightboxIdx + 1}`}
              className="max-h-[75vh] max-w-full rounded-xl object-contain shadow-2xl"
            />

            {images.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIdx((lightboxIdx + 1) % images.length)
                }
                className="absolute right-2 p-2.5 rounded-full bg-white/15 hover:bg-white/30 text-white transition"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>

          {images.length > 1 && (
            <div
              className="flex gap-2 mt-4 overflow-x-auto max-w-full py-1"
              onClick={(e) => e.stopPropagation()}
            >
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  className={`w-14 h-14 rounded-lg overflow-hidden border-2 shrink-0 transition ${
                    idx === lightboxIdx
                      ? 'border-ocean-400 scale-105'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img
                    src={resolveImgUrl(img)}
                    alt={`Thumb ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
