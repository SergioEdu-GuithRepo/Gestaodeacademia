import Link from "next/link";
import { CalendarDays, Plus } from "lucide-react";
import { GrelhaProgressiva } from "@/components/lista-progressiva";
import { PastaCard } from "@/components/pasta-card";
import { Badge, Card, LinkButton, Vazio } from "@/components/ui";
import { exigir } from "@/lib/auth";
import { pode } from "@/lib/rbac";

export const metadata = { title: "Salas" };

export default async function SalasPage() {
  const { user, db } = await exigir("salas:ver");
  const editar = pode(user.perfil, "formacoes:editar");
  const agora = new Date();

  const salas = await db.sala.findMany({
    orderBy: [{ ativa: "desc" }, { nome: "asc" }],
    include: {
      _count: {
        select: {
          sessoes: { where: { estado: "AGENDADA", inicio: { gte: agora } } },
        },
      },
    },
  });

  const salasAtivas = salas.filter((s) => s.ativa).length;
  const capacidadeTotal = salas.filter((s) => s.ativa).reduce((acc, s) => acc + (s.capacidade ?? 0), 0);
  const totalSessoesAgendadas = salas.reduce((acc, s) => acc + s._count.sessoes, 0);
  const maxCap = Math.max(25, ...salas.map((s) => s.capacidade ?? 20));
  const pctAtivas = salas.length > 0 ? Math.round((salasAtivas * 100) / salas.length) : 0;

  return (
    <div className="space-y-6">
      {/* Cabeçalho Editorial */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
            Espaços Físicos & Lotação
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
            Salas & Laboratórios
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LinkButton href="/agenda?vista=sala" variante="secundario">
            <CalendarDays className="size-4" aria-hidden /> Calendário por sala
          </LinkButton>
          {editar && (
            <LinkButton href="/salas/nova">
              <Plus className="size-4 text-[#FBD34D]" aria-hidden /> Nova sala
            </LinkButton>
          )}
        </div>
      </div>

      {/* Layout Workspace com Pastas de Salas + Inspetor Lateral */}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_290px]">
        <div className="min-w-0">
          {salas.length === 0 ? (
            <Card>
              <Vazio>Ainda não há salas registadas.</Vazio>
            </Card>
          ) : (
            <GrelhaProgressiva
              passo={9}
              labelItem="salas"
              className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {salas.map((s, idx) => {
                const pctLotacao = s.capacidade ? Math.min(100, Math.round((s.capacidade * 100) / maxCap)) : 50;
                const destino = editar ? `/salas/${s.id}` : `/agenda?vista=sala&id=${s.id}`;

                return (
                  <PastaCard
                    key={s.id}
                    href={destino}
                    variante={idx === 0 && s.ativa ? "ouro" : "perola"}
                    inativo={!s.ativa}
                    etiquetaTopo="Espaço de Formação"
                    badgeDireita={s.ativa ? <Badge cor="verde">Ativa</Badge> : <Badge cor="cinza">Inativa</Badge>}
                    previewPapel={`${s._count.sessoes} aula(s) futura(s) agendada(s) neste espaço`}
                    titulo={s.nome}
                    subtitulo={s.capacidade ? `Lotação máxima: ${s.capacidade} lugares` : "Lotação livre"}
                    progressoPct={pctLotacao}
                    rodapeEsquerda={<span>Próximas aulas</span>}
                    rodapeDireita={`${s._count.sessoes} agendada(s)`}
                  />
                );
              })}
            </GrelhaProgressiva>
          )}
        </div>

        {/* Painel Inspetor Direito */}
        <aside className="space-y-4">
          <div className="rounded-3xl border border-zinc-200/70 bg-white p-5 shadow-[0_2px_20px_-4px_rgba(28,29,33,0.05)]">
            <div className="flex items-center justify-between border-b border-dotted border-zinc-200 pb-3">
              <h2 className="text-sm font-bold text-[#1C1D21]">Capacidade Instalada</h2>
              <span className="rounded-full bg-[#FAF9F5] px-2.5 py-0.5 text-[11px] font-semibold text-zinc-600">
                Info
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="rounded-2xl border border-zinc-200/70 bg-[#FAF9F5]/80 p-3.5">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Salas Operacionais</span>
                  <span className="font-semibold text-[#1C1D21]">{pctAtivas}%</span>
                </div>
                <div className="mt-1 text-xl font-bold tracking-tight text-[#1C1D21]">
                  {salasAtivas} <span className="text-xs font-normal text-zinc-400">de {salas.length}</span>
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/80">
                  <div className="h-full rounded-full bg-[#FBD34D]" style={{ width: `${Math.max(4, pctAtivas)}%` }} />
                </div>
              </div>

              <div className="rounded-2xl border border-zinc-200/70 bg-[#FAF9F5]/80 p-3.5">
                <div className="text-xs text-zinc-500">Lugares Disponíveis</div>
                <div className="mt-1 text-xl font-bold tracking-tight text-[#1C1D21]">{capacidadeTotal} lugares</div>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 border-t border-dotted border-zinc-200 pt-4 text-xs">
              <div className="font-bold text-[#1C1D21]">Propriedades</div>
              <div className="flex items-baseline">
                <span className="text-zinc-400">Sessões futuras</span>
                <span className="leader-dots" />
                <span className="font-semibold text-[#1C1D21]">{totalSessoesAgendadas}</span>
              </div>
              <div className="pt-2">
                <Link
                  href="/agenda?vista=sala"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1C1D21] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800"
                >
                  <CalendarDays className="size-3.5 text-[#FBD34D]" aria-hidden /> Abrir agenda de salas
                </Link>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
