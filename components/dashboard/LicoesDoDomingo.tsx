"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Target, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LicaoDaSemana } from "@/lib/dashboard/tipos";

/**
 * As lições de um domingo, classe por classe — usado pelo "Resumo deste
 * domingo" (só os temas) e pelo "Próximo domingo" (temas e objetivos).
 *
 * As lições trocam SOZINHAS quando o domingo vira: quem decide qual é cada
 * uma é o servidor (cadastro em Lições, ou o calendário CPAD embutido — ver
 * `lerLicaoDoDomingo`).
 */

const fmtDia = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" });

function hojeIso(): string {
  const h = new Date();
  return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`;
}

/** "Hoje", "Domingo, 06/12". */
export function quando(domingo: string | null | undefined): string | null {
  if (!domingo) return null;
  return domingo === hojeIso() ? "Hoje" : `Domingo, ${fmtDia.format(new Date(`${domingo}T00:00:00Z`))}`;
}

export function ItemDeLicao({ licao, comObjetivos = false }: { licao: LicaoDaSemana; comObjetivos?: boolean }) {
  const semCadastro = licao.situacao === "sem-cadastro";

  return (
    <li className="py-2.5 first:pt-0 last:pb-0">
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-gold-400/12 px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-gold-200/90 ring-1 ring-gold-400/20">
          {licao.rotuloCategoria}
        </span>
        {!semCadastro && (
          <span className="text-[0.68rem] tabular-nums text-brand-200/55">
            Lição {licao.numero}
            {licao.total ? ` de ${licao.total}` : ""}
          </span>
        )}
        {licao.texto && !semCadastro && (
          <span className="ml-auto flex items-center gap-1 text-[0.66rem] text-brand-200/50">
            <BookOpen className="h-3 w-3" />
            {licao.texto}
          </span>
        )}
      </div>

      {semCadastro ? (
        <div className="mt-1.5 flex items-start gap-2 text-[0.78rem] text-gold-200/85">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            {licao.titulo}.{" "}
            <Link
              href={`/dashboard/licoes?cadastrar=1&categoria=${licao.categoria}`}
              className="inline-flex items-center gap-1 font-medium text-gold-200 underline-offset-2 hover:underline"
            >
              Cadastrar
              <ArrowRight className="h-3 w-3" />
            </Link>
          </span>
        </div>
      ) : (
        <>
          <p className="mt-1 font-serif text-[0.95rem] leading-snug text-white">{licao.titulo}</p>
          {licao.tema && <p className="mt-0.5 line-clamp-1 text-[0.7rem] text-brand-200/50">{licao.tema}</p>}
        </>
      )}

      {comObjetivos && !semCadastro && (
        licao.objetivos?.length ? (
          <div className="mt-2 rounded-lg bg-white/[0.03] p-2.5 ring-1 ring-white/6">
            <p className="mb-1 flex items-center gap-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-brand-200/60">
              <Target className="h-3 w-3 text-gold-300/80" />
              Objetivos da lição
            </p>
            <ul className="space-y-1">
              {licao.objetivos.map((o, i) => (
                <li key={i} className="flex gap-2 text-[0.76rem] leading-snug text-brand-100/85">
                  <span className="mt-[0.45rem] h-1 w-1 shrink-0 rounded-full bg-gold-300/70" />
                  {o}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className={cn("mt-1.5 text-[0.7rem] text-brand-200/45")}>
            Objetivos ainda não publicados — aparecem aqui quando a CPAD liberar.
          </p>
        )
      )}
    </li>
  );
}
