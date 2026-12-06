import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type VariantePasta = "perola" | "ouro" | "carvao";

export type PastaCardProps = {
  href: string;
  titulo: string;
  subtitulo?: string;
  etiquetaTopo?: string;
  badgeDireita?: ReactNode;
  /** Pequeno trecho mostrado na "folha de papel" que espreita no topo da pasta (estilo Kintsugi). */
  previewPapel?: string;
  /** Lista de iniciais (ex.: ["AM", "JS", "CL"]) para o bloco de avatares sobrepostos (estilo Drive). */
  avatares?: string[];
  totalAvatares?: number;
  rotuloAvatares?: string;
  rodapeEsquerda?: ReactNode;
  rodapeDireita?: ReactNode;
  /** Barra de progresso opcional (0–100) dentro da pasta. */
  progressoPct?: number;
  variante?: VariantePasta;
  inativo?: boolean;
  className?: string;
};

const CORES_AVATAR = [
  "bg-[#1C1D21] text-[#FBD34D]",
  "bg-[#FBD34D] text-[#1C1D21]",
  "bg-emerald-600 text-white",
  "bg-sky-600 text-white",
  "bg-amber-600 text-white",
];

/**
 * Cartão em formato físico de pasta (inspirado nas referências Kintsugi + Google Drive):
 * aba superior arredondada, folhas de papel a espreitar que sobem no hover,
 * pilha opcional de avatares e bolso frontal tátil na paleta editorial quente.
 */
