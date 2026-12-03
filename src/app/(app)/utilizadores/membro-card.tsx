"use client";

import { Clock, KeyRound, Pencil, Power, RotateCcw, Shield, X } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { ModalConfirmacao } from "@/components/modal-confirmacao";
import { Alerta, Badge, Button, Field, Input, Select } from "@/components/ui";
import type { EstadoForm } from "@/lib/utils";

type Acao = (prev: EstadoForm, fd: FormData) => Promise<EstadoForm>;

export type OpcaoPerfil = { valor: string; nome: string };

export type MembroEquipaItem = {
  id: string;
  nome: string;
  email: string;
  perfil: string;
  perfilNome: string;
  ativo: boolean;
  ultimoAcessoTexto: string | null;
  eu: boolean;
};

function iniciais(nome: string) {
  const p = nome.trim().split(/\s+/).filter(Boolean);
  if (p.length === 0) return "EQ";
  if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
  return `${p[0][0]}${p[p.length - 1][0]}`.toUpperCase();
}

function corPerfil(perfil: string): "azul" | "verde" | "amarelo" | "cinza" {
  switch (perfil) {
    case "ADMIN":
      return "amarelo";
    case "FINANCEIRO":
      return "verde";
    case "PEDAGOGICO":
      return "azul";
    default:
      return "cinza";
  }
}

