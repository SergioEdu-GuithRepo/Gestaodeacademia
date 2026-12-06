"use client";

import type { EstadoSubscricao, PlanoSaaS } from "@prisma/client";
import { CalendarPlus, Check, Copy, Crown, KeyRound, Plus, Sparkles } from "lucide-react";
import { useActionState, useState, useTransition } from "react";
import { useFormAcao } from "@/components/form-acao";
import { Alerta, Button, Field, Input, Select } from "@/components/ui";
import { PRESETS_PLANO } from "@/lib/planos";
import { gerarSlugCentro } from "@/lib/superadmin-cliente";
import type { EstadoForm } from "@/lib/utils";
import type { CredenciaisCentroCriado, EstadoCriarCentro } from "./actions";

type Acao = (prev: EstadoForm, fd: FormData) => Promise<EstadoForm>;
type AcaoCriarCentro = (prev: EstadoCriarCentro, fd: FormData) => Promise<EstadoCriarCentro>;

function gerarPasswordSugerida(): string {
  const chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 10; i++) {
    s += chars[Math.floor(Math.random() * chars.length)];
  }
  return s;
}

export function LoginSuperAdminForm({ acao }: { acao: Acao }) {
  const { estado, pendente, ref, onSubmit } = useFormAcao(acao);
  return (
    <form ref={ref} onSubmit={onSubmit} className="space-y-4 p-6">
      {estado?.erro && <Alerta>{estado.erro}</Alerta>}
      <Field label="Chave mestra da plataforma" htmlFor="sa-chave">
        <Input
          id="sa-chave"
          name="chave"
          type="password"
          required
          autoFocus
          placeholder="Introduza a chave Super-Admin"
        />
      </Field>
      <Button type="submit" disabled={pendente} className="w-full">
        <KeyRound className="size-4 text-[#FBD34D]" aria-hidden />
        {pendente ? "A verificar…" : "Entrar no Painel da Plataforma"}
      </Button>
    </form>
  );
}

function CartaoCredenciais({ cred, urlBaseApp }: { cred: CredenciaisCentroCriado; urlBaseApp: string }) {
  const [copiado, setCopiado] = useState(false);
  const linkLogin = `${urlBaseApp}/login`;
  const linkPublico = `${urlBaseApp}/p/${cred.slug}`;
  const mensagemWhatsapp = [
    `Olá, *${cred.nomeAdmin}*! Bem-vindo(a) à plataforma de gestão do centro *${cred.nomeCentro}*.`,
    ``,
    `🔐 *Acesso ao Sistema (Gestão):*`,
    `Link: ${linkLogin}`,
    `Email: ${cred.emailAdmin}`,
    `Palavra-passe inicial: ${cred.passwordInicial}`,
    ``,
    `🌐 *Página Pública de Inscrições (Captação de Leads):*`,
    `${linkPublico}`,
    ``,
    `Assim que entrar, pode criar os restantes utilizadores da sua equipa em *Equipa* e associar o WhatsApp do centro por QR Code em *Configurações*.`,
  ].join("\n");

  return (
    <div className="space-y-3 rounded-2xl border border-zinc-200/90 bg-[#FAF9F5] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-[#1C1D21]">
          Credenciais prontas para entregar — {cred.nomeCentro}
        </h4>
        <Button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(mensagemWhatsapp);
              setCopiado(true);
              setTimeout(() => setCopiado(false), 2500);
            } catch {
              /* fallback */
            }
          }}
        >
          {copiado ? <Check className="size-4 text-[#FBD34D]" aria-hidden /> : <Copy className="size-4 text-[#FBD34D]" aria-hidden />}
          {copiado ? "Copiado para o WhatsApp!" : "Copiar mensagem com credenciais"}
        </Button>
      </div>
      <pre className="overflow-x-auto rounded-2xl border border-zinc-200/80 bg-white p-4 font-mono text-xs whitespace-pre-wrap text-zinc-800">
        {mensagemWhatsapp}
      </pre>
    </div>
  );
}

