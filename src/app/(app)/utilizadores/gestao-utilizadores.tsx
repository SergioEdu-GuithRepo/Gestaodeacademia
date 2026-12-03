import { ShieldCheck } from "lucide-react";
import { GrelhaProgressiva } from "@/components/lista-progressiva";
import { Card, CardHeader } from "@/components/ui";
import { exigir } from "@/lib/auth";
import { formatDataHora } from "@/lib/datas";
import { NOMES_PERFIL } from "@/lib/rbac";
import {
  alterarAtivo,
  atualizarUtilizador,
  criarUtilizador,
  redefinirPassword,
} from "../configuracoes/actions";
import { NovoUtilizadorForm } from "../configuracoes/forms";
import { MembroEquipaCard } from "./membro-card";

export async function GestaoUtilizadores({ meuId }: { meuId: string }) {
  const { user, db } = await exigir("utilizadores:gerir");
  const [utilizadores, acessos] = await Promise.all([
    db.user.findMany({
      orderBy: [{ ativo: "desc" }, { nome: "asc" }],
      select: { id: true, nome: true, email: true, perfil: true, ativo: true, createdAt: true },
    }),
    db.userSession.groupBy({
      by: ["userId"],
      where: { user: { tenantId: user.tenantId } },
      _max: { createdAt: true },
    }),
  ]);
  const ultimoAcesso = new Map(acessos.map((a) => [a.userId, a._max.createdAt]));
  const perfis = Object.entries(NOMES_PERFIL).map(([valor, nome]) => ({ valor, nome }));

  const totalAtivos = utilizadores.filter((u) => u.ativo).length;
  const nAdminFin = utilizadores.filter((u) => u.perfil === "ADMIN" || u.perfil === "FINANCEIRO").length;
  const nComercial = utilizadores.filter((u) => u.perfil === "COMERCIAL").length;
  const nPedagogico = utilizadores.filter((u) => u.perfil === "PEDAGOGICO").length;

  const soma = Math.max(1, nAdminFin + nComercial + nPedagogico);
  const pctAdminFin = Math.max(25, Math.round((nAdminFin * 100) / soma));
  const pctComercial = Math.max(20, Math.round((nComercial * 100) / soma));
  const pctPedagogico = Math.max(15, 100 - pctAdminFin - pctComercial);

  return (
    <div className="space-y-6">
      {/* Bloco de Métrica Principal + 3 Pílulas Proporcionais */}
      <div className="rounded-3xl bg-white p-6 shadow-[0_2px_20px_-4px_rgba(28,29,33,0.05)]">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-zinc-400">
              Contas ativas na equipa / Total de utilizadores
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              <span className="text-3xl font-light tracking-tight text-zinc-900 sm:text-4xl">
                {totalAtivos} {totalAtivos === 1 ? "ativo" : "ativos"}
              </span>
              <span className="text-2xl font-light text-zinc-300">/</span>
              <span className="text-2xl font-normal tracking-tight text-zinc-600 sm:text-3xl">
                {utilizadores.length} membro(s)
              </span>
            </div>
          </div>

          <span className="rounded-full bg-[#FAF9F5] px-3.5 py-1.5 text-xs font-semibold text-zinc-700 ring-1 ring-zinc-200/80">
            Controlo de acesso por perfil (RBAC)
          </span>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div style={{ flex: pctAdminFin }} className="min-w-[140px]">
            <div className="mb-1.5 flex items-center justify-between text-xs text-zinc-500">
              <span>Direção e Finanças</span>
              <span className="font-semibold text-zinc-800">{nAdminFin} conta(s)</span>
            </div>
            <div className="flex h-11 items-center justify-between rounded-2xl bg-[#FBD34D] px-4 text-xs font-bold text-[#1C1D21]">
              <span>Admin / Finanças</span>
              <span>{pctAdminFin}%</span>
            </div>
          </div>

          <div style={{ flex: pctComercial }} className="min-w-[140px]">
            <div className="mb-1.5 flex items-center justify-between text-xs text-zinc-500">
              <span>Comercial e Captação</span>
              <span className="font-semibold text-zinc-800">{nComercial} conta(s)</span>
            </div>
            <div className="flex h-11 items-center justify-between rounded-2xl bg-[#1C1D21] px-4 text-xs font-semibold text-white">
              <span>Vendas</span>
              <span>{pctComercial}%</span>
            </div>
          </div>

          <div style={{ flex: pctPedagogico }} className="min-w-[130px]">
            <div className="mb-1.5 flex items-center justify-between text-xs text-zinc-500">
              <span>Coordenação Pedagógica</span>
              <span className="font-semibold text-zinc-700">{nPedagogico} conta(s)</span>
            </div>
            <div className="bg-hatched flex h-11 items-center justify-between rounded-2xl border border-zinc-300 px-3.5 text-xs font-bold text-zinc-800">
              <span>Ensino</span>
              <span>{pctPedagogico}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Grelha Assimétrica de 2 Colunas */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader
              titulo={`Membros da Equipa (${utilizadores.length})`}
              descricao="Edite nomes, emails ou perfis de acesso, desative contas ou redefina palavras-passe."
            />
            <div className="p-4 sm:p-6">
              <GrelhaProgressiva passo={10} labelItem="membros" className="space-y-3">
                {utilizadores.map((u) => {
                  const acesso = ultimoAcesso.get(u.id);
                  return (
                    <MembroEquipaCard
                      key={u.id}
                      membro={{
                        id: u.id,
                        nome: u.nome,
                        email: u.email,
                        perfil: u.perfil,
                        perfilNome: NOMES_PERFIL[u.perfil],
                        ativo: u.ativo,
                        ultimoAcessoTexto: acesso ? formatDataHora(acesso) : null,
                        eu: u.id === meuId,
                      }}
                      perfis={perfis}
                      acaoAtualizar={atualizarUtilizador.bind(null, u.id)}
                      acaoAtivo={alterarAtivo.bind(null, u.id, !u.ativo)}
                      acaoPassword={redefinirPassword.bind(null, u.id)}
                    />
                  );
                })}
              </GrelhaProgressiva>
            </div>
          </Card>

          <Card>
            <CardHeader
              titulo="Adicionar Membro à Equipa"
              descricao="O email indicado será utilizado para iniciar sessão na plataforma."
            />
            <NovoUtilizadorForm acao={criarUtilizador} perfis={perfis} />
          </Card>
        </div>

        {/* Coluna Lateral Direita: Matriz de Perfis e Permissões */}
        <aside className="space-y-6">
          <div className="rounded-3xl bg-white p-6 shadow-[0_2px_20px_-4px_rgba(28,29,33,0.05)]">
            <div className="flex items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#1C1D21] text-[#FBD34D]">
                <ShieldCheck className="size-5" aria-hidden />
              </div>
              <div>
                <h2 className="text-base font-bold text-zinc-900">Perfis de Acesso</h2>
                <p className="text-xs text-zinc-400">Segregação de funções na academia</p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 text-xs">
              <div className="flex items-baseline justify-between">
                <span className="text-zinc-400">Administração</span>
                <span className="leader-dots" />
                <span className="font-bold text-zinc-900">Acesso total</span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-zinc-400">Coord. Pedagógica</span>
                <span className="leader-dots" />
                <span className="font-semibold text-zinc-800">Ensino e Agenda</span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-zinc-400">Comercial</span>
                <span className="leader-dots" />
                <span className="font-semibold text-zinc-800">Leads e Matrículas</span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-zinc-400">Financeiro</span>
                <span className="leader-dots" />
                <span className="font-semibold text-zinc-800">Caixa e Honorários</span>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 border-t border-zinc-100 pt-4 text-xs text-zinc-600">
              <div className="rounded-2xl bg-[#FAF9F5] p-3">
                <strong className="block text-zinc-900">Proteção de Sessão</strong>
                Ao desativar um utilizador, todas as sessões ativas desse membro são encerradas de imediato.
              </div>
              <div className="rounded-2xl bg-[#FAF9F5] p-3">
                <strong className="block text-zinc-900">Continuidade Administrativa</strong>
                O sistema garante sempre pelo menos 1 conta de Administração ativa para evitar bloqueio do centro.
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
