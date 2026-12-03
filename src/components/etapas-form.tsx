import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type EtapaItem = {
  numero: number;
  titulo: string;
  concluida?: boolean;
  ativa?: boolean;
};

/**
 * Barra limpa de etapas numeradas no topo de formulários (inspirada na referência 3):
 * círculos dourados/escuros ligados por linha suave, dando orientação visual clara.
 */
export function EtapasForm({ etapas, className }: { etapas: EtapaItem[]; className?: string }) {
  return (
    <div className={cn("border-b border-zinc-100 bg-[#FAF9F5]/60 px-5 py-4 sm:px-7", className)}>
      <ol className="mx-auto flex max-w-xl items-center justify-between gap-2">
        {etapas.map((etapa, idx) => {
          const ultima = idx === etapas.length - 1;
          return (
            <li key={etapa.numero} className={cn("flex items-center", !ultima && "flex-1")}>
              <div className="flex flex-col items-center gap-1.5 text-center">
                <span
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full text-xs font-bold transition-all",
                    etapa.concluida
                      ? "bg-[#1C1D21] text-[#FBD34D]"
                      : etapa.ativa
                        ? "bg-[#FBD34D] text-[#1C1D21] shadow-xs ring-4 ring-[#FBD34D]/25"
                        : "bg-zinc-200/80 text-zinc-500",
                  )}
                >
                  {etapa.concluida ? <Check className="size-3.5" aria-hidden /> : etapa.numero}
                </span>
                <span
                  className={cn(
                    "text-[11px] font-semibold whitespace-nowrap",
                    etapa.ativa || etapa.concluida ? "text-[#1C1D21]" : "text-zinc-400",
                  )}
                >
                  {etapa.titulo}
                </span>
              </div>

              {!ultima && (
                <div
                  className={cn(
                    "mx-2 mb-5 h-[2px] flex-1 rounded-full transition-colors sm:mx-4",
                    etapa.concluida ? "bg-[#1C1D21]/40" : "bg-zinc-200/80",
                  )}
                  aria-hidden
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