export function NovoCentroForm({ acao, urlBaseApp }: { acao: AcaoCriarCentro; urlBaseApp: string }) {
  const [estado, submeter, pendente] = useActionState(acao, undefined);
  const [nomeCentro, setNomeCentro] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEditado, setSlugEditado] = useState(false);
  const [passwordAdmin, setPasswordAdmin] = useState(() => gerarPasswordSugerida());

  const e = estado?.erros ?? {};

  return (
    <div className="space-y-4 p-6">
      {estado?.erro && <Alerta>{estado.erro}</Alerta>}
      {estado?.ok && <Alerta tipo="sucesso">{estado.ok}</Alerta>}
      {estado?.credenciais && <CartaoCredenciais cred={estado.credenciais} urlBaseApp={urlBaseApp} />}

      <form action={submeter} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome do Centro de Formação" htmlFor="nc-nome" erro={e.nomeCentro}>
            <Input
              id="nc-nome"
              name="nomeCentro"
              required
              value={nomeCentro}
              onChange={(ev) => {
                const v = ev.target.value;
                setNomeCentro(v);
                if (!slugEditado) setSlug(gerarSlugCentro(v));
              }}
              placeholder="Ex.: Centro Formar Mais Luanda"
            />
          </Field>

          <Field
            label="Identificador público (endereço /p/...)"
            htmlFor="nc-slug"
            erro={e.slug}
            ajuda={`Página pública: ${urlBaseApp}/p/${slug || "slug-do-centro"}`}
          >
            <Input
              id="nc-slug"
              name="slug"
              required
              value={slug}
              onChange={(ev) => {
                setSlugEditado(true);
                setSlug(gerarSlugCentro(ev.target.value));
              }}
              placeholder="formarmais"
              className="font-mono"
            />
          </Field>

          <Field label="Nome do Administrador do centro" htmlFor="nc-admin" erro={e.nomeAdmin}>
            <Input
              id="nc-admin"
              name="nomeAdmin"
              required
              placeholder="Ex.: Direção Formar Mais"
            />
          </Field>

          <Field label="Email de login do Administrador" htmlFor="nc-email" erro={e.emailAdmin}>
            <Input
              id="nc-email"
              name="emailAdmin"
              type="email"
              required
              placeholder="direcao@formarmais.ao"
            />
          </Field>

          <Field
            label="Palavra-passe inicial"
            htmlFor="nc-pass"
            erro={e.passwordAdmin}
            ajuda="Será mostrada no cartão de credenciais para enviar ao cliente."
          >
            <div className="flex gap-2">
              <Input
                id="nc-pass"
                name="passwordAdmin"
                type="text"
                required
                minLength={8}
                value={passwordAdmin}
                onChange={(ev) => setPasswordAdmin(ev.target.value)}
                className="font-mono"
              />
              <Button
                type="button"
                variante="secundario"
                onClick={() => setPasswordAdmin(gerarPasswordSugerida())}
                title="Gerar outra palavra-passe"
              >
                <Sparkles className="size-4" aria-hidden /> Gerar
              </Button>
            </div>
          </Field>

          <Field
            label="Modo inicial do WhatsApp"
            htmlFor="nc-wa"
            ajuda="Pode mudar para WhatsApp Ativo assim que o centro associar o telemóvel."
          >
            <Select id="nc-wa" name="whatsappModo" defaultValue="SIMULACAO">
              <option value="SIMULACAO">Modo de Teste (recomendado para começar)</option>
              <option value="EVOLUTION">WhatsApp Ativo</option>
              <option value="DESATIVADO">Desativado</option>
            </Select>
          </Field>

          <Field
            label="Plano SaaS inicial"
            htmlFor="nc-plano"
            ajuda="Define automaticamente os limites e módulos ativos deste centro."
          >
            <Select id="nc-plano" name="plano" defaultValue="PROFISSIONAL">
              <option value="ESSENCIAL">Essencial · 55 000 Kz/mês (100 formandos · 3 users)</option>
              <option value="PROFISSIONAL">Profissional · 110 000 Kz/mês (350 formandos · WhatsApp/Portais)</option>
              <option value="DIRECAO_IA">Direção & IA · 210 000 Kz/mês (Ilimitado + IA Claude)</option>
              <option value="PERSONALIZADO">Personalizado · 150 000 Kz/mês (à medida)</option>
            </Select>
          </Field>

          <Field
            label="Estado e validade inicial"
            htmlFor="nc-validade"
            ajuda="Data de renovação calculada a partir de hoje."
          >
            <div className="grid grid-cols-2 gap-2">
              <Select id="nc-estado" name="estadoSubscricao" defaultValue="EXPERIMENTAL" aria-label="Estado inicial">
                <option value="EXPERIMENTAL">Experimental</option>
                <option value="ATIVA">Ativa (Pago)</option>
              </Select>
              <Select id="nc-validade" name="diasValidade" defaultValue="14" aria-label="Dias de validade">
                <option value="14">14 dias (Teste)</option>
                <option value="30">30 dias (Mensal)</option>
                <option value="90">90 dias (Trimestral)</option>
                <option value="365">365 dias (Anual)</option>
              </Select>
            </div>
          </Field>
        </div>

        <Button type="submit" disabled={pendente}>
          <Plus className="size-4 text-[#FBD34D]" aria-hidden />
          {pendente ? "A criar centro…" : "Criar centro e gerar credenciais"}
        </Button>
      </form>
    </div>
  );
}

