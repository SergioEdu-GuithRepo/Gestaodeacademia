import Link from "next/link";
import { Filter, Plus } from "lucide-react";
import type { EstadoTurma, Prisma } from "@prisma/client";
import { GrelhaProgressiva } from "@/components/lista-progressiva";
import { PastaCard } from "@/components/pasta-card";
import { Button, Card, LinkButton, Select, Vazio } from "@/components/ui";
import { exigir } from "@/lib/auth";
import { formatDataHora } from "@/lib/datas";
import { pode } from "@/lib/rbac";
import { BadgeTurma, ESTADOS_TURMA } from "./rotulos";

export const metadata = { title: "Turmas" };

function iniciaisNome(nome: string) {
  const p = nome.trim().split(/\s+/).filter(Boolean);
  if (p.length === 0) return "FM";
  if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
  return `${p[0][0]}${p[p.length - 1][0]}`.toUpperCase();
}

export default async function TurmasPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string; formacao?: string }>;
}) {
  const { user, db } = await exigir("agenda:ver");
  const sp = await searchParams;
  const estado = sp.estado && sp.estado in ESTADOS_TURMA ? (sp.estado as EstadoTurma) : undefined;
  const where: Prisma.TurmaWhereInput = {
    ...(estado ? { estado } : { estado: { in: ["PLANEADA", "EM_CURSO"] } }),
    ...(sp.formacao ? { formacaoId: sp.formacao } : {}),
  };
  const agora = new Date();

  const [turmas, formacoes] = await Promise.all([
    db.turma.findMany({
      where,
      orderBy: [{ estado: "asc" }, { codigo: "asc" }],
      include: {
        formacao: { select: { nome: true } },
        _count: {
          select: {
            matriculas: { where: { estado: { not: "CANCELADA" } } },
            sessoes: { where: { estado: { not: "CANCELADA" } } },
          },
        },
        matriculas: {
          where: { estado: { not: "CANCELADA" } },
          orderBy: { createdAt: "desc" },
          take: 4,
          select: { formando: { select: { nome: true } } },
        },
        sessoes: {
          where: { estado: "AGENDADA", inicio: { gte: agora } },
          orderBy: { inicio: "asc" },
          take: 1,
          select: { inicio: true, sala: { select: { nome: true } } },
        },
      },
    }),
    db.formacao.findMany({ where: { ativa: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
  ]);

  const totalPlaneadas = turmas.filter((t) => t.estado === "PLANEADA").length;
  const totalEmCurso = turmas.filter((t) => t.estado === "EM_CURSO").length;
  const totalInscritos = turmas.reduce((acc, t) => acc + t._count.matriculas, 0);
  const totalVagas = turmas.reduce((acc, t) => acc + (t.vagas ?? 0), 0);
  const pctOcupacaoGlobal = totalVagas > 0 ? Math.min(100, Math.round((totalInscritos * 100) / totalVagas)) : 0;

  return (
    <div className="space-y-6">
      {/* Cabeçalho Editorial */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
            Edições, Vagas & Pastas de Turma
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1C1D21] sm:text-3xl">
            Turmas
          </h1>
        </div>
        {pode(user.perfil, "agenda:editar") && (
          <LinkButton href="/turmas/nova">
            <Plus className="size-4 text-[#FBD34D]" aria-hidden /> Nova turma
          </LinkButton>
        )}
      </div>

      {/* Layout Workspace com Pastas + Inspetor Lateral (Kintsugi + Drive) */}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_290px]">
        <div className="min-w-0 space-y-6">
          {/* Filtros */}
          <Card className="p-4">
            <form className="flex flex-wrap items-end gap-3" method="get">
              <div className="min-w-44 flex-1 sm:flex-none">
                <label className="mb-1 block text-xs font-medium text-zinc-500" htmlFor="estado">
                  Estado
                </label>
                <Select id="estado" name="estado" defaultValue={estado ?? ""}>
                  <option value="">Ativas (planeadas e em curso)</option>
                  {Object.entries(ESTADOS_TURMA).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="min-w-52 flex-1 sm:flex-none">
                <label className="mb-1 block text-xs font-medium text-zinc-500" htmlFor="formacao">
                  Formação
                </label>
                <Select id="formacao" name="formacao" defaultValue={sp.formacao ?? ""}>
                  <option value="">Todas</option>
                  {formacoes.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.nome}
                    </option>
                  ))}
                </Select>
              </div>
              <Button type="submit" variante="secundario">
                <Filter className="size-3.5" aria-hidden /> Filtrar
              </Button>
              {(estado || sp.formacao) && (
                <LinkButton href="/turmas" variante="fantasma">
                  Limpar
                </LinkButton>
              )}
            </form>
          </Card>

          {/* Grelha de Pastas de Turma com Avatares dos Formandos */}
          {turmas.length === 0 ? (
            <Card>
              <Vazio>Nenhuma turma encontrada.</Vazio>
            </Card>
          ) : (
            <GrelhaProgressiva
              passo={9}
              labelItem="turmas"
              className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {turmas.map((t, idx) => {
                const inscritos = t._count.matriculas;
                const vagas = t.vagas ?? 0;
                const pctOcupacao = vagas > 0 ? Math.min(100, Math.round((inscritos / vagas) * 100)) : undefined;
                const proxima = t.sessoes[0];
                const preview = proxima
                  ? `Próx. aula: ${formatDataHora(proxima.inicio)}${proxima.sala ? ` · ${proxima.sala.nome}` : ""}`
                  : `${t._count.sessoes} sessão(ões) planeadas`;
                const avatares = t.matriculas.map((m) => iniciaisNome(m.formando.nome));
                const destaque =
                  t.estado === "EM_CURSO" || (totalEmCurso === 0 && idx === 0 && t.estado === "PLANEADA");

                return (
                  <PastaCard
                    key={t.id}
                    href={`/turmas/${t.id}`}
                    variante={destaque ? "ouro" : "perola"}
                    inativo={t.estado === "CANCELADA"}
                    etiquetaTopo={t.codigo}
                    badgeDireita={<BadgeTurma estado={t.estado} />}
                    previewPapel={preview}
                    avatares={avatares}
                    totalAvatares={inscritos}
                    rotuloAvatares={inscritos > 0 ? "Formandos inscritos" : undefined}
                    titulo={t.formacao.nome}
                    subtitulo={
                      inscritos === 0
                        ? "Sem formandos inscritos ainda"
                        : `${inscritos}${vagas > 0 ? ` de ${vagas}` : ""} inscrito(s) · ${t._count.sessoes} aula(s)`
                    }
                    progressoPct={pctOcupacao}
                    rodapeEsquerda={vagas > 0 ? <span>Ocupação da turma</span> : <span>{t._count.sessoes} sessões</span>}
                    rodapeDireita={vagas > 0 ? `${pctOcupacao}%` : "Abrir →"}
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
              <h2 className="text-sm font-bold text-[#1C1D21]">Resumo das Turmas</h2>
              <span className="rounded-full bg-[#FAF9F5] px-2.5 py-0.5 text-[11px] font-semibold text-zinc-600">
                Info
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="rounded-2xl border border-zinc-200/70 bg-[#FAF9F5]/80 p-3.5">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Formandos Inscritos</span>
                  {totalVagas > 0 && <span className="font-semibold text-[#1C1D21]">{pctOcupacaoGlobal}%</span>}
                </div>
                <div className="mt-1 text-xl font-bold tracking-tight text-[#1C1D21]">
                  {totalInscritos}
                  {totalVagas > 0 && <span className="text-xs font-normal text-zinc-400"> / {totalVagas} vagas</span>}
                </div>
                {totalVagas > 0 && (
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/80">
                    <div
                      className="h-full rounded-full bg-[#1C1D21]"
                      style={{ width: `${Math.max(4, pctOcupacaoGlobal)}%` }}
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl border border-zinc-200/70 bg-[#FBD34D]/25 p-3">
                  <div className="text-[11px] font-medium text-zinc-600">Em Curso</div>
                  <div className="mt-0.5 text-lg font-extrabold text-[#1C1D21]">{totalEmCurso}</div>
                </div>
                <div className="rounded-2xl border border-zinc-200/70 bg-[#FAF9F5] p-3">
                  <div className="text-[11px] font-medium text-zinc-500">Planeadas</div>
                  <div className="mt-0.5 text-lg font-extrabold text-[#1C1D21]">{totalPlaneadas}</div>
                </div>
              </div>
            </div>

            {/* Propriedades */}
            <div className="mt-5 space-y-2.5 border-t border-dotted border-zinc-200 pt-4 text-xs">
              <div className="font-bold text-[#1C1D21]">Propriedades</div>
              <div className="flex items-baseline">
                <span className="text-zinc-400">Turmas listadas</span>
                <span className="leader-dots" />
                <span className="font-semibold text-[#1C1D21]">{turmas.length}</span>
              </div>
              <div className="flex items-baseline">
                <span className="text-zinc-400">Matrículas ativas</span>
                <span className="leader-dots" />
                <span className="font-semibold text-emerald-700">{totalInscritos}</span>
              </div>
            </div>

            {/* Etiquetas rápidas */}
            <div className="mt-5 space-y-2 border-t border-dotted border-zinc-200 pt-4">
              <div className="text-xs font-bold text-[#1C1D21]">Filtrar por estado</div>
              <div className="flex flex-wrap gap-1.5">
                <Link
                  href="/turmas"
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    !estado ? "bg-[#1C1D21] text-[#FBD34D]" : "bg-[#FAF9F5] text-zinc-600 hover:bg-zinc-200/70"
                  }`}
                >
                  • Ativas
                </Link>
                <Link
                  href="/turmas?estado=EM_CURSO"
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    estado === "EM_CURSO"
                      ? "bg-[#FBD34D] text-[#1C1D21]"
                      : "bg-[#FBD34D]/35 text-[#1C1D21] hover:bg-[#FBD34D]/60"
                  }`}
                >
                  • Em curso
                </Link>
                <Link
                  href="/turmas?estado=PLANEADA"
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    estado === "PLANEADA"
                      ? "bg-amber-200 text-amber-950"
                      : "bg-amber-100/70 text-amber-900 hover:bg-amber-200/70"
                  }`}
                >
                  • Planeadas
                </Link>
                <Link
                  href="/turmas?estado=CONCLUIDA"
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    estado === "CONCLUIDA"
                      ? "bg-[#E7F4E8] text-[#1E6332] ring-1 ring-emerald-300"
                      : "bg-[#E7F4E8]/70 text-[#1E6332] hover:bg-[#E7F4E8]"
                  }`}
                >
                  • Concluídas
                </Link>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
