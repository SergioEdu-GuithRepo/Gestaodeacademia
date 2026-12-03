import Link from "next/link";
import { Filter, Plus } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { GrelhaProgressiva } from "@/components/lista-progressiva";
import { PastaCard } from "@/components/pasta-card";
import { Badge, Button, Card, LinkButton, Select, Vazio } from "@/components/ui";
import { exigir } from "@/lib/auth";
import { NOMES_CATEGORIA } from "@/lib/catalogo";
import { formatKz } from "@/lib/money";
import { pode } from "@/lib/rbac";

export const metadata = { title: "Formações" };

type SP = Promise<Record<string, string | string[] | undefined>>;

function param(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

export default async function FormacoesPage({ searchParams }: { searchParams: SP }) {
  const { user, db } = await exigir("formacoes:ver");
  const editar = pode(user.perfil, "formacoes:editar");
  const sp = await searchParams;
  const estado = param(sp.estado);
  const categoria = param(sp.categoria);

  const where: Prisma.FormacaoWhereInput = {};
  if (estado === "ativas") where.ativa = true;
  if (estado === "inativas") where.ativa = false;
  if (categoria === "COMPORTAMENTAL" || categoria === "TECNICA") where.categoria = categoria;

  const formacoes = await db.formacao.findMany({
    where,
    orderBy: [{ ativa: "desc" }, { nome: "asc" }],
    include: { _count: { select: { turmas: true } } },
  });
  const filtrado = estado !== "" || categoria !== "";

  const totalAtivas = formacoes.filter((f) => f.ativa).length;
  const totalTecnicas = formacoes.filter((f) => f.categoria === "TECNICA").length;
  const totalComportamentais = formacoes.filter((f) => f.categoria === "COMPORTAMENTAL").length;
  const totalTurmas = formacoes.reduce((s, f) => s + f._count.turmas, 0);
  const precoMedio =
    formacoes.length > 0 ? formacoes.reduce((s, f) => s + f.preco, 0n) / BigInt(formacoes.length) : 0n;
  const pctAtivas = formacoes.length > 0 ? Math.round((totalAtivas * 100) / formacoes.length) : 0;
  const pctTecnicas = formacoes.length > 0 ? Math.round((totalTecnicas * 100) / formacoes.length) : 0;

  return (
    <div className="space-y-6">
      {/* Cabeçalho limpo estilo workspace */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
            Catálogo do Centro · Pastas de Cursos
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1C1D21] sm:text-3xl">
            Formações
          </h1>
        </div>
        {editar && (
          <LinkButton href="/formacoes/nova">
            <Plus className="size-4 text-[#FBD34D]" aria-hidden /> Nova formação
          </LinkButton>
        )}
      </div>

      {/* Layout Workspace + Inspetor Lateral Direito (Referência Kintsugi) */}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_290px]">
        <div className="min-w-0 space-y-6">
          {/* Barra de Filtros Compacta */}
          <Card className="p-4">
            <form method="get" className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">
              <label className="space-y-1 text-sm">
                <span className="block text-xs font-medium text-zinc-500">Estado</span>
                <Select name="estado" defaultValue={estado} className="sm:w-40">
                  <option value="">Todas</option>
                  <option value="ativas">Ativas</option>
                  <option value="inativas">Inativas</option>
                </Select>
              </label>
              <label className="space-y-1 text-sm">
                <span className="block text-xs font-medium text-zinc-500">Categoria</span>
                <Select name="categoria" defaultValue={categoria} className="sm:w-48">
                  <option value="">Todas</option>
                  <option value="COMPORTAMENTAL">Comportamental</option>
                  <option value="TECNICA">Técnica</option>
                </Select>
              </label>
              <div className="col-span-2 flex gap-2">
                <Button type="submit" variante="secundario" className="flex-1 sm:flex-none">
                  <Filter className="size-3.5" aria-hidden /> Filtrar
                </Button>
                {filtrado && (
                  <LinkButton href="/formacoes" variante="fantasma">
                    Limpar
                  </LinkButton>
                )}
              </div>
            </form>
          </Card>

          {/* Grelha de Pastas de Formação */}
          {formacoes.length === 0 ? (
            <Card>
              <Vazio>
                {filtrado ? "Nenhuma formação corresponde aos filtros." : "Ainda não há formações no catálogo."}
              </Vazio>
            </Card>
          ) : (
            <GrelhaProgressiva
              passo={9}
              labelItem="formações"
              className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {formacoes.map((f, idx) => (
                <PastaCard
                  key={f.id}
                  href={`/formacoes/${f.id}`}
                  variante={idx === 0 && f.ativa && !filtrado ? "ouro" : "perola"}
                  inativo={!f.ativa}
                  etiquetaTopo={NOMES_CATEGORIA[f.categoria]}
                  badgeDireita={f.ativa ? <Badge cor="verde">Ativa</Badge> : <Badge cor="cinza">Inativa</Badge>}
                  previewPapel={f.descricao || `${f.cargaHoraria} horas · ${f._count.turmas} turma(s) associada(s)`}
                  titulo={f.nome}
                  subtitulo={`${f._count.turmas} ${f._count.turmas === 1 ? "turma" : "turmas"} · ${f.cargaHoraria} h`}
                  rodapeEsquerda={<span>Preço base</span>}
                  rodapeDireita={formatKz(f.preco)}
                />
              ))}
            </GrelhaProgressiva>
          )}
        </div>

        {/* Painel Inspetor Direito ("Info") */}
        <aside className="space-y-4">
          <div className="rounded-3xl border border-zinc-200/70 bg-white p-5 shadow-[0_2px_20px_-4px_rgba(28,29,33,0.05)]">
            <div className="flex items-center justify-between border-b border-dotted border-zinc-200 pb-3">
              <h2 className="text-sm font-bold text-[#1C1D21]">Resumo do Catálogo</h2>
              <span className="rounded-full bg-[#FAF9F5] px-2.5 py-0.5 text-[11px] font-semibold text-zinc-600">
                Info
              </span>
            </div>

            {/* Mini cartões com barra de progresso */}
            <div className="mt-4 space-y-3">
              <div className="rounded-2xl border border-zinc-200/70 bg-[#FAF9F5]/80 p-3.5">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Formações Ativas</span>
                  <span className="font-semibold text-[#1C1D21]">{pctAtivas}%</span>
                </div>
                <div className="mt-1 text-xl font-bold tracking-tight text-[#1C1D21]">
                  {totalAtivas} <span className="text-xs font-normal text-zinc-400">de {formacoes.length}</span>
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/80">
                  <div className="h-full rounded-full bg-[#FBD34D]" style={{ width: `${Math.max(4, pctAtivas)}%` }} />
                </div>
              </div>

              <div className="rounded-2xl border border-zinc-200/70 bg-[#FAF9F5]/80 p-3.5">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Técnicas / Comportamentais</span>
                  <span className="font-semibold text-[#1C1D21]">
                    {totalTecnicas} / {totalComportamentais}
                  </span>
                </div>
                <div className="mt-2.5 flex h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/80">
                  <div className="h-full bg-[#1C1D21]" style={{ width: `${pctTecnicas}%` }} />
                  <div className="h-full bg-emerald-500" style={{ width: `${100 - pctTecnicas}%` }} />
                </div>
              </div>
            </div>

            {/* Propriedades */}
            <div className="mt-5 space-y-2.5 border-t border-dotted border-zinc-200 pt-4 text-xs">
              <div className="font-bold text-[#1C1D21]">Propriedades</div>
              <div className="flex items-baseline">
                <span className="text-zinc-400">Cursos listados</span>
                <span className="leader-dots" />
                <span className="font-semibold text-[#1C1D21]">{formacoes.length}</span>
              </div>
              <div className="flex items-baseline">
                <span className="text-zinc-400">Turmas vinculadas</span>
                <span className="leader-dots" />
                <span className="font-semibold text-[#1C1D21]">{totalTurmas}</span>
              </div>
              <div className="flex items-baseline">
                <span className="text-zinc-400">Preço médio</span>
                <span className="leader-dots" />
                <span className="font-semibold text-[#1C1D21]">{formatKz(precoMedio)}</span>
              </div>
            </div>

            {/* Etiquetas rápidas */}
            <div className="mt-5 space-y-2 border-t border-dotted border-zinc-200 pt-4">
              <div className="text-xs font-bold text-[#1C1D21]">Etiquetas rápidas</div>
              <div className="flex flex-wrap gap-1.5">
                <Link
                  href="/formacoes"
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    !filtrado ? "bg-[#1C1D21] text-[#FBD34D]" : "bg-[#FAF9F5] text-zinc-600 hover:bg-zinc-200/70"
                  }`}
                >
                  • Todas
                </Link>
                <Link
                  href="/formacoes?estado=ativas"
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    estado === "ativas"
                      ? "bg-[#E7F4E8] text-[#1E6332] ring-1 ring-emerald-300"
                      : "bg-[#E7F4E8]/70 text-[#1E6332] hover:bg-[#E7F4E8]"
                  }`}
                >
                  • Ativas
                </Link>
                <Link
                  href="/formacoes?categoria=TECNICA"
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    categoria === "TECNICA"
                      ? "bg-[#FBD34D] text-[#1C1D21]"
                      : "bg-[#FBD34D]/35 text-[#1C1D21] hover:bg-[#FBD34D]/60"
                  }`}
                >
                  • Técnica
                </Link>
                <Link
                  href="/formacoes?categoria=COMPORTAMENTAL"
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    categoria === "COMPORTAMENTAL"
                      ? "bg-amber-200 text-amber-950"
                      : "bg-amber-100/70 text-amber-900 hover:bg-amber-200/70"
                  }`}
                >
                  • Comportamental
                </Link>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
