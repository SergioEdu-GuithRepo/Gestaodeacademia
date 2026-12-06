"use client";

import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Copy,
  ExternalLink,
  Lock,
  Search,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PastaCaixa } from "@/components/pasta-card";
import { Badge } from "@/components/ui";
import { cn } from "@/lib/utils";

export type SubtarefaGuia = {
  rotulo: string;
  feito: boolean;
  detalhe: string;
  href: string;
};

export type AcaoGuia = {
  rotulo: string;
  href: string;
  externo?: boolean;
};

export type EtapaGuiaItem = {
  num: string;
  titulo: string;
  subtitulo: string;
  pilar: "Ensino" | "Comercial" | "Financeiro" | "Automação" | "Portais & IA";
  previewPapel: string;
  pronto: boolean;
  bloqueadoPlano?: boolean;
  etiquetaPlano?: string;
  acaoPrincipal: AcaoGuia;
  acoesSecundarias: AcaoGuia[];
  subtarefas: SubtarefaGuia[];
  dicas: { titulo: string; texto: string }[];
  metricasExtras?: { rotulo: string; valor: string }[];
};

type FiltroEstado = "todas" | "pendentes" | "concluidas";

export function BotaoCopiarUrl({ caminho, rotulo = "Copiar link" }: { caminho: string; rotulo?: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      const url = `${window.location.origin}${caminho}`;
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Silencioso caso o navegador bloqueie o clipboard
    }
  }

  return (
    <button
      type="button"
      onClick={copiar}
      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-zinc-200/90 bg-white px-3.5 text-xs font-semibold text-[#1C1D21] shadow-2xs transition-colors hover:bg-[#FAF9F5]"
    >
      {copiado ? (
        <>
          <Check className="size-3.5 text-emerald-600" aria-hidden /> Copiado!
        </>
      ) : (
        <>
          <Copy className="size-3.5 text-zinc-500" aria-hidden /> {rotulo}
        </>
      )}
    </button>
  );
}