export function PastaCard({
  href,
  titulo,
  subtitulo,
  etiquetaTopo,
  badgeDireita,
  previewPapel,
  avatares,
  totalAvatares,
  rotuloAvatares,
  rodapeEsquerda,
  rodapeDireita,
  progressoPct,
  variante = "perola",
  inativo = false,
  className,
}: PastaCardProps) {
  const isOuro = variante === "ouro";
  const isCarvao = variante === "carvao";

  const corAba = isOuro
    ? "bg-[#EAB308]"
    : isCarvao
      ? "bg-[#141519]"
      : "bg-[#E7E4DA] group-hover:bg-[#EAB308]";

  const corCostas = isOuro
    ? "bg-[#F5C52B]"
    : isCarvao
      ? "bg-[#181A20]"
      : "bg-[#EAE7DE] group-hover:bg-[#F5C52B]";

  const corBolso = isOuro
    ? "bg-gradient-to-b from-[#FDE68A] via-[#FBD34D] to-[#F3C12C] border-amber-200/80 text-[#1C1D21]"
    : isCarvao
      ? "bg-gradient-to-b from-[#25272F] to-[#17181D] border-white/10 text-white"
      : "bg-gradient-to-b from-[#FFFFFF] via-[#FAF9F5] to-[#F2EFE7] border-white/95 text-[#1C1D21] group-hover:from-[#FFFDF5] group-hover:via-[#FEF6D6] group-hover:to-[#FDE99B] group-hover:border-[#FBD34D]/60";

  const excedenteAvatares =
    avatares && totalAvatares && totalAvatares > avatares.length ? totalAvatares - avatares.length : 0;

  return (
    <Link
      href={href}
      className={cn(
        "group relative block pt-3.5 transition-transform duration-300 ease-out hover:-translate-y-1 focus-visible:outline-none",
        inativo && "opacity-75",
        className,
      )}
    >
      {/* Aba superior esquerda da pasta */}
      <div
        className={cn(
          "absolute top-0 left-0 h-6 w-28 rounded-t-[16px] rounded-br-[6px] transition-colors duration-300",
          corAba,
        )}
        aria-hidden
      />

      {/* Costas da pasta + folhas de papel a espreitar */}
      <div
        className={cn(
          "relative rounded-[24px] rounded-tl-none pt-3 shadow-[0_6px_22px_-10px_rgba(28,29,33,0.14)] transition-[background-color,box-shadow] duration-300 group-hover:shadow-[0_18px_36px_-14px_rgba(28,29,33,0.22)]",
          corCostas,
        )}
      >
        {/* Folha traseira subtil */}
        <div
          className="mx-5 h-2 rounded-t-xl bg-white/65 transition-transform duration-300 group-hover:-translate-y-0.5"
          aria-hidden
        />

        {/* Folha principal de documento que sobe ligeiramente no hover */}
        <div className="mx-3.5 -mb-3 min-h-[26px] rounded-t-2xl border border-zinc-200/70 bg-white px-3.5 pt-2 pb-4 shadow-2xs transition-transform duration-300 ease-out group-hover:-translate-y-1.5">
          {previewPapel ? (
            <p className="truncate text-[11px] font-medium text-zinc-500">{previewPapel}</p>
          ) : (
            <div className="flex items-center gap-1.5 pt-0.5" aria-hidden>
              <span className="h-1.5 w-16 rounded-full bg-zinc-200/80" />
              <span className="h-1.5 w-8 rounded-full bg-zinc-100" />
            </div>
          )}
        </div>

        {/* Bolso frontal tátil da pasta */}
        <div
          className={cn(
            "relative flex min-h-[158px] flex-col justify-between rounded-[22px] border p-5 transition-[border-color,background-color,color] duration-300",
            corBolso,
          )}
        >
          <div>
            {/* Linha superior: etiqueta / badge */}
            {(etiquetaTopo || badgeDireita) && (
              <div className="mb-3 flex items-center justify-between gap-2">
                {etiquetaTopo ? (
                  <span
                    className={cn(
                      "text-[10px] font-bold tracking-wider uppercase",
                      isCarvao ? "text-[#FBD34D]" : "text-zinc-500",
                    )}
                  >
                    {etiquetaTopo}
                  </span>
                ) : (
                  <span />
                )}
                {badgeDireita}
              </div>
            )}

            {/* Pilha de avatares (estilo Google Drive) */}
            {avatares && avatares.length > 0 && (
              <div className="mb-3 space-y-1.5">
                {rotuloAvatares && (
                  <div
                    className={cn(
                      "text-[10px] font-bold tracking-wider uppercase",
                      isCarvao ? "text-zinc-400" : "text-zinc-500",
                    )}
                  >
                    {rotuloAvatares}
                  </div>
                )}
                <div className="flex items-center -space-x-2">
                  {avatares.slice(0, 5).map((sigla, idx) => (
                    <span
                      key={`${sigla}-${idx}`}
                      className={cn(
                        "flex size-7 items-center justify-center rounded-full border-2 text-[10px] font-bold shadow-2xs",
                        isCarvao ? "border-[#1E2027]" : "border-white",
                        CORES_AVATAR[idx % CORES_AVATAR.length],
                      )}
                    >
                      {sigla}
                    </span>
                  ))}
                  {excedenteAvatares > 0 && (
                    <span
                      className={cn(
                        "flex size-7 items-center justify-center rounded-full border-2 text-[10px] font-bold",
                        isCarvao
                          ? "border-[#1E2027] bg-white/15 text-white"
                          : "border-white bg-zinc-200 text-zinc-700",
                      )}
                    >
                      +{excedenteAvatares}
                    </span>
                  )}
                </div>
              </div>
            )}

            <h3
              className={cn(
                "line-clamp-2 text-base font-bold tracking-tight",
                isCarvao ? "text-white" : "text-[#1C1D21]",
              )}
            >
              {titulo}
            </h3>

            {subtitulo && (
              <p
                className={cn(
                  "mt-1 line-clamp-1 text-xs",
                  isCarvao ? "text-zinc-300" : isOuro ? "text-[#1C1D21]/80" : "text-zinc-500",
                )}
              >
                {subtitulo}
              </p>
            )}
          </div>

          <div className="mt-4 space-y-2.5">
            {typeof progressoPct === "number" && (
              <div
                className={cn(
                  "h-1.5 w-full overflow-hidden rounded-full",
                  isCarvao ? "bg-white/15" : isOuro ? "bg-[#1C1D21]/15" : "bg-zinc-200/80",
                )}
              >
                <div
                  className={cn(
                    "barra-fill-anim h-full w-full rounded-full",
                    isCarvao ? "bg-[#FBD34D]" : "bg-[#1C1D21]",
                  )}
                  style={{ transform: `scaleX(${Math.max(0.04, Math.min(1, progressoPct / 100))})` }}
                />
              </div>
            )}

            {(rodapeEsquerda || rodapeDireita) && (
              <div
                className={cn(
                  "flex items-center justify-between gap-2 pt-0.5 text-xs",
                  isCarvao ? "text-zinc-300" : isOuro ? "text-[#1C1D21]/85" : "text-zinc-500",
                )}
              >
                <div className="min-w-0 truncate">{rodapeEsquerda}</div>
                <div className="shrink-0 font-bold">{rodapeDireita}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

/**
 * Variante em contentor `<div>` da PastaCard para cartões que contêm botões ou
 * ligações interativas no interior (ex.: hub de Portais com copiar/WhatsApp).
 */
export function PastaCaixa({
  previewPapel,
  variante = "perola",
  inativo = false,
  className,
  children,
}: {
  previewPapel?: string;
  variante?: VariantePasta;
  inativo?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const isOuro = variante === "ouro";
  const isCarvao = variante === "carvao";

  const corAba = isOuro
    ? "bg-[#EAB308]"
    : isCarvao
      ? "bg-[#141519]"
      : "bg-[#E7E4DA] group-hover:bg-[#EAB308]";

  const corCostas = isOuro
    ? "bg-[#F5C52B]"
    : isCarvao
      ? "bg-[#181A20]"
      : "bg-[#EAE7DE] group-hover:bg-[#F5C52B]";

  const corBolso = isOuro
    ? "bg-gradient-to-b from-[#FDE68A] via-[#FBD34D] to-[#F3C12C] border-amber-200/80 text-[#1C1D21]"
    : isCarvao
      ? "bg-gradient-to-b from-[#25272F] to-[#17181D] border-white/10 text-white"
      : "bg-gradient-to-b from-[#FFFFFF] via-[#FAF9F5] to-[#F2EFE7] border-white/95 text-[#1C1D21] group-hover:border-[#FBD34D]/60";

  return (
    <div
      className={cn(
        "group relative pt-3.5 transition-transform duration-300 ease-out hover:-translate-y-0.5",
        inativo && "opacity-75",
        className,
      )}
    >
      <div
        className={cn(
          "absolute top-0 left-0 h-6 w-28 rounded-t-[16px] rounded-br-[6px] transition-colors duration-300",
          corAba,
        )}
        aria-hidden
      />

      <div
        className={cn(
          "relative rounded-[24px] rounded-tl-none pt-3 shadow-[0_6px_22px_-10px_rgba(28,29,33,0.14)] transition-[background-color,box-shadow] duration-300 group-hover:shadow-[0_16px_32px_-14px_rgba(28,29,33,0.2)]",
          corCostas,
        )}
      >
        <div
          className="mx-5 h-2 rounded-t-xl bg-white/65 transition-transform duration-300 group-hover:-translate-y-0.5"
          aria-hidden
        />
        <div className="mx-3.5 -mb-3 min-h-[26px] rounded-t-2xl border border-zinc-200/70 bg-white px-3.5 pt-2 pb-4 shadow-2xs transition-transform duration-300 ease-out group-hover:-translate-y-1">
          {previewPapel ? (
            <p className="truncate text-[11px] font-medium text-zinc-500">{previewPapel}</p>
          ) : (
            <div className="flex items-center gap-1.5 pt-0.5" aria-hidden>
              <span className="h-1.5 w-16 rounded-full bg-zinc-200/80" />
              <span className="h-1.5 w-8 rounded-full bg-zinc-100" />
            </div>
          )}
        </div>

        <div
          className={cn(
            "relative flex flex-col justify-between rounded-[22px] border p-5 transition-[border-color,background-color,color] duration-300",
            corBolso,
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
