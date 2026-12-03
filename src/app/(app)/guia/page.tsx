import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  Compass,
  ExternalLink,
  GraduationCap,
  Keyboard,
  Megaphone,
  Smartphone,
  Sparkles,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { Badge, LinkButton } from "@/components/ui";
import { exigir } from "@/lib/auth";
import { comoCliente, obterConfiguracao } from "@/lib/mensagens/config";
import { NOMES_ESTADO_SUBSCRICAO, NOMES_PLANO } from "@/lib/planos";
import { BotaoCopiarUrl, type EtapaGuiaItem, GuiaInterativo } from "./guia-interativo";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Guia Passo a Passo",
};

export default async function GuiaPage() {
  const { user, db } = await exigir("painel:ver");

  const [
    nFormacoes,
    nSalas,
    nFormadores,
    nTurmas,
    nSessoes,
    nPresencas,
    nCertificados,
    nLeads,
    nFormandos,
    nMatriculas,
    nPagamentos,
    nCampanhas,
    nDespesas,
    nMensagens,
    primeiroFormador,
    primeiroFormando,
    cfg,
  ] = await Promise.all([
    db.formacao.count({ where: { ativa: true } }),
    db.sala.count({ where: { ativa: true } }),
    db.formador.count({ where: { ativo: true } }),
    db.turma.count({ where: { estado: { in: ["PLANEADA", "EM_CURSO"] } } }),
    db.sessao.count({ where: { estado: { not: "CANCELADA" } } }),
    db.presenca.count(),
    db.certificado.count(),
    db.lead.count(),
    db.formando.count(),
    db.matricula.count({ where: { estado: { not: "CANCELADA" } } }),
    db.pagamento.count(),
    db.campanha.count(),
    db.despesa.count(),
    db.mensagem.count(),
    db.formador.findFirst({
      where: { ativo: true },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true, portalToken: true },
    }),
    db.formando.findFirst({
      orderBy: { nome: "asc" },
      select: { id: true, nome: true, portalToken: true },
    }),
    obterConfiguracao(comoCliente(db), user.tenantId),
  ]);

  const tenant = user.tenant;
  const linkCatalogo = `/p/${tenant.slug}?utm_source=instagram&utm_campaign=destaque`;

  const etapas: EtapaGuiaItem[] = [
    {
      num: "01",
      pilar: "Ensino",
      titulo: "Catálogo, Salas & Agenda",
      subtitulo: "Configure cursos, salas, formadores com preço/hora e agende turmas sem conflitos.",
      previewPapel: `${nFormacoes} formações · ${nSalas} salas · ${nTurmas} turmas · ${nSessoes} sessões`,
      pronto: nFormacoes > 0 && nSalas > 0 && nFormadores > 0 && nTurmas > 0,
      acaoPrincipal: { rotulo: "Abrir Turmas", href: "/turmas" },
      acoesSecundarias: [
        { rotulo: "Formações", href: "/formacoes" },
        { rotulo: "Salas", href: "/salas" },
        { rotulo: "Formadores", href: "/formadores" },
        { rotulo: "Agenda", href: "/agenda" },
      ],
      subtarefas: [
        {
          rotulo: "Registar formações e salas",
          feito: nFormacoes > 0 && nSalas > 0,
          detalhe: `${nFormacoes} cursos · ${nSalas} salas`,
          href: "/formacoes",
        },
        {
          rotulo: "Cadastrar corpo de formadores",
          feito: nFormadores > 0,
          detalhe: `${nFormadores} ativo(s)`,
          href: "/formadores",
        },
        {
          rotulo: "Abrir turma e agendar sessões",
          feito: nTurmas > 0 && nSessoes > 0,
          detalhe: `${nTurmas} turmas · ${nSessoes} aulas`,
          href: "/turmas",
        },
      ],
      dicas: [
        {
          titulo: "Formações & Salas",
          texto: "Defina carga horária, categoria (Técnica ou Comportamental), investimento em Kwanzas e lotação de cada sala.",
        },
        {
          titulo: "Formadores",
          texto: "Configure o valor/hora por categoria ou curso e recolha avaliações pedagógicas nos 5 critérios (1 a 5).",
        },
        {
          titulo: "Validação anti-conflito",
          texto: "Ao agendar aulas numa turma, o sistema bloqueia automaticamente sobreposições de sala, formador ou horário.",
        },
      ],
    },
    {
      num: "02",
      pilar: "Comercial",
      titulo: "Catálogo Público & CRM de Leads",
      subtitulo: "Partilhe o link de pré-cadastro com dupla aceitação de preço/datas e acompanhe o funil.",
      previewPapel: `${nLeads} lead(s) captado(s) · /p/${tenant.slug}`,
      pronto: nLeads > 0,
      acaoPrincipal: { rotulo: "Abrir Leads", href: "/leads" },
      acoesSecundarias: [
        { rotulo: "Ver Catálogo Público", href: linkCatalogo, externo: true },
        { rotulo: "Formandos", href: "/formandos" },
      ],
      subtarefas: [
        {
          rotulo: "Ter turma aberta para o catálogo público",
          feito: nFormacoes > 0 && nTurmas > 0,
          detalhe: nTurmas > 0 ? "Visível online" : "Abrir turma",
          href: linkCatalogo,
        },
        {
          rotulo: "Captar primeiro pré-cadastro (lead)",
          feito: nLeads > 0,
          detalhe: `${nLeads} lead(s)`,
          href: "/leads",
        },
        {
          rotulo: "Converter lead em formando",
          feito: nFormandos > 0,
          detalhe: `${nFormandos} formando(s)`,
          href: "/formandos",
        },
      ],
      dicas: [
        {
          titulo: "Catálogo automático",
          texto: "Cursos ativos com turma aberta e sessões futuras aparecem automaticamente na página pública do centro.",
        },
        {
          titulo: "Dupla confirmação",
          texto: "O candidato escolhe a edição e confirma expressamente o investimento e o calendário antes de enviar.",
        },
        {
          titulo: "Timeline CRM & 1 clique",
          texto: "Registe contactos telefónicos/WhatsApp na ficha do lead e converta-o em Formando sem redigitar dados.",
        },
      ],
    },
    {
      num: "03",
      pilar: "Ensino",
      titulo: "Matrículas, Presenças & Certificados QR",
      subtitulo: "Matricule a pronto ou às parcelas, controle presenças nominais e emita diplomas verificáveis.",
      previewPapel: `${nMatriculas} matrículas · ${nPresencas} presenças · ${nCertificados} certificados`,
      pronto: nFormandos > 0 && nMatriculas > 0,
      acaoPrincipal: { rotulo: "+ Nova Matrícula", href: "/matriculas/nova" },
      acoesSecundarias: [
        { rotulo: `Formandos (${nFormandos})`, href: "/formandos" },
        { rotulo: "Turmas & Pautas", href: "/turmas" },
        ...(primeiroFormando
          ? [{ rotulo: `Ficha de ${primeiroFormando.nome.split(" ")[0]}`, href: `/formandos/${primeiroFormando.id}` }]
          : []),
      ],
      subtarefas: [
        {
          rotulo: "Registar matrícula com plano de parcelas",
          feito: nMatriculas > 0,
          detalhe: `${nMatriculas} ativa(s)`,
          href: "/matriculas/nova",
        },
        {
          rotulo: "Lançar presenças nominais nas aulas",
          feito: nPresencas > 0,
          detalhe: `${nPresencas} registo(s)`,
          href: "/turmas",
        },
        {
          rotulo: "Emitir certificado digital com QR Code",
          feito: nCertificados > 0,
          detalhe: `${nCertificados} emitido(s)`,
          href: "/turmas",
        },
      ],
      metricasExtras: [
        { rotulo: "Desconto fidelização (ex-formandos)", valor: `${cfg.descontoFidelizacaoPct}%` },
        { rotulo: "Crédito por novo indicado matriculado", valor: `${cfg.pontosPorIndicacao} pts` },
        { rotulo: "Limite de resgate por matrícula", valor: `Até ${cfg.limiteDescontoIndicacaoPct}%` },
      ],
      dicas: [
        {
          titulo: "Indicação & Fidelização",
          texto: "Ao indicar um formando no campo 'Indicado por', a primeira matrícula credita pontos automaticamente ao padrinho.",
        },
        {
          titulo: "Pauta A4 & Presenças",
          texto: "Marque presenças por aula dentro da turma e imprima a folha de presenças limpa em formato A4.",
        },
        {
          titulo: "Diplomas verificáveis",
          texto: "Cada certificado gera um código único e QR Code verificável publicamente em /verificar/[codigo].",
        },
      ],
    },
    {
      num: "04",
      pilar: "Financeiro",
      titulo: "Tesouraria, Recibos A4 & Honorários",
      subtitulo: "Receba via IBAN/Multicaixa Express, liquide aulas de formadores e acompanhe a margem.",
      previewPapel: `${nPagamentos} recebimentos · ${nDespesas} despesas`,
      pronto: nPagamentos > 0 || nDespesas > 0,
      acaoPrincipal: { rotulo: "Abrir Tesouraria", href: "/financeiro" },
      acoesSecundarias: [
        { rotulo: "Honorários", href: "/financeiro?tab=formadores" },
        { rotulo: "Rentabilidade", href: "/financeiro?tab=formacoes" },
        { rotulo: "Previsão 30/60/90 d", href: "/financeiro?tab=previsao" },
      ],
      subtarefas: [
        {
          rotulo: "Registar primeiro recebimento / recibo A4",
          feito: nPagamentos > 0,
          detalhe: `${nPagamentos} pagamento(s)`,
          href: "/financeiro",
        },
        {
          rotulo: "Registar despesas operacionais",
          feito: nDespesas > 0,
          detalhe: `${nDespesas} despesa(s)`,
          href: "/financeiro",
        },
        {
          rotulo: "Apurar honorários e previsão 30/60/90d",
          feito: nSessoes > 0 && nPagamentos > 0,
          detalhe: "Automático",
          href: "/financeiro?tab=formadores",
        },
      ],
      dicas: [
        {
          titulo: "Avisos IBAN / Multicaixa Express",
          texto: "Configure os dados bancários em Configurações para gerar avisos de pagamento e recibos A4 prontos a enviar.",
        },
        {
          titulo: "Folha de formadores automática",
          texto: "Cada sessão marcada como Realizada calcula horas × preço/hora e permite liquidação em 1 clique.",
        },
        {
          titulo: "Exportação contabilística",
          texto: "Compare rentabilidade por formação e exporte mapas CSV diretamente para a contabilidade.",
        },
      ],
    },
    {
      num: "05",
      pilar: "Automação",
      titulo: "WhatsApp Automático & Campanhas",
      subtitulo: "Automatize lembretes de parcelas, aniversários e campanhas segmentadas com controlo de margem.",
      previewPapel: tenant.moduloWhatsapp
        ? `Modo ${cfg.whatsappModo} · ${nMensagens} mensagens · ${nCampanhas} campanhas`
        : "Módulo disponível no plano Profissional ou superior",
      pronto:
        tenant.moduloWhatsapp &&
        (cfg.whatsappModo !== "DESATIVADO" || nMensagens > 0 || nCampanhas > 0),
      bloqueadoPlano: !tenant.moduloWhatsapp && !tenant.moduloCampanhas,
      etiquetaPlano: "Plano Profissional",
      acaoPrincipal: tenant.moduloCampanhas
        ? { rotulo: "Abrir Campanhas", href: "/campanhas" }
        : { rotulo: "Ver Configurações", href: "/configuracoes" },
      acoesSecundarias: [
        ...(tenant.moduloWhatsapp
          ? [
              { rotulo: `Mensagens (${nMensagens})`, href: "/mensagens" },
              { rotulo: "Emparelhar WhatsApp", href: "/configuracoes?tab=whatsapp" },
            ]
          : []),
        { rotulo: "Configurações", href: "/configuracoes" },
      ],
      subtarefas: [
        {
          rotulo: "Ativar WhatsApp (QR Code ou Simulação)",
          feito: tenant.moduloWhatsapp && cfg.whatsappModo !== "DESATIVADO",
          detalhe: tenant.moduloWhatsapp ? cfg.whatsappModo : "Inativo no plano",
          href: tenant.moduloWhatsapp ? "/configuracoes?tab=whatsapp" : "/configuracoes",
        },
        {
          rotulo: "Validar fila e entregas de mensagens",
          feito: nMensagens > 0,
          detalhe: `${nMensagens} registo(s)`,
          href: "/mensagens",
        },
        {
          rotulo: "Lançar campanha sazonal ou segmentada",
          feito: nCampanhas > 0,
          detalhe: `${nCampanhas} campanha(s)`,
          href: "/campanhas",
        },
      ],
      dicas: [
        {
          titulo: "Ligação segura por QR Code",
          texto: "Emparelhe o número oficial da academia em Configurações ou teste primeiro em modo Simulação.",
        },
        {
          titulo: "Campanhas com validação de margem",
          texto: "Crie campanhas (até 20%) segmentadas por profissão ou interesse, comparando orçamento com a sobra do mês.",
        },
        {
          titulo: "Rastreio completo",
          texto: "Em Mensagens, acompanhe cada disparo entre Pendente, Enviada, Entregue, Lida ou Falhada.",
        },
      ],
    },
    {
      num: "06",
      pilar: "Portais & IA",
      titulo: "Portais Móveis & Inteligência Executiva",
      subtitulo: "Links individuais sem palavra-passe para formadores/formandos e relatórios executivos.",
      previewPapel: tenant.moduloIa
        ? "Portais ativos · Relatórios IA (Claude) ativos"
        : "Links diretos para telemóvel · Sem palavra-passe",
      pronto: Boolean(primeiroFormador && primeiroFormando),
      bloqueadoPlano: !tenant.moduloPortais && !tenant.moduloIa,
      etiquetaPlano: "Plano Profissional",
      acaoPrincipal: { rotulo: "Central de Portais", href: "/portais" },
      acoesSecundarias: [
        ...(primeiroFormador
          ? [
              {
                rotulo: `Portal de ${primeiroFormador.nome.split(" ")[0]}`,
                href: `/portal/formador/${primeiroFormador.portalToken}`,
                externo: true,
              },
            ]
          : []),
        ...(primeiroFormando
          ? [
              {
                rotulo: `Portal de ${primeiroFormando.nome.split(" ")[0]}`,
                href: `/portal/formando/${primeiroFormando.portalToken}`,
                externo: true,
              },
            ]
          : []),
        ...(tenant.moduloIa ? [{ rotulo: "Inteligência IA", href: "/inteligencia" }] : []),
      ],
      subtarefas: [
        {
          rotulo: "Portal do Formador (aulas, sumários e honorários)",
          feito: Boolean(primeiroFormador),
          detalhe: primeiroFormador ? "Pronto a partilhar" : "Criar formador",
          href: primeiroFormador ? "/portais?tipo=formadores" : "/formadores",
        },
        {
          rotulo: "Portal do Formando (parcelas, pontos e convites)",
          feito: Boolean(primeiroFormando),
          detalhe: primeiroFormando ? "Pronto a partilhar" : "Criar formando",
          href: primeiroFormando ? "/portais?tipo=formandos" : "/formandos",
        },
        {
          rotulo: "Relatórios Executivos por IA (Direção)",
          feito: tenant.moduloIa,
          detalhe: tenant.moduloIa ? "Incluído no plano" : "Plano Direção & IA",
          href: "/inteligencia",
        },
      ],
      dicas: [
        {
          titulo: "Portal do Formador",
          texto: "Consulta de próximas sessões, confirmação de aulas dadas, extrato de honorários e média de avaliações.",
        },
        {
          titulo: "Portal do Formando",
          texto: "Calendário de aulas, estado de parcelas, download de certificados QR, pontos e convite direto no WhatsApp.",
        },
        {
          titulo: "Inteligência Executiva",
          texto: tenant.moduloIa
            ? "Gere relatórios semanais e mensais sobre receita, inadimplência e retenção com envio automático à direção."
            : "Disponível mediante activação do plano Direção & IA pela administração da plataforma.",
        },
      ],
    },
  ];

  const etapasElegiveis = etapas.filter((e) => !e.bloqueadoPlano);
  const etapasProntas = etapasElegiveis.filter((e) => e.pronto).length;
  const totalElegiveis = Math.max(1, etapasElegiveis.length);
  const pctPronto = Math.round((etapasProntas / totalElegiveis) * 100);
  const proximaEtapa = etapasElegiveis.find((e) => !e.pronto) ?? null;

  // Progresso por pilar para o painel lateral
  const pctEnsino = Math.round(
    (([nFormacoes > 0, nSalas > 0, nFormadores > 0, nTurmas > 0].filter(Boolean).length) / 4) * 100,
  );
  const pctComercial = Math.round(
    (([nLeads > 0, nFormandos > 0, nMatriculas > 0].filter(Boolean).length) / 3) * 100,
  );
  const pctFinanceiro = Math.round(
    (([nPagamentos > 0, nDespesas > 0, Boolean(primeiroFormador && primeiroFormando)].filter(Boolean).length) / 3) * 100,
  );

  const modulosPlano = [
    { nome: "WhatsApp", ativo: tenant.moduloWhatsapp },
    { nome: "Portais", ativo: tenant.moduloPortais },
    { nome: "Campanhas", ativo: tenant.moduloCampanhas },
    { nome: "IA Executiva", ativo: tenant.moduloIa },
  ];

  return (
    <div className="space-y-6">
      {/* Cabeçalho Editorial Limpo */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
            {tenant.nome} · Manual Interativo &amp; Checklist
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1C1D21] sm:text-3xl">
            Guia Passo a Passo
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LinkButton href={linkCatalogo} target="_blank" variante="secundario">
            Catálogo Público <ExternalLink className="size-3.5" aria-hidden />
          </LinkButton>
          <LinkButton
            href={proximaEtapa ? proximaEtapa.acaoPrincipal.href : "/portais"}
            variante="primario"
          >
            {proximaEtapa ? (
              <>
                <Sparkles className="size-4 text-[#FBD34D]" aria-hidden />
                Continuar: Etapa {proximaEtapa.num}
              </>
            ) : (
              <>
                <Smartphone className="size-4 text-[#FBD34D]" aria-hidden />
                Abrir Portais
              </>
            )}
          </LinkButton>
        </div>
      </div>

      {/* Hero Executivo de Maturidade Operacional (Carvão + Ouro) */}
      <div className="relative overflow-hidden rounded-3xl bg-[#1C1D21] p-6 text-white shadow-[0_14px_34px_-14px_rgba(28,29,33,0.38)] sm:p-7">
        <div
          className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-[#FBD34D]/12 blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#FBD34D]">
              <Compass className="size-3.5" aria-hidden />
              Roteiro de Operação · {etapasProntas} de {etapasElegiveis.length} etapas concluídas
            </div>

            <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              {proximaEtapa
                ? `Próximo passo recomendado: ${proximaEtapa.titulo}`
                : "Academia 100% operacional — todos os módulos prontos!"}
            </h2>

            <p className="text-xs leading-relaxed text-zinc-300 sm:text-sm">
              {proximaEtapa
                ? proximaEtapa.subtitulo
                : "O catálogo, matrículas, tesouraria e portais já têm dados reais. Use este guia como referência rápida para a sua equipa."}
            </p>

            {/* Barra segmentada das 6 etapas */}
            <div className="pt-1">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-zinc-400">
                <span>Progresso global</span>
                <span className="text-[#FBD34D]">{pctPronto}%</span>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {etapas.map((e) => (
                  <div key={e.num} className="space-y-1">
                    <div
                      className={
                        e.pronto
                          ? "h-2 rounded-full bg-[#FBD34D]"
                          : e.num === proximaEtapa?.num
                            ? "h-2 rounded-full bg-[#FBD34D]/45 ring-1 ring-[#FBD34D]"
                            : e.bloqueadoPlano
                              ? "h-2 rounded-full bg-white/10"
                              : "h-2 rounded-full bg-white/20"
                      }
                      title={`${e.num} · ${e.titulo}`}
                    />
                    <div className="text-center text-[10px] font-semibold text-zinc-400">{e.num}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 4 Mini-indicadores compactos em vidro escuro */}
          <div className="grid shrink-0 grid-cols-2 gap-2.5 sm:grid-cols-4 lg:w-[340px] lg:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Turmas</span>
                <GraduationCap className="size-3.5 text-[#FBD34D]" aria-hidden />
              </div>
              <div className="mt-1.5 text-xl font-bold text-white">{nTurmas}</div>
              <div className="text-[11px] text-zinc-400">{nFormacoes} cursos</div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Formandos</span>
                <Megaphone className="size-3.5 text-[#FBD34D]" aria-hidden />
              </div>
              <div className="mt-1.5 text-xl font-bold text-white">{nFormandos}</div>
              <div className="text-[11px] text-zinc-400">{nLeads} leads</div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Pagamentos</span>
                <Wallet className="size-3.5 text-emerald-400" aria-hidden />
              </div>
              <div className="mt-1.5 text-xl font-bold text-white">{nPagamentos}</div>
              <div className="text-[11px] text-zinc-400">{nDespesas} despesas</div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Certificados</span>
                <Award className="size-3.5 text-[#FBD34D]" aria-hidden />
              </div>
              <div className="mt-1.5 text-xl font-bold text-white">{nCertificados}</div>
              <div className="text-[11px] text-zinc-400">{nPresencas} presenças</div>
            </div>
          </div>
        </div>
      </div>

      {/* Workspace Principal + Inspetor Lateral Direito (Estilo Kintsugi) */}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_310px]">
        <div className="min-w-0">
          <GuiaInterativo etapas={etapas} proximaEtapaNum={proximaEtapa?.num ?? null} />
        </div>

        {/* Painel Inspetor Direito ("Info") */}
        <aside className="space-y-4 xl:sticky xl:top-6">
          {/* Resumo por Pilar */}
          <div className="rounded-3xl border border-zinc-200/70 bg-white p-5 shadow-[0_2px_20px_-4px_rgba(28,29,33,0.05)]">
            <div className="flex items-center justify-between border-b border-dotted border-zinc-200 pb-3">
              <h2 className="text-sm font-bold text-[#1C1D21]">Estado da Academia</h2>
              <span className="rounded-full bg-[#FAF9F5] px-2.5 py-0.5 text-[11px] font-semibold text-zinc-600">
                Info
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {[
                { label: "Ensino & Agenda", pct: pctEnsino, cor: "bg-[#FBD34D]" },
                { label: "Comercial & Alunos", pct: pctComercial, cor: "bg-[#1C1D21]" },
                { label: "Tesouraria & Portais", pct: pctFinanceiro, cor: "bg-emerald-600" },
              ].map((pilar) => (
                <div
                  key={pilar.label}
                  className="rounded-2xl border border-zinc-200/70 bg-[#FAF9F5]/80 p-3.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-600">{pilar.label}</span>
                    <span className="font-bold text-[#1C1D21]">{pilar.pct}%</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/80">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${pilar.cor}`}
                      style={{ width: `${Math.max(5, pilar.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Plano & Módulos */}
            <div className="mt-5 space-y-2.5 border-t border-dotted border-zinc-200 pt-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#1C1D21]">Plano Contratado</span>
                <Badge cor="amarelo">{NOMES_PLANO[tenant.plano]}</Badge>
              </div>
              <div className="flex items-baseline">
                <span className="text-zinc-400">Subscrição</span>
                <span className="leader-dots" />
                <span className="font-semibold text-[#1C1D21]">
                  {NOMES_ESTADO_SUBSCRICAO[tenant.estadoSubscricao]}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {modulosPlano.map((m) => (
                  <span
                    key={m.nome}
                    className={
                      m.ativo
                        ? "inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200/80"
                        : "inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-medium text-zinc-400"
                    }
                  >
                    {m.ativo && <CheckCircle2 className="size-3" aria-hidden />}
                    {m.nome}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Cartão Link Público para Anúncios */}
          <div className="rounded-3xl border border-zinc-200/70 bg-white p-5 shadow-[0_2px_20px_-4px_rgba(28,29,33,0.05)]">
            <h3 className="text-sm font-bold text-[#1C1D21]">Link de Captação Pública</h3>
            <p className="mt-1 text-xs text-zinc-500">
              Use este endereço na bio do Instagram, anúncios Meta ou WhatsApp Business.
            </p>
            <code className="mt-3 block break-all rounded-2xl border border-zinc-200/80 bg-[#FAF9F5] px-3 py-2.5 font-mono text-[11px] text-[#1C1D21]">
              {linkCatalogo}
            </code>
            <div className="mt-3 flex flex-wrap gap-2">
              <BotaoCopiarUrl caminho={linkCatalogo} rotulo="Copiar URL" />
              <Link
                href={linkCatalogo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1C1D21] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-zinc-800"
              >
                Abrir <ExternalLink className="size-3 text-[#FBD34D]" aria-hidden />
              </Link>
            </div>
          </div>

          {/* Atalhos Rápidos & Teclado */}
          <div className="rounded-3xl border border-zinc-200/70 bg-white p-5 shadow-[0_2px_20px_-4px_rgba(28,29,33,0.05)]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1C1D21]">Atalhos Rápidos</h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF9F5] px-2.5 py-1 text-[11px] font-semibold text-zinc-600 ring-1 ring-zinc-200/80">
                <Keyboard className="size-3" aria-hidden /> ⌘K / Ctrl+K
              </span>
            </div>
            <div className="mt-3 space-y-1.5 text-xs">
              {[
                { label: "Nova Matrícula", href: "/matriculas/nova" },
                { label: "Agenda de Aulas", href: "/agenda" },
                { label: "Tesouraria & Recibos", href: "/financeiro" },
                { label: "Central de Portais", href: "/portais" },
                ...(tenant.moduloIa ? [{ label: "Inteligência Executiva (IA)", href: "/inteligencia" }] : []),
              ].map((atalho) => (
                <Link
                  key={atalho.href}
                  href={atalho.href}
                  className="group flex items-center justify-between rounded-2xl px-3 py-2 font-medium text-zinc-600 transition-colors hover:bg-[#FAF9F5] hover:text-[#1C1D21]"
                >
                  <span>{atalho.label}</span>
                  <ArrowUpRight className="size-3.5 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#1C1D21]" />
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