export function GuiaInterativo({
  etapas,
  proximaEtapaNum,
}: {
  etapas: EtapaGuiaItem[];
  proximaEtapaNum: string | null;
}) {
  const [filtro, setFiltro] = useState<FiltroEstado>("todas");
  const [busca, setBusca] = useState("");
  const [abertas, setAbertas] = useState<Record<string, boolean>>(() =>
    proximaEtapaNum ? { [proximaEtapaNum]: true } : {},
  );

  const totalConcluidas = useMemo(() => etapas.filter((e) => e.pronto).length, [etapas]);
  const totalPendentes = etapas.length - totalConcluidas;

  const etapasFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return etapas.filter((e) => {
      if (filtro === "concluidas" && !e.pronto) return false;
      if (filtro === "pendentes" && e.pronto) return false;
      if (!termo) return true;
      const texto = [
        e.num,
        e.titulo,
        e.subtitulo,
        e.pilar,
        e.previewPapel,
        ...e.subtarefas.map((s) => `${s.rotulo} ${s.detalhe}`),
        ...e.dicas.map((d) => `${d.titulo} ${d.texto}`),
      ]
        .join(" ")
        .toLowerCase();
      return texto.includes(termo);
    });
  }, [etapas, filtro, busca]);

  function alternarDetalhe(num: string) {
    setAbertas((prev) => ({ ...prev, [num]: !prev[num] }));
  }

  return (
    <div className="space-y-5">
      {/* Barra de Filtros Pílula + Pesquisa Instantânea */}
      <div className="flex flex-col gap-3 rounded-3xl border border-zinc-200/70 bg-white p-3.5 shadow-[0_2px_20px_-4px_rgba(28,29,33,0.05)] sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#F5F4EF] p-1">
          {(
            [
              { id: "todas", label: `Todas (${etapas.length})` },
              { id: "pendentes", label: `Pendentes (${totalPendentes})` },
              { id: "concluidas", label: `Concluídas (${totalConcluidas})` },
            ] as const
          ).map((aba) => (
            <button
              key={aba.id}
              type="button"
              onClick={() => setFiltro(aba.id)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
                filtro === aba.id
                  ? "bg-[#1C1D21] text-white shadow-2xs"
                  : "text-zinc-600 hover:text-[#1C1D21]",
              )}
            >
              {aba.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-zinc-400"
            aria-hidden
          />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Pesquisar etapa, QR, IBAN, IA…"
            className="h-9 w-full rounded-full border border-zinc-200/80 bg-[#FAF9F5] pr-4 pl-9 text-xs text-[#1C1D21] placeholder:text-zinc-400 focus:border-[#1C1D21] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Grelha de Pastas Táteis */}
      {etapasFiltradas.length === 0 ? (
        <div className="rounded-3xl border border-zinc-200/70 bg-white px-6 py-12 text-center shadow-[0_2px_20px_-4px_rgba(28,29,33,0.05)]">
          <p className="text-sm font-semibold text-[#1C1D21]">Nenhuma etapa corresponde à pesquisa.</p>
          <p className="mt-1 text-xs text-zinc-500">
            Experimente limpar o filtro ou procurar por outro termo (ex.: &ldquo;turma&rdquo;, &ldquo;WhatsApp&rdquo;,
            &ldquo;certificado&rdquo;).
          </p>
          <button
            type="button"
            onClick={() => {
              setFiltro("todas");
              setBusca("");
            }}
            className="mt-4 inline-flex h-9 items-center rounded-full bg-[#1C1D21] px-4 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            Mostrar todas as etapas
          </button>
        </div>
      ) : (
        <div className="stagger-grid grid items-start gap-5 md:grid-cols-2">
          {etapasFiltradas.map((etapa) => {
            const eProxima = etapa.num === proximaEtapaNum && !etapa.pronto && !etapa.bloqueadoPlano;
            const aberta = Boolean(abertas[etapa.num]);
            const subtarefasFeitas = etapa.subtarefas.filter((s) => s.feito).length;
            const pctSub = Math.round((subtarefasFeitas / Math.max(1, etapa.subtarefas.length)) * 100);

            return (
              <PastaCaixa
                key={etapa.num}
                variante={eProxima ? "ouro" : "perola"}
                inativo={etapa.bloqueadoPlano}
                previewPapel={etapa.previewPapel}
              >
                <div className="space-y-4">
                  {/* Topo: número + pilar + badge de estado */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                          eProxima
                            ? "bg-[#1C1D21] text-[#FBD34D]"
                            : etapa.pronto
                              ? "bg-[#1C1D21] text-[#FBD34D]"
                              : "bg-[#EAE7DE] text-[#1C1D21]",
                        )}
                      >
                        {etapa.num}
                      </span>
                      <span
                        className={cn(
                          "text-[10px] font-bold tracking-wider uppercase",
                          eProxima ? "text-[#1C1D21]/75" : "text-zinc-500",
                        )}
                      >
                        {etapa.pilar}
                      </span>
                    </div>

                    {etapa.bloqueadoPlano ? (
                      <Badge cor="cinza">
                        <Lock className="size-3" aria-hidden /> {etapa.etiquetaPlano ?? "Sob upgrade"}
                      </Badge>
                    ) : etapa.pronto ? (
                      <Badge cor="verde">Concluída</Badge>
                    ) : eProxima ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#1C1D21] px-2.5 py-0.5 text-[11px] font-semibold text-[#FBD34D]">
                        <Sparkles className="size-3" aria-hidden /> Próximo passo
                      </span>
                    ) : (
                      <Badge cor="amarelo">
                        {subtarefasFeitas}/{etapa.subtarefas.length} prontas
                      </Badge>
                    )}
                  </div>

                  {/* Título e descrição curta */}
                  <div>
                    <h3 className="text-base font-bold tracking-tight text-[#1C1D21]">{etapa.titulo}</h3>
                    <p className={cn("mt-1 text-xs leading-relaxed", eProxima ? "text-[#1C1D21]/80" : "text-zinc-500")}>
                      {etapa.subtitulo}
                    </p>
                  </div>

                  {/* Barra de progresso da etapa */}
                  <div className="space-y-1.5">
                    <div
                      className={cn(
                        "h-1.5 w-full overflow-hidden rounded-full",
                        eProxima ? "bg-[#1C1D21]/15" : "bg-zinc-200/80",
                      )}
                    >
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          etapa.pronto ? "bg-emerald-600" : "bg-[#1C1D21]",
                        )}
                        style={{ width: `${Math.max(6, pctSub)}%` }}
                      />
                    </div>
                  </div>

                  {/* Checklist interativa de 3 marcos */}
                  <div
                    className={cn(
                      "divide-y rounded-2xl border p-1.5",
                      eProxima
                        ? "divide-[#1C1D21]/10 border-[#1C1D21]/15 bg-white/75"
                        : "divide-zinc-200/70 border-zinc-200/70 bg-white/90",
                    )}
                  >
                    {etapa.subtarefas.map((sub) => (
                      <Link
                        key={sub.rotulo}
                        href={sub.href}
                        className="group/sub flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-xs transition-colors hover:bg-[#FAF9F5]"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          {sub.feito ? (
                            <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden />
                          ) : (
                            <Circle className="size-4 shrink-0 text-zinc-300" aria-hidden />
                          )}
                          <span
                            className={cn(
                              "truncate font-medium",
                              sub.feito ? "text-[#1C1D21]" : "text-zinc-600",
                            )}
                          >
                            {sub.rotulo}
                          </span>
                        </div>
                        <span className="shrink-0 text-[11px] font-semibold text-zinc-500 group-hover/sub:text-[#1C1D21]">
                          {sub.detalhe}
                        </span>
                      </Link>
                    ))}
                  </div>

                  {/* Gaveta expansível: Passo a passo & Parâmetros */}
                  {aberta && (
                    <div
                      className={cn(
                        "space-y-3 rounded-2xl border p-3.5 text-xs",
                        eProxima
                          ? "border-[#1C1D21]/15 bg-white/85"
                          : "border-zinc-200/80 bg-white",
                      )}
                    >
                      {etapa.metricasExtras && etapa.metricasExtras.length > 0 && (
                        <div className="space-y-1.5 border-b border-dotted border-zinc-200 pb-3">
                          {etapa.metricasExtras.map((m) => (
                            <div key={m.rotulo} className="flex items-baseline">
                              <span className="text-zinc-500">{m.rotulo}</span>
                              <span className="leader-dots" />
                              <span className="font-bold text-[#1C1D21]">{m.valor}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="space-y-2.5">
                        {etapa.dicas.map((dica, i) => (
                          <div key={dica.titulo} className="flex gap-2.5 leading-relaxed text-zinc-600">
                            <span className="mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-full bg-[#F5F4EF] text-[10px] font-bold text-[#1C1D21]">
                              {i + 1}
                            </span>
                            <p>
                              <strong className="text-[#1C1D21]">{dica.titulo}:</strong> {dica.texto}
                            </p>
                          </div>
                        ))}
                      </div>

                      {etapa.acoesSecundarias.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 border-t border-dotted border-zinc-200 pt-3">
                          {etapa.acoesSecundarias.map((acao) => (
                            <Link
                              key={acao.href + acao.rotulo}
                              href={acao.href}
                              target={acao.externo ? "_blank" : undefined}
                              rel={acao.externo ? "noopener noreferrer" : undefined}
                              className="inline-flex h-7 items-center gap-1 rounded-full border border-zinc-200/90 bg-[#FAF9F5] px-2.5 text-[11px] font-semibold text-[#1C1D21] transition-colors hover:border-[#1C1D21]/30 hover:bg-white"
                            >
                              {acao.rotulo}
                              {acao.externo && <ExternalLink className="size-2.5 text-zinc-400" aria-hidden />}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Rodapé de ações do cartão-pasta */}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <Link
                      href={etapa.acaoPrincipal.href}
                      target={etapa.acaoPrincipal.externo ? "_blank" : undefined}
                      rel={etapa.acaoPrincipal.externo ? "noopener noreferrer" : undefined}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1C1D21] px-4 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-zinc-800"
                    >
                      {etapa.acaoPrincipal.rotulo}
                      {etapa.acaoPrincipal.externo ? (
                        <ExternalLink className="size-3 text-[#FBD34D]" aria-hidden />
                      ) : (
                        <ArrowUpRight className="size-3.5 text-[#FBD34D]" aria-hidden />
                      )}
                    </Link>

                    <button
                      type="button"
                      onClick={() => alternarDetalhe(etapa.num)}
                      className={cn(
                        "inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors",
                        eProxima
                          ? "bg-[#1C1D21]/10 text-[#1C1D21] hover:bg-[#1C1D21]/15"
                          : "bg-white/80 text-zinc-600 ring-1 ring-zinc-200/80 hover:bg-white hover:text-[#1C1D21]",
                      )}
                    >
                      {aberta ? (
                        <>
                          Ocultar guia <ChevronUp className="size-3.5" aria-hidden />
                        </>
                      ) : (
                        <>
                          Ver passo a passo <ChevronDown className="size-3.5" aria-hidden />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </PastaCaixa>
            );
          })}
        </div>
      )}
    </div>
  );
}
