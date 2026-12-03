"use client";

import { CalendarDays, CheckCircle2, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { useFormAcao } from "@/components/form-acao";
import { Alerta, Badge, Button, Field, Input } from "@/components/ui";
import type { ParametrosUtm } from "@/lib/leads";
import type { EstadoForm } from "@/lib/utils";

export type OpcaoTurmaPublica = {
  id: string;
  codigo: string;
  precoFormatado: string;
  textoDatas: string;
  horariosResumo: string[];
  vagasRestantes: number | null;
};

export function PreCadastroForm({
  acao,
  turmas,
  utms,
}: {
  acao: (prev: EstadoForm, fd: FormData) => Promise<EstadoForm>;
  turmas: OpcaoTurmaPublica[];
  utms: ParametrosUtm;
}) {
  const { estado, pendente, ref, onSubmit } = useFormAcao(acao);
  const [turmaId, setTurmaId] = useState(turmas[0]?.id ?? "");
  const [referrer, setReferrer] = useState("");

  useEffect(() => {
    if (typeof document !== "undefined" && document.referrer) {
      setReferrer(document.referrer.slice(0, 300));
    }
  }, []);

  const turma = turmas.find((t) => t.id === turmaId) ?? turmas[0];
  const e = estado?.erros ?? {};

  return (
    <form ref={ref} onSubmit={onSubmit} className="space-y-6">
      {estado?.erro && <Alerta>{estado.erro}</Alerta>}

      {/* Honeypot invisível para bots */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="hp-website">Não preencher</label>
        <input id="hp-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {/* Campos ocultos de campanha (UTM / fbclid / referrer) */}
      {utms.utm_source && <input type="hidden" name="utm_source" value={utms.utm_source} />}
      {utms.utm_medium && <input type="hidden" name="utm_medium" value={utms.utm_medium} />}
      {utms.utm_campaign && <input type="hidden" name="utm_campaign" value={utms.utm_campaign} />}
      {utms.utm_content && <input type="hidden" name="utm_content" value={utms.utm_content} />}
      {utms.utm_term && <input type="hidden" name="utm_term" value={utms.utm_term} />}
      {utms.fbclid && <input type="hidden" name="fbclid" value={utms.fbclid} />}
      {referrer && <input type="hidden" name="referrer" value={referrer} />}

      {/* Escolha da turma */}
      <fieldset className="space-y-3">
        <legend className="text-xs font-bold tracking-wider text-zinc-500 uppercase">
          {turmas.length > 1 ? "1. Escolha a turma e as datas" : "Turma e calendário"}
        </legend>
        {turmas.map((t) => {
          const selecionada = turma?.id === t.id;
          return (
            <label
              key={t.id}
              className={`flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 transition-all duration-200 ${
                selecionada
                  ? "border-[#FBD34D] bg-[#FBD34D]/12 shadow-xs ring-2 ring-[#FBD34D]/40"
                  : "border-zinc-200/90 bg-[#FAF9F5] hover:border-zinc-300"
              }`}
            >
              <input
                type="radio"
                name="turmaId"
                value={t.id}
                checked={selecionada}
                onChange={() => setTurmaId(t.id)}
                className="mt-1 size-4 shrink-0 accent-[#1C1D21]"
              />
              <div className="min-w-0 flex-1 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1C1D21]">
                      <CalendarDays className="size-4 text-zinc-500" aria-hidden />
                      Turma {t.codigo}
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-zinc-500">{t.textoDatas}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {t.vagasRestantes !== null && (
                      <Badge cor={t.vagasRestantes > 0 ? "verde" : "amarelo"}>
                        {t.vagasRestantes > 0 ? `${t.vagasRestantes} vaga(s)` : "Últimas vagas"}
                      </Badge>
                    )}
                    <span className="rounded-full bg-[#1C1D21] px-3 py-1 text-xs font-extrabold text-[#FBD34D]">
                      {t.precoFormatado}
                    </span>
                  </div>
                </div>

                <div className="grid gap-1.5 sm:grid-cols-2">
                  {t.horariosResumo.map((h, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 px-2.5 py-1.5 text-[11px] font-medium text-zinc-700 ring-1 ring-zinc-200/80"
                    >
                      <Clock className="size-3 shrink-0 text-zinc-400" aria-hidden />
                      <span className="truncate">{h}</span>
                    </span>
                  ))}
                </div>
              </div>
            </label>
          );
        })}
        {e.turmaId && <p className="text-xs font-medium text-[#B42318]">{e.turmaId}</p>}
      </fieldset>

      {/* Dados do candidato */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome completo *" htmlFor="lead-nome" erro={e.nome} className="sm:col-span-2">
          <Input id="lead-nome" name="nome" required maxLength={120} placeholder="Ex.: Maria João Silva" />
        </Field>
        <Field
          label="WhatsApp *"
          htmlFor="lead-wa"
          erro={e.whatsapp}
          ajuda="Número pelo qual a equipa comercial entrará em contacto."
        >
          <Input id="lead-wa" name="whatsapp" type="tel" inputMode="tel" required placeholder="923 000 000" />
        </Field>
        <Field label="Profissão / área" htmlFor="lead-prof" erro={e.profissao}>
          <Input id="lead-prof" name="profissao" maxLength={100} placeholder="Opcional" />
        </Field>
        <Field label="Email" htmlFor="lead-email" erro={e.email} className="sm:col-span-2">
          <Input id="lead-email" name="email" type="email" maxLength={120} placeholder="Opcional" />
        </Field>
      </div>

      {/* Qualificação obrigatória: aceitação explícita de preço e datas */}
      {turma && (
        <div className="space-y-3 rounded-2xl border border-zinc-200/90 bg-[#FAF9F5] p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-dotted border-zinc-200 pb-2">
            <p className="text-xs font-bold tracking-wider text-[#1C1D21] uppercase">
              Confirmação de Condições
            </p>
            <span className="size-2 rounded-full bg-[#FBD34D]" aria-hidden />
          </div>

          <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-zinc-700 sm:text-sm">
            <input
              type="checkbox"
              name="aceitouPreco"
              required
              className="mt-0.5 size-4.5 shrink-0 accent-[#1C1D21]"
            />
            <span>
              Tomei conhecimento e aceito o investimento de <strong className="text-[#1C1D21]">{turma.precoFormatado}</strong> desta formação.
              {e.aceitouPreco && <span className="block text-xs font-medium text-[#B42318]">{e.aceitouPreco}</span>}
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-zinc-700 sm:text-sm">
            <input
              type="checkbox"
              name="aceitouDatas"
              required
              className="mt-0.5 size-4.5 shrink-0 accent-[#1C1D21]"
            />
            <span>
              Confirmo disponibilidade para as datas da turma (<strong className="text-[#1C1D21]">{turma.textoDatas}</strong>) e horários indicados.
              {e.aceitouDatas && <span className="block text-xs font-medium text-[#B42318]">{e.aceitouDatas}</span>}
            </span>
          </label>
        </div>
      )}

      <Button type="submit" disabled={pendente} className="min-h-12 w-full text-sm font-bold shadow-sm">
        <CheckCircle2 className="size-4 text-[#FBD34D]" aria-hidden />
        {pendente ? "A enviar pré-cadastro…" : "Confirmar pré-cadastro e receber contacto no WhatsApp"}
      </Button>
    </form>
  );
}
