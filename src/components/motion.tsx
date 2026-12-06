"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Envolve o conteúdo da rota com chave no pathname para disparar uma entrada
 * suave (GPU-composited: opacity + translateY) em cada mudança de página.
 */
export function TransicaoPagina({ children, className }: { children: ReactNode; className?: string }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className={cn("pagina-enter", className)}>
      {children}
    </div>
  );
}

/**
 * Carregamento preguiçoso baseado em IntersectionObserver para secções abaixo da dobra.
 * Mostra um skeleton editorial leve até o bloco aproximar-se do ecrã, evitando trabalho
 * inicial desnecessário e entrando suavemente quando visível.
 */
export function LazyViewport({
  children,
  fallback,
  minHeight = 140,
  rootMargin = "180px",
  className,
}: {
  children: ReactNode;
  fallback?: ReactNode;
  minHeight?: number;
  rootMargin?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || visivel) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisivel(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisivel(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visivel, rootMargin]);

  return (
    <div ref={ref} className={className} style={!visivel ? { minHeight } : undefined}>
      {visivel ? (
        <div className="anim-enter">{children}</div>
      ) : (
        fallback ?? (
          <div
            className="skeleton-editorial rounded-3xl border border-zinc-200/60"
            style={{ height: minHeight }}
            aria-hidden="true"
          />
        )
      )}
    </div>
  );
}

/**
 * Barra de progresso GPU-composited (`transform: scaleX`) com preenchimento animado suave.
 */
export function BarraProgressoEditorial({
  pct,
  cor = "bg-[#1C1D21]",
  trilho = "bg-zinc-200/80",
  altura = "h-1.5",
  className,
}: {
  pct: number;
  cor?: string;
  trilho?: string;
  altura?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div className={cn("w-full overflow-hidden rounded-full", trilho, altura, className)}>
      <div
        className={cn("barra-fill-anim h-full w-full rounded-full", cor)}
        style={{ transform: `scaleX(${Math.max(0.03, clamped / 100)})` }}
      />
    </div>
  );
}