export function MembroEquipaCard({
  membro,
  perfis,
  acaoAtualizar,
  acaoAtivo,
  acaoPassword,
}: {
  membro: MembroEquipaItem;
  perfis: OpcaoPerfil[];
  acaoAtualizar: Acao;
  acaoAtivo: Acao;
  acaoPassword: Acao;
}) {
  const [painel, setPainel] = useState<"nenhum" | "editar" | "password">("nenhum");
  const [confirmarDesativar, setConfirmarDesativar] = useState(false);
  const [feedback, setFeedback] = useState<EstadoForm>(undefined);
  const [errosEditar, setErrosEditar] = useState<Record<string, string>>({});
  const [errosPassword, setErrosPassword] = useState<Record<string, string>>({});
  const [pendente, iniciarTransicao] = useTransition();

  function alternarPainel(alvo: "editar" | "password") {
    setFeedback(undefined);
    setErrosEditar({});
    setErrosPassword({});
    setPainel((atual) => (atual === alvo ? "nenhum" : alvo));
  }

  function guardarDados(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const fd = new FormData(ev.currentTarget);
    iniciarTransicao(async () => {
      const r = await acaoAtualizar(undefined, fd);
      setFeedback(r);
      setErrosEditar(r?.erros ?? {});
      if (r?.ok) {
        setPainel("nenhum");
      }
    });
  }

  function guardarPassword(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const fd = new FormData(form);
    iniciarTransicao(async () => {
      const r = await acaoPassword(undefined, fd);
      setFeedback(r);
      setErrosPassword(r?.erros ?? {});
      if (r?.ok) {
        form.reset();
        setPainel("nenhum");
      }
    });
  }

  function executarAlterarEstado() {
    iniciarTransicao(async () => {
      const r = await acaoAtivo(undefined, new FormData());
      setFeedback(r);
      setConfirmarDesativar(false);
    });
  }

  return (
    <div
      className={`rounded-2xl border p-4 transition-colors sm:p-5 ${
        membro.ativo
          ? "border-zinc-200/80 bg-[#FAF9F5]/80 hover:border-zinc-300/90"
          : "border-zinc-200/70 bg-zinc-50/80"
      }`}
    >
      {/* Linha principal: Identidade + Ações (quebra com elegância em ecrãs menores, sem cortes laterais) */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          <span
            className={`flex size-11 shrink-0 items-center justify-center rounded-full text-xs font-bold shadow-2xs ${
              membro.ativo ? "bg-[#1C1D21] text-[#FBD34D]" : "bg-zinc-200 text-zinc-600"
            }`}
          >
            {iniciais(membro.nome)}
          </span>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className={`text-sm font-bold ${membro.ativo ? "text-zinc-900" : "text-zinc-600"}`}>
                {membro.nome}
              </h3>
              {membro.eu && (
                <span className="rounded-full bg-[#FBD34D]/60 px-2.5 py-0.5 text-[11px] font-bold text-[#1C1D21]">
                  Você
                </span>
              )}
              {membro.ativo ? <Badge cor="verde">Ativo</Badge> : <Badge cor="cinza">Inativo</Badge>}
            </div>

            <p className="text-xs break-all text-zinc-500">{membro.email}</p>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-0.5 text-xs text-zinc-500">
              <Badge cor={corPerfil(membro.perfil)}>{membro.perfilNome}</Badge>
              <span className="inline-flex items-center gap-1.5 text-zinc-500">
                <Clock className="size-3.5 text-zinc-400" aria-hidden />
                {membro.ultimoAcessoTexto ? `Último acesso: ${membro.ultimoAcessoTexto}` : "Sem registo de acesso"}
              </span>
            </div>
          </div>
        </div>

        {/* Botões de ação sempre visíveis e organizados */}
        <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:justify-end">
          <button
            type="button"
            onClick={() => alternarPainel("editar")}
            disabled={pendente}
            className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
              painel === "editar"
                ? "border-[#1C1D21] bg-[#1C1D21] text-white"
                : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-300 hover:bg-zinc-50"
            }`}
          >
            <Pencil className="size-3.5" aria-hidden />
            Editar
          </button>

          <button
            type="button"
            onClick={() => alternarPainel("password")}
            disabled={pendente}
            className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
              painel === "password"
                ? "border-[#1C1D21] bg-[#1C1D21] text-white"
                : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-300 hover:bg-zinc-50"
            }`}
          >
            <KeyRound className="size-3.5" aria-hidden />
            Palavra-passe
          </button>

          {!membro.eu &&
            (membro.ativo ? (
              <button
                type="button"
                onClick={() => {
                  setFeedback(undefined);
                  setConfirmarDesativar(true);
                }}
                disabled={pendente}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-red-200/80 bg-white px-3.5 text-xs font-semibold text-red-700 transition-colors hover:border-red-300 hover:bg-red-50 disabled:opacity-50"
              >
                <Power className="size-3.5" aria-hidden />
                Desativar
              </button>
            ) : (
              <button
                type="button"
                onClick={executarAlterarEstado}
                disabled={pendente}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-50"
              >
                <RotateCcw className="size-3.5" aria-hidden />
                {pendente ? "A reativar…" : "Reativar"}
              </button>
            ))}
        </div>
      </div>

      {/* Feedback em largura total — nunca cortado */}
      {(feedback?.ok || feedback?.erro) && (
        <div className="mt-3 flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            {feedback.erro && <Alerta>{feedback.erro}</Alerta>}
            {feedback.ok && <Alerta tipo="sucesso">{feedback.ok}</Alerta>}
          </div>
          <button
            type="button"
            onClick={() => setFeedback(undefined)}
            aria-label="Fechar aviso"
            className="mt-2 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-zinc-200/70 hover:text-zinc-700"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        </div>
      )}

      {/* Painel expansível: Editar dados do membro */}
      {painel === "editar" && (
        <form
          onSubmit={guardarDados}
          className="mt-4 space-y-4 rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-2xs sm:p-5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-3">
            <div>
              <h4 className="text-sm font-bold text-zinc-900">Editar dados de {membro.nome}</h4>
              <p className="text-xs text-zinc-500">
                Atualize o nome, o email de acesso{membro.eu ? "" : " ou o perfil de permissões"}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPainel("nenhum")}
              aria-label="Fechar edição"
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome completo" htmlFor={`edit-nome-${membro.id}`} erro={errosEditar.nome}>
              <Input
                id={`edit-nome-${membro.id}`}
                name="nome"
                defaultValue={membro.nome}
                required
                minLength={2}
                maxLength={150}
              />
            </Field>

            <Field label="Email de acesso" htmlFor={`edit-email-${membro.id}`} erro={errosEditar.email}>
              <Input
                id={`edit-email-${membro.id}`}
                name="email"
                type="email"
                defaultValue={membro.email}
                required
                maxLength={150}
              />
            </Field>

            {membro.eu ? (
              <div className="sm:col-span-2">
                <div className="flex items-center gap-2 rounded-2xl bg-[#FAF9F5] px-3.5 py-2.5 text-xs text-zinc-600 ring-1 ring-zinc-200/70">
                  <Shield className="size-4 shrink-0 text-zinc-500" aria-hidden />
                  <span>
                    Perfil atual: <strong className="text-zinc-900">{membro.perfilNome}</strong> (o seu próprio perfil
                    não pode ser alterado por segurança).
                  </span>
                </div>
              </div>
            ) : (
              <Field
                label="Perfil de acesso"
                htmlFor={`edit-perfil-${membro.id}`}
                erro={errosEditar.perfil}
                className="sm:col-span-2 sm:max-w-sm"
              >
                <Select id={`edit-perfil-${membro.id}`} name="perfil" defaultValue={membro.perfil}>
                  {perfis.map((p) => (
                    <option key={p.valor} value={p.valor}>
                      {p.nome}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button type="submit" disabled={pendente}>
              {pendente ? "A guardar…" : "Guardar alterações"}
            </Button>
            <Button type="button" variante="fantasma" onClick={() => setPainel("nenhum")} disabled={pendente}>
              Cancelar
            </Button>
          </div>
        </form>
      )}

      {/* Painel expansível: Redefinir palavra-passe */}
      {painel === "password" && (
        <form
          onSubmit={guardarPassword}
          className="mt-4 space-y-4 rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-2xs sm:p-5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-3">
            <div>
              <h4 className="text-sm font-bold text-zinc-900">Redefinir palavra-passe de {membro.nome}</h4>
              <p className="text-xs text-zinc-500">
                {membro.eu
                  ? "Defina uma nova palavra-passe para a sua conta (a sessão atual mantém-se ativa)."
                  : "Ao definir uma nova palavra-passe, eventuais sessões abertas deste membro serão encerradas."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPainel("nenhum")}
              aria-label="Fechar palavra-passe"
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>

          <Field
            label="Nova palavra-passe"
            htmlFor={`pw-${membro.id}`}
            erro={errosPassword.password}
            ajuda="Mínimo de 8 caracteres."
            className="max-w-md"
          >
            <Input
              id={`pw-${membro.id}`}
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Introduza a nova palavra-passe"
            />
          </Field>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={pendente}>
              {pendente ? "A guardar…" : "Definir nova palavra-passe"}
            </Button>
            <Button type="button" variante="fantasma" onClick={() => setPainel("nenhum")} disabled={pendente}>
              Cancelar
            </Button>
          </div>
        </form>
      )}

      {!membro.eu && membro.ativo && (
        <ModalConfirmacao
          aberto={confirmarDesativar}
          titulo={`Desativar ${membro.nome}`}
          mensagem={`Tem a certeza que pretende desativar a conta de ${membro.nome}? O utilizador deixa de conseguir entrar e todas as sessões abertas serão terminadas de imediato.`}
          rotuloConfirmar="Desativar conta"
          perigo
          pendente={pendente}
          aoCancelar={() => setConfirmarDesativar(false)}
          aoConfirmar={executarAlterarEstado}
        />
      )}
    </div>
  );
}
