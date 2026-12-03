import Link from "next/link";
import { Filter, Layers, Plus, Star } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { GrelhaProgressiva } from "@/components/lista-progressiva";
import { PastaCard } from "@/components/pasta-card";
import { Badge, Button, Card, CardHeader, Input, LinkButton, Select, Vazio } from "@/components/ui";
import { exigir } from "@/lib/auth";
import { formatNota, mediasAvaliacoes } from "@/lib/avaliacoes";
import { formatKz } from "@/lib/money";
import { pode } from "@/lib/rbac";
import { criarArea, criarCompetencia } from "./actions";
import { carregarAreasCompetencias } from "./dados";
import { AreaForm, CompetenciaForm } from "./forms";

export const metadata = { title: "Formadores" };

type SP = Promise<Record<string, string | string[] | undefined>>;

function param(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

function iniciais(nome: string) {
  const p = nome.trim().split(/\s+/).filter(Boolean);
  if (p.length === 0) return "FM";
  if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
  return `${p[0][0]}${p[p.length - 1][0]}`.toUpperCase();
}

export default async function FormadoresPage({ searchParams }: { searchParams: SP }) {
  const { user, db } = await exigir("formadores:ver");
  const editar = pode(user.perfil, "formadores:editar");
  const sp = await searchParams;
  const q = param(sp.q);
  const area = param(sp.area);
  const competencia = param(sp.competencia);
  const estado = param(sp.estado);

  const where: Prisma.FormadorWhereInput = {};
  if (q) where.nome = { contains: q, mode: "insensitive" };
  if (area) where.areas = { some: { id: area } };
  if (competencia) where.competencias = { some: { id: competencia } };
  if (estado === "ativos") where.ativo = true;
  if (estado === "inativos") where.ativo = false;

  const [formadores, { areas, grupos }] = await Promise.all([
    db.formador.findMany({
      where,
      orderBy: [{ ativo: "desc" }, { nome: "asc" }],
      include: {
        areas: { select: { id: true, nome: true }, orderBy: { nome: "asc" } },
        competencias: { select: { id: true, nome: true }, orderBy: { nome: "asc" } },
        _count: { select: { sessoes: { where: { estado: { not: "CANCELADA" } } } } },
        avaliacoes: {
          select: {
            dominioConteudo: true,
            eticaProfissional: true,
            cumprimentoHorarios: true,
            enquadramentoExercicios: true,
            capacidadeMotivar: true,
          },
        },
      },
    }),
    carregarAreasCompetencias(db),
  ]);
  const filtrado = q !== "" || area !== "" || competencia !== "" || estado !== "";

  const totalAtivos = formadores.filter((f) => f.ativo).length;
  const totalCompetencias = grupos.reduce((acc, g) => acc + g.competencias.length, 0);
  const todasAvaliacoes = formadores.flatMap((f) => f.avaliacoes);
  const mediaEquipa = mediasAvaliacoes(todasAvaliacoes);
  const pctAtivos = formadores.length > 0 ? Math.round((totalAtivos * 100) / formadores.length) : 0;

  return (
    <div className="space-y-6">
      {/* Cabeçalho Editorial */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
            Equipa Pedagógica · Pastas de Formadores
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">Corpo Docente</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="#areas-competencias"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-zinc-800 shadow-2xs ring-1 ring-zinc-200/80 transition-colors hover:bg-zinc-50"
          >
            <Layers className="size-3.5 text-zinc-500" aria-hidden /> Áreas e competências
          </a>
          {editar && (
            <LinkButton href="/formadores/novo">
              <Plus className="size-4 text-[#FBD34D]" aria-hidden /> Novo formador
            </LinkButton>
          )}
        </div>
      </div>

      {/* Layout Workspace com Pastas de Formadores + Inspetor Lateral Direito */}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_290px]">
        <div className="min-w-0 space-y-6">
          {/* Filtros de Pesquisa */}
          <Card className="p-4 sm:p-5">
            <form method="get" className="grid grid-cols-2 gap-3 lg:grid-cols-[1fr_11rem_12rem_9rem_auto] lg:items-end">
              <label className="col-span-2 space-y-1 text-sm lg:col-span-1">
                <span className="block text-xs font-medium text-zinc-500">Pesquisar formador</span>
                <Input type="search" name="q" defaultValue={q} placeholder="Nome do formador…" />
              </label>
              <label className="space-y-1 text-sm">
                <span className="block text-xs font-medium text-zinc-500">Área</span>
                <Select name="area" defaultValue={area}>
                  <option value="">Todas</option>
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nome}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="space-y-1 text-sm">
                <span className="block text-xs font-medium text-zinc-500">Competência</span>
                <Select name="competencia" defaultValue={competencia}>
                  <option value="">Todas</option>
                  {grupos.map((g) => (
                    <optgroup key={g.area} label={g.area}>
                      {g.competencias.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nome}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Select>
              </label>
              <label className="space-y-1 text-sm">
                <span className="block text-xs font-medium text-zinc-500">Estado</span>
                <Select name="estado" defaultValue={estado}>
                  <option value="">Todos</option>
                  <option value="ativos">Ativos</option>
                  <option value="inativos">Inativos</option>
                </Select>
              </label>
              <div className="col-span-2 flex gap-2 self-end lg:col-span-1">
                <Button type="submit" variante="secundario" className="flex-1">
                  <Filter className="size-3.5" aria-hidden /> Filtrar
                </Button>
                {filtrado && (
                  <LinkButton href="/formadores" variante="fantasma">
                    Limpar
                  </LinkButton>
                )}
              </div>
            </form>
          </Card>

          {/* Grelha de Pastas de Formadores */}
          {formadores.length === 0 ? (
            <Card>
              <Vazio>
                {filtrado ? "Nenhum formador corresponde aos filtros." : "Ainda não há formadores registados."}
              </Vazio>
            </Card>
          ) : (
            <GrelhaProgressiva
              passo={9}
              labelItem="formadores"
              className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {formadores.map((f, idx) => {
                const m = mediasAvaliacoes(f.avaliacoes);
                const pctNota = m.geral !== null ? Math.min(100, Math.round((m.geral / 5) * 100)) : undefined;
                const listaComp = f.competencias.map((c) => c.nome).join(" · ");
                const listaAreas = f.areas.map((a) => a.nome).join(" · ") || "Sem área atribuída";
                const taxaBase = f.precoHoraTecnica ?? f.precoHoraComportamental;

                return (
                  <PastaCard
                    key={f.id}
                    href={`/formadores/${f.id}`}
                    variante={idx === 0 && f.ativo && !filtrado ? "ouro" : "perola"}
                    inativo={!f.ativo}
                    etiquetaTopo={f.ativo ? "Docente Ativo" : "Inativo"}
                    badgeDireita={
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-[#1C1D21] shadow-2xs">
                        <Star
                          className={`size-3 ${m.geral !== null ? "fill-[#FBD34D] text-[#E5A900]" : "text-zinc-300"}`}
                          aria-hidden
                        />
                        {m.geral !== null ? formatNota(m.geral) : "—"}
                      </span>
                    }
                    previewPapel={listaComp || `${f._count.sessoes} aula(s) atribuídas · ${listaAreas}`}
                    avatares={[iniciais(f.nome)]}
                    titulo={f.nome}
                    subtitulo={`${listaAreas} · ${f._count.sessoes} aula(s)`}
                    progressoPct={pctNota}
                    rodapeEsquerda={
                      <span>{m.total > 0 ? `${m.total} avaliação(ões)` : "Sem avaliações"}</span>
                    }
                    rodapeDireita={taxaBase ? `${formatKz(taxaBase)}/h` : "Ver ficha →"}
                  />
                );
              })}
            </GrelhaProgressiva>
          )}
        </div>

        {/* Painel Inspetor Direito ("Info") */}
        <aside className="space-y-4">
          <div className="rounded-3xl border border-zinc-200/70 bg-white p-5 shadow-[0_2px_20px_-4px_rgba(28,29,33,0.05)]">
            <div className="flex items-center justify-between border-b border-dotted border-zinc-200 pb-3">
              <h2 className="text-sm font-bold text-[#1C1D21]">Resumo Docente</h2>
              <span className="rounded-full bg-[#FAF9F5] px-2.5 py-0.5 text-[11px] font-semibold text-zinc-600">
                Info
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="rounded-2xl border border-zinc-200/70 bg-[#FAF9F5]/80 p-3.5">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Formadores Ativos</span>
                  <span className="font-semibold text-[#1C1D21]">{pctAtivos}%</span>
                </div>
                <div className="mt-1 text-xl font-bold tracking-tight text-[#1C1D21]">
                  {totalAtivos} <span className="text-xs font-normal text-zinc-400">de {formadores.length}</span>
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/80">
                  <div className="h-full rounded-full bg-[#FBD34D]" style={{ width: `${Math.max(4, pctAtivos)}%` }} />
                </div>
              </div>

              <div className="rounded-2xl border border-zinc-200/70 bg-[#1C1D21] p-3.5 text-white">
                <div className="text-[11px] font-medium text-zinc-400">Avaliação Média da Equipa</div>
                <div className="mt-1 flex items-center gap-1.5 text-lg font-extrabold text-[#FBD34D]">
                  <Star className="size-4 fill-current" aria-hidden />
                  {mediaEquipa.geral !== null ? `${formatNota(mediaEquipa.geral)} / 5` : "Sem notas"}
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-300">{todasAvaliacoes.length} avaliação(ões)</div>
              </div>
            </div>

            {/* Propriedades */}
            <div className="mt-5 space-y-2.5 border-t border-dotted border-zinc-200 pt-4 text-xs">
              <div className="font-bold text-[#1C1D21]">Propriedades</div>
              <div className="flex items-baseline">
                <span className="text-zinc-400">Áreas de domínio</span>
                <span className="leader-dots" />
                <span className="font-semibold text-[#1C1D21]">{areas.length}</span>
              </div>
              <div className="flex items-baseline">
                <span className="text-zinc-400">Competências</span>
                <span className="leader-dots" />
                <span className="font-semibold text-[#1C1D21]">{totalCompetencias}</span>
              </div>
            </div>

            {/* Etiquetas rápidas por Área */}
            {areas.length > 0 && (
              <div className="mt-5 space-y-2 border-t border-dotted border-zinc-200 pt-4">
                <div className="text-xs font-bold text-[#1C1D21]">Filtrar por área</div>
                <div className="flex flex-wrap gap-1.5">
                  <Link
                    href="/formadores"
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                      !area ? "bg-[#1C1D21] text-[#FBD34D]" : "bg-[#FAF9F5] text-zinc-600 hover:bg-zinc-200/70"
                    }`}
                  >
                    • Todas
                  </Link>
                  {areas.slice(0, 6).map((a) => (
                    <Link
                      key={a.id}
                      href={`/formadores?area=${a.id}`}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                        area === a.id
                          ? "bg-[#FBD34D] text-[#1C1D21]"
                          : "bg-[#FAF9F5] text-zinc-700 hover:bg-[#FBD34D]/40"
                      }`}
                    >
                      • {a.nome}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Secção de Áreas e Competências */}
      <Card id="areas-competencias" className="scroll-mt-20">
        <CardHeader
          titulo="Áreas e Competências"
          descricao="Taxonomia usada para classificar e pesquisar o corpo docente por especialidade."
        />
        <div className="space-y-5 p-6">
          {grupos.length === 0 && areas.length === 0 ? (
            <p className="text-sm text-zinc-400">Ainda não há áreas nem competências definidas.</p>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {areas.map((a) => {
                const g = grupos.find((x) => x.area === a.nome);
                return (
                  <div key={a.id} className="rounded-2xl bg-[#FAF9F5] p-4 ring-1 ring-zinc-200/70">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-bold text-zinc-900">{a.nome}</div>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-zinc-500 ring-1 ring-zinc-200">
                        {g?.competencias.length ?? 0} comp.
                      </span>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {g && g.competencias.length > 0 ? (
                        g.competencias.map((c) => (
                          <span
                            key={c.id}
                            className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 ring-1 ring-zinc-200/80"
                          >
                            {c.nome}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-zinc-400">Sem competências associadas</span>
                      )}
                    </div>
                  </div>
                );
              })}
              {grupos
                .filter((g) => g.area === "Sem área" && !areas.some((a) => a.nome === "Sem área"))
                .map((g) => (
                  <div key="sem-area" className="rounded-2xl bg-[#FAF9F5] p-4 ring-1 ring-zinc-200/70">
                    <div className="text-sm font-bold text-zinc-900">Sem área</div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {g.competencias.map((c) => (
                        <span
                          key={c.id}
                          className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 ring-1 ring-zinc-200/80"
                        >
                          {c.nome}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          )}
          {editar && (
            <div className="grid gap-4 border-t border-zinc-100 pt-5 lg:grid-cols-[1fr_2fr]">
              <AreaForm acao={criarArea} />
              <CompetenciaForm acao={criarCompetencia} areas={areas} />
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
