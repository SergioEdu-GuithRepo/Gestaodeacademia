/**
 * Biblioteca de Skeletons Editoriais alinhados à estrutura real de cada tipo de página
 * (Pastas Táteis + Inspetor Direito, Painel KPI, Tabelas/Listas, Detalhes, Plataforma e Portais).
 * Todos usam `.skeleton-editorial` (shimmer GPU via transform: translateX) e respeitam reduced-motion.
 */

function Bloco({ className }: { className: string }) {
  return <div className={`skeleton-editorial ${className}`} aria-hidden="true" />;
}

function PastaSkeleton() {
  return (
    <div className="relative pt-3.5" aria-hidden="true">
      <div className="absolute top-0 left-0 h-6 w-28 rounded-t-[16px] rounded-br-[6px] bg-[#E7E4DA]" />
      <div className="rounded-[24px] rounded-tl-none bg-[#EAE7DE] pt-3 shadow-[0_6px_22px_-10px_rgba(28,29,33,0.08)]">
        <div className="mx-5 h-2 rounded-t-xl bg-white/60" />
        <div className="mx-3.5 -mb-3 min-h-[26px] rounded-t-2xl border border-zinc-200/60 bg-white px-3.5 pt-2 pb-4">
          <Bloco className="h-2.5 w-32 rounded-full" />
        </div>
        <div className="flex min-h-[158px] flex-col justify-between rounded-[22px] border border-white/95 bg-gradient-to-b from-white via-[#FAF9F5] to-[#F2EFE7] p-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Bloco className="h-3 w-20 rounded-full" />
              <Bloco className="h-5 w-16 rounded-full" />
            </div>
            <Bloco className="h-5 w-3/4 rounded-xl" />
            <Bloco className="h-3 w-1/2 rounded-full" />
          </div>
          <div className="mt-4 space-y-2.5">
            <Bloco className="h-1.5 w-full rounded-full" />
            <div className="flex items-center justify-between">
              <Bloco className="h-3 w-20 rounded-full" />
              <Bloco className="h-3.5 w-24 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Skeleton para páginas de workspace com grelha de pastas táteis + inspetor lateral direito ("Info"). */
export function SkeletonPastasComInspetor({
  colunas = 3,
  mostrarFiltros = true,
  mostrarHeroEscuro = false,
}: {
  colunas?: 2 | 3;
  mostrarFiltros?: boolean;
  mostrarHeroEscuro?: boolean;
}) {
  const totalPastas = colunas === 2 ? 4 : 6;
  return (
    <div className="pagina-enter space-y-6" role="status" aria-live="polite" aria-label="A carregar conteúdo">
      {/* Cabeçalho Editorial */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Bloco className="h-3 w-40 rounded-full" />
          <Bloco className="h-8 w-56 rounded-2xl" />
        </div>
        <Bloco className="h-10 w-36 rounded-full" />
      </div>

      {mostrarHeroEscuro && (
        <div className="rounded-3xl bg-[#1C1D21] p-6 sm:p-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-lg flex-1 space-y-3">
              <div className="skeleton-escuro h-6 w-52 rounded-full" />
              <div className="skeleton-escuro h-7 w-80 max-w-full rounded-2xl" />
              <div className="skeleton-escuro h-3.5 w-full rounded-full" />
              <div className="grid grid-cols-6 gap-1.5 pt-2">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="skeleton-escuro h-2 rounded-full" />
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 lg:w-[320px]">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="skeleton-escuro h-20 rounded-2xl" />
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          {mostrarFiltros && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-zinc-200/70 bg-white p-4">
              <div className="flex flex-wrap gap-2">
                <Bloco className="h-9 w-36 rounded-full" />
                <Bloco className="h-9 w-40 rounded-full" />
              </div>
              <Bloco className="h-9 w-24 rounded-full" />
            </div>
          )}

          <div
            className={
              colunas === 2
                ? "grid gap-5 md:grid-cols-2"
                : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            }
          >
            {Array.from({ length: totalPastas }).map((_, idx) => (
              <PastaSkeleton key={idx} />
            ))}
          </div>
        </div>

        {/* Inspetor Lateral Direito */}
        <aside className="rounded-3xl border border-zinc-200/70 bg-white p-5">
          <div className="flex items-center justify-between border-b border-dotted border-zinc-200 pb-3">
            <Bloco className="h-4 w-32 rounded-full" />
            <Bloco className="h-5 w-12 rounded-full" />
          </div>
          <div className="mt-4 space-y-3">
            {[0, 1].map((i) => (
              <div key={i} className="rounded-2xl border border-zinc-200/60 bg-[#FAF9F5]/80 p-3.5 space-y-2.5">
                <div className="flex justify-between">
                  <Bloco className="h-3 w-24 rounded-full" />
                  <Bloco className="h-3 w-10 rounded-full" />
                </div>
                <Bloco className="h-6 w-20 rounded-xl" />
                <Bloco className="h-1.5 w-full rounded-full" />
              </div>
            ))}
          </div>
          <div className="mt-5 space-y-2.5 border-t border-dotted border-zinc-200 pt-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center justify-between">
                <Bloco className="h-3 w-24 rounded-full" />
                <Bloco className="h-3 w-14 rounded-full" />
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

/** Skeleton para o /painel principal (saudação + 4 KPIs + blocos principais + coluna direita). */
export function SkeletonPainel() {
  return (
    <div className="pagina-enter grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]" role="status" aria-live="polite">
      <div className="min-w-0 space-y-6">
        <div className="space-y-2">
          <Bloco className="h-9 w-56 rounded-2xl" />
          <Bloco className="h-4 w-80 max-w-full rounded-full" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-3xl border border-zinc-200/70 bg-white p-5">
              <div className="flex items-center justify-between">
                <Bloco className="h-3 w-24 rounded-full" />
                <Bloco className="size-9 rounded-full" />
              </div>
              <Bloco className="mt-4 h-7 w-28 rounded-xl" />
              <Bloco className="mt-3 h-2 w-full rounded-full" />
            </div>
          ))}
        </div>

        <div className="rounded-3xl border border-zinc-200/70 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-dotted border-zinc-200 pb-4">
            <div className="space-y-2">
              <Bloco className="h-4 w-44 rounded-full" />
              <Bloco className="h-3 w-64 rounded-full" />
            </div>
            <Bloco className="h-8 w-24 rounded-full" />
          </div>
          {[0, 1, 2, 3].map((r) => (
            <div key={r} className="flex items-center justify-between rounded-2xl bg-[#FAF9F5] px-4 py-3.5">
              <div className="flex items-center gap-3">
                <Bloco className="size-9 rounded-full" />
                <div className="space-y-1.5">
                  <Bloco className="h-3.5 w-44 rounded-full" />
                  <Bloco className="h-2.5 w-28 rounded-full" />
                </div>
              </div>
              <Bloco className="h-6 w-20 rounded-full" />
            </div>
          ))}
        </div>
      </div>

      <aside className="space-y-4">
        <div className="rounded-3xl bg-[#1C1D21] p-5 space-y-4">
          <div className="skeleton-escuro h-4 w-32 rounded-full" />
          <div className="skeleton-escuro h-8 w-40 rounded-xl" />
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton-escuro h-12 rounded-2xl" />
            ))}
          </div>
        </div>
        <div className="rounded-3xl border border-zinc-200/70 bg-white p-5 space-y-3">
          <Bloco className="h-4 w-36 rounded-full" />
          {[0, 1, 2].map((i) => (
            <Bloco key={i} className="h-14 w-full rounded-2xl" />
          ))}
        </div>
      </aside>
    </div>
  );
}

