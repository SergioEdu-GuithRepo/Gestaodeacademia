import { Plus } from "lucide-react";
import { GrelhaProgressiva } from "@/components/lista-progressiva";
import { ModuloBloqueado } from "@/components/modulo-bloqueado";
import { PastaCard } from "@/components/pasta-card";
import { Badge, Card, LinkButton, Vazio } from "@/components/ui";
import { exigir } from "@/lib/auth";
import { formatKz } from "@/lib/money";
import { pode } from "@/lib/rbac";
import { NOMES_MESES, campanhaVigenteNaData, validarOrcamentoCampanha } from "@/lib/retencao";
import {
  CORES_ESTADO_CAMPANHA,
  NOMES_ESTADO_CAMPANHA,
  NOMES_TIPO_CAMPANHA,
  obterSobraOperacionalMesAtual,
} from "./segmento";

export const metadata = { title: "Campanhas" };

export default async function CampanhasPage() {
  const { user, db } = await exigir("campanhas:ver");
  if (!user.tenant.moduloCampanhas) {
    return (
      <ModuloBloqueado
        modulo="campanhas"
        nomeCentro={user.tenant.nome}
        planoAtual={user.tenant.plano}
      />
    );
  }
  const podeEditar = pode(user.perfil, "campanhas:editar");
  const agora = new Date();

  const [campanhas, margemMes] = await Promise.all([
    db.campanha.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: {
        formacao: { select: { id: true, nome: true } },
        matriculas: {
          where: { estado: { not: "CANCELADA" } },
          select: { id: true, desconto: true, valorTotal: true, createdAt: true },
        },
      },
    }),
    obterSobraOperacionalMesAtual(db),
  ]);

  const campanhasAtivasNoMes = campanhas.filter((c) => campanhaVigenteNaData(c, agora)).length;

  let totalMatriculasConvertidas = 0;
  let totalReceitaConvertida = 0n;
  let totalDescontosConcedidos = 0n;

  for (const c of campanhas) {
    totalMatriculasConvertidas += c.matriculas.length;
    for (const m of c.matriculas) {
      totalReceitaConvertida += m.valorTotal;
      totalDescontosConcedidos += m.desconto;
    }
  }

  const validacaoGlobal = validarOrcamentoCampanha({
    descontojaConsumido: totalDescontosConcedidos,
    sobraOperacionalDisponivel: margemMes.sobraOperacional,
  });

  const nomeMesAtual = NOMES_MESES[margemMes.mesAtual] ?? String(margemMes.mesAtual);
  const pctAtivas = campanhas.length > 0 ? Math.round((campanhasAtivasNoMes * 100) / campanhas.length) : 0;

  return (
    <div className="space-y-6">
      {/* Cabeçalho Editorial */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
            Retenção & Promoções · {nomeMesAtual}/{margemMes.anoAtual}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1C1D21] sm:text-3xl">
            Campanhas e Retenção
          </h1>
        </div>
        {podeEditar && (
          <LinkButton href="/campanhas/nova">
            <Plus className="size-4 text-[#FBD34D]" aria-hidden /> Nova campanha
          </LinkButton>
        )}
      </div>

      {/* Layout Workspace com Pastas de Campanha + Inspetor Lateral Direito */}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_290px]">
        <div className="min-w-0">
          {campanhas.length === 0 ? (
            <Card>
              <Vazio>Ainda não foram criadas campanhas neste centro.</Vazio>
            </Card>
          ) : (
            <GrelhaProgressiva
              passo={9}
              labelItem="campanhas"
              className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {campanhas.map((c) => {
                const descontoConsumido = c.matriculas.reduce((acc, m) => acc + m.desconto, 0n);
                const validadeTexto =
                  c.mesValidade && c.anoValidade
                    ? `${NOMES_MESES[c.mesValidade] ?? c.mesValidade}/${c.anoValidade}`
                    : "Contínua";
                const vigente = campanhaVigenteNaData(c, agora);
                const excedeuOrcamento = c.orcamentoMax !== null && descontoConsumido > c.orcamentoMax;
                const pctOrcamento =
                  c.orcamentoMax !== null && c.orcamentoMax > 0n
                    ? Math.min(100, Number((descontoConsumido * 100n) / c.orcamentoMax))
                    : undefined;
                const previewMsg = c.mensagemTexto
                  ? c.mensagemTexto.replace(/\s+/g, " ").trim()
                  : `${c.formacao?.nome ?? "Todas as formações"} · ${validadeTexto}`;

                return (
                  <PastaCard
                    key={c.id}
                    href={`/campanhas/${c.id}`}
                    variante={excedeuOrcamento ? "carvao" : vigente && c.estado === "ATIVA" ? "ouro" : "perola"}
                    inativo={c.estado === "ENCERRADA"}
                    etiquetaTopo={`${NOMES_TIPO_CAMPANHA[c.tipo]}${c.descontoPct > 0 ? ` · -${c.descontoPct}%` : ""}`}
                    badgeDireita={
                      <Badge cor={CORES_ESTADO_CAMPANHA[c.estado]}>{NOMES_ESTADO_CAMPANHA[c.estado]}</Badge>
                    }
                    previewPapel={previewMsg}
                    titulo={c.nome}
                    subtitulo={`${c.formacao?.nome ?? "Todas as formações"} · ${validadeTexto}`}
                    progressoPct={pctOrcamento}
                    rodapeEsquerda={
                      <span>
                        {c.totalDestinatarios} envio(s) · {c.matriculas.length} conv.
                      </span>
                    }
                    rodapeDireita={
                      c.orcamentoMax !== null ? formatKz(descontoConsumido) : `${c.matriculas.length} matr.`
                    }
                  />
                );
              })}
            </GrelhaProgressiva>
          )}
        </div>

        {/* Painel Inspetor Direito ("Info") */}
        <aside className="space-y-4">
          <div className="rounded-3xl border border-zinc-200/70 bg-white p-5 shadow-[0_2px_20px_-4px_rgba(28,29,33,0.05)]">
            <div className="flex items-center justify-between border-b border-dotted border-zinc-200 pb-3">
              <h2 className="text-sm font-bold text-[#1C1D21]">Resumo Comercial</h2>
              <Badge cor={validacaoGlobal.cabeNaSobraOperacional ? "verde" : "amarelo"}>
                {validacaoGlobal.cabeNaSobraOperacional ? "Saudável" : "Atenção"}
              </Badge>
            </div>

            <div className="mt-4 space-y-3">
              <div className="rounded-2xl border border-zinc-200/70 bg-[#FAF9F5]/80 p-3.5">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Vigentes em {nomeMesAtual}</span>
                  <span className="font-semibold text-[#1C1D21]">{pctAtivas}%</span>
                </div>
                <div className="mt-1 text-xl font-bold tracking-tight text-[#1C1D21]">
                  {campanhasAtivasNoMes}{" "}
                  <span className="text-xs font-normal text-zinc-400">de {campanhas.length}</span>
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/80">
                  <div className="h-full rounded-full bg-[#FBD34D]" style={{ width: `${Math.max(4, pctAtivas)}%` }} />
                </div>
              </div>

              <div className="rounded-2xl border border-zinc-200/70 bg-[#1C1D21] p-3.5 text-white">
                <div className="text-[11px] font-medium text-zinc-400">Receita Convertida</div>
                <div className="mt-1 text-lg font-extrabold text-[#FBD34D]">
                  {formatKz(totalReceitaConvertida)}
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-300">
                  {totalMatriculasConvertidas} matrícula(s) via campanhas
                </div>
              </div>
            </div>

            {/* Propriedades */}
            <div className="mt-5 space-y-2.5 border-t border-dotted border-zinc-200 pt-4 text-xs">
              <div className="font-bold text-[#1C1D21]">Propriedades ({nomeMesAtual})</div>
              <div className="flex items-baseline">
                <span className="text-zinc-400">Sobra operacional</span>
                <span className="leader-dots" />
                <span className="font-semibold text-[#1C1D21]">{formatKz(margemMes.sobraOperacional)}</span>
              </div>
              <div className="flex items-baseline">
                <span className="text-zinc-400">Descontos concedidos</span>
                <span className="leader-dots" />
                <span className="font-semibold text-emerald-700">{formatKz(totalDescontosConcedidos)}</span>
              </div>
              <div className="flex items-baseline">
                <span className="text-zinc-400">Campanhas totais</span>
                <span className="leader-dots" />
                <span className="font-semibold text-[#1C1D21]">{campanhas.length}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
