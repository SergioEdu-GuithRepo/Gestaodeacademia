import type { PlanoSaaS } from "@prisma/client";
import { ArrowLeft, Lock } from "lucide-react";
import { Badge, Card, LinkButton } from "@/components/ui";
import { type ModuloSaaS, NOMES_PLANO } from "@/lib/planos";

const DETALHES_MODULO: Record<
  ModuloSaaS,
  {
    titulo: string;
    descricao: string;
    planoMinimo: string;
  }
> = {
  campanhas: {
    titulo: "Módulo Campanhas & Retenção",
    descricao:
      "A criação de campanhas sazonais, segmentação de formandos, controlo de orçamento sobre a sobra operacional e disparos promocionais estão disponíveis a partir do plano Profissional.",
    planoMinimo: "Profissional",
  },
  portais: {
    titulo: "Módulo Portais do Formando e Formador",
    descricao:
      "A central de links pessoais sem palavra-passe para formandos (horários, parcelas, pontos e certificados) e formadores (aulas, sumários e honorários) está disponível a partir do plano Profissional.",
    planoMinimo: "Profissional",
  },
  whatsapp: {
    titulo: "Módulo Automação WhatsApp & Mensagens",
    descricao:
      "A fila de mensagens automáticas, lembretes de vencimento, confirmações de matrícula/pagamento e rastreio de entregas via WhatsApp estão disponíveis a partir do plano Profissional.",
    planoMinimo: "Profissional",
  },
  ia: {
    titulo: "Módulo CRM Avançado & Relatórios IA",
    descricao:
      "Os relatórios executivos automáticos por Inteligência Artificial (Claude) e alertas imediatos de inadimplência estão disponíveis no plano Direção & IA.",
    planoMinimo: "Direção & IA",
  },
};

export function ModuloBloqueado({
  modulo,
  nomeCentro,
  planoAtual,
}: {
  modulo: ModuloSaaS;
  nomeCentro: string;
  planoAtual?: PlanoSaaS;
}) {
  const info = DETALHES_MODULO[modulo];

  return (
    <div className="mx-auto max-w-2xl py-10">
      <Card className="p-8 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#1C1D21] text-[#FBD34D] shadow-sm">
          <Lock className="size-6" aria-hidden />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {planoAtual && <Badge cor="cinza">Plano atual: {NOMES_PLANO[planoAtual]}</Badge>}
          <Badge cor="amarelo">Requer: {info.planoMinimo}</Badge>
        </div>

        <h1 className="mt-3 text-xl font-bold tracking-tight text-[#1C1D21]">{info.titulo}</h1>

        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-zinc-600">{info.descricao}</p>

        <p className="mt-4 text-xs text-zinc-500">
          Contacte a administração da plataforma para ativar este módulo no plano de{" "}
          <strong className="text-[#1C1D21]">{nomeCentro}</strong>.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <LinkButton href="/painel" variante="primario">
            <ArrowLeft className="size-4 text-[#FBD34D]" aria-hidden /> Voltar ao Painel
          </LinkButton>
          <LinkButton href="/guia" variante="secundario">
            Ver Guia da Academia
          </LinkButton>
        </div>
      </Card>
    </div>
  );
}
