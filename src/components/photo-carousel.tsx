"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type CarouselPhoto = { src: string; alt: string };

const INTERVAL_MS = 5000;

const arrowClass =
  "motion-press absolute top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-surface/85 text-foreground shadow-soft backdrop-blur-sm transition-[background-color,scale] duration-150 ease-out-strong hover:bg-surface active:scale-[0.94]";

// Carrusel de fotos con fundido: avanza solo cada 5 segundos (salvo con el mouse encima o con
// "reducir movimiento" activado en el sistema) y se puede manejar con flechas y puntos.
export function PhotoCarousel({ photos }: { photos: CarouselPhoto[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = (index: number) => setCurrent((index + photos.length) % photos.length);

  useEffect(() => {
    if (paused || photos.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setCurrent((index) => (index + 1) % photos.length), INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [current, paused, photos.length]);

  return (
    <div
      className="relative aspect-[4/3] w-full overflow-hidden rounded-[2rem] bg-soft shadow-lifted ring-1 ring-line/60 md:aspect-[4/5]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role="region"
      aria-roledescription="carrusel"
      aria-label="Fotos del local"
    >
      {photos.map((photo, index) => (
        <Image
          key={photo.src}
          src={photo.src}
          alt={photo.alt}
          fill
          sizes="(min-width: 768px) 45vw, 100vw"
          // La primera foto se ve apenas carga la página
          preload={index === 0}
          aria-hidden={index !== current}
          className={`object-cover transition-[opacity,scale] duration-1000 ease-out-strong ${
            index === current ? "scale-100 opacity-100" : "scale-[1.03] opacity-0"
          }`}
        />
      ))}

      {photos.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(current - 1)}
            className={`${arrowClass} left-3`}
            aria-label="Foto anterior"
          >
            <ChevronLeft className="size-6" />
          </button>
          <button
            type="button"
            onClick={() => go(current + 1)}
            className={`${arrowClass} right-3`}
            aria-label="Foto siguiente"
          >
            <ChevronRight className="size-6" />
          </button>

          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 rounded-full bg-surface/75 px-1 backdrop-blur-sm">
            {photos.map((photo, index) => (
              // El punto se ve chico, pero el área que se puede tocar es de 44px
              <button
                key={photo.src}
                type="button"
                onClick={() => go(index)}
                aria-label={`Ver foto ${index + 1}`}
                aria-current={index === current}
                className="group grid h-11 w-9 place-items-center"
              >
                <span
                  className={`block h-2.5 rounded-full transition-[width,background-color] duration-300 ease-out-strong ${
                    index === current ? "w-7 bg-primary" : "w-2.5 bg-muted/50 group-hover:bg-muted"
                  }`}
                />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
