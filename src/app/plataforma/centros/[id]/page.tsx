import {
  ArrowLeft,
  Building2,
  ExternalLink,
  LogIn,
  LogOut,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BotaoAcao, RelatoriosIaConfigForm } from "@/app/(app)/configuracoes/forms";
import { Alerta, Badge, Button, Card } from "@/components/ui";
import { urlBase } from "@/lib/configuracoes";
import { diaLocal, formatData } from "@/lib/datas";
import { prisma } from "@/lib/db";
import { nomeInstanciaPadrao, temEvolutionGlobal } from "@/lib/mensagens/config";
import { centimosParaInput, formatKz } from "@/lib/money";
import {
  CORES_ESTADO_SUBSCRICAO,
  NOMES_ESTADO_SUBSCRICAO,
  NOMES_PLANO,
  resumirSubscricao,
} from "@/lib/planos";
import { decifrar, mascarar } from "@/lib/segredos";
import { autenticadoSuperAdmin } from "@/lib/superadmin";
import {
  alterarEstadoCentro,
  entrarComoAdminCentro,
  guardarIaCentroSuperAdmin,
  guardarPlanoCentro,
  guardarWhatsappCentroSuperAdmin,
  redefinirAdminCentro,
  renovarSubscricaoCentro,
  sairSuperAdmin,
} from "../../actions";
import {
  ConfigWhatsappCentroSuperAdminForm,
  PlanoCentroForm,
  RedefinirAdminForm,
} from "../../forms";

export const dynamic = "force-dynamic";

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
    <div className="rounded-2xl border border-zinc-200/70 bg-[#FAF9F5]/80 p-3.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-zinc-500">{rotulo}</span>
        <span className={`font-bold ${perto ? "text-red-600" : "text-[#1C1D21]"}`}>
          {atual} / {limite !== null ? limite : "∞"}
        </span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/80">
        <div
          className={`barra-fill-anim h-full rounded-full ${
            limite === null ? "bg-emerald-500/70" : perto ? "bg-red-500" : "bg-[#1C1D21]"
          }`}
          style={{ width: limite === null ? "28%" : `${Math.max(4, pct)}%` }}
        />
      </div>
    </div>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const centro = await prisma.tenant.findUnique({ where: { id }, select: { nome: true } });
  return { title: centro ? `${centro.nome} · Super-Admin` : "Centro · Super-Admin" };
}

