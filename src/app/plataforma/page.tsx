import {
  AlertTriangle,
  Building2,
  Crown,
  LogOut,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";
import { GrelhaProgressiva } from "@/components/lista-progressiva";
import { LoginShowcase } from "@/components/login-showcase";
import { PastaCard } from "@/components/pasta-card";
import { Alerta, Badge, Button, Card, CardHeader } from "@/components/ui";
import { urlBase } from "@/lib/configuracoes";
import { formatData } from "@/lib/datas";
import { prisma } from "@/lib/db";
import { temEvolutionGlobal } from "@/lib/mensagens/config";
import { formatKz } from "@/lib/money";
import {
  CORES_ESTADO_SUBSCRICAO,
  NOMES_ESTADO_SUBSCRICAO,
  NOMES_PLANO,
  calcularMrrPlataforma,
  resumirSubscricao,
} from "@/lib/planos";
import { autenticadoSuperAdmin } from "@/lib/superadmin";
import { criarCentro, entrarSuperAdmin, sairSuperAdmin } from "./actions";
import { LoginSuperAdminForm, NovoCentroForm } from "./forms";

export const metadata = { title: "Painel da Plataforma (Super-Admin)" };

export default async function PlataformaPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const autenticado = await autenticadoSuperAdmin();
  const { erro } = await searchParams;

  if (!autenticado) {
    return (
      <main className="grid min-h-dvh bg-[#F5F4EF] p-4 sm:p-6 lg:grid-cols-[1.12fr_0.88fr] lg:gap-8 lg:p-6">
        <div className="order-2 lg:order-1">
          <LoginShowcase />
        </div>

        <div className="order-1 flex items-center justify-center py-8 lg:order-2 lg:py-0">
          <div className="anim-enter w-full max-w-sm space-y-6">
            <div className="text-center">
              <div className="mx-auto mb-3.5 flex size-13 items-center justify-center rounded-2xl bg-[#1C1D21] text-[#FBD34D] shadow-sm">
                <ShieldCheck className="size-6" aria-hidden />
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-[#1C1D21]">Painel Super-Admin</h1>
            </div>

            <Card>
              <LoginSuperAdminForm acao={entrarSuperAdmin} />
            </Card>
          </div>
        </div>
      </main>
    );
  }

  const h = await headers();
  const baseApp =
    urlBase(process.env.APP_URL, h.get("x-forwarded-host") ?? h.get("host"), h.get("x-forwarded-proto")) ||
    "http://localhost:3100";
  const temGlobal = temEvolutionGlobal();

  const centros = await prisma.tenant.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      utilizadores: {
        select: { ativo: true },
      },
      _count: {
        select: {
          turmas: true,
          formandos: true,
          matriculas: true,
        },
      },
      turmas: {
        where: { estado: { in: ["PLANEADA", "EM_CURSO"] } },
        select: { id: true },
      },
    },
  });

  const agora = new Date();
  const totalFormandos = centros.reduce((s, c) => s + c._count.formandos, 0);
  const totalMatriculas = centros.reduce((s, c) => s + c._count.matriculas, 0);
  const totalTurmas = centros.reduce((s, c) => s + c._count.turmas, 0);
  const financeiro = calcularMrrPlataforma(centros, agora);

  return (
    <div className="min-h-dvh bg-[#F5F4EF]">
      <header className="border-b border-zinc-200/70 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-[#1C1D21] text-[#FBD34D] shadow-2xs">
              <ShieldCheck className="size-5" aria-hidden />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-[#1C1D21]">
                Painel Super-Admin · Planos &amp; Centros
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-full border border-zinc-200/90 bg-white px-4 text-xs font-medium text-[#1C1D21] shadow-2xs transition-colors hover:bg-zinc-50"
            >
              Login de Centro
            </Link>
            <form action={sairSuperAdmin}>
              <Button type="submit" variante="fantasma">
                <LogOut className="size-4" aria-hidden /> Terminar sessão
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="pagina-enter mx-auto max-w-[1400px] space-y-6 px-4 py-8 sm:px-8">
        {erro && <Alerta>{erro}</Alerta>}

        {/* KPIs Executivos SaaS (MRR, ARR, Centros Ativos e Alertas de Renovação) */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-500">MRR (Receita Mensal Ativa)</span>
              <span className="flex size-9 items-center justify-center rounded-full bg-[#1C1D21] text-[#FBD34D]">
                <TrendingUp className="size-4" aria-hidden />
              </span>
            </div>
            <div className="mt-3 text-2xl font-extrabold tracking-tight text-[#1C1D21]">
              {formatKz(financeiro.mrrCentimos)}
            </div>
            <div className="mt-1 text-xs text-zinc-500">
              ARR estimado: <strong className="text-zinc-800">{formatKz(financeiro.arrCentimos)}/ano</strong>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-500">Centros por Subscrição</span>
              <span className="flex size-9 items-center justify-center rounded-full bg-[#FBD34D] text-[#1C1D21]">
                <Crown className="size-4" aria-hidden />
              </span>
            </div>
            <div className="mt-3 text-2xl font-extrabold tracking-tight text-[#1C1D21]">
              {financeiro.centrosAtivos}{" "}
              <span className="text-sm font-normal text-zinc-400">ativos / {centros.length} total</span>
            </div>
            <div className="mt-1 text-xs text-zinc-500">
              {financeiro.centrosExperimentais} experimental · {financeiro.centrosSuspensos} suspenso(s)
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-500">Alertas de Renovação</span>
              <span
                className={`flex size-9 items-center justify-center rounded-full ${
                  financeiro.centrosVencidosOuAVencer > 0
                    ? "bg-red-100 text-red-700"
                    : "bg-emerald-100 text-emerald-700"
                }`}
              >
                <AlertTriangle className="size-4" aria-hidden />
              </span>
            </div>
            <div className="mt-3 text-2xl font-extrabold tracking-tight text-[#1C1D21]">
              {financeiro.centrosVencidosOuAVencer}
            </div>
            <div className="mt-1 text-xs text-zinc-500">Vencidos ou a renovar nos próximos 7 dias</div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-500">Volume Global</span>
              <span className="flex size-9 items-center justify-center rounded-full bg-[#FAF9F5] text-[#1C1D21] ring-1 ring-zinc-200/80">
                <Building2 className="size-4" aria-hidden />
              </span>
            </div>
            <div className="mt-3 text-2xl font-extrabold tracking-tight text-[#1C1D21]">
              {totalFormandos} <span className="text-sm font-normal text-zinc-400">formandos</span>
            </div>
            <div className="mt-1 text-xs text-zinc-500">
              {totalMatriculas} matrículas · {totalTurmas} turmas
            </div>
          </Card>
        </div>

        {/* Barra de Distribuição de Planos + Estado WhatsApp Global */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-zinc-200/70 bg-white px-6 py-4 shadow-[0_2px_20px_-4px_rgba(28,29,33,0.05)]">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-[#1C1D21]">Distribuição de Planos:</span>
            <Badge cor="cinza">Essencial: {financeiro.porPlano.ESSENCIAL}</Badge>
            <Badge cor="amarelo">Profissional: {financeiro.porPlano.PROFISSIONAL}</Badge>
            <Badge cor="azul">Direção &amp; IA: {financeiro.porPlano.DIRECAO_IA}</Badge>
            {financeiro.porPlano.PERSONALIZADO > 0 && (
              <Badge cor="verde">Personalizado: {financeiro.porPlano.PERSONALIZADO}</Badge>
            )}
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-[#FAF9F5] px-4 py-1.5 text-xs font-medium text-zinc-600 ring-1 ring-zinc-200/80">
            <span className={`size-2 rounded-full ${temGlobal ? "bg-emerald-500" : "bg-[#FBD34D]"}`} />
            {temGlobal ? "Serviço WhatsApp global ativo" : "WhatsApp em modo por centro"}
          </div>
        </div>

        {/* Registar novo centro */}
        <Card>
          <CardHeader
            titulo="Registar Novo Centro de Formação"
            descricao="Cria o espaço do centro, define o plano SaaS e limites iniciais, gera as credenciais do Administrador prontas a partilhar."
          />
          <NovoCentroForm acao={criarCentro} urlBaseApp={baseApp} />
        </Card>

        {/* Grelha de Pastas das Academias — clique abre página individual /plataforma/centros/[id] */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <h2 className="text-base font-semibold text-[#1C1D21]">Centros de Formação ({centros.length})</h2>
            <span className="text-xs text-zinc-500">
              Clique numa academia para abrir a gestão completa de planos, IA, WhatsApp e acesso
            </span>
          </div>

          <GrelhaProgressiva
            passo={12}
            className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3"
            labelItem="centros"
          >
            {centros.map((c) => {
              const ativos = c.utilizadores.filter((u) => u.ativo).length;
              const suspenso = ativos === 0 || c.estadoSubscricao === "SUSPENSA";
              const sub = resumirSubscricao(c, agora);
              const pctUsoFormandos =
                c.limiteFormandos && c.limiteFormandos > 0
                  ? Math.min(100, Math.round((c._count.formandos * 100) / c.limiteFormandos))
                  : undefined;

              const modulosAtivos = [
                c.moduloWhatsapp && "WA",
                c.moduloPortais && "Portais",
                c.moduloCampanhas && "Campanhas",
                c.moduloIa && "IA",
              ].filter(Boolean) as string[];

              return (
                <PastaCard
                  key={c.id}
                  href={`/plataforma/centros/${c.id}`}
                  variante={!suspenso ? "ouro" : "perola"}
                  inativo={suspenso}
                  etiquetaTopo={NOMES_PLANO[c.plano]}
                  badgeDireita={
                    <Badge cor={CORES_ESTADO_SUBSCRICAO[sub.estadoEfetivo]}>
                      {NOMES_ESTADO_SUBSCRICAO[sub.estadoEfetivo]}
                    </Badge>
                  }
                  previewPapel={`/p/${c.slug} · ${c._count.formandos} formando(s) · ${ativos} equipa · ${c.turmas.length} turma(s)`}
                  titulo={c.nome}
                  subtitulo={
                    c.renovacaoEm
                      ? `Renovação: ${formatData(c.renovacaoEm)}${sub.diasRestantes !== null ? ` (${sub.diasRestantes}d)` : ""}`
                      : `Criado em ${formatData(c.createdAt)} · ${modulosAtivos.length > 0 ? modulosAtivos.join(" · ") : "Plano base"}`
                  }
                  progressoPct={pctUsoFormandos}
                  rodapeEsquerda={
                    <span>
                      {c._count.formandos}
                      {c.limiteFormandos ? `/${c.limiteFormandos}` : ""} formandos · {c.turmas.length} turmas
                    </span>
                  }
                  rodapeDireita={`${formatKz(c.valorMensalCentimos)}/mês`}
                />
              );
            })}
          </GrelhaProgressiva>
        </section>
      </main>
    </div>
  );
}
