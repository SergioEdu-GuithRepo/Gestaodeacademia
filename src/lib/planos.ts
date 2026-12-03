import type { EstadoSubscricao, PlanoSaaS } from "@prisma/client";

/**
 * Regras puras do módulo SaaS de Planos, Limites e Controlo de Módulos (/plataforma).
 * Valores monetários em cêntimos AOA (BigInt).
 */

export type ModuloSaaS = "whatsapp" | "portais" | "campanhas" | "ia";

export type PresetPlano = {
  codigo: PlanoSaaS;
  nome: string;
  descricao: string;
  valorMensalCentimos: bigint;
  limiteFormandos: number | null;
  limiteUtilizadores: number | null;
  limiteTurmasAtivas: number | null;
  moduloWhatsapp: boolean;
  moduloPortais: boolean;
  moduloCampanhas: boolean;
  moduloIa: boolean;
};

export const PRESETS_PLANO: Record<PlanoSaaS, PresetPlano> = {
  ESSENCIAL: {
    codigo: "ESSENCIAL",
    nome: "Essencial",
    descricao: "Centros pequenos: cursos, turmas, presenças, parcelas, recibos e certificados QR.",
    valorMensalCentimos: 55_000_00n,
    limiteFormandos: 100,
    limiteUtilizadores: 3,
    limiteTurmasAtivas: 10,
    moduloWhatsapp: false,
    moduloPortais: false,
    moduloCampanhas: false,
    moduloIa: false,
  },
  PROFISSIONAL: {
    codigo: "PROFISSIONAL",
    nome: "Profissional",
    descricao: "Automação WhatsApp, Portais do Formando/Formador, CRM, Campanhas e Fidelização.",
    valorMensalCentimos: 110_000_00n,
    limiteFormandos: 350,
    limiteUtilizadores: 8,
    limiteTurmasAtivas: 30,
    moduloWhatsapp: true,
    moduloPortais: true,
    moduloCampanhas: true,
    moduloIa: false,
  },
  DIRECAO_IA: {
    codigo: "DIRECAO_IA",
    nome: "Direção & IA",
    descricao: "Tudo ilimitado + Relatórios Automáticos por IA (Claude) e Alertas Imediatos.",
    valorMensalCentimos: 210_000_00n,
    limiteFormandos: null,
    limiteUtilizadores: null,
    limiteTurmasAtivas: null,
    moduloWhatsapp: true,
    moduloPortais: true,
    moduloCampanhas: true,
    moduloIa: true,
  },
  PERSONALIZADO: {
    codigo: "PERSONALIZADO",
    nome: "Personalizado",
    descricao: "Limites, mensalidade e módulos configurados à medida pelo Super-Admin.",
    valorMensalCentimos: 150_000_00n,
    limiteFormandos: null,
    limiteUtilizadores: null,
    limiteTurmasAtivas: null,
    moduloWhatsapp: true,
    moduloPortais: true,
    moduloCampanhas: true,
    moduloIa: true,
  },
};

export const NOMES_PLANO: Record<PlanoSaaS, string> = {
  ESSENCIAL: "Essencial",
  PROFISSIONAL: "Profissional",
  DIRECAO_IA: "Direção & IA",
  PERSONALIZADO: "Personalizado",
};

export const NOMES_ESTADO_SUBSCRICAO: Record<EstadoSubscricao, string> = {
  EXPERIMENTAL: "Experimental",
  ATIVA: "Ativa",
  VENCIDA: "Vencida",
  SUSPENSA: "Suspensa",
};

export const CORES_ESTADO_SUBSCRICAO: Record<
  EstadoSubscricao,
  "cinza" | "verde" | "vermelho" | "amarelo" | "azul"
> = {
  EXPERIMENTAL: "azul",
  ATIVA: "verde",
  VENCIDA: "amarelo",
  SUSPENSA: "vermelho",
};

export type DadosSubscricaoTenant = {
  plano: PlanoSaaS;
  estadoSubscricao: EstadoSubscricao;
  valorMensalCentimos: bigint;
  renovacaoEm: Date | null;
  limiteFormandos: number | null;
  limiteUtilizadores: number | null;
  limiteTurmasAtivas: number | null;
  moduloWhatsapp: boolean;
  moduloPortais: boolean;
  moduloCampanhas: boolean;
  moduloIa: boolean;
};

export type ResumoSubscricao = {
  estadoEfetivo: EstadoSubscricao;
  diasRestantes: number | null;
  aVencerEmBreve: boolean;
  vencida: boolean;
  bloqueada: boolean;
  aviso: string | null;
};

const DIA_MS = 86_400_000;

