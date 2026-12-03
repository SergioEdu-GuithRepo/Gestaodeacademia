import {
  AlertTriangle,
  Building2,
  Crown,
  ExternalLink,
  LogIn,
  LogOut,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";
import { BotaoAcao, RelatoriosIaConfigForm } from "@/app/(app)/configuracoes/forms";
import { GrelhaProgressiva } from "@/components/lista-progressiva";
import { LoginShowcase } from "@/components/login-showcase";
import { PastaCaixa } from "@/components/pasta-card";
import { Alerta, Badge, Button, Card, CardHeader } from "@/components/ui";
import { urlBase } from "@/lib/configuracoes";
import { diaLocal, formatData } from "@/lib/datas";
import { prisma } from "@/lib/db";
import { nomeInstanciaPadrao, temEvolutionGlobal } from "@/lib/mensagens/config";
import { centimosParaInput, formatKz } from "@/lib/money";
import {
  CORES_ESTADO_SUBSCRICAO,
  NOMES_ESTADO_SUBSCRICAO,
  NOMES_PLANO,
  calcularMrrPlataforma,
  resumirSubscricao,
} from "@/lib/planos";
import { decifrar, mascarar } from "@/lib/segredos";
import { autenticadoSuperAdmin } from "@/lib/superadmin";
import {
  alterarEstadoCentro,
  criarCentro,
  entrarComoAdminCentro,
  entrarSuperAdmin,
  guardarIaCentroSuperAdmin,
  guardarPlanoCentro,
  guardarWhatsappCentroSuperAdmin,
  redefinirAdminCentro,
  renovarSubscricaoCentro,
  sairSuperAdmin,
} from "./actions";
import {
  ConfigWhatsappCentroSuperAdminForm,
  LoginSuperAdminForm,
  NovoCentroForm,
  PlanoCentroForm,
  RedefinirAdminForm,
} from "./forms";

export const metadata = { title: "Painel da Plataforma (Super-Admin)" };

function BarraUso({
  rotulo,
  atual,
  limite,
}: {
  rotulo: string;
  atual: number;
  limite: number | null;
}) {
  const pct = limite && limite > 0 ? Math.min(100, Math.round((atual * 100) / limite)) : 0;
  const perto = limite !== null && pct >= 85;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-zinc-500">{rotulo}</span>
        <span className={`font-bold ${perto ? "text-red-600" : "text-[#1C1D21]"}`}>
          {atual} / {limite !== null ? limite : "∞"}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/80">
        <div
          className={`h-full rounded-full ${
            limite === null ? "bg-emerald-500/60" : perto ? "bg-red-500" : "bg-[#1C1D21]"
          }`}
          style={{ width: limite === null ? "28%" : `${Math.max(4, pct)}%` }}
        />
      </div>
    </div>
  );
}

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
      configuracao: true,
      utilizadores: {
        orderBy: { createdAt: "asc" },
        select: { id: true, nome: true, email: true, perfil: true, ativo: true },
      },
      _count: {
        select: {
          formacoes: true,
          turmas: true,
          formandos: true,
          matriculas: true,
          leads: true,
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
                Painel Super-Admin · Planos & Centros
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

      <main className="mx-auto max-w-[1400px] space-y-6 px-4 py-8 sm:px-8">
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
            <Badge cor="azul">Direção & IA: {financeiro.porPlano.DIRECAO_IA}</Badge>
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

        {/* Lista de centros (10 em 10) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base font-semibold text-[#1C1D21]">Centros de Formação ({centros.length})</h2>
            <span className="text-xs text-zinc-500">Planos, limites de uso, renovações e acesso direto</span>
          </div>

          <GrelhaProgressiva passo={10} className="space-y-5" labelItem="centros">
            {centros.map((c, idx) => {
              const admins = c.utilizadores.filter((u) => u.perfil === "ADMIN");
              const ativos = c.utilizadores.filter((u) => u.ativo);
              const suspenso = ativos.length === 0 || c.estadoSubscricao === "SUSPENSA";
              const adminPrincipal = admins[0];
              const cfg = c.configuracao;
              const modoWa = cfg?.whatsappModo ?? "SIMULACAO";
              const instWa = cfg?.evolutionInstancia || nomeInstanciaPadrao(c.slug);
              const sub = resumirSubscricao(c, agora);

              return (
                <PastaCaixa
                  key={c.id}
                  variante={!suspenso && idx === 0 ? "ouro" : "perola"}
                  inativo={suspenso}
                  previewPapel={`${NOMES_PLANO[c.plano]} (${formatKz(c.valorMensalCentimos)}/mês) · /p/${c.slug} · ${c._count.formandos} formando(s) · ${c.turmas.length} turma(s) ativa(s)`}
                >
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#1C1D21] text-[#FBD34D]">
                          <Building2 className="size-5" aria-hidden />
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-[#1C1D21]">{c.nome}</h3>
                            <Badge cor="azul">{NOMES_PLANO[c.plano]}</Badge>
                            <Badge cor={CORES_ESTADO_SUBSCRICAO[sub.estadoEfetivo]}>
                              {NOMES_ESTADO_SUBSCRICAO[sub.estadoEfetivo]}
                            </Badge>
                            <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-bold text-[#1C1D21] ring-1 ring-zinc-200/80">
                              {formatKz(c.valorMensalCentimos)}/mês
                            </span>
                            {c.renovacaoEm && (
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                  sub.vencida
                                    ? "bg-red-100 text-red-700"
                                    : sub.aVencerEmBreve
                                      ? "bg-amber-100 text-amber-800"
                                      : "bg-white/80 text-zinc-600 ring-1 ring-zinc-200/70"
                                }`}
                              >
                                Renovação: {formatData(c.renovacaoEm)}
                                {sub.diasRestantes !== null
                                  ? sub.diasRestantes < 0
                                    ? ` (vencida há ${Math.abs(sub.diasRestantes)}d)`
                                    : ` (${sub.diasRestantes}d)`
                                  : ""}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-zinc-600">
                            Slug: <code className="font-mono font-semibold text-[#1C1D21]">{c.slug}</code> · Criado em{" "}
                            {formatData(c.createdAt)} · Catálogo:{" "}
                            <Link
                              href={`/p/${c.slug}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 font-semibold text-[#1C1D21] hover:underline"
                            >
                              /p/{c.slug} <ExternalLink className="size-3" aria-hidden />
                            </Link>
                          </p>
                          {c.notasSubscricao && (
                            <p className="text-xs font-medium text-zinc-600">Nota: {c.notasSubscricao}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {!suspenso && (
                          <form action={entrarComoAdminCentro.bind(null, c.id)}>
                            <Button type="submit" variante="primario">
                              <LogIn className="size-4 text-[#FBD34D]" aria-hidden /> Entrar no Painel
                            </Button>
                          </form>
                        )}
                        <BotaoAcao
                          acao={alterarEstadoCentro.bind(null, c.id, suspenso)}
                          rotulo={suspenso ? "Reativar centro" : "Suspender centro"}
                          pendenteRotulo="A atualizar…"
                          variante={suspenso ? "primario" : "perigo"}
                          confirmar={
                            suspenso
                              ? `Reativar o acesso de todos os utilizadores de "${c.nome}"?`
                              : `Suspender "${c.nome}"? Todos os utilizadores deste centro serão desativados e as sessões abertas terminadas.`
                          }
                        />
                      </div>
                    </div>

                    {/* Uso dos Limites do Plano + Módulos Ativos */}
                    <div className="grid gap-4 rounded-2xl border border-zinc-200/80 bg-white/90 p-4 text-xs lg:grid-cols-[1.2fr_1fr]">
                      <div className="grid gap-3 sm:grid-cols-3">
                        <BarraUso rotulo="Formandos" atual={c._count.formandos} limite={c.limiteFormandos} />
                        <BarraUso rotulo="Utilizadores ativos" atual={ativos.length} limite={c.limiteUtilizadores} />
                        <BarraUso rotulo="Turmas ativas" atual={c.turmas.length} limite={c.limiteTurmasAtivas} />
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 border-t border-dotted border-zinc-200 pt-3 lg:justify-end lg:border-t-0 lg:border-l lg:pt-0 lg:pl-4">
                        <Badge cor={c.moduloWhatsapp ? "verde" : "cinza"}>
                          WhatsApp: {c.moduloWhatsapp ? "ON" : "OFF"}
                        </Badge>
                        <Badge cor={c.moduloPortais ? "verde" : "cinza"}>
                          Portais: {c.moduloPortais ? "ON" : "OFF"}
                        </Badge>
                        <Badge cor={c.moduloCampanhas ? "verde" : "cinza"}>
                          Campanhas: {c.moduloCampanhas ? "ON" : "OFF"}
                        </Badge>
                        <Badge cor={c.moduloIa ? "azul" : "cinza"}>IA Claude: {c.moduloIa ? "ON" : "OFF"}</Badge>
                      </div>
                    </div>

                    {/* Gestão de Plano & Limites */}
                    <PlanoCentroForm
                      acaoGuardar={guardarPlanoCentro.bind(null, c.id)}
                      acaoRenovar30={renovarSubscricaoCentro.bind(null, c.id, 30)}
                      acaoRenovar90={renovarSubscricaoCentro.bind(null, c.id, 90)}
                      acaoRenovar365={renovarSubscricaoCentro.bind(null, c.id, 365)}
                      valores={{
                        tenantId: c.id,
                        plano: c.plano,
                        estadoSubscricao: c.estadoSubscricao,
                        valorMensalInput: centimosParaInput(c.valorMensalCentimos),
                        renovacaoIso: c.renovacaoEm ? diaLocal(c.renovacaoEm) : "",
                        limiteFormandos: c.limiteFormandos,
                        limiteUtilizadores: c.limiteUtilizadores,
                        limiteTurmasAtivas: c.limiteTurmasAtivas,
                        moduloWhatsapp: c.moduloWhatsapp,
                        moduloPortais: c.moduloPortais,
                        moduloCampanhas: c.moduloCampanhas,
                        moduloIa: c.moduloIa,
                        notasSubscricao: c.notasSubscricao ?? "",
                      }}
                    />

                    {/* Configuração exclusiva Super-Admin: Relatórios IA (Claude) */}
                    <details className="rounded-2xl border border-zinc-200/80 bg-white/90 text-sm ring-1 ring-zinc-200/60">
                      <summary className="flex cursor-pointer items-center justify-between gap-2 p-4 text-xs font-bold text-[#1C1D21] select-none">
                        <span className="inline-flex items-center gap-2">
                          <Sparkles className="size-4 text-amber-500" aria-hidden />
                          Relatórios IA (Claude) · Agendamento, Destinatários e Chaves
                        </span>
                        <div className="flex items-center gap-2">
                          <Badge cor={c.moduloIa && (cfg?.iaAtiva ?? true) ? "verde" : "cinza"}>
                            {c.moduloIa
                              ? cfg?.iaAtiva === false
                                ? "Agendamento pausado"
                                : "Ativo"
                              : "Desativado no plano"}
                          </Badge>
                        </div>
                      </summary>
                      <div className="border-t border-dotted border-zinc-200">
                        {!c.moduloIa && (
                          <div className="px-6 pt-4">
                            <Alerta tipo="aviso">
                              O módulo de Relatórios IA está desligado no plano atual deste centro. Ative{" "}
                              <strong>Relatórios IA (Claude)</strong> acima em &ldquo;Gerir Plano&rdquo; para liberar o
                              acesso da academia.
                            </Alerta>
                          </div>
                        )}
                        <RelatoriosIaConfigForm
                          acao={guardarIaCentroSuperAdmin.bind(null, c.id)}
                          valores={{
                            iaAtiva: cfg?.iaAtiva ?? true,
                            temChaveClaudePropria: Boolean(cfg?.anthropicApiKey),
                            chaveClaudeMascarada: mascarar(decifrar(cfg?.anthropicApiKey ?? null)),
                            temChaveClaudeGlobal: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
                            modeloClaude: cfg?.modeloClaude ?? "claude-sonnet-4-20250514",
                            relatorioSemanalAtivo: cfg?.relatorioSemanalAtivo ?? true,
                            diaSemanaRelatorio: cfg?.diaSemanaRelatorio ?? 1,
                            relatorioMensalAtivo: cfg?.relatorioMensalAtivo ?? true,
                            diaMesRelatorio: cfg?.diaMesRelatorio ?? 1,
                            horaRelatorio: cfg?.horaRelatorio ?? 8,
                            alertasImediatosAtivos: cfg?.alertasImediatosAtivos ?? true,
                            limiarInadimplenciaPct: cfg?.limiarInadimplenciaPct ?? 20,
                            canalRelatorio: cfg?.canalRelatorio ?? "WHATSAPP",
                            destinatariosWhatsappRelatorio: (cfg?.destinatariosWhatsappRelatorio ?? []).join("\n"),
                            destinatariosEmailRelatorio: (cfg?.destinatariosEmailRelatorio ?? []).join("\n"),
                            temChaveEmailPropria: Boolean(cfg?.resendApiKey),
                            chaveEmailMascarada: mascarar(decifrar(cfg?.resendApiKey ?? null)),
                            emailRemetente: cfg?.emailRemetente ?? "",
                          }}
                        />
                      </div>
                    </details>

                    {/* Gavetas de gestão de credenciais e WhatsApp */}
                    <div className="grid gap-3 lg:grid-cols-2">
                      <RedefinirAdminForm
                        acao={redefinirAdminCentro.bind(null, c.id)}
                        emailPadrao={adminPrincipal?.email ?? `admin@${c.slug}.ao`}
                        nomePadrao={adminPrincipal?.nome ?? `Admin ${c.nome}`}
                      />
                      <ConfigWhatsappCentroSuperAdminForm
                        acao={guardarWhatsappCentroSuperAdmin.bind(null, c.id)}
                        modoAtual={modoWa}
                        instanciaAtual={instWa}
                        urlAtual={cfg?.evolutionUrl ?? ""}
                        chaveMascarada={mascarar(decifrar(cfg?.evolutionApiKey))}
                        temGlobal={temGlobal}
                        urlWebhook={cfg ? `${baseApp}/api/webhooks/evolution/${cfg.webhookToken}` : undefined}
                      />
                    </div>
                  </div>
                </PastaCaixa>
              );
            })}
          </GrelhaProgressiva>
        </section>
      </main>
    </div>
  );
}