export function RedefinirAdminForm({
  acao,
  emailPadrao,
  nomePadrao,
}: {
  acao: Acao;
  emailPadrao: string;
  nomePadrao: string;
}) {
  const { estado, pendente, ref, onSubmit } = useFormAcao(acao);
  const [senha, setSenha] = useState(() => gerarPasswordSugerida());

  return (
    <details className="rounded-2xl border border-zinc-200/80 bg-[#FAF9F5] p-4 text-sm">
      <summary className="cursor-pointer text-xs font-semibold text-[#1C1D21] select-none">
        Redefinir palavra-passe ou criar Administrador
      </summary>
      <form ref={ref} onSubmit={onSubmit} className="mt-3 space-y-3 border-t border-dotted border-zinc-200 pt-3">
        {estado?.erro && <Alerta>{estado.erro}</Alerta>}
        {estado?.ok && <Alerta tipo="sucesso">{estado.ok}</Alerta>}
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Nome" htmlFor={`ra-nome-${emailPadrao}`}>
            <Input id={`ra-nome-${emailPadrao}`} name="nome" defaultValue={nomePadrao || "Administrador"} required />
          </Field>
          <Field label="Email do Admin" htmlFor={`ra-email-${emailPadrao}`} erro={estado?.erros?.email}>
            <Input id={`ra-email-${emailPadrao}`} name="email" type="email" defaultValue={emailPadrao} required />
          </Field>
          <Field label="Nova palavra-passe" htmlFor={`ra-pass-${emailPadrao}`} erro={estado?.erros?.password}>
            <div className="flex gap-1.5">
              <Input
                id={`ra-pass-${emailPadrao}`}
                name="password"
                type="text"
                required
                minLength={8}
                value={senha}
                onChange={(ev) => setSenha(ev.target.value)}
                className="font-mono"
              />
              <Button type="button" variante="secundario" onClick={() => setSenha(gerarPasswordSugerida())}>
                Gerar
              </Button>
            </div>
          </Field>
        </div>
        <Button type="submit" variante="secundario" disabled={pendente}>
          {pendente ? "A guardar…" : "Guardar credenciais do Admin"}
        </Button>
      </form>
    </details>
  );
}

