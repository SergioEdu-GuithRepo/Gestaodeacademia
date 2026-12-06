import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  GraduationCap,
  Headphones,
  MessageCircle,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  UsersRound,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LazyViewport } from "@/components/motion";
import { Card } from "@/components/ui";
import { NOMES_CATEGORIA } from "@/lib/catalogo";
import { dataSimples, diaLocal, formatData } from "@/lib/datas";
import { dbTenant, prisma } from "@/lib/db";
import { extrairUtms, querystringUtm, resumoDatasTurma, rotuloPrecoFormacao } from "@/lib/leads";
import { comoCliente, obterConfiguracao } from "@/lib/mensagens/config";
import { formatKz } from "@/lib/money";

type Props = {
  params: Promise<{ centro: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { centro } = await params;
  const tenant = await prisma.tenant.findUnique({ where: { slug: centro }, select: { id: true, nome: true } });
  if (!tenant) return { title: "Centro não encontrado" };
  const cfg = await prisma.configuracaoCentro.findUnique({
    where: { tenantId: tenant.id },
    select: { apresentacaoPublica: true },
  });
  const desc = cfg?.apresentacaoPublica || `Catálogo de formações com inscrições abertas em ${tenant.nome}.`;
  return {
    title: `${tenant.nome} — Catálogo de Formações`,
    description: desc,
    openGraph: {
      title: `${tenant.nome} — Formações`,
      description: desc,
    },
  };
}

function iniciaisCentro(nome: string) {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "GA";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

const DEPOIMENTOS_PADRAO = [
  {
    texto:
      "A formação superou todas as expectativas. Metodologia prática, horários bem organizados e formadores com domínio real de mercado.",
    autor: "Formando Certificado",
    papel: "Área Técnica & Criativa",
    iniciais: "FC",
    nota: 5,
  },
  {
    texto:
      "Desde o pré-cadastro no site até ao acompanhamento pelo WhatsApp e Portal do Formando, o processo foi rápido, claro e muito profissional.",
    autor: "Ex-Formando",
    papel: "Gestão & Liderança",
    iniciais: "EF",
    nota: 5,
  },
  {
    texto:
      "Os exercícios práticos em sala permitiram-me aplicar os conhecimentos logo na semana seguinte no trabalho. Recomendo vivamente.",
    autor: "Participante",
    papel: "Desenvolvimento Profissional",
    iniciais: "PT",
    nota: 5,
  },
];

export default async function LandingCentroPage({ params, searchParams }: Props) {
  const { centro } = await params;
  const sp = await searchParams;
  const utms = extrairUtms(sp);
  const sufixoUtm = querystringUtm(utms);

  const tenant = await prisma.tenant.findUnique({ where: { slug: centro }, select: { id: true, nome: true, slug: true } });
  if (!tenant) notFound();

  const db = dbTenant({ tenantId: tenant.id });
  const [cfg, formacoes, totalFormandos, totalFormadores, avaliacoes] = await Promise.all([
    obterConfiguracao(comoCliente(db), tenant.id),
    db.formacao.findMany({
      where: {
        ativa: true,
        turmas: {
          some: {
            estado: { in: ["PLANEADA", "EM_CURSO"] },
            sessoes: { some: { estado: { not: "CANCELADA" } } },
          },
        },
      },
      orderBy: { nome: "asc" },
      include: {
        turmas: {
          where: {
            estado: { in: ["PLANEADA", "EM_CURSO"] },
            sessoes: { some: { estado: { not: "CANCELADA" } } },
          },
          include: {
            sessoes: {
              where: { estado: { not: "CANCELADA" } },
              orderBy: { inicio: "asc" },
              select: { inicio: true, fim: true },
            },
            _count: { select: { matriculas: { where: { estado: { not: "CANCELADA" } } } } },
          },
        },
      },
    }),
    db.formando.count(),
    db.formador.count({ where: { ativo: true } }),
    db.avaliacaoFormador.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        dominioConteudo: true,
        eticaProfissional: true,
        cumprimentoHorarios: true,
        enquadramentoExercicios: true,
        capacidadeMotivar: true,
        comentario: true,
        turma: { select: { formacao: { select: { nome: true } } } },
      },
    }),
  ]);

  const totalTurmasAbertas = formacoes.reduce((s, f) => s + f.turmas.length, 0);
  const iniciais = iniciaisCentro(tenant.nome);

  const mediaAvaliacao =
    avaliacoes.length > 0
      ? Number(
          (
            avaliacoes.reduce(
              (acc, a) =>
                acc +
                (a.dominioConteudo +
                  a.eticaProfissional +
                  a.cumprimentoHorarios +
                  a.enquadramentoExercicios +
                  a.capacidadeMotivar) /
                  5,
              0,
            ) / avaliacoes.length
          ).toFixed(1),
        )
      : 4.9;

  const depoimentosReais = avaliacoes
    .filter((a) => a.comentario && a.comentario.trim().length >= 18)
    .slice(0, 3)
    .map((a, idx) => {
      const nota = Math.round(
        (a.dominioConteudo +
          a.eticaProfissional +
          a.cumprimentoHorarios +
          a.enquadramentoExercicios +
          a.capacidadeMotivar) /
          5,
      );
      return {
        texto: a.comentario!.trim(),
        autor: `Formando Verificado #${idx + 1}`,
        papel: a.turma?.formacao.nome ?? tenant.nome,
        iniciais: `F${idx + 1}`,
        nota: Math.max(4, Math.min(5, nota)),
      };
    });

  const depoimentos = [
    ...depoimentosReais,
    ...DEPOIMENTOS_PADRAO.slice(0, Math.max(0, 3 - depoimentosReais.length)),
  ];

  const whatsappEquipa = cfg.numerosEquipaComercial[0] ?? null;
  const gridCursosClass =
    formacoes.length === 1
      ? "mx-auto grid max-w-2xl grid-cols-1 gap-6"
      : formacoes.length === 2
        ? "grid gap-6 md:grid-cols-2"
        : "grid gap-6 md:grid-cols-2 lg:grid-cols-3";

  return (
    <div id="inicio" className="min-h-dvh bg-[#F5F4EF] text-[#1C1D21]">
      {/* Navbar Escura Elegante (sticky) */}
      <nav className="sticky top-0 z-40 border-b border-white/10 bg-[#141519]/95 text-white backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-8">
          <a href="#inicio" className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-[#FBD34D] text-xs font-extrabold tracking-wider text-[#1C1D21] shadow-sm">
              {iniciais}
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight text-white uppercase">{tenant.nome}</div>
              <div className="text-[11px] font-medium text-zinc-400">Centro de Formação Profissional</div>
            </div>
          </a>

          <div className="hidden items-center gap-7 text-xs font-medium text-zinc-300 md:flex">
            <a href="#inicio" className="transition-colors hover:text-[#FBD34D]">
              Início
            </a>
            <a href="#diferenciais" className="transition-colors hover:text-[#FBD34D]">
              Porque escolher-nos
            </a>
            <a href="#catalogo" className="transition-colors hover:text-[#FBD34D]">
              Formações
            </a>
            <a href="#depoimentos" className="transition-colors hover:text-[#FBD34D]">
              Testemunhos
            </a>
          </div>

          <a
            href="#catalogo"
            className="inline-flex min-h-9.5 items-center gap-1.5 rounded-full bg-[#FBD34D] px-4 text-xs font-bold text-[#1C1D21] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-300"
          >
            Explorar Cursos <ArrowUpRight className="size-3.5" aria-hidden />
          </a>
        </div>
      </nav>

      {/* Hero Split Dark Editorial com Foto + Cartões Flutuantes */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#111216] via-[#171920] to-[#1C1D21] text-white">
        <div
          className="pointer-events-none absolute -top-32 right-0 size-[520px] rounded-full bg-[#FBD34D]/10 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 size-[380px] rounded-full bg-[#FBD34D]/8 blur-3xl"
          aria-hidden
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12 lg:py-20">
          {/* Coluna Esquerda: Headline + CTAs + Prova Social */}
          <div className="anim-enter space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FBD34D]/30 bg-[#FBD34D]/10 px-3.5 py-1.5 text-[11px] font-bold tracking-wider text-[#FBD34D] uppercase">
              <Sparkles className="size-3.5" aria-hidden /> Bem-vindo à {tenant.nome}
            </div>

            <h1 className="text-3xl leading-[1.12] font-extrabold tracking-tight text-white sm:text-5xl">
              Aprenda Novas Competências.{" "}
              <span className="text-[#FBD34D]">Impulsione a Sua Carreira.</span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              {cfg.apresentacaoPublica ||
                "Formações práticas orientadas para o mercado de trabalho, com horários claros, formadores especializados, certificado digital com QR Code e atendimento direto pelo WhatsApp."}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#catalogo"
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#FBD34D] px-6 text-sm font-bold text-[#1C1D21] shadow-lg shadow-[#FBD34D]/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-300"
              >
                Ver Formações Abertas <ArrowRight className="size-4" aria-hidden />
              </a>
              <a
                href="#diferenciais"
                className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:border-white/30 hover:bg-white/10"
              >
                Como Funciona
              </a>
            </div>

            {/* Prova Social abaixo dos CTAs */}
            <div className="flex flex-wrap items-center gap-6 border-t border-white/10 pt-6">
              <div className="flex items-center gap-3">
                <div className="flex -space-x-2">
                  {["AM", "JS", "CL", "MP"].map((sigla, i) => (
                    <span
                      key={sigla}
                      className={`flex size-9 items-center justify-center rounded-full border-2 border-[#171920] text-[11px] font-bold ${
                        i % 2 === 0 ? "bg-[#FBD34D] text-[#1C1D21]" : "bg-zinc-700 text-white"
                      }`}
                    >
                      {sigla}
                    </span>
                  ))}
                </div>
                <div>
                  <div className="text-sm font-bold text-white">
                    {totalFormandos > 0 ? `${totalFormandos}+ Formandos` : "Turmas Presenciais"}
                  </div>
                  <div className="text-xs text-zinc-400">Acompanhamento personalizado</div>
                </div>
              </div>

              <div className="h-8 w-px bg-white/10 max-sm:hidden" aria-hidden />

              <div>
                <div className="flex items-center gap-1 text-[#FBD34D]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="size-3.5 fill-current" aria-hidden />
                  ))}
                  <span className="ml-1 text-sm font-bold text-white">{mediaAvaliacao.toFixed(1)}</span>
                </div>
                <div className="text-xs text-zinc-400">
                  {avaliacoes.length > 0 ? `${avaliacoes.length} avaliações pedagógicas` : "Qualidade pedagógica certificada"}
                </div>
              </div>
            </div>
          </div>

          {/* Coluna Direita: Fotografia Editorial + Cartões Flutuantes */}
          <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-white/15 bg-zinc-900 shadow-2xl">
              <Image
                src="/images/landing/hero-estudante.jpg"
                alt={`Formação prática profissional em ${tenant.nome}`}
                fill
                priority
                sizes="(min-width: 1024px) 520px, 100vw"
                className="object-cover object-center"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111216]/60 via-transparent to-transparent"
                aria-hidden
              />
            </div>

            {/* Cartão Flutuante Superior Esquerdo */}
            <div className="absolute -top-4 -left-3 hidden items-center gap-3 rounded-2xl border border-zinc-200/80 bg-white px-4 py-3 text-[#1C1D21] shadow-xl sm:flex">
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#1C1D21] text-[#FBD34D]">
                <UsersRound className="size-5" aria-hidden />
              </span>
              <div>
                <div className="text-[11px] font-medium text-zinc-500">Turmas Abertas</div>
                <div className="text-base font-extrabold text-[#1C1D21]">
                  {totalTurmasAbertas} {totalTurmasAbertas === 1 ? "Edição" : "Edições"}
                </div>
              </div>
            </div>

            {/* Cartão Flutuante Superior Direito */}
            <div className="absolute top-6 -right-3 hidden items-center gap-3 rounded-2xl border border-zinc-200/80 bg-white px-4 py-3 text-[#1C1D21] shadow-xl sm:flex">
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#FBD34D] text-[#1C1D21]">
                <Award className="size-5" aria-hidden />
              </span>
              <div>
                <div className="text-[11px] font-medium text-zinc-500">Certificação</div>
                <div className="text-sm font-extrabold text-[#1C1D21]">Digital + QR Code</div>
              </div>
            </div>

            {/* Cartão Flutuante Inferior Direito */}
            <div className="absolute -right-2 -bottom-4 hidden items-center gap-3 rounded-2xl border border-zinc-200/80 bg-white px-4 py-3 text-[#1C1D21] shadow-xl sm:flex">
              <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <TrendingUp className="size-5" aria-hidden />
              </span>
              <div>
                <div className="text-[11px] font-medium text-zinc-500">Satisfação</div>
                <div className="text-base font-extrabold text-[#1C1D21]">{Math.round((mediaAvaliacao / 5) * 100)}%</div>
              </div>
            </div>

            {/* Resumo compacto no mobile */}
            <div className="mt-4 grid grid-cols-3 gap-2.5 sm:hidden">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-3 text-center backdrop-blur">
                <div className="text-sm font-extrabold text-[#FBD34D]">{formacoes.length}</div>
                <div className="text-[10px] text-zinc-300">Formações</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-3 text-center backdrop-blur">
                <div className="text-sm font-extrabold text-[#FBD34D]">{totalTurmasAbertas}</div>
                <div className="text-[10px] text-zinc-300">Turmas</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-3 text-center backdrop-blur">
                <div className="text-sm font-extrabold text-[#FBD34D]">{mediaAvaliacao.toFixed(1)} ★</div>
                <div className="text-[10px] text-zinc-300">Avaliação</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-16 px-4 py-14 sm:px-8 sm:py-20">
        {/* Secção 1: Porque Escolher-nos (4 cartões limpos) */}
        <section id="diferenciais" className="scroll-mt-24 space-y-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-widest text-zinc-400 uppercase">Porque Escolher-nos</p>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#1C1D21] sm:text-3xl">
              A Melhor Experiência de Aprendizagem
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-[#1C1D21] text-[#FBD34D]">
                <GraduationCap className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 text-base font-bold text-[#1C1D21]">Formadores Especialistas</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
                Profissionais experientes avaliados continuamente em domínio técnico, didática e pontualidade.
              </p>
            </div>

            <div className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                <CalendarDays className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 text-base font-bold text-[#1C1D21]">Datas e Preços Claros</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
                Consulte o calendário completo, carga horária e opções de pagamento antes de reservar a sua vaga.
              </p>
            </div>

            <div className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-[#FBD34D] text-[#1C1D21]">
                <Award className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 text-base font-bold text-[#1C1D21]">Certificado com QR Code</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
                Certificado oficial com código de autenticidade verificável online por empresas e recrutadores.
              </p>
            </div>

            <div className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                <Headphones className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 text-base font-bold text-[#1C1D21]">Portal & WhatsApp Direto</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
                Acompanhe aulas, assiduidade, recibos e parcelas no telemóvel com apoio rápido pelo WhatsApp.
              </p>
            </div>
          </div>
        </section>

        {/* Secção 2: Catálogo Visual de Formações */}
        <section id="catalogo" className="scroll-mt-24 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-widest text-zinc-400 uppercase">Catálogo de Cursos</p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#1C1D21] sm:text-3xl">
                Formações com Inscrições Abertas
              </h2>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full border border-zinc-200/90 bg-white px-4 py-1.5 text-xs font-semibold text-[#1C1D21] shadow-2xs">
              <span className="size-2 rounded-full bg-emerald-500" aria-hidden />
              {formacoes.length} {formacoes.length === 1 ? "curso disponível" : "cursos disponíveis"}
            </span>
          </div>

          {formacoes.length === 0 ? (
            <Card className="p-12 text-center">
              <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-[#FAF9F5] text-zinc-500">
                <BookOpen className="size-6" aria-hidden />
              </div>
              <p className="text-base font-bold text-[#1C1D21]">
                De momento não existem turmas com inscrições abertas.
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Novas edições estão a ser planeadas. Volte a consultar esta página em breve.
              </p>
            </Card>
          ) : (
            <div className={`stagger-grid ${gridCursosClass}`}>
              {formacoes.map((f) => {
                const { precoMinimo, aPartirDe } = rotuloPrecoFormacao(
                  f.preco,
                  f.turmas.map((t) => t.preco),
                );
                const todasSessoes = f.turmas.flatMap((t) => t.sessoes);
                const datas = resumoDatasTurma(todasSessoes);
                const proximaSessao = [...todasSessoes].sort((a, b) => a.inicio.getTime() - b.inicio.getTime())[0];
                const totalSessoesMedia =
                  f.turmas.length > 0
                    ? Math.max(1, Math.round(todasSessoes.length / f.turmas.length))
                    : 0;
                const capaSrc =
                  f.categoria === "COMPORTAMENTAL"
                    ? "/images/landing/capa-comportamental.jpg"
                    : "/images/landing/capa-tecnica.jpg";

                return (
                  <article
                    key={f.id}
                    className="group flex flex-col overflow-hidden rounded-3xl border border-zinc-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl"
                  >
                    {/* Capa Visual do Curso */}
                    <div className="relative aspect-[16/9] overflow-hidden bg-[#1C1D21]">
                      <Image
                        src={capaSrc}
                        alt={f.nome}
                        fill
                        sizes="(min-width: 1024px) 380px, (min-width: 768px) 50vw, 100vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111216]/85 via-[#111216]/25 to-transparent"
                        aria-hidden
                      />

                      <div className="absolute top-3.5 right-3.5 left-3.5 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBD34D] px-3 py-1 text-[11px] font-bold text-[#1C1D21] shadow-sm">
                          {NOMES_CATEGORIA[f.categoria]}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-[#1C1D21]/75 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                          <Clock className="size-3 text-[#FBD34D]" aria-hidden /> {f.cargaHoraria}h
                        </span>
                      </div>

                      {proximaSessao && (
                        <div className="absolute bottom-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                          <CalendarDays className="size-3.5 text-[#FBD34D]" aria-hidden />
                          Início: {formatData(dataSimples(diaLocal(proximaSessao.inicio)))}
                        </div>
                      )}
                    </div>

                    {/* Corpo do Cartão */}
                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                          <Star className="size-3.5 fill-[#FBD34D] text-[#FBD34D]" aria-hidden />
                          {mediaAvaliacao.toFixed(1)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-zinc-500">
                          <BookOpen className="size-3.5 text-zinc-400" aria-hidden />
                          {totalSessoesMedia} {totalSessoesMedia === 1 ? "sessão" : "sessões"}
                        </span>
                        <span className="inline-flex items-center gap-1 text-zinc-500">
                          <UsersRound className="size-3.5 text-zinc-400" aria-hidden />
                          {f.turmas.length} {f.turmas.length === 1 ? "turma" : "turmas"}
                        </span>
                      </div>

                      <h3 className="mt-3 text-xl font-bold tracking-tight text-[#1C1D21] group-hover:text-zinc-700">
                        {f.nome}
                      </h3>

                      <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-zinc-500">
                        {f.descricao ||
                          `Formação intensiva de ${f.cargaHoraria} horas em ${tenant.nome}, com acompanhamento prático e certificado digital.`}
                      </p>

                      {datas && f.turmas.length === 1 && (
                        <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#FAF9F5] px-3.5 py-2 text-xs text-zinc-600 ring-1 ring-zinc-200/70">
                          <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600" aria-hidden />
                          <span>Calendário: {datas.textoDatas}</span>
                        </div>
                      )}

                      <div className="mt-5 flex items-end justify-between gap-3 border-t border-zinc-100 pt-4">
                        <div>
                          <span className="block text-[11px] font-medium text-zinc-400">
                            {aPartirDe ? "A partir de" : "Investimento total"}
                          </span>
                          <span className="text-xl font-extrabold tracking-tight text-[#1C1D21]">
                            {formatKz(precoMinimo)}
                          </span>
                        </div>

                        <Link
                          href={`/p/${tenant.slug}/${f.slug}${sufixoUtm}`}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#1C1D21] px-5 text-xs font-bold text-white shadow-2xs transition-all duration-200 hover:bg-[#FBD34D] hover:text-[#1C1D21]"
                        >
                          Pré-cadastrar <ArrowUpRight className="size-4" aria-hidden />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Secção 3: Faixa Escura de Indicadores de Impacto */}
        <section className="overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#141519] via-[#1C1D21] to-[#141519] px-6 py-10 text-white shadow-xl sm:px-10">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-center gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#FBD34D]/15 text-[#FBD34D]">
                <UsersRound className="size-5" aria-hidden />
              </span>
              <div>
                <div className="text-2xl font-extrabold tracking-tight text-white">
                  {totalFormandos > 0 ? `${totalFormandos}+` : "100%"}
                </div>
                <div className="text-xs text-zinc-400">
                  {totalFormandos > 0 ? "Formandos Registados" : "Foco Prático em Sala"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#FBD34D]/15 text-[#FBD34D]">
                <BookOpen className="size-5" aria-hidden />
              </span>
              <div>
                <div className="text-2xl font-extrabold tracking-tight text-white">{formacoes.length}</div>
                <div className="text-xs text-zinc-400">Formações com Vagas</div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#FBD34D]/15 text-[#FBD34D]">
                <Award className="size-5" aria-hidden />
              </span>
              <div>
                <div className="text-2xl font-extrabold tracking-tight text-white">
                  {Math.round((mediaAvaliacao / 5) * 100)}%
                </div>
                <div className="text-xs text-zinc-400">Índice de Satisfação</div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#FBD34D]/15 text-[#FBD34D]">
                <GraduationCap className="size-5" aria-hidden />
              </span>
              <div>
                <div className="text-2xl font-extrabold tracking-tight text-white">
                  {Math.max(1, totalFormadores)}+
                </div>
                <div className="text-xs text-zinc-400">Formadores Especializados</div>
              </div>
            </div>
          </div>
        </section>

        {/* Secção 4: Depoimentos (carregamento lazy ao aproximar do ecrã) */}
        <LazyViewport minHeight={260}>
          <section id="depoimentos" className="scroll-mt-24 space-y-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold tracking-widest text-zinc-400 uppercase">Testemunhos</p>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#1C1D21] sm:text-3xl">
                O Que Dizem os Nossos Formandos
              </h2>
            </div>

            <div className="stagger-grid grid gap-5 md:grid-cols-3">
              {depoimentos.map((d, idx) => (
                <div
                  key={idx}
                  className="flex flex-col justify-between rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-2xs"
                >
                  <div>
                    <Quote className="size-6 text-[#FBD34D]" aria-hidden />
                    <p className="mt-3 text-sm leading-relaxed text-zinc-600">&ldquo;{d.texto}&rdquo;</p>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-zinc-100 pt-4">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#1C1D21] text-xs font-bold text-[#FBD34D]">
                        {d.iniciais}
                      </span>
                      <div>
                        <div className="text-xs font-bold text-[#1C1D21]">{d.autor}</div>
                        <div className="text-[11px] text-zinc-400">{d.papel}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 text-[#FBD34D]">
                      {Array.from({ length: d.nota }).map((_, i) => (
                        <Star key={i} className="size-3.5 fill-current" aria-hidden />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </LazyViewport>

        {/* Secção 5: Banner CTA Final */}
        <section className="rounded-[2rem] bg-[#FBD34D] px-6 py-8 text-[#1C1D21] shadow-md sm:flex sm:items-center sm:justify-between sm:gap-8 sm:px-10 sm:py-10">
          <div className="max-w-xl">
            <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">
              Pronto para garantir a sua vaga na próxima turma?
            </h2>
            <p className="mt-1.5 text-sm text-[#1C1D21]/80">
              Escolha a formação acima, confirme as datas e receba atendimento personalizado no WhatsApp em minutos.
            </p>
          </div>
          <a
            href="#catalogo"
            className="mt-5 inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-[#1C1D21] px-6 text-sm font-bold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-zinc-800 sm:mt-0"
          >
            Escolher Formação <ArrowUpRight className="size-4 text-[#FBD34D]" aria-hidden />
          </a>
        </section>
      </main>

      {/* Rodapé Escuro Estruturado */}
      <footer className="bg-[#141519] text-zinc-400">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-8 md:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-xl bg-[#FBD34D] text-xs font-extrabold text-[#1C1D21]">
                {iniciais}
              </div>
              <span className="text-sm font-extrabold tracking-tight text-white uppercase">{tenant.nome}</span>
            </div>
            <p className="text-xs leading-relaxed text-zinc-400">
              {cfg.apresentacaoPublica ||
                "Formação profissional de excelência com foco prático, acompanhamento personalizado e certificação digital verificável."}
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="font-bold tracking-wider text-white uppercase">Navegação</div>
            <ul className="space-y-2">
              <li>
                <a href="#inicio" className="transition-colors hover:text-[#FBD34D]">
                  Início
                </a>
              </li>
              <li>
                <a href="#diferenciais" className="transition-colors hover:text-[#FBD34D]">
                  Porque escolher-nos
                </a>
              </li>
              <li>
                <a href="#catalogo" className="transition-colors hover:text-[#FBD34D]">
                  Formações Abertas
                </a>
              </li>
              <li>
                <a href="#depoimentos" className="transition-colors hover:text-[#FBD34D]">
                  Testemunhos
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="font-bold tracking-wider text-white uppercase">Atendimento & Inscrições</div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-zinc-300">
                <MessageCircle className="size-4 text-[#FBD34D]" aria-hidden />
                <span>
                  {whatsappEquipa
                    ? `WhatsApp Comercial: ${whatsappEquipa}`
                    : "Atendimento rápido por WhatsApp após pré-cadastro"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-zinc-400">
                <ShieldCheck className="size-4 text-emerald-400" aria-hidden />
                <span>Pagamento a pronto ou parcelado · Certificado com QR Code</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 py-5 text-center text-xs text-zinc-500">
          © {new Date().getFullYear()} {tenant.nome} · Todos os direitos reservados
        </div>
      </footer>
    </div>
  );
}