/** Calcula o estado efetivo da subscrição considerando a data de renovação. */
export function resumirSubscricao(
  t: Pick<DadosSubscricaoTenant, "estadoSubscricao" | "renovacaoEm">,
  agora = new Date(),
): ResumoSubscricao {
  const diasRestantes =
    t.renovacaoEm !== null ? Math.ceil((t.renovacaoEm.getTime() - agora.getTime()) / DIA_MS) : null;

  if (t.estadoSubscricao === "SUSPENSA") {
    return {
      estadoEfetivo: "SUSPENSA",
      diasRestantes,
      aVencerEmBreve: false,
      vencida: true,
      bloqueada: true,
      aviso: "A subscrição deste centro encontra-se suspensa. Contacte a administração da plataforma.",
    };
  }

  const passouData = diasRestantes !== null && diasRestantes < 0;
  if (t.estadoSubscricao === "VENCIDA" || passouData) {
    const atraso = diasRestantes !== null && diasRestantes < 0 ? Math.abs(diasRestantes) : 0;
    return {
      estadoEfetivo: "VENCIDA",
      diasRestantes,
      aVencerEmBreve: false,
      vencida: true,
      bloqueada: false,
      aviso:
        atraso > 0
          ? `Subscrição vencida há ${atraso} dia(s). Regularize a renovação para evitar suspensão do acesso.`
          : "Subscrição vencida. Regularize a renovação junto da administração da plataforma.",
    };
  }

  const aVencerEmBreve = diasRestantes !== null && diasRestantes >= 0 && diasRestantes <= 7;
  const aviso = aVencerEmBreve
    ? diasRestantes === 0
      ? "A subscrição deste centro renova hoje."
      : `A subscrição deste centro renova em ${diasRestantes} dia(s).`
    : null;

  return {
    estadoEfetivo: t.estadoSubscricao,
    diasRestantes,
    aVencerEmBreve,
    vencida: false,
    bloqueada: false,
    aviso,
  };
}

/** Verifica se a criação de mais 1 registo respeita o limite do plano (null = ilimitado). */
export function verificarLimite(
  atual: number,
  limite: number | null,
  nomeEntidade: string,
): { permitido: true } | { permitido: false; erro: string } {
  if (limite === null || limite === undefined) return { permitido: true };
  if (atual < limite) return { permitido: true };
  return {
    permitido: false,
    erro: `Limite do plano atingido (${atual}/${limite} ${nomeEntidade}). Atualize o plano do centro para adicionar mais.`,
  };
}

type CampoModulo = "moduloWhatsapp" | "moduloPortais" | "moduloCampanhas" | "moduloIa";

const INFO_MODULO: Record<ModuloSaaS, { campo: CampoModulo; nome: string; planoMinimo: string }> = {
  whatsapp: { campo: "moduloWhatsapp", nome: "Automação WhatsApp", planoMinimo: "Profissional" },
  portais: { campo: "moduloPortais", nome: "Portais do Formando e Formador", planoMinimo: "Profissional" },
  campanhas: { campo: "moduloCampanhas", nome: "Campanhas e Retenção", planoMinimo: "Profissional" },
  ia: { campo: "moduloIa", nome: "CRM Avançado & Relatórios por IA (Claude)", planoMinimo: "Direção & IA" },
};

/** Verifica se o centro tem um módulo específico ativo no seu plano. */
export function verificarModuloAtivo(
  tenant: Pick<DadosSubscricaoTenant, "moduloWhatsapp" | "moduloPortais" | "moduloCampanhas" | "moduloIa">,
  modulo: ModuloSaaS,
): { permitido: true } | { permitido: false; erro: string } {
  const info = INFO_MODULO[modulo];
  const ativo = Boolean(tenant[info.campo]);
  if (ativo) return { permitido: true };
  return {
    permitido: false,
    erro: `O módulo "${info.nome}" não está incluído no plano atual deste centro (disponível a partir do plano ${info.planoMinimo}).`,
  };
}

export type ResumoFinanceiroPlataforma = {
  mrrCentimos: bigint;
  arrCentimos: bigint;
  centrosAtivos: number;
  centrosExperimentais: number;
  centrosVencidosOuAVencer: number;
  centrosSuspensos: number;
  porPlano: Record<PlanoSaaS, number>;
};

/** Calcula MRR, ARR e alertas de renovação globais da plataforma para /plataforma. */
export function calcularMrrPlataforma(
  tenants: Pick<DadosSubscricaoTenant, "plano" | "estadoSubscricao" | "valorMensalCentimos" | "renovacaoEm">[],
  agora = new Date(),
): ResumoFinanceiroPlataforma {
  let mrrCentimos = 0n;
  let centrosAtivos = 0;
  let centrosExperimentais = 0;
  let centrosVencidosOuAVencer = 0;
  let centrosSuspensos = 0;
  const porPlano: Record<PlanoSaaS, number> = {
    ESSENCIAL: 0,
    PROFISSIONAL: 0,
    DIRECAO_IA: 0,
    PERSONALIZADO: 0,
  };

  for (const t of tenants) {
    porPlano[t.plano] += 1;
    const resumo = resumirSubscricao(t, agora);
    if (resumo.estadoEfetivo === "SUSPENSA") {
      centrosSuspensos += 1;
    } else if (resumo.estadoEfetivo === "EXPERIMENTAL") {
      centrosExperimentais += 1;
      if (resumo.aVencerEmBreve) centrosVencidosOuAVencer += 1;
    } else if (resumo.estadoEfetivo === "VENCIDA") {
      centrosVencidosOuAVencer += 1;
    } else {
      centrosAtivos += 1;
      mrrCentimos += t.valorMensalCentimos;
      if (resumo.aVencerEmBreve) centrosVencidosOuAVencer += 1;
    }
  }

  return {
    mrrCentimos,
    arrCentimos: mrrCentimos * 12n,
    centrosAtivos,
    centrosExperimentais,
    centrosVencidosOuAVencer,
    centrosSuspensos,
    porPlano,
  };
}
