"use client";

import { useFormAcao } from "@/components/form-acao";
import { Alerta, Button, Field, Input, LinkButton, Select, Textarea } from "@/components/ui";
import type { EstadoForm } from "@/lib/utils";

export type DadosFormacao = {
  nome: string;
  slug: string;
  descricao: string;
  cargaHoraria: number;
  /** Preço em formato editável ("150000,50") */
  preco: string;
  categoria: "COMPORTAMENTAL" | "TECNICA";
  ativa: boolean;
};

export function FormacaoForm({
  acao,
  inicial,
}: {
  acao: (prev: EstadoForm, fd: FormData) => Promise<EstadoForm>;
  inicial?: DadosFormacao;
}) {
  const { estado, pendente, ref, onSubmit } = useFormAcao(acao);
  const e = estado?.erros ?? {};
  return (
    <form ref={ref} onSubmit={onSubmit} className="space-y-5 p-5 sm:p-6">
      {estado?.erro && <Alerta>{estado.erro}</Alerta>}
      {estado?.ok && <Alerta tipo="sucesso">{estado.ok}</Alerta>}
      {estado?.erros && <Alerta>Corrija os campos assinalados.</Alerta>}

      <Field label="Nome" htmlFor="nome" erro={e.nome}>
        <Input id="nome" name="nome" defaultValue={inicial?.nome} required maxLength={150} autoFocus={!inicial} />
      </Field>
      <Field
        label="Slug (identificador no endereço)"
        htmlFor="slug"
        erro={e.slug}
        ajuda="Deixe vazio para gerar automaticamente a partir do nome."
      >
        <Input id="slug" name="slug" defaultValue={inicial?.slug} maxLength={80} placeholder="ex.: excel-avancado" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Categoria" htmlFor="categoria" erro={e.categoria}>
          <Select id="categoria" name="categoria" defaultValue={inicial?.categoria ?? ""} required>
            <option value="" disabled>
              Escolher…
            </option>
            <option value="COMPORTAMENTAL">Comportamental</option>
            <option value="TECNICA">Técnica</option>
          </Select>
        </Field>
        <Field label="Carga horária (h)" htmlFor="cargaHoraria" erro={e.cargaHoraria}>
          <Input
            id="cargaHoraria"
            name="cargaHoraria"
            type="number"
            inputMode="numeric"
            min={1}
            defaultValue={inicial?.cargaHoraria}
            required
          />
        </Field>
        <Field label="Preço (Kz)" htmlFor="preco" erro={e.preco}>
          <Input id="preco" name="preco" inputMode="decimal" defaultValue={inicial?.preco} placeholder="150 000,00" required />
        </Field>
      </div>
      <Field label="Descrição" htmlFor="descricao" erro={e.descricao}>
        <Textarea id="descricao" name="descricao" rows={4} defaultValue={inicial?.descricao} />
      </Field>
      <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border border-zinc-200/80 bg-[#FAF9F5]/80 px-4 text-sm text-zinc-700 transition-colors hover:border-zinc-300">
        <input type="checkbox" name="ativa" defaultChecked={inicial?.ativa ?? true} className="size-4 accent-[#1C1D21]" />
        <span className="font-medium text-zinc-800">Formação ativa</span>
        <span className="text-xs text-zinc-500">(disponível para novas turmas e catálogo público)</span>
      </label>
      <div className="flex flex-wrap gap-2 border-t border-zinc-100 pt-4">
        <Button type="submit" disabled={pendente}>
          {pendente ? "A guardar…" : "Guardar"}
        </Button>
        <LinkButton href="/formacoes" variante="secundario">
          {inicial ? "Voltar" : "Cancelar"}
        </LinkButton>
      </div>
    </form>
  );
}
