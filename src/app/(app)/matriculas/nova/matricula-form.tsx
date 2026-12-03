"use client";

import { Award, Calendar, CheckCircle2, CreditCard, Gift, Sparkles, Tag, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { EtapasForm } from "@/components/etapas-form";
import { Alerta, Badge, Button, Field, Input, LinkButton, Select, Tabela, Td, Th } from "@/components/ui";
import { useFormAcao } from "@/components/form-acao";
import { dataSimples, formatData } from "@/lib/datas";
import { formatKz, parseKz } from "@/lib/money";
import { gerarParcelas } from "@/lib/parcelas";
import {
  NOMES_MESES,
  REGRAS_RETENCAO_PADRAO,
  calcularDescontoFidelizacao,
  calcularDescontoPontos,
  consolidarDescontosMatricula,
  type RegrasRetencao,
} from "@/lib/retencao";
import { criarMatricula } from "../actions";

export type FormandoOpcao = {
  id: string;
  nome: string;
  whatsapp: string;
  formacoesAnteriores?: number;
  saldoPontos?: number;
};

export type TurmaOpcao = {
  id: string;
  codigo: string;
  formacaoId?: string;
  formacao: string;
  estado: string;
  /** Cêntimos, em string (bigint não é serializável para o cliente). */
  preco: string;
  vagas: number | null;
  ocupadas: number;
};

export type CampanhaOpcao = {
  id: string;
  nome: string;
  tipo: string;
  descontoPct: number;
  mesValidade: number | null;
  anoValidade: number | null;
  formacaoId: string | null;
  orcamentoMax: string | null;
  descontoConsumido: string;
};

const METODOS: [string, string][] = [
  ["MULTICAIXA", "Multicaixa Express"],
  ["REFERENCIA", "Pagamento por referência"],
  ["TRANSFERENCIA", "Transferência bancária"],
  ["NUMERARIO", "Numerário"],
  ["TPA", "TPA"],
  ["OUTRO", "Outro"],
];

export function MatriculaForm({
  formandos,
  turmas,
  campanhas = [],
  regras = REGRAS_RETENCAO_PADRAO,
  formandoInicial,
  turmaInicial,
  hoje,
  voltarPara,
  cancelarHref,
}: {
  formandos: FormandoOpcao[];
  turmas: TurmaOpcao[];
  campanhas?: CampanhaOpcao[];
  regras?: RegrasRetencao;
  formandoInicial: string;
  turmaInicial: string;
  hoje: string;
  voltarPara: string;
  cancelarHref: string;
}) {
  const { estado, onSubmit, pendente } = useFormAcao(criarMatricula);
  const e = estado?.erros ?? {};

  const formandoIniObj = formandos.find((f) => f.id === formandoInicial);
  const [formandoId, setFormandoId] = useState(formandoInicial);
  const [pesquisa, setPesquisa] = useState("");
  const [turmaId, setTurmaId] = useState(turmaInicial);
  const [aplicarFidelizacao, setAplicarFidelizacao] = useState((formandoIniObj?.formacoesAnteriores ?? 0) >= 1);
  const [campanhaId, setCampanhaId] = useState("");
  const [pontosResgatados, setPontosResgatados] = useState(0);
  const [desconto, setDesconto] = useState("");
  const [numParcelas, setNumParcelas] = useState(1);
  const [dataPrimeira, setDataPrimeira] = useState(hoje);
  const [pagarJa, setPagarJa] = useState(false);

  const formandosFiltrados = useMemo(() => {
    const q = pesquisa.trim().toLowerCase();
    const digitos = q.replace(/\D/g, "");
    const lista = q
      ? formandos.filter((f) => f.nome.toLowerCase().includes(q) || (digitos.length >= 3 && f.whatsapp.includes(digitos)))
      : formandos;
    const selecionado = formandos.find((f) => f.id === formandoId);
    return selecionado && !lista.includes(selecionado) ? [selecionado, ...lista] : lista;
  }, [formandos, pesquisa, formandoId]);

  const formando = formandos.find((f) => f.id === formandoId);
  const turma = turmas.find((t) => t.id === turmaId);
  const preco = turma ? BigInt(turma.preco) : null;

  const campanhasCompativeis = useMemo(() => {
    if (!turma) return campanhas;
    return campanhas.filter((c) => !c.formacaoId || c.formacaoId === turma.formacaoId);
  }, [campanhas, turma]);

  const campanhaSelecionada = campanhasCompativeis.find((c) => c.id === campanhaId) ?? null;

  const formacoesAnteriores = formando?.formacoesAnteriores ?? 0;
  const saldoPontos = formando?.saldoPontos ?? 0;
  const maxPontosPeloLimite =
    regras.percentagemPorPonto > 0 ? Math.floor(regras.limiteDescontoIndicacaoPct / regras.percentagemPorPonto) : 0;
  const maxPontosResgataveis = Math.min(saldoPontos, maxPontosPeloLimite);

  const descFidelizacao = useMemo(() => {
    if (!preco || !aplicarFidelizacao) return { elegivel: false, percentagem: 0, valorDesconto: 0n };
    return calcularDescontoFidelizacao({
      precoBase: preco,
      formacoesAnteriores,
      descontoFidelizacaoPct: regras.descontoFidelizacaoPct,
    });
  }, [preco, aplicarFidelizacao, formacoesAnteriores, regras.descontoFidelizacaoPct]);

  const descCampanha = useMemo(() => {
    if (!preco || !campanhaSelecionada || campanhaSelecionada.descontoPct <= 0) {
      return { percentagem: 0, valorDesconto: 0n };
    }
    const pct = Math.min(100, Math.max(0, campanhaSelecionada.descontoPct));
    return {
      percentagem: pct,
      valorDesconto: (preco * BigInt(pct)) / 100n,
    };
  }, [preco, campanhaSelecionada]);

  const descPontos = useMemo(() => {
    if (!preco) return { pontosUsados: 0, percentagem: 0, valorDesconto: 0n };
    return calcularDescontoPontos({
      precoBase: preco,
      saldoPontos,
      pontosSolicitados: pontosResgatados,
      percentagemPorPonto: regras.percentagemPorPonto,
      limiteDescontoIndicacaoPct: regras.limiteDescontoIndicacaoPct,
    });
  }, [preco, saldoPontos, pontosResgatados, regras.percentagemPorPonto, regras.limiteDescontoIndicacaoPct]);

  const valorDescontoManual = desconto.trim() ? parseKz(desconto) : 0n;

  const consolidado = useMemo(() => {
    if (preco === null || valorDescontoManual === null) return null;
    return consolidarDescontosMatricula({
      precoBase: preco,
      descontoFidelizacao: descFidelizacao.valorDesconto,
      descontoCampanha: descCampanha.valorDesconto,
      descontoPontos: descPontos.valorDesconto,
      descontoManual: valorDescontoManual,
    });
  }, [preco, descFidelizacao.valorDesconto, descCampanha.valorDesconto, descPontos.valorDesconto, valorDescontoManual]);

  const total = consolidado?.valorFinal ?? null;
  const descontoTotal = consolidado?.descontoTotal ?? 0n;
  const lotada = turma && turma.vagas !== null && turma.ocupadas >= turma.vagas;

  const orcamentoCampanhaExcedido = useMemo(() => {
    if (!campanhaSelecionada || !campanhaSelecionada.orcamentoMax || !consolidado) return false;
    const max = BigInt(campanhaSelecionada.orcamentoMax);
    const consumido = BigInt(campanhaSelecionada.descontoConsumido || "0");
    return consumido + consolidado.descontoTotal > max;
  }, [campanhaSelecionada, consolidado]);

  const plano = useMemo(() => {
    if (total === null || total <= 0n) return null;
    try {
      return gerarParcelas(total, numParcelas, dataSimples(dataPrimeira));
    } catch {
      return null;
    }
  }, [total, numParcelas, dataPrimeira]);

  const erroDesconto =
    e.desconto ??
    (valorDescontoManual === null
      ? "Valor inválido."
      : preco !== null && total !== null && total <= 0n
        ? "O desconto total tem de ser inferior ao preço da formação."
        : undefined);

  function aoMudarFormando(novoId: string) {
    setFormandoId(novoId);
    const f = formandos.find((item) => item.id === novoId);
    setAplicarFidelizacao((f?.formacoesAnteriores ?? 0) >= 1);
    setPontosResgatados(0);
  }

  function aoMudarTurma(novoId: string) {
    setTurmaId(novoId);
    const t = turmas.find((item) => item.id === novoId);
    if (t && campanhaId) {
      const c = campanhas.find((item) => item.id === campanhaId);
      if (c && c.formacaoId && c.formacaoId !== t.formacaoId) {
        setCampanhaId("");
      }
    }
  }

  const etapa1Ok = Boolean(formandoId && turmaId);
  const etapa2Ok = Boolean(etapa1Ok && plano && total !== null && total > 0n);

  return (
    <div>
      <EtapasForm
        etapas={[
          { numero: 1, titulo: "Formando e Turma", concluida: etapa1Ok, ativa: !etapa1Ok },
          { numero: 2, titulo: "Descontos e Plano", concluida: etapa2Ok, ativa: etapa1Ok && !etapa2Ok },
          { numero: 3, titulo: "Confirmação", ativa: etapa2Ok },
        ]}
      />
      <form onSubmit={onSubmit} className="space-y-7 p-5 sm:p-7" noValidate>
      {estado?.erro && <Alerta>{estado.erro}</Alerta>}
      <input type="hidden" name="voltarPara" value={voltarPara} />

      {/* Formando */}
      <fieldset className="space-y-3">
        <legend className="flex items-center gap-2 text-sm font-bold text-zinc-900">
          <Users className="size-4 text-zinc-500" aria-hidden />
          Formando
        </legend>
        {!formandoInicial && (
          <Input
            type="search"
            value={pesquisa}
            onChange={(ev) => setPesquisa(ev.target.value)}
            placeholder="Filtrar por nome ou WhatsApp…"
            aria-label="Filtrar formandos"
          />
        )}
        <Field label="Formando *" htmlFor="formandoId" erro={e.formandoId}>
          <Select id="formandoId" name="formandoId" value={formandoId} onChange={(ev) => aoMudarFormando(ev.target.value)} required>
            <option value="">Escolha o formando…</option>
            {formandosFiltrados.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome} · {f.whatsapp}
                {(f.formacoesAnteriores ?? 0) >= 1 ? ` · ${f.formacoesAnteriores} form. ant.` : ""}
                {(f.saldoPontos ?? 0) > 0 ? ` · ${f.saldoPontos} pts` : ""}
              </option>
            ))}
          </Select>
        </Field>
      </fieldset>

      {/* Turma */}
      <fieldset className="space-y-3">
        <legend className="flex items-center gap-2 text-sm font-bold text-zinc-900">
          <Calendar className="size-4 text-zinc-500" aria-hidden />
          Turma
        </legend>
        <Field label="Turma *" htmlFor="turmaId" erro={e.turmaId}>
          <Select id="turmaId" name="turmaId" value={turmaId} onChange={(ev) => aoMudarTurma(ev.target.value)} required>
            <option value="">Escolha a turma…</option>
            {turmas.map((t) => (
              <option key={t.id} value={t.id}>
                {t.formacao} · {t.codigo} · {formatKz(BigInt(t.preco))}
                {t.vagas !== null ? ` · ${t.ocupadas}/${t.vagas} vagas` : ""}
              </option>
            ))}
          </Select>
        </Field>
        {turmas.length === 0 && <Alerta tipo="aviso">Não há turmas planeadas ou em curso.</Alerta>}
        {turma && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-200/80 bg-[#FAF9F5] px-4 py-3 text-sm text-zinc-700">
            <div>
              <div className="font-semibold text-zinc-900">{turma.formacao}</div>
              <div className="text-xs text-zinc-500">
                Turma {turma.codigo} · {turma.estado === "EM_CURSO" ? "Em curso" : "Planeada"}
                {turma.vagas !== null && ` · ${turma.ocupadas} de ${turma.vagas} vagas ocupadas`}
              </div>
            </div>
            <div className="rounded-full bg-white px-3.5 py-1 text-xs font-bold text-zinc-900 ring-1 ring-zinc-200/80">
              Preço base: {formatKz(BigInt(turma.preco))}
            </div>
          </div>
        )}
        {lotada && (
          <Alerta tipo="aviso">
            <p>Esta turma já tem todas as vagas preenchidas.</p>
            <label className="mt-2 flex items-center gap-2">
              <input type="checkbox" name="ignorarVagas" className="size-4 accent-[#1C1D21]" />
              Matricular mesmo assim (excede as vagas)
            </label>
          </Alerta>
        )}
      </fieldset>

      {/* Benefícios e Descontos */}
      <fieldset className="space-y-5 rounded-3xl border border-zinc-200/80 bg-[#FAF9F5] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#1C1D21] text-[#FBD34D] shadow-2xs">
              <Tag className="size-4" aria-hidden />
            </div>
            <div>
              <legend className="text-base font-bold tracking-tight text-zinc-900">Benefícios e Descontos</legend>
              <p className="mt-0.5 text-xs text-zinc-500">
                Aplique fidelização, campanhas ativas, pontos de indicação ou um ajuste comercial.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {descontoTotal > 0n ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/90 px-3 py-1 text-xs font-bold text-emerald-800">
                <Sparkles className="size-3.5" aria-hidden />
                Poupança: -{formatKz(descontoTotal)}
              </span>
            ) : (
              <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-zinc-500 ring-1 ring-zinc-200/80">
                Sem descontos aplicados
              </span>
            )}
          </div>
        </div>

        {/* 1. Fidelização */}
        <label
          className={`flex items-start gap-3.5 rounded-2xl border p-4 transition-all ${
            formacoesAnteriores >= 1
              ? aplicarFidelizacao
                ? "cursor-pointer border-[#FBD34D] bg-[#FBD34D]/15 shadow-2xs"
                : "cursor-pointer border-zinc-200/90 bg-white hover:border-zinc-300"
              : "cursor-not-allowed border-zinc-200/60 bg-white/65"
          }`}
        >
          <input
            type="checkbox"
            name="aplicarFidelizacao"
            checked={aplicarFidelizacao && formacoesAnteriores >= 1}
            disabled={formacoesAnteriores < 1}
            onChange={(ev) => setAplicarFidelizacao(ev.target.checked)}
            className="mt-1 size-4 rounded accent-[#1C1D21] disabled:cursor-not-allowed disabled:opacity-40"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Award
                  className={`size-4 shrink-0 ${formacoesAnteriores >= 1 ? "text-[#1C1D21]" : "text-zinc-400"}`}
                  aria-hidden
                />
                <span className={`text-sm font-semibold ${formacoesAnteriores >= 1 ? "text-zinc-900" : "text-zinc-500"}`}>
                  Desconto de fidelização (-{regras.descontoFidelizacaoPct}%)
                </span>
              </div>

              {formacoesAnteriores >= 1 ? (
                descFidelizacao.valorDesconto > 0n ? (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                    -{formatKz(descFidelizacao.valorDesconto)}
                  </span>
                ) : (
                  <Badge cor="verde">Elegível</Badge>
                )
              ) : (
                <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-500">
                  Indisponível
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-zinc-500">
              {formacoesAnteriores >= 1
                ? `Este formando já concluiu ou frequentou ${formacoesAnteriores} formação(ões) neste centro.`
                : "Ativado automaticamente para formandos com pelo menos 1 formação anterior no centro."}
            </p>
          </div>
        </label>

        {/* 2. Campanha (largura total para nunca cortar o texto) + 3 & 4. Pontos e Desconto extra (2 colunas folgadas) */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field
              label="Campanha promocional (opcional)"
              htmlFor="campanhaId"
              erro={e.campanhaId}
              ajuda={
                campanhasCompativeis.length > 0
                  ? `${campanhasCompativeis.length} campanha(s) vigente(s) disponível(is) para esta formação.`
                  : "Não existem campanhas promocionais ativas para esta formação neste mês."
              }
            >
              <Select id="campanhaId" name="campanhaId" value={campanhaId} onChange={(ev) => setCampanhaId(ev.target.value)}>
                <option value="">Sem campanha aplicada</option>
                {campanhasCompativeis.map((c) => {
                  const validade =
                    c.mesValidade && c.anoValidade ? ` · ${NOMES_MESES[c.mesValidade] ?? c.mesValidade}/${c.anoValidade}` : "";
                  return (
                    <option key={c.id} value={c.id}>
                      {c.nome} (-{c.descontoPct}%){validade}
                    </option>
                  );
                })}
              </Select>
            </Field>
          </div>

          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="pontosResgatados" className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-700">
                <Gift className="size-3.5 text-zinc-500" aria-hidden />
                Resgatar pontos de indicação
              </label>
              <div className="flex items-center gap-1.5">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    saldoPontos > 0 ? "bg-[#FBD34D]/50 text-[#1C1D21]" : "bg-zinc-100 text-zinc-500"
                  }`}
                >
                  Saldo: {saldoPontos} pts
                </span>
                {saldoPontos > 0 && maxPontosResgataveis > 0 && pontosResgatados < maxPontosResgataveis && (
                  <button
                    type="button"
                    onClick={() => setPontosResgatados(maxPontosResgataveis)}
                    className="cursor-pointer rounded-full bg-[#1C1D21] px-2.5 py-0.5 text-[11px] font-semibold text-[#FBD34D] transition-opacity hover:opacity-90"
                  >
                    Usar máx.
                  </button>
                )}
              </div>
            </div>
            <Input
              id="pontosResgatados"
              name="pontosResgatados"
              type="number"
              min={0}
              max={maxPontosResgataveis}
              disabled={saldoPontos <= 0}
              value={pontosResgatados}
              onChange={(ev) => {
                const n = Math.max(0, Math.min(maxPontosResgataveis, Math.floor(Number(ev.target.value) || 0)));
                setPontosResgatados(n);
              }}
            />
            {e.pontosResgatados ? (
              <p className="mt-1.5 text-xs text-red-600">{e.pontosResgatados}</p>
            ) : (
              <p className="mt-1.5 text-xs text-zinc-500">
                {saldoPontos > 0
                  ? `Pode resgatar até ${maxPontosResgataveis} pts (-${maxPontosResgataveis * regras.percentagemPorPonto}%).`
                  : "Este formando ainda não acumulou pontos de indicação."}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <Field
              label="Desconto comercial extra (Kz)"
              htmlFor="desconto"
              erro={erroDesconto}
              ajuda="Ajuste comercial pontual aprovado pela direção."
            >
              <Input
                id="desconto"
                name="desconto"
                inputMode="decimal"
                placeholder="0,00"
                value={desconto}
                onChange={(ev) => setDesconto(ev.target.value)}
              />
            </Field>
          </div>
        </div>

        {orcamentoCampanhaExcedido && (
          <Alerta tipo="aviso">
            O desconto total desta matrícula ultrapassa o orçamento máximo disponível da campanha selecionada.
          </Alerta>
        )}

        {/* Resumo consolidado de descontos */}
        {preco !== null && consolidado !== null && (
          <div className="space-y-2 rounded-2xl border border-zinc-200/80 bg-white p-4 text-sm">
            <div className="flex items-baseline justify-between text-xs text-zinc-500">
              <span>Preço base da formação</span>
              <span className="leader-dots" />
              <span className="font-semibold text-zinc-900">{formatKz(preco)}</span>
            </div>
            {descFidelizacao.valorDesconto > 0n && (
              <div className="flex items-baseline justify-between text-xs text-emerald-700">
                <span>Desconto de fidelização (-{descFidelizacao.percentagem}%)</span>
                <span className="leader-dots" />
                <span className="font-semibold">-{formatKz(descFidelizacao.valorDesconto)}</span>
              </div>
            )}
            {descCampanha.valorDesconto > 0n && campanhaSelecionada && (
              <div className="flex items-baseline justify-between text-xs text-emerald-700">
                <span>
                  Campanha {campanhaSelecionada.nome} (-{descCampanha.percentagem}%)
                </span>
                <span className="leader-dots" />
                <span className="font-semibold">-{formatKz(descCampanha.valorDesconto)}</span>
              </div>
            )}
            {descPontos.valorDesconto > 0n && (
              <div className="flex items-baseline justify-between text-xs text-emerald-700">
                <span>
                  Resgate de {descPontos.pontosUsados} ponto(s) (-{descPontos.percentagem}%)
                </span>
                <span className="leader-dots" />
                <span className="font-semibold">-{formatKz(descPontos.valorDesconto)}</span>
              </div>
            )}
            {valorDescontoManual && valorDescontoManual > 0n && (
              <div className="flex items-baseline justify-between text-xs text-emerald-700">
                <span>Desconto comercial manual</span>
                <span className="leader-dots" />
                <span className="font-semibold">-{formatKz(valorDescontoManual)}</span>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2.5 text-sm font-bold text-zinc-900">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-emerald-600" aria-hidden />
                Valor final da matrícula
              </span>
              <span className="text-base">{formatKz(consolidado.valorFinal)}</span>
            </div>
          </div>
        )}
      </fieldset>

      {/* Plano */}
      <fieldset className="space-y-3">
        <legend className="flex items-center gap-2 text-sm font-bold text-zinc-900">
          <CreditCard className="size-4 text-zinc-500" aria-hidden />
          Plano de pagamento
        </legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Plano" htmlFor="numParcelas" erro={e.numParcelas}>
            <Select
              id="numParcelas"
              name="numParcelas"
              value={numParcelas}
              onChange={(ev) => setNumParcelas(Number(ev.target.value))}
            >
              <option value={1}>À vista (1 pagamento)</option>
              {Array.from({ length: 11 }, (_, i) => i + 2).map((n) => (
                <option key={n} value={n}>
                  {n} parcelas mensais
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label={numParcelas === 1 ? "Data de pagamento" : "Data da 1.ª parcela"}
            htmlFor="dataPrimeira"
            erro={e.dataPrimeira}
          >
            <Input
              id="dataPrimeira"
              name="dataPrimeira"
              type="date"
              value={dataPrimeira}
              onChange={(ev) => setDataPrimeira(ev.target.value)}
              required
            />
          </Field>
        </div>

        {plano && total !== null && (
          <div className="overflow-hidden rounded-2xl border border-zinc-200/80">
            <div className="flex flex-wrap justify-between gap-2 bg-[#FAF9F5] px-4 py-2.5 text-sm">
              <span className="text-zinc-600">Pré-visualização do plano</span>
              <span className="text-zinc-800">
                Total: <strong className="text-zinc-900">{formatKz(total)}</strong>
              </span>
            </div>
            <Tabela>
              <thead>
                <tr>
                  <Th>Parcela</Th>
                  <Th>Vencimento</Th>
                  <Th className="text-right">Valor</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {plano.map((p) => (
                  <tr key={p.numero}>
                    <Td>{p.numero}</Td>
                    <Td>{formatData(p.vencimento)}</Td>
                    <Td className="text-right font-medium">{formatKz(p.valor)}</Td>
                  </tr>
                ))}
              </tbody>
            </Tabela>
          </div>
        )}
      </fieldset>

      {/* Pagamento imediato */}
      <fieldset className="space-y-3">
        <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border border-zinc-200/80 bg-[#FAF9F5]/70 px-4 transition-colors hover:border-zinc-300">
          <input
            type="checkbox"
            name="pagarJa"
            checked={pagarJa}
            onChange={(ev) => setPagarJa(ev.target.checked)}
            className="size-4 accent-[#1C1D21]"
          />
          <span className="text-sm text-zinc-700">
            Registar já o pagamento da 1.ª parcela
            {plano && <strong className="text-zinc-900"> ({formatKz(plano[0].valor)})</strong>}
          </span>
        </label>
        {pagarJa && (
          <div className="grid gap-4 rounded-2xl border border-zinc-200/80 bg-[#FAF9F5]/50 p-4 sm:grid-cols-3">
            <Field label="Método *" htmlFor="metodo" erro={e.metodo}>
              <Select id="metodo" name="metodo" defaultValue="MULTICAIXA">
                {METODOS.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Referência" htmlFor="referencia" erro={e.referencia}>
              <Input id="referencia" name="referencia" placeholder="N.º da transação" />
            </Field>
            <Field label="Recibo AGT" htmlFor="referenciaRecibo" erro={e.referenciaRecibo}>
              <Input id="referenciaRecibo" name="referenciaRecibo" placeholder="Ref. do recibo" />
            </Field>
          </div>
        )}
      </fieldset>

      <div className="flex flex-col-reverse gap-2 border-t border-zinc-100 pt-4 sm:flex-row sm:justify-end">
        <LinkButton href={cancelarHref} variante="secundario">
          Cancelar
        </LinkButton>
        <Button type="submit" disabled={pendente || !plano || !formandoId}>
          {pendente ? "A matricular…" : "Confirmar matrícula"}
        </Button>
      </div>
    </form>
    </div>
  );
}