/** Skeleton para páginas com abas, KPIs e tabela editorial (/financeiro, /mensagens, /agenda, /configuracoes). */
export function SkeletonTabela({ comKpis = true }: { comKpis?: boolean }) {
  return (
    <div className="pagina-enter space-y-6" role="status" aria-live="polite">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Bloco className="h-3 w-36 rounded-full" />
          <Bloco className="h-8 w-60 rounded-2xl" />
        </div>
        <div className="flex gap-2">
          <Bloco className="h-10 w-32 rounded-full" />
          <Bloco className="h-10 w-36 rounded-full" />
        </div>
      </div>

      {comKpis && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-3xl border border-zinc-200/70 bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <Bloco className="h-3 w-24 rounded-full" />
                <Bloco className="size-9 rounded-full" />
              </div>
              <Bloco className="h-7 w-32 rounded-xl" />
              <Bloco className="h-2.5 w-36 rounded-full" />
            </div>
          ))}
        </div>
      )}

      <div className="rounded-3xl border border-zinc-200/70 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dotted border-zinc-200 pb-4">
          <div className="flex gap-2">
            <Bloco className="h-9 w-24 rounded-full" />
            <Bloco className="h-9 w-28 rounded-full" />
            <Bloco className="h-9 w-24 rounded-full" />
          </div>
          <Bloco className="h-9 w-56 rounded-full" />
        </div>

        <div className="space-y-2.5">
          {[0, 1, 2, 3, 4, 5].map((r) => (
            <div key={r} className="flex items-center justify-between gap-4 rounded-2xl bg-[#FAF9F5] px-4 py-3.5">
              <div className="flex items-center gap-3">
                <Bloco className="size-8 rounded-full" />
                <div className="space-y-1.5">
                  <Bloco className="h-3.5 w-44 rounded-full" />
                  <Bloco className="h-2.5 w-28 rounded-full" />
                </div>
              </div>
              <div className="hidden items-center gap-4 sm:flex">
                <Bloco className="h-3.5 w-24 rounded-full" />
                <Bloco className="h-6 w-20 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Skeleton para o painel Super-Admin (/plataforma). */
export function SkeletonPlataforma() {
  return (
    <div className="min-h-dvh bg-[#F5F4EF]" role="status" aria-live="polite">
      <div className="border-b border-zinc-200/70 bg-white/95">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <Bloco className="size-10 rounded-2xl" />
            <Bloco className="h-5 w-60 rounded-full" />
          </div>
          <Bloco className="h-10 w-36 rounded-full" />
        </div>
      </div>

      <main className="pagina-enter mx-auto max-w-[1400px] space-y-6 px-4 py-8 sm:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-3xl border border-zinc-200/70 bg-white p-5 space-y-3">
              <div className="flex justify-between">
                <Bloco className="h-3 w-28 rounded-full" />
                <Bloco className="size-9 rounded-full" />
              </div>
              <Bloco className="h-7 w-36 rounded-xl" />
              <Bloco className="h-3 w-40 rounded-full" />
            </div>
          ))}
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <PastaSkeleton key={i} />
          ))}
        </div>
      </main>
    </div>
  );
}