export function ConfigWhatsappCentroSuperAdminForm({
  acao,
  modoAtual,
  instanciaAtual,
  urlAtual,
  chaveMascarada,
  temGlobal,
  urlWebhook,
}: {
  acao: Acao;
  modoAtual: "DESATIVADO" | "SIMULACAO" | "EVOLUTION";
  instanciaAtual: string;
  urlAtual: string;
  chaveMascarada: string;
  temGlobal: boolean;
  urlWebhook?: string;
}) {
  const { estado, pendente, ref, onSubmit } = useFormAcao(acao);

  return (
    <details className="rounded-2xl border border-zinc-200/80 bg-[#FAF9F5] p-4 text-sm">
      <summary className="cursor-pointer text-xs font-semibold text-[#1C1D21] select-none">
        Configuração do Canal WhatsApp deste centro
      </summary>
      <form ref={ref} onSubmit={onSubmit} className="mt-3 space-y-3 border-t border-dotted border-zinc-200 pt-3">
        {estado?.erro && <Alerta>{estado.erro}</Alerta>}
        {estado?.ok && <Alerta tipo="sucesso">{estado.ok}</Alerta>}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Modo WhatsApp" htmlFor={`wa-modo-${instanciaAtual}`}>
            <Select id={`wa-modo-${instanciaAtual}`} name="whatsappModo" defaultValue={modoAtual}>
              <option value="SIMULACAO">Modo de Teste</option>
              <option value="EVOLUTION">WhatsApp Ativo</option>
              <option value="DESATIVADO">Desativado</option>
            </Select>
          </Field>
          <Field label="Identificador de sessão" htmlFor={`wa-inst-${instanciaAtual}`}>
            <Input
              id={`wa-inst-${instanciaAtual}`}
              name="evolutionInstancia"
              defaultValue={instanciaAtual}
              className="font-mono"
            />
          </Field>
          <Field
            label="URL próprio do serviço (opcional)"
            htmlFor={`wa-url-${instanciaAtual}`}
            ajuda={temGlobal ? "Em branco = usa o serviço global da plataforma." : "Indique o endereço do servidor de envio."}
          >
            <Input
              id={`wa-url-${instanciaAtual}`}
              name="evolutionUrl"
              type="url"
              defaultValue={urlAtual}
              placeholder={temGlobal ? "Global da plataforma" : "https://..."}
            />
          </Field>
          <Field
            label="Chave de acesso própria (opcional)"
            htmlFor={`wa-key-${instanciaAtual}`}
            ajuda={chaveMascarada ? `Chave própria guardada (${chaveMascarada}).` : "Em branco = usa a chave global."}
          >
            <Input
              id={`wa-key-${instanciaAtual}`}
              name="evolutionApiKey"
              type="password"
              placeholder={chaveMascarada || "Usar chave global"}
            />
          </Field>
        </div>
        {chaveMascarada && (
          <label className="flex items-center gap-2 text-xs text-zinc-700">
            <input type="checkbox" name="removerApiKey" className="size-4 accent-[#1C1D21]" /> Remover chave própria e usar a global
          </label>
        )}
        {urlWebhook && (
          <div className="rounded-xl border border-zinc-200/80 bg-white p-2.5 text-xs text-zinc-600">
            <span className="font-medium text-[#1C1D21]">Webhook automático deste centro:</span>{" "}
            <code className="font-mono break-all text-zinc-800">{urlWebhook}</code>
          </div>
        )}
        <Button type="submit" variante="secundario" disabled={pendente}>
          {pendente ? "A guardar…" : "Guardar configuração WhatsApp"}
        </Button>
      </form>
    </details>
  );
}

export type ValoresPlanoCentro = {
  tenantId: string;
  plano: PlanoSaaS;
  estadoSubscricao: EstadoSubscricao;
  valorMensalInput: string;
  renovacaoIso: string;
  limiteFormandos: number | null;
  limiteUtilizadores: number | null;
  limiteTurmasAtivas: number | null;
  moduloWhatsapp: boolean;
  moduloPortais: boolean;
  moduloCampanhas: boolean;
  moduloIa: boolean;
  notasSubscricao: string;
};

