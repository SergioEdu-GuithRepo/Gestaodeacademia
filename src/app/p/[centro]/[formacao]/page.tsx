import {
  ArrowLeft,
  Award,
  CalendarDays,
  CheckCircle2,
  Clock,
  GraduationCap,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, CardHeader, LinkButton } from "@/components/ui";
import { NOMES_CATEGORIA } from "@/lib/catalogo";
import { formatDiaSemana, formatHora } from "@/lib/datas";
import { dbTenant, prisma } from "@/lib/db";
import { extrairUtms, querystringUtm, resumoDatasTurma } from "@/lib/leads";
import { formatKz } from "@/lib/money";
import { submeterPreCadastro } from "./actions";
import { PreCadastroForm, type OpcaoTurmaPublica } from "./pre-cadastro-form";

type Props = {
  params: Promise<{ centro: string; formacao: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { centro, formacao } = await params;
  const tenant = await prisma.tenant.findUnique({ where: { slug: centro }, select: { id: true, nome: true } });
  if (!tenant) return { title: "Formação não encontrada" };
  const f = await prisma.formacao.findFirst({
    where: { tenantId: tenant.id, slug: formacao, ativa: true },
    select: { nome: true, descricao: true, preco: true, cargaHoraria: true },
  });
  if (!f) return { title: "Formação não encontrada" };
  const desc = f.descricao || `${f.nome} (${f.cargaHoraria} h) — investimento ${formatKz(f.preco)} em ${tenant.nome}.`;
  return {
    title: `${f.nome} — ${tenant.nome}`,
    description: desc,
    openGraph: {
      title: `${f.nome} · ${tenant.nome}`,
      description: desc,
    },
  };
}

export default async function LandingFormacaoPage({ params, searchParams }: Props) {
  const { centro, formacao: formacaoSlug } = await params;
  const sp = await searchParams;
  const utms = extrairUtms(sp);
  const sufixoUtm = querystringUtm(utms);

  const tenant = await prisma.tenant.findUnique({ where: { slug: centro }, select: { id: true, nome: true, slug: true } });
  if (!tenant) notFound();

  const db = dbTenant({ tenantId: tenant.id });
  const formacao = await db.formacao.findFirst({
    where: { slug: formacaoSlug, ativa: true },
    include: {
      turmas: {
        where: { estado: { in: ["PLANEADA", "EM_CURSO"] } },
        orderBy: { createdAt: "asc" },
        include: {
          sessoes: {
            where: { estado: { not: "CANCELADA" } },
            orderBy: { inicio: "asc" },
            select: { id: true, inicio: true, fim: true },
          },
          _count: { select: { matriculas: { where: { estado: { not: "CANCELADA" } } } } },
        },
      },
    },
  });
  if (!formacao) notFound();

  const opcoesTurmas: OpcaoTurmaPublica[] = formacao.turmas
    .filter((t) => t.sessoes.length > 0)
    .map((t) => {
      const preco = t.preco ?? formacao.preco;
      const datas = resumoDatasTurma(t.sessoes);
      const horarios = t.sessoes
        .slice(0, 6)
        .map((s) => `${formatDiaSemana(s.inicio)} · ${formatHora(s.inicio)}–${formatHora(s.fim)}`);
      if (t.sessoes.length > 6) horarios.push(`+${t.sessoes.length - 6} sessão(ões)`);
      const vagasRestantes = t.vagas !== null ? Math.max(0, t.vagas - t._count.matriculas) : null;
      return {
        id: t.id,
        codigo: t.codigo,
        precoFormatado: formatKz(preco),
        textoDatas: datas?.textoDatas ?? "Datas a confirmar",
        horariosResumo: horarios,
        vagasRestantes,
      };
    });

  const capaSrc =
    formacao.categoria === "COMPORTAMENTAL"
      ? "/images/landing/capa-comportamental.jpg"
      : "/images/landing/capa-tecnica.jpg";

  const primeiraTurma = opcoesTurmas[0];

  return (
    <div className="min-h-dvh bg-[#F5F4EF] text-[#1C1D21]">
      {/* Barra superior escura elegante */}
      <nav className="sticky top-0 z-40 border-b border-white/10 bg-[#141519]/95 text-white backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-8">
          <Link
            href={`/p/${tenant.slug}${sufixoUtm}`}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-all hover:border-[#FBD34D]/50 hover:bg-white/10"
          >
            <ArrowLeft className="size-3.5 text-[#FBD34D]" aria-hidden /> Voltar ao catálogo de {tenant.nome}
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBD34D] px-3 py-1 text-xs font-bold text-[#1C1D21]">
            {NOMES_CATEGORIA[formacao.categoria]}
          </span>
        </div>
      </nav>

      {/* Hero Visual da Formação com Capa + Cartão de Resumo */}
      <header className="relative overflow-hidden bg-[#141519] text-white">
        <Image
          src={capaSrc}
          alt={formacao.nome}
          fill
          priority
          sizes="100vw"
          className="pointer-events-none object-cover object-center opacity-30 select-none"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#111216]/95 via-[#141519]/88 to-[#141519]/65"
          aria-hidden
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 sm:px-8 sm:py-14 lg:grid-cols-[1.3fr_0.7fr]">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBD34D] px-3 py-1 text-xs font-bold text-[#1C1D21]">
                <Sparkles className="size-3.5" aria-hidden /> {NOMES_CATEGORIA[formacao.categoria]}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-zinc-200 backdrop-blur-sm">
                <Clock className="size-3.5 text-[#FBD34D]" aria-hidden /> {formacao.cargaHoraria} horas
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-zinc-200 backdrop-blur-sm">
                <GraduationCap className="size-3.5 text-[#FBD34D]" aria-hidden /> {tenant.nome}
              </span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[2.6rem] lg:leading-tight">
              {formacao.nome}
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              {formacao.descricao ||
                `Formação prática de ${formacao.cargaHoraria} horas em ${tenant.nome}, preparada para aplicação imediata no mercado de trabalho.`}
            </p>
          </div>

          {/* Cartão Resumo Lateral no Hero */}
          <div className="rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur-md">
            <div className="text-[11px] font-bold tracking-wider text-[#FBD34D] uppercase">Investimento da Formação</div>
            <div className="mt-1 text-3xl font-extrabold tracking-tight text-white">
              {primeiraTurma ? primeiraTurma.precoFormatado : formatKz(formacao.preco)}
            </div>
            <p className="mt-1 text-xs text-zinc-300">Pagamento a pronto ou parcelado · Sem taxas ocultas</p>

            <div className="mt-4 space-y-2 border-t border-white/15 pt-4 text-xs text-zinc-200">
              {primeiraTurma && (
                <div className="flex items-center gap-2">
                  <CalendarDays className="size-4 shrink-0 text-[#FBD34D]" aria-hidden />
                  <span>Próxima edição: {primeiraTurma.textoDatas}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <UsersRound className="size-4 shrink-0 text-[#FBD34D]" aria-hidden />
                <span>
                  {opcoesTurmas.length} {opcoesTurmas.length === 1 ? "turma aberta" : "turmas abertas"} com vagas limitadas
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Award className="size-4 shrink-0 text-[#FBD34D]" aria-hidden />
                <span>Certificado digital com QR Code incluído</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-8 sm:py-12">
        {opcoesTurmas.length === 0 ? (
          <Card className="p-10 text-center">
            <CalendarDays className="mx-auto mb-3 size-8 text-zinc-400" aria-hidden />
            <h2 className="text-lg font-semibold text-[#1C1D21]">Sem turmas abertas de momento</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Esta formação não tem turmas com vagas abertas neste momento. Consulte as outras formações disponíveis.
            </p>
            <div className="mt-5">
              <LinkButton href={`/p/${tenant.slug}${sufixoUtm}`} variante="primario">
                Ver outras formações
              </LinkButton>
            </div>
          </Card>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.45fr)]">
            {/* Coluna esquerda: Etapas + O que está incluído + Garantia */}
            <div className="space-y-5">
              <Card>
                <CardHeader
                  titulo="Como funciona a sua inscrição"
                  descricao="Processo rápido e transparente em 3 etapas."
                />
                <div className="space-y-4 p-6 text-xs leading-relaxed text-zinc-600">
                  <div className="flex items-start gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#1C1D21] text-xs font-bold text-[#FBD34D]">
                      01
                    </span>
                    <div>
                      <strong className="block text-sm text-[#1C1D21]">Escolha a turma e horário</strong>
                      Selecione a edição com as datas e horários mais convenientes para a sua agenda.
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#FBD34D] text-xs font-bold text-[#1C1D21]">
                      02
                    </span>
                    <div>
                      <strong className="block text-sm text-[#1C1D21]">Confirme os seus dados</strong>
                      Indique o seu nome e número de WhatsApp e valide o investimento da formação.
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-xs font-bold text-emerald-800">
                      03
                    </span>
                    <div>
                      <strong className="block text-sm text-[#1C1D21]">Atendimento direto via WhatsApp</strong>
                      A equipa de {tenant.nome} entra em contacto consigo para concluir a matrícula (a pronto ou parcelado).
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <h2 className="text-sm font-bold text-[#1C1D21]">O que está incluído na formação</h2>
                <ul className="mt-4 space-y-2.5 text-xs text-zinc-600">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden />
                    <span>Carga horária integral de {formacao.cargaHoraria} horas presenciais</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden />
                    <span>Portal do Formando no telemóvel (aulas, presenças e recibos)</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden />
                    <span>Certificado digital com validação pública por QR Code</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden />
                    <span>Descontos de fidelização e programa de indicação</span>
                  </li>
                </ul>

                <div className="mt-5 flex items-start gap-3 rounded-2xl border border-zinc-200/80 bg-[#FAF9F5] p-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#1C1D21] text-[#FBD34D]">
                    <ShieldCheck className="size-4" aria-hidden />
                  </span>
                  <div className="text-xs leading-relaxed text-zinc-600">
                    <strong className="block text-[#1C1D21]">Garantia de Transparência</strong>
                    Sem taxas ocultas. Recebe contacto rápido pelo WhatsApp para esclarecer qualquer dúvida.
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-emerald-700">
                  <MessageCircle className="size-4" aria-hidden />
                  Confirmação e atendimento direto no seu WhatsApp
                </div>
              </Card>
            </div>

            {/* Coluna direita: Formulário de Pré-Cadastro */}
            <Card>
              <CardHeader
                titulo="Ficha de Pré-Cadastro"
                descricao="Selecione a turma pretendida e preencha os seus dados para reservar a sua vaga."
                acoes={
                  <Badge cor="verde">Vagas disponíveis</Badge>
                }
              />
              <div className="p-5 sm:p-6">
                <PreCadastroForm
                  acao={submeterPreCadastro.bind(null, tenant.slug, formacao.slug)}
                  turmas={opcoesTurmas}
                  utms={utms}
                />
              </div>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