/** Skeleton para o catálogo público (/p/[centro]). */
export function SkeletonCatalogoPublico() {
  return (
    <div className="pagina-enter min-h-dvh bg-[#F5F4EF]" role="status" aria-live="polite">
      <div className="bg-[#14161D] px-4 py-14 sm:px-8">
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="skeleton-escuro h-6 w-44 rounded-full" />
            <div className="skeleton-escuro h-12 w-full rounded-2xl" />
            <div className="skeleton-escuro h-4 w-4/5 rounded-full" />
            <div className="flex gap-3 pt-2">
              <div className="skeleton-escuro h-11 w-40 rounded-full" />
              <div className="skeleton-escuro h-11 w-36 rounded-full" />
            </div>
          </div>
          <div className="skeleton-escuro h-72 w-full rounded-3xl" />
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-3xl border border-zinc-200/70 bg-white p-5 space-y-3">
              <Bloco className="size-10 rounded-2xl" />
              <Bloco className="h-4 w-32 rounded-full" />
              <Bloco className="h-3 w-full rounded-full" />
            </div>
          ))}
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="overflow-hidden rounded-3xl border border-zinc-200/70 bg-white">
              <Bloco className="aspect-video w-full" />
              <div className="space-y-3 p-5">
                <Bloco className="h-5 w-3/4 rounded-xl" />
                <Bloco className="h-3.5 w-full rounded-full" />
                <Bloco className="h-10 w-full rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Skeleton mobile-first para os Portais pessoais (/portal/formador e /portal/formando). */
export function SkeletonPortal() {
  return (
    <div className="pagina-enter min-h-dvh bg-[#F5F4EF] px-4 py-8" role="status" aria-live="polite">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="rounded-3xl bg-[#1C1D21] p-6 space-y-3">
          <div className="skeleton-escuro h-5 w-36 rounded-full" />
          <div className="skeleton-escuro h-8 w-56 rounded-2xl" />
          <div className="grid grid-cols-3 gap-2.5 pt-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton-escuro h-16 rounded-2xl" />
            ))}
          </div>
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-3xl border border-zinc-200/70 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <Bloco className="h-4 w-40 rounded-full" />
              <Bloco className="h-5 w-20 rounded-full" />
            </div>
            <Bloco className="h-3.5 w-3/4 rounded-full" />
            <Bloco className="h-2 w-full rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