function centimosParaTextoSimples(c: bigint): string {
  const inteiro = c / 100n;
  return `${inteiro},00`;
}

export function PlanoCentroForm({
  acaoGuardar,
  acaoRenovar30,
  acaoRenovar90,
  acaoRenovar365,
  valores,
  abertoPorDefeito = false,
}: {
  acaoGuardar: Acao;
  acaoRenovar30: Acao;
  acaoRenovar90: Acao;
  acaoRenovar365: Acao;
  valores: ValoresPlanoCentro;
  abertoPorDefeito?: boolean;
}) {
  const { estado, pendente, ref, onSubmit } = useFormAcao(acaoGuardar);
  const [estadoRenovar, setEstadoRenovar] = useState<EstadoForm>(undefined);
  const [renovando, iniciarRenovacao] = useTransition();

  const [plano, setPlano] = useState<PlanoSaaS>(valores.plano);
  const [estadoSub, setEstadoSub] = useState<EstadoSubscricao>(valores.estadoSubscricao);
  const [valorMensal, setValorMensal] = useState(valores.valorMensalInput);
  const [renovacaoEm, setRenovacaoEm] = useState(valores.renovacaoIso);
  const [limFormandos, setLimFormandos] = useState(valores.limiteFormandos !== null ? String(valores.limiteFormandos) : "");
  const [limUsers, setLimUsers] = useState(valores.limiteUtilizadores !== null ? String(valores.limiteUtilizadores) : "");
  const [limTurmas, setLimTurmas] = useState(valores.limiteTurmasAtivas !== null ? String(valores.limiteTurmasAtivas) : "");
  const [modWa, setModWa] = useState(valores.moduloWhatsapp);
  const [modPortais, setModPortais] = useState(valores.moduloPortais);
  const [modCamp, setModCamp] = useState(valores.moduloCampanhas);
  const [modIa, setModIa] = useState(valores.moduloIa);
  const [notas, setNotas] = useState(valores.notasSubscricao);

  function aplicarPreset(codigo: PlanoSaaS) {
    const p = PRESETS_PLANO[codigo];
    setPlano(codigo);
    setValorMensal(centimosParaTextoSimples(p.valorMensalCentimos));
    setLimFormandos(p.limiteFormandos !== null ? String(p.limiteFormandos) : "");
    setLimUsers(p.limiteUtilizadores !== null ? String(p.limiteUtilizadores) : "");
    setLimTurmas(p.limiteTurmasAtivas !== null ? String(p.limiteTurmasAtivas) : "");
    setModWa(p.moduloWhatsapp);
    setModPortais(p.moduloPortais);
    setModCamp(p.moduloCampanhas);
    setModIa(p.moduloIa);
  }

  function executarRenovacao(acao: Acao) {
    setEstadoRenovar(undefined);
    iniciarRenovacao(async () => {
      const r = await acao(undefined, new FormData());
      setEstadoRenovar(r);
    });
  }

  const e = estado?.erros ?? {};

  return (
    <details
      open={abertoPorDefeito}
      className="rounded-3xl border border-zinc-200/70 bg-white p-5 text-sm shadow-[0_2px_20px_-4px_rgba(28,29,33,0.05)]"
    >
      <summary className="flex cursor-pointer items-center justify-between gap-2 text-sm font-bold text-[#1C1D21] select-none">
        <span className="inline-flex items-center gap-2">
          <Crown className="size-4 text-amber-500" aria-hidden />
          Plano, Limites, Módulos e Renovação
        </span>
        <span className="text-xs font-medium text-zinc-400">Mostrar / ocultar</span>
      </summary>

      <div className="mt-4 space-y-4 border-t border-dotted border-zinc-200 pt-4">
        {estado?.erro && <Alerta>{estado.erro}</Alerta>}
        {estado?.ok && <Alerta tipo="sucesso">{estado.ok}</Alerta>}
        {estadoRenovar?.erro && <Alerta>{estadoRenovar.erro}</Alerta>}
        {estadoRenovar?.ok && <Alerta tipo="sucesso">{estadoRenovar.ok}</Alerta>}

        {/* Ações rápidas de renovação */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FAF9F5] px-4 py-3 ring-1 ring-zinc-200/70">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1D21]">
            <CalendarPlus className="size-3.5 text-zinc-500" aria-hidden />
            Renovação rápida:
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              disabled={renovando}
              onClick={() => executarRenovacao(acaoRenovar30)}
              className="cursor-pointer rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#1C1D21] ring-1 ring-zinc-200 transition-colors hover:bg-[#FBD34D] disabled:opacity-50"
            >
              +30 dias
            </button>
            <button
              type="button"
              disabled={renovando}
              onClick={() => executarRenovacao(acaoRenovar90)}
              className="cursor-pointer rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#1C1D21] ring-1 ring-zinc-200 transition-colors hover:bg-[#FBD34D] disabled:opacity-50"
            >
              +90 dias (Trimestral)
            </button>
            <button
              type="button"
              disabled={renovando}
              onClick={() => executarRenovacao(acaoRenovar365)}
              className="cursor-pointer rounded-full bg-[#1C1D21] px-3 py-1 text-xs font-semibold text-[#FBD34D] transition-colors hover:bg-zinc-800 disabled:opacity-50"
            >
              +1 ano (Anual)
            </button>
          </div>
        </div>

        {/* Presets de plano em 1 clique */}
        <div>
          <p className="mb-2 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            Aplicar predefinição de plano (editável abaixo)
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {(Object.keys(PRESETS_PLANO) as PlanoSaaS[]).map((cod) => {
              const p = PRESETS_PLANO[cod];
              const ativo = plano === cod;
              return (
                <button
                  key={cod}
                  type="button"
                  onClick={() => aplicarPreset(cod)}
                  className={`cursor-pointer rounded-2xl border p-3 text-left transition-all ${
                    ativo
                      ? "border-[#1C1D21] bg-[#1C1D21] text-white shadow-xs"
                      : "border-zinc-200/80 bg-[#FAF9F5] text-[#1C1D21] hover:border-[#FBD34D] hover:bg-[#FBD34D]/20"
                  }`}
                >
                  <div className="text-xs font-bold">{p.nome}</div>
                  <div className={`mt-0.5 text-[11px] ${ativo ? "text-[#FBD34D]" : "text-zinc-500"}`}>
                    {Number(p.valorMensalCentimos / 100n).toLocaleString("pt-PT")} Kz/mês
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <form ref={ref} onSubmit={onSubmit} className="space-y-4">
          <input type="hidden" name="plano" value={plano} />

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Estado da subscrição" htmlFor={`pl-est-${valores.tenantId}`} erro={e.estadoSubscricao}>
              <Select
                id={`pl-est-${valores.tenantId}`}
                name="estadoSubscricao"
                value={estadoSub}
                onChange={(ev) => setEstadoSub(ev.target.value as EstadoSubscricao)}
              >
                <option value="ATIVA">Ativa (Pago)</option>
                <option value="EXPERIMENTAL">Experimental (Trial)</option>
                <option value="VENCIDA">Vencida</option>
                <option value="SUSPENSA">Suspensa</option>
              </Select>
            </Field>

            <Field label="Mensalidade acordada (Kz)" htmlFor={`pl-val-${valores.tenantId}`} erro={e.valorMensal}>
              <Input
                id={`pl-val-${valores.tenantId}`}
                name="valorMensal"
                inputMode="decimal"
                value={valorMensal}
                onChange={(ev) => setValorMensal(ev.target.value)}
                placeholder="110 000,00"
              />
            </Field>

            <Field label="Próxima renovação" htmlFor={`pl-ren-${valores.tenantId}`} erro={e.renovacaoEm}>
              <Input
                id={`pl-ren-${valores.tenantId}`}
                name="renovacaoEm"
                type="date"
                value={renovacaoEm}
                onChange={(ev) => setRenovacaoEm(ev.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field
              label="Limite de formandos"
              htmlFor={`pl-lf-${valores.tenantId}`}
              erro={e.limiteFormandos}
              ajuda="Vazio = ilimitado"
            >
              <Input
                id={`pl-lf-${valores.tenantId}`}
                name="limiteFormandos"
                type="number"
                min={1}
                placeholder="Ilimitado"
                value={limFormandos}
                onChange={(ev) => setLimFormandos(ev.target.value)}
              />
            </Field>

            <Field
              label="Limite de utilizadores ativos"
              htmlFor={`pl-lu-${valores.tenantId}`}
              erro={e.limiteUtilizadores}
              ajuda="Vazio = ilimitado"
            >
              <Input
                id={`pl-lu-${valores.tenantId}`}
                name="limiteUtilizadores"
                type="number"
                min={1}
                placeholder="Ilimitado"
                value={limUsers}
                onChange={(ev) => setLimUsers(ev.target.value)}
              />
            </Field>

            <Field
              label="Limite de turmas ativas"
              htmlFor={`pl-lt-${valores.tenantId}`}
              erro={e.limiteTurmasAtivas}
              ajuda="Vazio = ilimitado"
            >
              <Input
                id={`pl-lt-${valores.tenantId}`}
                name="limiteTurmasAtivas"
                type="number"
                min={1}
                placeholder="Ilimitado"
                value={limTurmas}
                onChange={(ev) => setLimTurmas(ev.target.value)}
              />
            </Field>
          </div>

          {/* Módulos ativos */}
          <div className="space-y-2 rounded-2xl border border-zinc-200/80 bg-[#FAF9F5] p-3.5">
            <p className="text-[11px] font-bold tracking-wider text-zinc-500 uppercase">Módulos incluídos no plano</p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-medium text-zinc-800 ring-1 ring-zinc-200/70">
                <input
                  type="checkbox"
                  name="moduloWhatsapp"
                  checked={modWa}
                  onChange={(ev) => setModWa(ev.target.checked)}
                  className="size-4 accent-[#1C1D21]"
                />
                WhatsApp Automático
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-medium text-zinc-800 ring-1 ring-zinc-200/70">
                <input
                  type="checkbox"
                  name="moduloPortais"
                  checked={modPortais}
                  onChange={(ev) => setModPortais(ev.target.checked)}
                  className="size-4 accent-[#1C1D21]"
                />
                Portais Formando/Formador
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-medium text-zinc-800 ring-1 ring-zinc-200/70">
                <input
                  type="checkbox"
                  name="moduloCampanhas"
                  checked={modCamp}
                  onChange={(ev) => setModCamp(ev.target.checked)}
                  className="size-4 accent-[#1C1D21]"
                />
                Campanhas & Retenção
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-medium text-zinc-800 ring-1 ring-zinc-200/70">
                <input
                  type="checkbox"
                  name="moduloIa"
                  checked={modIa}
                  onChange={(ev) => setModIa(ev.target.checked)}
                  className="size-4 accent-[#1C1D21]"
                />
                Relatórios IA (Claude)
              </label>
            </div>
          </div>

          <Field label="Notas comerciais / pagamento (opcional)" htmlFor={`pl-notas-${valores.tenantId}`}>
            <Input
              id={`pl-notas-${valores.tenantId}`}
              name="notasSubscricao"
              value={notas}
              onChange={(ev) => setNotas(ev.target.value)}
              maxLength={500}
              placeholder="Ex.: Plano anual pago via BAI · 20% desconto"
            />
          </Field>

          <Button type="submit" disabled={pendente}>
            {pendente ? "A guardar plano…" : "Guardar plano e limites"}
          </Button>
        </form>
      </div>
    </details>
  );
}
