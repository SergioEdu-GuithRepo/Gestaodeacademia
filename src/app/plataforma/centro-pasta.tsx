"use client";

import { Building2, ChevronDown, ChevronUp, ExternalLink } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { PastaCaixa } from "@/components/pasta-card";
import { Badge } from "@/components/ui";
import { cn } from "@/lib/utils";

type CorBadge = "cinza" | "verde" | "amarelo" | "vermelho" | "azul";

export type CentroPastaProps = {
  nome: string;
  slug: string;
  criadoEm: string;
  planoNome: string;
  estadoNome: string;
  estadoCor: CorBadge;
  valorMensal: string;
  renovacaoTexto?: string;
  renovacaoTom?: "normal" | "aviso" | "erro";
  notasSubscricao?: string | null;
  formandosCount: number;
  utilizadoresAtivos: number;
  turmasAtivas: number;
  modulos: {
    whatsapp: boolean;
    portais: boolean;
    campanhas: boolean;
    ia: boolean;
  };
  suspenso: boolean;
  destaqueInicial?: boolean;
  acoesTopo: ReactNode;
  children: ReactNode;
};

export function CentroPastaExpansivel({
  nome,
  slug,
  criadoEm,
  planoNome,
  estadoNome,
  estadoCor,
  valorMensal,
  renovacaoTexto,
  renovacaoTom = "normal",
  notasSubscricao,
  formandosCount,
  utilizadoresAtivos,
  turmasAtivas,
  modulos,
  suspenso,
  destaqueInicial = false,
  acoesTopo,
  children,
}: CentroPastaProps) {
  const [aberto, setAberto] = useState(false);

  const variante = !suspenso && (aberto || destaqueInicial) ? "ouro" : "perola";
  const isOuro = variante === "ouro";

  const classeRenovacao =
    renovacaoTom === "erro"
      ? "bg-red-100 text-red-700"
      : renovacaoTom === "aviso"
        ? "bg-amber-100 text-amber-800"
        : "bg-white/85 text-zinc-600 ring-1 ring-zinc-200/70";

  const modulosAtivosLista = [
    modulos.whatsapp && "WhatsApp",
    modulos.portais && "Portais",
    modulos.campanhas && "Campanhas",
    modulos.ia && "IA",
  ].filter(Boolean) as string[];

  return (
    <div className={cn("transition-all duration-300", aberto ? "md:col-span-2 xl:col-span-3" : "")}>
      <PastaCaixa
        variante={variante}
        inativo={suspenso}
        previewPapel={`${planoNome} (${valorMensal}) · /p/${slug} · ${formandosCount} formando(s) · ${turmasAtivas} turma(s)`}
      >
        {!aberto ? (
          /* Estado compacto inicial — agrupa várias academias lado a lado */
          <button
            type="button"
            onClick={() => setAberto(true)}
            aria-expanded={false}
            className="w-full cursor-pointer text-left focus-visible:outline-none"
          >
            <div className="flex flex-col justify-between space-y-3.5">
              {/* Linha de topo: ícone + badges */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#1C1D21] text-[#FBD34D]">
                  <Building2 className="size-4" aria-hidden />
                </div>
                <div className="flex flex-wrap justify-end gap-1.5">
                  <Badge cor="azul">{planoNome}</Badge>
                  <Badge cor={estadoCor}>{estadoNome}</Badge>
                </div>
              </div>

              {/* Nome e slug */}
              <div>
                <h3 className="line-clamp-1 text-base font-bold tracking-tight text-[#1C1D21]">{nome}</h3>
                <p className={cn("mt-0.5 truncate text-xs", isOuro ? "text-[#1C1D21]/75" : "text-zinc-500")}>
                  /p/{slug} · criado em {criadoEm}
                </p>
              </div>

              {/* Métricas resumidas + módulos ativos */}
              <div
                className={cn(
                  "rounded-2xl border px-3 py-2.5 text-[11px]",
                  isOuro ? "border-[#1C1D21]/12 bg-white/75" : "border-zinc-200/70 bg-white/90",
                )}
              >
                <div className="flex items-center justify-between gap-2 font-semibold text-[#1C1D21]">
                  <span>{formandosCount} formandos</span>
                  <span className="text-zinc-300">·</span>
                  <span>{utilizadoresAtivos} equipa</span>
                  <span className="text-zinc-300">·</span>
                  <span>{turmasAtivas} turmas</span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-dotted border-zinc-200/90 pt-1.5 text-[10px] text-zinc-500">
                  <span className="truncate">
                    {modulosAtivosLista.length > 0 ? modulosAtivosLista.join(" · ") : "Plano base (sem extras)"}
                  </span>
                  {renovacaoTexto && (
                    <span className={cn("shrink-0 rounded-full px-2 py-0.5 font-semibold", classeRenovacao)}>
                      {renovacaoTexto}
                    </span>
                  )}
                </div>
              </div>

              {/* Rodapé: preço + indicador expandir */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-sm font-extrabold tracking-tight text-[#1C1D21]">{valorMensal}</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors",
                    isOuro
                      ? "bg-[#1C1D21] text-[#FBD34D]"
                      : "bg-[#1C1D21] text-white group-hover:bg-zinc-800",
                  )}
                >
                  Gerir opções <ChevronDown className="size-3.5" aria-hidden />
                </span>
              </div>
            </div>
          </button>
        ) : (
          /* Estado expandido completo — ocupa toda a largura com todas as opções */
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#1C1D21] text-[#FBD34D]">
                  <Building2 className="size-5" aria-hidden />
                </div>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-[#1C1D21]">{nome}</h3>
                    <Badge cor="azul">{planoNome}</Badge>
                    <Badge cor={estadoCor}>{estadoNome}</Badge>
                    <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-bold text-[#1C1D21] ring-1 ring-zinc-200/80">
                      {valorMensal}
                    </span>
                    {renovacaoTexto && (
                      <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-semibold", classeRenovacao)}>
                        Renovação: {renovacaoTexto}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-700">
                    Slug: <code className="font-mono font-semibold text-[#1C1D21]">{slug}</code> · Criado em {criadoEm}{" "}
                    · Catálogo:{" "}
                    <Link
                      href={`/p/${slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 font-semibold text-[#1C1D21] hover:underline"
                    >
                      /p/{slug} <ExternalLink className="size-3" aria-hidden />
                    </Link>
                  </p>
                  {notasSubscricao && <p className="text-xs font-medium text-zinc-700">Nota: {notasSubscricao}</p>}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {acoesTopo}
                <button
                  type="button"
                  onClick={() => setAberto(false)}
                  aria-expanded={true}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#1C1D21]/15 bg-white/90 px-4 text-xs font-semibold text-[#1C1D21] shadow-2xs transition-colors hover:bg-white"
                >
                  Recolher <ChevronUp className="size-4" aria-hidden />
                </button>
              </div>
            </div>

            {children}
          </div>
        )}
      </PastaCaixa>
    </div>
  );
}