export default async function CentroSuperAdminPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const autenticado = await autenticadoSuperAdmin();
  if (!autenticado) redirect("/plataforma");

  const { id } = await params;
  const h = await headers();
  const baseApp =
    urlBase(process.env.APP_URL, h.get("x-forwarded-host") ?? h.get("host"), h.get("x-forwarded-proto")) ||
    "http://localhost:3100";
  const temGlobal = temEvolutionGlobal();

  const c = await prisma.tenant.findUnique({
    where: { id },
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

  if (!c) notFound();

  const agora = new Date();
  const admins = c.utilizadores.filter((u) => u.perfil === "ADMIN");
  const ativos = c.utilizadores.filter((u) => u.ativo);
  const suspenso = ativos.length === 0 || c.estadoSubscricao === "SUSPENSA";
  const adminPrincipal = admins[0];
  const cfg = c.configuracao;
  const modoWa = cfg?.whatsappModo ?? "SIMULACAO";
  const instWa = cfg?.evolutionInstancia || nomeInstanciaPadrao(c.slug);
  const sub = resumirSubscricao(c, agora);

  return (
    <div className="min-h-dvh bg-[#F5F4EF]">
      {/* Cabeçalho Super-Admin */}
      <header className="border-b border-zinc-200/70 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/plataforma"
              className="flex size-10 items-center justify-center rounded-2xl bg-[#1C1D21] text-[#FBD34D] shadow-2xs transition-transform hover:scale-105"
              aria-label="Voltar ao Painel Super-Admin"
            >
              <ShieldCheck className="size-5" aria-hidden />
            </Link>
            <div>
              <Link
                href="/plataforma"
                className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase hover:text-[#1C1D21]"
              >
                <ArrowLeft className="size-3" aria-hidden /> Voltar aos Centros
              </Link>
              <h1 className="text-lg font-semibold tracking-tight text-[#1C1D21]">{c.nome}</h1>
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
            <form action={sairSuperAdmin}>
              <Button type="submit" variante="fantasma">
                <LogOut className="size-4" aria-hidden /> Sair
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="pagina-enter mx-auto max-w-[1400px] space-y-6 px-4 py-8 sm:px-8">
        {/* Faixa de Identidade da Academia */}
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#1C1D21] text-[#FBD34D] shadow-sm">
                <Building2 className="size-6" aria-hidden />
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold tracking-tight text-[#1C1D21]">{c.nome}</h2>
                  <Badge cor="azul">{NOMES_PLANO[c.plano]}</Badge>
                  <Badge cor={CORES_ESTADO_SUBSCRICAO[sub.estadoEfetivo]}>
                    {NOMES_ESTADO_SUBSCRICAO[sub.estadoEfetivo]}
                  </Badge>
                  <span className="rounded-full bg-[#FAF9F5] px-3 py-0.5 text-xs font-bold text-[#1C1D21] ring-1 ring-zinc-200/80">
                    {formatKz(c.valorMensalCentimos)}/mês
                  </span>
                </div>
                <p className="text-xs text-zinc-500">
                  Slug: <code className="font-mono font-semibold text-[#1C1D21]">{c.slug}</code> · Criado em{" "}
                  {formatData(c.createdAt)} · Catálogo público:{" "}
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

            {c.renovacaoEm && (
              <span
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  sub.vencida
                    ? "bg-red-100 text-red-700"
                    : sub.aVencerEmBreve
                      ? "bg-amber-100 text-amber-800"
                      : "bg-[#FAF9F5] text-zinc-700 ring-1 ring-zinc-200/80"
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
        </Card>

        {/* Layout 2 Colunas: Configuração Principal + Inspetor Lateral Direito ("Info") */}
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          {/* Coluna Principal */}
          <div className="min-w-0 space-y-5">
            {/* 1. Plano, Limites, Módulos e Renovação (aberto por defeito) */}
            <PlanoCentroForm
              abertoPorDefeito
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

            {/* 2. Relatórios IA (Claude) — exclusivo Super-Admin */}
            <details className="rounded-3xl border border-zinc-200/70 bg-white text-sm shadow-[0_2px_20px_-4px_rgba(28,29,33,0.05)]">
              <summary className="flex cursor-pointer items-center justify-between gap-2 p-5 text-sm font-bold text-[#1C1D21] select-none">
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="size-4 text-amber-500" aria-hidden />
                  Relatórios IA (Claude) · Agendamento, Destinatários e Chaves
                </span>
                <Badge cor={c.moduloIa && (cfg?.iaAtiva ?? true) ? "verde" : "cinza"}>
                  {c.moduloIa
                    ? cfg?.iaAtiva === false
                      ? "Agendamento pausado"
                      : "Ativo"
                    : "Desativado no plano"}
                </Badge>
              </summary>
              <div className="border-t border-dotted border-zinc-200">
                {!c.moduloIa && (
                  <div className="px-6 pt-4">
                    <Alerta tipo="aviso">
                      O módulo de Relatórios IA está desligado no plano atual deste centro. Ative{" "}
                      <strong>Relatórios IA (Claude)</strong> acima em &ldquo;Plano, Limites e Módulos&rdquo; para
                      liberar o acesso da academia.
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

            {/* 3. Credenciais de Administrador & Canal WhatsApp */}
            <div className="grid gap-4 lg:grid-cols-2">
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

          {/* Inspetor Lateral Direito ("Info") */}
          <aside className="space-y-4 xl:sticky xl:top-6">
            <div className="rounded-3xl border border-zinc-200/70 bg-white p-5 shadow-[0_2px_20px_-4px_rgba(28,29,33,0.05)]">
              <div className="flex items-center justify-between border-b border-dotted border-zinc-200 pb-3">
                <h3 className="text-sm font-bold text-[#1C1D21]">Consumo &amp; Limites</h3>
                <span className="rounded-full bg-[#FAF9F5] px-2.5 py-0.5 text-[11px] font-semibold text-zinc-600">
                  Info
                </span>
              </div>

              <div className="mt-4 space-y-3">
                <BarraUso rotulo="Formandos" atual={c._count.formandos} limite={c.limiteFormandos} />
                <BarraUso rotulo="Utilizadores ativos" atual={ativos.length} limite={c.limiteUtilizadores} />
                <BarraUso rotulo="Turmas ativas" atual={c.turmas.length} limite={c.limiteTurmasAtivas} />
              </div>

              {/* Módulos Ativos */}
              <div className="mt-5 space-y-2.5 border-t border-dotted border-zinc-200 pt-4">
                <div className="text-xs font-bold text-[#1C1D21]">Módulos Contratados</div>
                <div className="flex flex-wrap gap-1.5">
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

              {/* Métricas do Centro */}
              <div className="mt-5 space-y-2 border-t border-dotted border-zinc-200 pt-4 text-xs">
                <div className="font-bold text-[#1C1D21]">Atividade da Academia</div>
                <div className="flex items-baseline">
                  <span className="text-zinc-400">Formações</span>
                  <span className="leader-dots" />
                  <span className="font-semibold text-[#1C1D21]">{c._count.formacoes}</span>
                </div>
                <div className="flex items-baseline">
                  <span className="text-zinc-400">Turmas totais</span>
                  <span className="leader-dots" />
                  <span className="font-semibold text-[#1C1D21]">{c._count.turmas}</span>
                </div>
                <div className="flex items-baseline">
                  <span className="text-zinc-400">Matrículas</span>
                  <span className="leader-dots" />
                  <span className="font-semibold text-[#1C1D21]">{c._count.matriculas}</span>
                </div>
                <div className="flex items-baseline">
                  <span className="text-zinc-400">Leads captados</span>
                  <span className="leader-dots" />
                  <span className="font-semibold text-[#1C1D21]">{c._count.leads}</span>
                </div>
              </div>
            </div>

            {/* Administradores registados */}
            <div className="rounded-3xl border border-zinc-200/70 bg-white p-5 shadow-[0_2px_20px_-4px_rgba(28,29,33,0.05)]">
              <div className="flex items-center justify-between border-b border-dotted border-zinc-200 pb-3">
                <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1C1D21]">
                  <Users className="size-4 text-zinc-500" aria-hidden /> Administradores
                </h3>
                <span className="text-xs font-semibold text-zinc-400">{admins.length}</span>
              </div>
              <div className="mt-3 space-y-2.5 text-xs">
                {admins.length === 0 ? (
                  <p className="text-zinc-400">Nenhum administrador registado.</p>
                ) : (
                  admins.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-2xl border border-zinc-200/70 bg-[#FAF9F5] px-3 py-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-semibold text-[#1C1D21]">{a.nome}</span>
                        <Badge cor={a.ativo ? "verde" : "cinza"}>{a.ativo ? "Ativo" : "Inativo"}</Badge>
                      </div>
                      <div className="mt-0.5 truncate font-mono text-[11px] text-zinc-500">{a.email}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
